import { createContext, useContext } from 'react';
import type { Project } from '../data/portfolio';
import type {
  AssistantStatus,
  AudioSettings,
  ExplanationLevel,
  PlaybackMode,
  SectionId,
  TranscriptEntry,
  WelcomeStage,
} from './types';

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
  playbackMode: PlaybackMode;
  clipMissing: boolean;
  recordedClipCount: number;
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

export const VoiceAssistantContext = createContext<VoiceAssistantContextValue | null>(null);

export function useVoiceAssistant(): VoiceAssistantContextValue {
  const ctx = useContext(VoiceAssistantContext);
  if (!ctx) throw new Error('useVoiceAssistant must be used inside VoiceAssistantProvider');
  return ctx;
}
