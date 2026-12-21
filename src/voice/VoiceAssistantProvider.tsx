import {
  createContext,
  useCallback,
  useContext,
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
  NB_PERSONAL_GREETING,
  NB_SKIP_NAME_GREETING,
  NB_WELCOME_DIALOGUE,
  SECTION_NARRATIONS,
  buildProjectNarration,
  buildSkillNarration,
  getSectionConfig,
} from './narrationConfig';
import { VoiceEngine } from './VoiceEngine';
import type {
  AssistantStatus,
  AudioSettings,
  ExplanationLevel,
  NarrationRequest,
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

/**
 * Computes which real portfolio section dominates the visitor's active reading band.
 * Works reliably on BOTH short sections (#education) and very tall sections (#projects, #games)
 * where IntersectionObserver.intersectionRatio alone can never exceed a threshold!
 */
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
    const visibleTop = Math.max(rect.top, bandTop);
    const visibleBottom = Math.min(rect.bottom, bandBottom);
    const overlap = Math.max(0, visibleBottom - visibleTop);
    if (overlap <= 0) continue;

    // Score by fraction of the reading band covered (fair for both short and tall sections)
    // plus a tiny hysteresis bonus to keep section edges stable while scrolling slowly.
    let score = overlap / bandHeight;
    if (cfg.id === currentId) score += 0.06;
    // Slight preference when a section header sits right in the top half of the viewport
    if (rect.top >= bandTop - 40 && rect.top <= vh * 0.36) score += 0.1;

    if (score > bestScore) {
      bestScore = score;
      bestId = cfg.id;
    }
  }
  return bestId;
}

export interface VoiceAssistantContextValue {
  visitorName: string;
  welcomeStage: WelcomeStage;
  assistantStatus: AssistantStatus;
  activeSection: SectionId;
  activeProject: Project | null;
  explanationLevel: ExplanationLevel;
  currentNarration: string;
  hasStarted: boolean;
  isMuted: boolean;
  isPaused: boolean;
  isExpanded: boolean;
  audioBlocked: boolean;
  autoExplain: boolean;
  gameActive: boolean;
  speechSupported: boolean;
  transcript: TranscriptEntry[];
  audioSettings: AudioSettings;
  openWelcome: () => void;
  setExpanded: (open: boolean) => void;
  toggleExpanded: () => void;
  setExplanationLevel: (level: ExplanationLevel) => void;
  submitVisitorName: (rawName: string) => void;
  skipWelcome: () => void;
  editVisitorName: () => void;
  nextSection: () => void;
  prevSection: () => void;
  skipNarration: () => void;
  replayNarration: () => void;
  togglePause: () => void;
  toggleMute: () => void;
  toggleAutoExplain: () => void;
  restartTour: () => void;
  notifyProjectOpen: (project: Project) => void;
  notifySkillSelect: (skillName: string, matchCount: number) => void;
  notifyGameActive: (active: boolean) => void;
  askQuickTopic: (topic: 'best-work' | 'about' | 'security' | 'play') => void;
  updateAudioSettings: (patch: Partial<AudioSettings>) => void;
}

const VoiceAssistantContext = createContext<VoiceAssistantContextValue | null>(null);

