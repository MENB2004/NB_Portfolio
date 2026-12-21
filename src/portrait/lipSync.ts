import { emitAvatarLipShape, type LipShape } from './avatarEvents';

const CLOSED: LipShape = { open: 0, width: 1, round: 0 };

/** Maps a spoken character/phoneme hint to an expressive cartoon mouth shape. */
function charToShape(ch: string): LipShape {
  const c = ch.toLowerCase();
  if (c === 'm' || c === 'b' || c === 'p') return { open: 0.04, width: 0.96, round: 0 };
  if (c === 'o') return { open: 0.68, width: 0.72, round: 0.95 };
  if (c === 'u' || c === 'w') return { open: 0.44, width: 0.68, round: 0.9 };
  if (c === 'a') return { open: 0.82, width: 0.96, round: 0.25 };
  if (c === 'e' || c === 'i' || c === 'y') return { open: 0.48, width: 1.12, round: 0 };
  if (c === 'f' || c === 'v') return { open: 0.2, width: 1.0, round: 0.1 };
  if (c === 's' || c === 'z' || c === 't' || c === 'd' || c === 'c') return { open: 0.28, width: 1.05, round: 0 };
  if (/[a-z]/.test(c)) return { open: 0.34, width: 0.98, round: 0.18 };
  return CLOSED;
}

/**
 * Lightweight word-to-viseme scheduler driven by SpeechSynthesisUtterance word boundaries.
 * Queues timed mouth shapes over the duration of each spoken word so lip movement matches
 * real vowel openness and bilabial closures (M/B/P).
 */
export function createLipSyncController() {
  let timers: number[] = [];

  const clear = () => {
    for (const id of timers) window.clearTimeout(id);
    timers = [];
  };

  const stop = () => {
    clear();
    emitAvatarLipShape(CLOSED);
  };

  const scheduleWord = (word: string, rate = 1) => {
    clear();
    const cleaned = word.replace(/[^a-zA-Z]/g, '');
    if (!cleaned) {
      emitAvatarLipShape(CLOSED);
      return;
    }

    // Build compact viseme keyframes (max 5 per word for natural fluid motion).
    const stepCount = Math.min(5, Math.max(1, cleaned.length));
    const wordMs = Math.max(140, Math.min(620, (cleaned.length * 64) / Math.max(0.7, rate)));
    const stepMs = wordMs / stepCount;

    for (let i = 0; i < stepCount; i++) {
      const idx = Math.floor((i / stepCount) * cleaned.length);
      const shape = charToShape(cleaned[idx]);
      const id = window.setTimeout(() => emitAvatarLipShape(shape), Math.round(i * stepMs));
      timers.push(id);
    }

    timers.push(
      window.setTimeout(() => {
        emitAvatarLipShape({ open: 0.08, width: 1, round: 0 });
      }, Math.round(wordMs)),
    );
  };

  /** Smooth fallback cadence for silent/caption-only mode or browsers without onboundary. */
  const scheduleSentence = (text: string, rate = 1) => {
    clear();
    const words = text.split(/\s+/).filter(Boolean);
    let offset = 0;
    for (const word of words) {
      const dur = Math.max(150, Math.min(520, (word.length * 62 + 70) / Math.max(0.7, rate)));
      const firstVowel = word.match(/[aeiouyAEIOUY]/)?.[0] ?? word[0] ?? 'a';
      const hasStop = /[mbpMBP]/.test(word[0] ?? '');
      timers.push(
        window.setTimeout(
          () => emitAvatarLipShape(hasStop ? { open: 0.05, width: 0.96, round: 0 } : charToShape(firstVowel)),
          Math.round(offset),
        ),
      );
      timers.push(
        window.setTimeout(
          () => emitAvatarLipShape({ open: 0.14, width: 1.0, round: 0.1 }),
          Math.round(offset + dur * 0.65),
        ),
      );
      offset += dur;
    }
    timers.push(window.setTimeout(() => emitAvatarLipShape(CLOSED), Math.round(offset + 80)));
  };

  return { scheduleWord, scheduleSentence, stop };
}
