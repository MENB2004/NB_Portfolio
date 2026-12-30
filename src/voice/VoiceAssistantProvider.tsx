import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Project } from '../data/portfolio';
import {
  subscribeAvatarReaction,
  subscribeVoiceTourTrigger,
  type AvatarReaction,
} from '../portrait/avatarEvents';
import { audioManager } from './AudioManager';
import {
  buildGreetingClipIds,
  getRecordedClipCount,
  projectClipId,
  resolveClipUrl,
  sectionClipId,
} from './audioManifest';
import {
  NB_PERSONAL_GREETING,
  NB_SKIP_NAME_GREETING,
  NB_WELCOME_DIALOGUE,
  SECTION_NARRATIONS,
  buildProjectNarration,
  buildSkillNarration,
  getSectionConfig,
} from './narrationConfig';
import { VoiceEngine } from './VoiceEngine';
import { VoiceAssistantContext, type VoiceAssistantContextValue } from './voiceContext';
import type {
  AssistantStatus,
  AudioSettings,
  ExplanationLevel,
  NarrationRequest,
  PlaybackMode,
  SectionId,
  TranscriptEntry,
  WelcomeStage,
} from './types';

const NAME_KEY = 'nb.voice.visitorName';
const SETTLE_DELAY_MS = 680;
const NAV_OFFSET_PX = 84;

