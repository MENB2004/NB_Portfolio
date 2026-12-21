export type AvatarMood = 'idle' | 'warm' | 'curious';
export type AvatarReaction = 'tap' | 'pull' | 'hard-pull' | 'release';

export interface LipShape {
  open: number;   // 0 (closed) -> 1 (wide open)
  width: number;  // 0.7 (narrow) -> 1.15 (spread smile)
  round: number;  // 0 (flat) -> 1 (rounded O/U)
}

type MoodListener = (mood: AvatarMood) => void;
type SpeakingListener = (speaking: boolean) => void;
type ShapeListener = (shape: LipShape) => void;
type TourListener = () => void;
type ReactionListener = (reaction: AvatarReaction) => void;

const listeners = new Set<MoodListener>();
const speakingListeners = new Set<SpeakingListener>();
const shapeListeners = new Set<ShapeListener>();
const tourListeners = new Set<TourListener>();
const reactionListeners = new Set<ReactionListener>();

let currentMood: AvatarMood = 'idle';
let isSpeaking = false;
let currentShape: LipShape = { open: 0, width: 1, round: 0 };

/** Broadcasts transient interactive avatar mood across Hero and Contact surfaces. */
export function emitAvatarMood(mood: AvatarMood) {
  if (currentMood === mood) return;
  currentMood = mood;
  for (const listener of listeners) {
    listener(mood);
  }
}

export function getAvatarMood(): AvatarMood {
  return currentMood;
}

export function subscribeAvatarMood(listener: MoodListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Broadcasts whether the browser voice assistant is actively speaking. */
export function emitAvatarSpeaking(speaking: boolean) {
  if (isSpeaking === speaking) return;
  isSpeaking = speaking;
  if (!speaking) {
    emitAvatarLipShape({ open: 0, width: 1, round: 0 });
  }
  for (const listener of speakingListeners) {
    listener(speaking);
  }
}

export function getAvatarSpeaking(): boolean {
  return isSpeaking;
}

export function subscribeAvatarSpeaking(listener: SpeakingListener): () => void {
  speakingListeners.add(listener);
  return () => {
    speakingListeners.delete(listener);
  };
}

/** Broadcasts vowel/consonant mouth shape for synchronized lip movement on both avatars. */
export function emitAvatarLipShape(shape: LipShape) {
  currentShape = shape;
  for (const listener of shapeListeners) {
    listener(shape);
  }
}

export function getAvatarLipShape(): LipShape {
  return currentShape;
}

export function subscribeAvatarLipShape(listener: ShapeListener): () => void {
  shapeListeners.add(listener);
  return () => {
    shapeListeners.delete(listener);
  };
}

/** Opens and starts the interactive voice assistant from anywhere (e.g., Hero button). */
export function triggerVoiceTour() {
  for (const listener of tourListeners) {
    listener();
  }
}

export function subscribeVoiceTourTrigger(listener: TourListener): () => void {
  tourListeners.add(listener);
  return () => {
    tourListeners.delete(listener);
  };
}

/** Emits interactive face reactions (tap/pull/hard-pull/release) for playful voice feedback. */
export function emitAvatarReaction(reaction: AvatarReaction) {
  for (const listener of reactionListeners) {
    listener(reaction);
  }
}

export function subscribeAvatarReaction(listener: ReactionListener): () => void {
  reactionListeners.add(listener);
  return () => {
    reactionListeners.delete(listener);
  };
}