export function VoiceAssistantProvider({ children }: { children: ReactNode }) {
  const engineRef = useRef<VoiceEngine | null>(null);
  if (!engineRef.current) engineRef.current = new VoiceEngine();

  const home = typeof location !== 'undefined' && ['/', '/index.html'].includes(location.pathname);
  const initialName = typeof window !== 'undefined' ? readSessionName() : '';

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
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>({
    speechMuted: false,
    sfxVolume: 0.25,
    ambientEnabled: false,
    ambientVolume: 0.12,
  });

  const visitedRef = useRef<Set<SectionId>>(new Set());
  const nextEntryId = useRef(1);
  const settleTimerRef = useRef<number>(0);
  const lastSpokenSectionRef = useRef<SectionId | null>(null);
  const pendingResumeTextRef = useRef<string | null>(null);
  const lastNarratedRef = useRef<{ text: string; context: string; sectionId: SectionId } | null>(null);
  const activeRequestRef = useRef<NarrationRequest | null>(null);
  const didBootRef = useRef(false);

  const stageRef = useRef(welcomeStage);
  const statusRef = useRef(assistantStatus);
  const sectionRef = useRef(activeSection);
  const projectRef = useRef(activeProject);
  const levelRef = useRef(explanationLevel);
  const mutedRef = useRef(audioSettings.speechMuted);
  const autoExplainRef = useRef(autoExplain);
  const gameActiveRef = useRef(gameActive);
  const nameRef = useRef(visitorName);

  stageRef.current = welcomeStage;
  statusRef.current = assistantStatus;
  sectionRef.current = activeSection;
  projectRef.current = activeProject;
  levelRef.current = explanationLevel;
  mutedRef.current = audioSettings.speechMuted;
  autoExplainRef.current = autoExplain;
  gameActiveRef.current = gameActive;
  nameRef.current = visitorName;

  const pushTranscript = useCallback((speaker: 'NB' | 'Visitor', text: string, context?: string) => {
    const id = nextEntryId.current++;
    setTranscript(prev => [...prev.slice(-24), { id, speaker, text, context }]);
  }, []);

  const stopAllSpeech = useCallback(() => {
    window.clearTimeout(settleTimerRef.current);
    pendingResumeTextRef.current = null;
    engineRef.current?.cancel();
    audioManager.duckAmbient(false);
    activeRequestRef.current = null;
    setIsPaused(false);
    setAudioBlocked(false);
    setAssistantStatus('idle');
  }, []);

  const speakRequest = useCallback(
    (
      req: NarrationRequest & { rate?: number; pitch?: number },
      recordTranscript = true,
    ) => {
      window.clearTimeout(settleTimerRef.current);
      activeRequestRef.current = req;
      lastNarratedRef.current = {
        text: req.text,
        context: req.context,
        sectionId: req.sectionId ?? sectionRef.current,
      };
      setCurrentNarration(req.text);
      if (req.project !== undefined) setActiveProject(req.project);
      setIsPaused(false);
      setAudioBlocked(false);
      setAssistantStatus('speaking');
      audioManager.duckAmbient(true);

      if (recordTranscript) pushTranscript('NB', req.text, req.context);

      engineRef.current?.speak(req.text, {
        muted: mutedRef.current,
        rate: req.rate,
        pitch: req.pitch,
        onStart: () => {
          pendingResumeTextRef.current = null;
          setAudioBlocked(false);
          setAssistantStatus('speaking');
          audioManager.duckAmbient(true);
        },
        onBlocked: () => {
          pendingResumeTextRef.current = req.text;
          setAudioBlocked(true);
          setAssistantStatus('waiting');
          audioManager.duckAmbient(false);
        },
        onEnd: () => {
          if (activeRequestRef.current?.id !== req.id) return;
          activeRequestRef.current = null;
          pendingResumeTextRef.current = null;
          setAssistantStatus('idle');
          audioManager.duckAmbient(false);
          req.onComplete?.();
        },
        onError: () => {
          if (activeRequestRef.current?.id !== req.id) return;
          activeRequestRef.current = null;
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

      speakRequest({
        id: `${sectionId}-${lvl}-${Date.now()}`,
        text,
        context: cfg.label,
        sectionId,
        project: null,
        level: lvl,
      });
    },
    [speakRequest],
  );

  const setExplanationLevel = useCallback(
    (level: ExplanationLevel) => {
      setLevelState(level);
      levelRef.current = level;
      if (projectRef.current) {
        const line = buildProjectNarration(projectRef.current, level, nameRef.current || null);
        speakRequest({
          id: `proj-${projectRef.current.id}-${level}-${Date.now()}`,
          text: line,
          context: `Project · ${projectRef.current.displayTitle ?? projectRef.current.name}`,
          sectionId: 'projects',
          project: projectRef.current,
          level,
        });
      } else {
        narrateSection(sectionRef.current, false, level);
      }
    },
    [narrateSection, speakRequest],
  );

  // Automatic welcome initialization on fresh page open.
  useEffect(() => {
    if (!home || didBootRef.current) return;
    didBootRef.current = true;

    // Immediately detect actual scroll position (e.g., page refresh mid-page or URL hash).
    const initialSec = computeBestSection('home');
    setActiveSection(initialSec);
    sectionRef.current = initialSec;

    const t = window.setTimeout(() => {
      if (!nameRef.current) {
        audioManager.playWelcome();
        speakRequest({
          id: `auto-welcome-${Date.now()}`,
          text: NB_WELCOME_DIALOGUE,
          context: 'Welcome · Meet NB',
          sectionId: initialSec,
        });
      } else {
        // Returning in same session: acknowledge active section automatically!
        narrateSection(initialSec, false);
      }
    }, 420);
    return () => window.clearTimeout(t);
  }, [home, narrateSection, speakRequest]);

  // Resume autoplay-blocked welcome narration seamlessly on first legitimate user gesture.
  useEffect(() => {
    const resumePending = () => {
      const text = pendingResumeTextRef.current;
      if (!text || mutedRef.current) return;
      pendingResumeTextRef.current = null;
      setAudioBlocked(false);
      speakRequest(
        {
          id: `resume-${Date.now()}`,
          text,
          context: lastNarratedRef.current?.context ?? 'Meet NB',
          sectionId: sectionRef.current,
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
  }, [speakRequest]);

  const openWelcome = useCallback(() => {
    audioManager.playWelcome();
    setWelcomeStage('ask-name');
    stageRef.current = 'ask-name';
    setExpanded(false);
    speakRequest({
      id: `welcome-${Date.now()}`,
      text: NB_WELCOME_DIALOGUE,
      context: 'Welcome · Meet NB',
      sectionId: sectionRef.current,
    });
  }, [speakRequest]);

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
      speakRequest({
        id: `greet-${Date.now()}`,
        text: NB_PERSONAL_GREETING(cleaned),
        context: `Greeting · ${cleaned}`,
        sectionId: curSec,
      });
    },
    [pushTranscript, speakRequest],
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
    speakRequest({
      id: `skip-welcome-${Date.now()}`,
      text: NB_SKIP_NAME_GREETING,
      context: 'Meet NB',
      sectionId: curSec,
    });
  }, [speakRequest]);

  const editVisitorName = useCallback(() => {
    stopAllSpeech();
    setWelcomeStage('ask-name');
    stageRef.current = 'ask-name';
    setExpanded(false);
    speakRequest({
      id: `rename-${Date.now()}`,
      text: 'Of course! What should I call you instead?',
      context: 'Update name',
    });
  }, [speakRequest, stopAllSpeech]);

  const nextSection = useCallback(() => {
    const idx = SECTION_NARRATIONS.findIndex(s => s.id === sectionRef.current);
    const nextIdx = Math.min(SECTION_NARRATIONS.length - 1, idx + 1);
    narrateSection(SECTION_NARRATIONS[nextIdx].id, true);
  }, [narrateSection]);

  const prevSection = useCallback(() => {
    const idx = SECTION_NARRATIONS.findIndex(s => s.id === sectionRef.current);
    const prevIdx = Math.max(0, idx - 1);
    narrateSection(SECTION_NARRATIONS[prevIdx].id, true);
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
    speakRequest(
      {
        id: `replay-${Date.now()}`,
        text: last.text,
        context: last.context,
        sectionId: last.sectionId,
      },
      false,
    );
  }, [narrateSection, speakRequest]);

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
      audioManager.duckAmbient(true);
    } else {
      replayNarration();
    }
  }, [replayNarration]);

  const toggleMute = useCallback(() => {
    setAudioSettings(prev => {
      const next = { ...prev, speechMuted: !prev.speechMuted };
      mutedRef.current = next.speechMuted;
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
      const line = buildProjectNarration(project, levelRef.current, nameRef.current || null);
      speakRequest({
        id: `project-${project.id}-${Date.now()}`,
        text: line,
        context: `Project · ${project.displayTitle ?? project.name}`,
        sectionId: 'projects',
        project,
        level: levelRef.current,
      });
    },
    [speakRequest],
  );

  const notifySkillSelect = useCallback(
    (skillName: string, matchCount: number) => {
      if (stageRef.current !== 'active' || !autoExplainRef.current || gameActiveRef.current) return;
      const line = buildSkillNarration(skillName, matchCount);
      speakRequest({
        id: `skill-${skillName}-${Date.now()}`,
        text: line,
        context: `Skill · ${skillName}`,
        sectionId: 'skills',
      });
    },
    [speakRequest],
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
      audioManager.setSfxVolume(next.sfxVolume);
      audioManager.setAmbient(next.ambientEnabled, next.ambientVolume);
      return next;
    });
  }, []);

  const askQuickTopic = useCallback(
    (topic: 'best-work' | 'about' | 'security' | 'play') => {
      audioManager.playConfirm();
      const who = nameRef.current ? `, ${nameRef.current}` : '';
      if (topic === 'about') {
        narrateSection('about', true, 'simple');
        return;
      }
      if (topic === 'security') {
        narrateSection('security', true, 'simple');
        return;
      }
      if (topic === 'play') {
        visitedRef.current.add('games');
        lastSpokenSectionRef.current = 'games';
        setActiveSection('games');
        sectionRef.current = 'games';
        document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        speakRequest({
          id: `topic-play-${Date.now()}`,
          text: `Alright${who}, break time! Pick any of the twenty arcade games or poke around the terminal. I'll stay quiet once a game opens so you can focus.`,
          context: 'Quick reply · Play',
          sectionId: 'games',
        });
        return;
      }
      // 'best-work' highlights Projects naturally
      visitedRef.current.add('projects');
      lastSpokenSectionRef.current = 'projects';
      setActiveSection('projects');
      sectionRef.current = 'projects';
      document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      speakRequest({
        id: `topic-best-${Date.now()}`,
        text: `Good question${who}! If you only check out three, look at VaakyaSign for Malayalam sign language, NAAM for civic reporting, and Password Mutation Analyzer for security research. Open any card and I'll break it down.`,
        context: 'Quick reply · Highlights',
        sectionId: 'projects',
      });
    },
    [narrateSection, speakRequest],
  );

  // REAL SCROLL-BASED SECTION RECOGNITION:
  // Handles mouse wheel, touchpad, mobile swipe, keyboard scroll, scrollbar drag,
  // navbar clicks, hash links, AND refreshes mid-page!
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

      // Reset settle timer on every scroll tick so fast scrolling never triggers stale speech!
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
        if (settled !== lastSpokenSectionRef.current) {
          // Cancel stale automatic speech if user moved on and settled somewhere new.
          narrateSection(settled, false);
        }
      }, SETTLE_DELAY_MS);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(evaluateScroll);
    };

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('hashchange', schedule);

    // Run once right away so mid-page refreshes & deep-links recognize immediately.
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

  // Playful hurting/startled voice reactions when visitors poke or stretch Nived's face!
  useEffect(() => {
    let lastReactionAt = 0;
    const pick = (items: string[]) => items[Math.floor(Math.random() * items.length)];

    const onReaction = (kind: AvatarReaction) => {
      const now = performance.now();
      const cooldown = kind === 'hard-pull' ? 650 : 1250;
      if (now - lastReactionAt < cooldown) return;
      lastReactionAt = now;

      const who = nameRef.current ? `, ${nameRef.current}` : '';

      if (kind === 'pull') audioManager.playStretch(false);
      else if (kind === 'hard-pull') audioManager.playStretch(true);
      else audioManager.playConfirm();

      if (mutedRef.current || statusRef.current === 'paused') return;

      const lines: Record<AvatarReaction, { text: string[]; rate: number; pitch: number }> = {
        tap: {
          text: [`Hey! Boop!`, `Whoa, gentle${who}!`, `Haha, that tickles!`],
          rate: 1.08,
          pitch: 1.15,
        },
        pull: {
          text: [`Ow! Hey, watch the cheeks${who}!`, `Whoa easy! My face actually stretches!`, `Ouch, okay okay, careful!`],
          rate: 1.06,
          pitch: 1.18,
        },
        'hard-pull': {
          text: [`Owwww! Stop pulling so hard${who}!`, `Aah! You're gonna ruin my hair!`, `Ow ow ow, mercy!`],
          rate: 1.1,
          pitch: 1.24,
        },
        release: {
          text: [`Phew! Back in one piece.`, `Haha, alright, you got me!`, `Whoa, good bounce back.`],
          rate: 1.0,
          pitch: 1.04,
        },
      };

      const cfg = lines[kind];
      speakRequest(
        {
          id: `react-${kind}-${Date.now()}`,
          text: pick(cfg.text),
          context: 'Face reaction',
          sectionId: 'home',
          rate: cfg.rate,
          pitch: cfg.pitch,
        },
        false,
      );
    };

    return subscribeAvatarReaction(onReaction);
  }, [speakRequest]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
      audioManager.dispose();
    };
  }, [stopAllSpeech]);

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
      speechSupported: engineRef.current?.supported ?? false,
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

export function useVoiceAssistant(): VoiceAssistantContextValue {
  const ctx = useContext(VoiceAssistantContext);
  if (!ctx) {
    throw new Error('useVoiceAssistant must be used inside VoiceAssistantProvider');
  }
  return ctx;
}