function readSessionName(): string {
  try {
    return window.sessionStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeSessionName(name: string) {
  try {
    if (name) window.sessionStorage.setItem(NAME_KEY, name);
    else window.sessionStorage.removeItem(NAME_KEY);
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

/** Computes which portfolio section dominates the visitor's active reading band. */
function computeBestSection(currentId: SectionId): SectionId {
  const vh = window.innerHeight || 800;
  const bandTop = NAV_OFFSET_PX;
  const bandBottom = vh * 0.78;
  const bandHeight = Math.max(120, bandBottom - bandTop);

  let bestId: SectionId = currentId;
  let bestScore = -1;

  for (const cfg of SECTION_NARRATIONS) {
    const el = document.getElementById(cfg.id);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const overlap = Math.max(0, Math.min(rect.bottom, bandBottom) - Math.max(rect.top, bandTop));
    if (overlap <= 0) continue;

    let score = overlap / bandHeight;
    if (cfg.id === currentId) score += 0.06;
    if (rect.top >= bandTop - 40 && rect.top <= vh * 0.36) score += 0.1;

    if (score > bestScore) {
      bestScore = score;
      bestId = cfg.id;
    }
  }
  return bestId;
}

export function VoiceAssistantProvider({ children }: { children: ReactNode }) {
  const engineRef = useRef<VoiceEngine | null>(null);
  if (!engineRef.current) engineRef.current = new VoiceEngine();

  const home = typeof location !== 'undefined' && ['/', '/index.html'].includes(location.pathname);
  const initialName = typeof window !== 'undefined' ? readSessionName() : '';
  const recordedClipCount = useMemo(() => getRecordedClipCount(), []);

  const [visitorName, setVisitorName] = useState<string>(initialName);
  const [welcomeStage, setWelcomeStage] = useState<WelcomeStage>(
    home ? (initialName ? 'active' : 'ask-name') : 'hidden',
  );
  const [assistantStatus, setAssistantStatus] = useState<AssistantStatus>('idle');
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [explanationLevel, setLevelState] = useState<ExplanationLevel>('simple');
  const [currentNarration, setCurrentNarration] = useState(initialName ? '' : NB_WELCOME_DIALOGUE);
  const [hasStarted, setHasStarted] = useState(Boolean(initialName));
  const [isPaused, setIsPaused] = useState(false);
  const [isExpanded, setExpanded] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [autoExplain, setAutoExplain] = useState(true);
  const [gameActive, setGameActive] = useState(false);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('caption-only');
  const [clipMissing, setClipMissing] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    speechMuted: false,
    voiceVolume: 0.95,
    sfxVolume: 0.25,
    ambientEnabled: false,
    ambientVolume: 0.12,
  });

  const visitedRef = useRef<Set<SectionId>>(new Set());
  const nextEntryId = useRef(1);
  const settleTimerRef = useRef<number>(0);
  const lastSpokenSectionRef = useRef<SectionId | null>(null);
  const pendingResumeRef = useRef<{ clipIds: string[]; text: string; context: string; sectionId: SectionId; gapMs?: number } | null>(null);
  const lastNarratedRef = useRef<{ clipIds: string[]; text: string; context: string; sectionId: SectionId; gapMs?: number } | null>(null);
  const activeRequestRef = useRef<NarrationRequest | null>(null);
  const didBootRef = useRef(false);

  const stageRef = useRef(welcomeStage);
  const statusRef = useRef(assistantStatus);
  const sectionRef = useRef(activeSection);
  const projectRef = useRef(activeProject);
  const levelRef = useRef(explanationLevel);
  const mutedRef = useRef(audioSettings.speechMuted);
  const voiceVolRef = useRef(audioSettings.voiceVolume);
  const autoExplainRef = useRef(autoExplain);
  const gameActiveRef = useRef(gameActive);
  const nameRef = useRef(visitorName);

  stageRef.current = welcomeStage;
  statusRef.current = assistantStatus;
  sectionRef.current = activeSection;
  projectRef.current = activeProject;
  levelRef.current = explanationLevel;
  mutedRef.current = audioSettings.speechMuted;
  voiceVolRef.current = audioSettings.voiceVolume;
  autoExplainRef.current = autoExplain;
  gameActiveRef.current = gameActive;
  nameRef.current = visitorName;

  const pushTranscript = useCallback((speaker: 'NB' | 'Visitor', text: string, context?: string) => {
    const id = nextEntryId.current++;
    setTranscript(prev => [...prev.slice(-24), { id, speaker, text, context }]);
  }, []);

  const stopAllSpeech = useCallback(() => {
    window.clearTimeout(settleTimerRef.current);
    pendingResumeRef.current = null;
    engineRef.current?.cancel();
    audioManager.duckAmbient(false);
    activeRequestRef.current = null;
    setIsPaused(false);
    setAudioBlocked(false);
    setAssistantStatus('idle');
  }, []);

  const playRequest = useCallback(
    (req: NarrationRequest, recordTranscript = true) => {
      window.clearTimeout(settleTimerRef.current);
      const clips = req.clipIds ?? [];
      activeRequestRef.current = req;
      lastNarratedRef.current = {
        clipIds: clips,
        text: req.text,
        context: req.context,
        sectionId: req.sectionId ?? sectionRef.current,
        gapMs: req.gapMs,
      };
      setCurrentNarration(req.text);
      if (req.project !== undefined) setActiveProject(req.project);
      setIsPaused(false);
      setAudioBlocked(false);
      setClipMissing(false);
      setAssistantStatus('speaking');

      if (recordTranscript) pushTranscript('NB', req.text, req.context);

      engineRef.current?.play(clips, req.text, {
        muted: mutedRef.current,
        volume: voiceVolRef.current,
        gapMs: req.gapMs,
        onMissing: () => {
          setClipMissing(true);
          setPlaybackMode('caption-only');
        },
        onStart: mode => {
          pendingResumeRef.current = null;
          setAudioBlocked(false);
          setPlaybackMode(mode);
          setAssistantStatus('speaking');
          audioManager.duckAmbient(mode === 'audio');
        },
        onBlocked: () => {
          pendingResumeRef.current = {
            clipIds: clips,
            text: req.text,
            context: req.context,
            sectionId: req.sectionId ?? sectionRef.current,
            gapMs: req.gapMs,
          };
          setAudioBlocked(true);
          setAssistantStatus('waiting');
          audioManager.duckAmbient(false);
        },
        onEnd: () => {
          if (activeRequestRef.current?.id !== req.id) return;
          activeRequestRef.current = null;
          pendingResumeRef.current = null;
          setAssistantStatus('idle');
          audioManager.duckAmbient(false);
          req.onComplete?.();
        },
        onError: () => {
          if (activeRequestRef.current?.id !== req.id) return;
          activeRequestRef.current = null;
          setClipMissing(true);
          setPlaybackMode('caption-only');
          setAssistantStatus('idle');
          audioManager.duckAmbient(false);
        },
      });
    },
    [pushTranscript],
  );

  const narrateSection = useCallback(
    (sectionId: SectionId, shouldScroll: boolean, explicitLevel?: ExplanationLevel) => {
      const cfg = getSectionConfig(sectionId);
      const lvl = explicitLevel ?? levelRef.current;
      const alreadyVisited = !explicitLevel && visitedRef.current.has(sectionId);
      visitedRef.current.add(sectionId);
      lastSpokenSectionRef.current = sectionId;

      setActiveSection(sectionId);
      sectionRef.current = sectionId;
      setActiveProject(null);
      projectRef.current = null;

      if (shouldScroll) {
        audioManager.playTransition();
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      const text = alreadyVisited
        ? cfg.returnVisit(nameRef.current || null)
        : cfg.levels[lvl](nameRef.current || null);

      playRequest({
        id: `${sectionId}-${lvl}-${Date.now()}`,
        text,
        clipIds: [sectionClipId(sectionId, lvl, alreadyVisited)],
        context: cfg.label,
        sectionId,
        project: null,
        level: lvl,
      });
    },
    [playRequest],
  );

  const setExplanationLevel = useCallback(
    (level: ExplanationLevel) => {
      setLevelState(level);
      levelRef.current = level;
      if (projectRef.current) {
        const p = projectRef.current;
        playRequest({
          id: `proj-${p.id}-${level}-${Date.now()}`,
          text: buildProjectNarration(p, level, nameRef.current || null),
          clipIds: [projectClipId(p.id, level)],
          context: `Project · ${p.displayTitle ?? p.name}`,
          sectionId: 'projects',
          project: p,
          level,
        });
      } else {
        narrateSection(sectionRef.current, false, level);
      }
    },
    [narrateSection, playRequest],
  );

  // Automatic welcome initialization on fresh page open.
  useEffect(() => {
    if (!home || didBootRef.current) return;
    didBootRef.current = true;

    const initialSec = computeBestSection('home');
    setActiveSection(initialSec);
    sectionRef.current = initialSec;

    const t = window.setTimeout(() => {
      if (!nameRef.current) {
        audioManager.playWelcome();
        playRequest({
          id: `auto-welcome-${Date.now()}`,
          text: NB_WELCOME_DIALOGUE,
          clipIds: ['welcome/intro'],
          context: 'Welcome · Meet NB',
          sectionId: initialSec,
        });
      } else {
        narrateSection(initialSec, false);
      }
    }, 420);
    return () => window.clearTimeout(t);
  }, [home, narrateSection, playRequest]);

  // Resume autoplay-blocked human audio cleanly on first legitimate user gesture.
  useEffect(() => {
    const resumePending = () => {
      const pending = pendingResumeRef.current;
      if (!pending || mutedRef.current) return;
      pendingResumeRef.current = null;
      setAudioBlocked(false);
      playRequest(
        {
          id: `resume-${Date.now()}`,
          text: pending.text,
          clipIds: pending.clipIds,
          context: pending.context,
          sectionId: pending.sectionId,
          gapMs: pending.gapMs,
        },
        false,
      );
    };
    window.addEventListener('pointerdown', resumePending, { passive: true });
    window.addEventListener('keydown', resumePending, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', resumePending);
      window.removeEventListener('keydown', resumePending);
    };
  }, [playRequest]);

  const openWelcome = useCallback(() => {
    audioManager.playWelcome();
    setWelcomeStage('ask-name');
    stageRef.current = 'ask-name';
    setExpanded(false);
    playRequest({
      id: `welcome-${Date.now()}`,
      text: NB_WELCOME_DIALOGUE,
      clipIds: ['welcome/intro'],
      context: 'Welcome · Meet NB',
      sectionId: sectionRef.current,
    });
  }, [playRequest]);

  const submitVisitorName = useCallback(
    (rawName: string) => {
      const cleaned = rawName.trim().replace(/[<>{}]/g, '').slice(0, 28);
      if (!cleaned) return;
      audioManager.playConfirm();
      setVisitorName(cleaned);
      nameRef.current = cleaned;
      writeSessionName(cleaned);
      pushTranscript('Visitor', cleaned, 'Name');
      const curSec = computeBestSection(sectionRef.current);
      setActiveSection(curSec);
      sectionRef.current = curSec;
      lastSpokenSectionRef.current = curSec;
      visitedRef.current.add(curSec);
      setWelcomeStage('active');
      stageRef.current = 'active';
      setHasStarted(true);
      setExpanded(true);
      playRequest({
        id: `greet-${Date.now()}`,
        text: NB_PERSONAL_GREETING(cleaned),
        clipIds: buildGreetingClipIds(cleaned),
        gapMs: 180,
        context: `Greeting · ${cleaned}`,
        sectionId: curSec,
      });
    },
    [playRequest, pushTranscript],
  );

  const skipWelcome = useCallback(() => {
    audioManager.playConfirm();
    const curSec = computeBestSection(sectionRef.current);
    setActiveSection(curSec);
    sectionRef.current = curSec;
    lastSpokenSectionRef.current = curSec;
    visitedRef.current.add(curSec);
    setWelcomeStage('active');
    stageRef.current = 'active';
    setHasStarted(true);
    setExpanded(false);
    const skipClip = resolveClipUrl('welcome/greeting-skip') ? 'welcome/greeting-skip' : 'welcome/greeting-generic';
    playRequest({
      id: `skip-welcome-${Date.now()}`,
      text: NB_SKIP_NAME_GREETING,
      clipIds: [skipClip],
      context: 'Meet NB',
      sectionId: curSec,
    });
  }, [playRequest]);

  const editVisitorName = useCallback(() => {
    stopAllSpeech();
    setWelcomeStage('ask-name');
    stageRef.current = 'ask-name';
    setExpanded(false);
    playRequest({
      id: `rename-${Date.now()}`,
      text: 'Of course! What should I call you instead?',
      clipIds: ['welcome/rename'],
      context: 'Update name',
    });
  }, [playRequest, stopAllSpeech]);

  const nextSection = useCallback(() => {
    const idx = SECTION_NARRATIONS.findIndex(s => s.id === sectionRef.current);
    narrateSection(SECTION_NARRATIONS[Math.min(SECTION_NARRATIONS.length - 1, idx + 1)].id, true);
  }, [narrateSection]);

  const prevSection = useCallback(() => {
    const idx = SECTION_NARRATIONS.findIndex(s => s.id === sectionRef.current);
    narrateSection(SECTION_NARRATIONS[Math.max(0, idx - 1)].id, true);
  }, [narrateSection]);

  const skipNarration = useCallback(() => {
    stopAllSpeech();
    if (stageRef.current === 'ask-name') skipWelcome();
  }, [skipWelcome, stopAllSpeech]);

  const replayNarration = useCallback(() => {
    const last = lastNarratedRef.current;
    if (!last) {
      narrateSection(sectionRef.current, false);
      return;
    }
    playRequest(
      {
        id: `replay-${Date.now()}`,
        text: last.text,
        clipIds: last.clipIds,
        context: last.context,
        sectionId: last.sectionId,
        gapMs: last.gapMs,
      },
      false,
    );
  }, [narrateSection, playRequest]);

  const togglePause = useCallback(() => {
    if (statusRef.current === 'speaking') {
      engineRef.current?.pause();
      setIsPaused(true);
      setAssistantStatus('paused');
      audioManager.duckAmbient(false);
    } else if (statusRef.current === 'paused') {
      engineRef.current?.resume();
      setIsPaused(false);
      setAssistantStatus('speaking');
      audioManager.duckAmbient(playbackMode === 'audio');
    } else {
      replayNarration();
    }
  }, [playbackMode, replayNarration]);

  const toggleMute = useCallback(() => {
    setAudioSettings(prev => {
      const next = { ...prev, speechMuted: !prev.speechMuted };
      mutedRef.current = next.speechMuted;
      engineRef.current?.setMuted(next.speechMuted);
      if (next.speechMuted) {
        engineRef.current?.cancel();
        audioManager.duckAmbient(false);
        setAssistantStatus('idle');
        setAudioBlocked(false);
      }
      return next;
    });
  }, []);

  const toggleAutoExplain = useCallback(() => {
    setAutoExplain(prev => {
      const next = !prev;
      autoExplainRef.current = next;
      return next;
    });
  }, []);

  const restartTour = useCallback(() => {
    visitedRef.current.clear();
    lastSpokenSectionRef.current = null;
    setWelcomeStage('active');
    stageRef.current = 'active';
    setExpanded(true);
    narrateSection('home', true, 'simple');
  }, [narrateSection]);

  const notifyProjectOpen = useCallback(
    (project: Project) => {
      setActiveProject(project);
      projectRef.current = project;
      setWelcomeStage('active');
      stageRef.current = 'active';
      setHasStarted(true);
      setExpanded(true);
      const lvl = levelRef.current;
      playRequest({
        id: `project-${project.id}-${Date.now()}`,
        text: buildProjectNarration(project, lvl, nameRef.current || null),
        clipIds: [projectClipId(project.id, lvl)],
        context: `Project · ${project.displayTitle ?? project.name}`,
        sectionId: 'projects',
        project,
        level: lvl,
      });
    },
    [playRequest],
  );

  const notifySkillSelect = useCallback(
    (skillName: string, matchCount: number) => {
      if (stageRef.current !== 'active' || !autoExplainRef.current || gameActiveRef.current) return;
      playRequest({
        id: `skill-${skillName}-${Date.now()}`,
        text: buildSkillNarration(skillName, matchCount),
        clipIds: ['skills/select'],
        context: `Skill · ${skillName}`,
        sectionId: 'skills',
      });
    },
    [playRequest],
  );

  const notifyGameActive = useCallback((active: boolean) => {
    setGameActive(active);
    gameActiveRef.current = active;
    if (active) {
      window.clearTimeout(settleTimerRef.current);
      engineRef.current?.cancel();
      audioManager.duckAmbient(false);
      setAssistantStatus('idle');
    }
  }, []);

  const updateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    setAudioSettings(prev => {
      const next = { ...prev, ...patch };
      mutedRef.current = next.speechMuted;
      voiceVolRef.current = next.voiceVolume;
      engineRef.current?.setMuted(next.speechMuted);
      engineRef.current?.setVolume(next.voiceVolume);
      audioManager.setSfxVolume(next.sfxVolume);
      audioManager.setAmbient(next.ambientEnabled, next.ambientVolume);
      return next;
    });
  }, []);

  const askQuickTopic = useCallback(
    (topic: 'best-work' | 'about' | 'security' | 'play') => {
      audioManager.playConfirm();
      const who = nameRef.current ? `, ${nameRef.current}` : '';
      if (topic === 'about') { narrateSection('about', true, 'simple'); return; }
      if (topic === 'security') { narrateSection('security', true, 'simple'); return; }
      if (topic === 'play') {
        visitedRef.current.add('games');
        lastSpokenSectionRef.current = 'games';
        setActiveSection('games');
        sectionRef.current = 'games';
        document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const playClip = resolveClipUrl('quick/play') ? 'quick/play' : 'terminal/simple';
        playRequest({
          id: `topic-play-${Date.now()}`,
          text: `Alright${who}, break time! Pick any of the twenty arcade games or poke around the terminal. I'll stay quiet once a game opens so you can focus.`,
          clipIds: [playClip],
          context: 'Quick reply · Play',
          sectionId: 'games',
        });
        return;
      }
      visitedRef.current.add('projects');
      lastSpokenSectionRef.current = 'projects';
      setActiveSection('projects');
      sectionRef.current = 'projects';
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const bestClip = resolveClipUrl('quick/best-work') ? 'quick/best-work' : 'projects/simple';
      playRequest({
        id: `topic-best-${Date.now()}`,
        text: `Good question${who}! If you only check out three, look at VaakyaSign for Malayalam sign language, NAAM for civic reporting, and Password Mutation Analyzer for security research. Open any card and I'll break it down.`,
        clipIds: [bestClip],
        context: 'Quick reply · Highlights',
        sectionId: 'projects',
      });
    },
    [narrateSection, playRequest],
  );

  // Reading-band scroll recognition across every input method and refresh state.
  useEffect(() => {
    if (!home) return;
    let raf = 0;

    const evaluateScroll = () => {
      raf = 0;
      const best = computeBestSection(sectionRef.current);
      if (best !== sectionRef.current) {
        setActiveSection(best);
        sectionRef.current = best;
        setActiveProject(null);
        projectRef.current = null;
      }

      window.clearTimeout(settleTimerRef.current);
      if (
        stageRef.current !== 'active' ||
        !autoExplainRef.current ||
        gameActiveRef.current ||
        statusRef.current === 'paused'
      ) {
        return;
      }
      if (best === lastSpokenSectionRef.current) return;

      settleTimerRef.current = window.setTimeout(() => {
        if (
          stageRef.current !== 'active' ||
          !autoExplainRef.current ||
          gameActiveRef.current ||
          statusRef.current === 'paused'
        ) {
          return;
        }
        const settled = computeBestSection(sectionRef.current);
        setActiveSection(settled);
        sectionRef.current = settled;
        if (settled !== lastSpokenSectionRef.current) narrateSection(settled, false);
      }, SETTLE_DELAY_MS);
    };

    const schedule = () => { if (!raf) raf = requestAnimationFrame(evaluateScroll); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('hashchange', schedule);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settleTimerRef.current);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
    };
  }, [home, narrateSection]);

  useEffect(
    () =>
      subscribeVoiceTourTrigger(() => {
        if (stageRef.current === 'active') {
          setExpanded(true);
          narrateSection(sectionRef.current, false);
        } else {
          openWelcome();
        }
      }),
    [narrateSection, openWelcome],
  );

  // Playful human-recorded face drag/tap reactions (no robotic TTS fallback).
  useEffect(() => {
    let lastReactionAt = 0;
    const pick = (items: string[]) => items[Math.floor(Math.random() * items.length)];

    const onReaction = (kind: AvatarReaction) => {
      const now = performance.now();
      if (now - lastReactionAt < (kind === 'hard-pull' ? 650 : 1250)) return;
      lastReactionAt = now;

      if (kind === 'pull') audioManager.playStretch(false);
      else if (kind === 'hard-pull') audioManager.playStretch(true);
      else audioManager.playConfirm();

      if (mutedRef.current || statusRef.current === 'paused') return;
      const who = nameRef.current ? `, ${nameRef.current}` : '';
      const lines: Record<AvatarReaction, string[]> = {
        tap: ['Hey! Boop!', `Whoa, gentle${who}!`, 'Haha, that tickles!'],
        pull: [`Ow! Hey, watch the cheeks${who}!`, 'Whoa easy! My face actually stretches!', 'Ouch, okay okay, careful!'],
        'hard-pull': [`Owwww! Stop pulling so hard${who}!`, "Aah! You're gonna ruin my hair!", 'Ow ow ow, mercy!'],
        release: ['Phew! Back in one piece.', 'Haha, alright, you got me!', 'Whoa, good bounce back.'],
      };

      playRequest(
        {
          id: `react-${kind}-${Date.now()}`,
          text: pick(lines[kind]),
          clipIds: [`reactions/${kind}`],
          context: 'Face reaction',
          sectionId: 'home',
        },
        false,
      );
    };

    return subscribeAvatarReaction(onReaction);
  }, [playRequest]);

  useEffect(() => {
    const engine = engineRef.current;
    return () => {
      window.clearTimeout(settleTimerRef.current);
      engine?.dispose();
      audioManager.dispose();
    };
  }, []);

  const value = useMemo<VoiceAssistantContextValue>(
    () => ({
      visitorName,
      welcomeStage,
      assistantStatus,
      activeSection,
      activeProject,
      explanationLevel,
      currentNarration,
      hasStarted,
      isMuted: audioSettings.speechMuted,
      isPaused,
      isExpanded,
      audioBlocked,
      autoExplain,
      gameActive,
      playbackMode,
      clipMissing,
      recordedClipCount,
      transcript,
      audioSettings,
      openWelcome,
      setExpanded,
      toggleExpanded: () => setExpanded(prev => !prev),
      setExplanationLevel,
      submitVisitorName,
      skipWelcome,
      editVisitorName,
      nextSection,
      prevSection,
      skipNarration,
      replayNarration,
      togglePause,
      toggleMute,
      toggleAutoExplain,
      restartTour,
      notifyProjectOpen,
      notifySkillSelect,
      notifyGameActive,
      askQuickTopic,
      updateAudioSettings,
    }),
    [
      visitorName,
      welcomeStage,
      assistantStatus,
      activeSection,
      activeProject,
      explanationLevel,
      currentNarration,
      hasStarted,
      audioSettings,
      isPaused,
      isExpanded,
      audioBlocked,
      autoExplain,
      gameActive,
      playbackMode,
      clipMissing,
      recordedClipCount,
      transcript,
      openWelcome,
      setExplanationLevel,
      submitVisitorName,
      skipWelcome,
      editVisitorName,
      nextSection,
      prevSection,
      skipNarration,
      replayNarration,
      togglePause,
      toggleMute,
      toggleAutoExplain,
      restartTour,
      notifyProjectOpen,
      notifySkillSelect,
      notifyGameActive,
      askQuickTopic,
      updateAudioSettings,
    ],
  );

  return (
    <VoiceAssistantContext.Provider value={value}>
      {children}
    </VoiceAssistantContext.Provider>
  );
}
