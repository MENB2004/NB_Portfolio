import type { Project } from '../data/portfolio';

export type AssistantStatus = 'idle' | 'speaking' | 'paused' | 'waiting';
export type WelcomeStage = 'hidden' | 'ask-name' | 'greeting' | 'active';
export type ExplanationLevel = 'simple' | 'technical' | 'deep';
export type PlaybackMode = 'audio' | 'caption-only';

export type SectionId =
  | 'home'
  | 'about'
  | 'skills'
  | 'experience'
  | 'education'
  | 'beyond-code'
  | 'projects'
  | 'github'
  | 'security'
  | 'games'
  | 'contact';

export interface SectionNarrationConfig {
  id: SectionId;
  label: string;
  shortLabel: string;
  levels: Record<ExplanationLevel, (name: string | null) => string>;
  returnVisit: (name: string | null) => string;
}

export interface TranscriptEntry {
  id: number;
  speaker: 'NB' | 'Visitor';
  text: string;
  context?: string;
}

export interface NarrationRequest {
  id: string;
  text: string;
  context: string;
  clipIds?: string[];
  gapMs?: number;
  sectionId?: SectionId;
  project?: Project | null;
  level?: ExplanationLevel;
  onComplete?: () => void;
}

export interface AudioSettings {
  speechMuted: boolean;
  voiceVolume: number;    // 0..1 for human-recorded voice narration
  sfxVolume: number;      // 0..1 for subtle UI chimes & stretch SFX
  ambientEnabled: boolean;
  ambientVolume: number;  // 0..1 for optional quiet ambient pad
}
