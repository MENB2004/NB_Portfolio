const MUTE_KEY = 'nived.arcade.muted';

export type SfxKind =
  | 'click'
  | 'score'
  | 'combo'
  | 'levelUp'
  | 'hit'
  | 'win'
  | 'gameOver'
  | 'jump'
  | 'flap'
  | 'laser'
  | 'flag'
  | 'wrong'
  | 'simon';

let audioCtx: AudioContext | null = null;
let mutedCache: boolean | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isMuted(): boolean {
  if (mutedCache !== null) return mutedCache;
  if (typeof window === 'undefined') return true;
  try {
    mutedCache = window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    mutedCache = false;
  }
  return mutedCache;
}

export function setMuted(muted: boolean): boolean {
  mutedCache = muted;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }
  return muted;
}

export function toggleMute(): boolean {
  const next = !isMuted();
  setMuted(next);
  if (!next) playSfx('click');
  return next;
}

function tone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
  endFreq?: number,
) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

const SIMON_NOTES = [261.63, 329.63, 392.0, 523.25];

export function playSfx(kind: SfxKind, variant = 0) {
  if (isMuted()) return;
  const ctx = getCtx();
  if (!ctx) return;

  switch (kind) {
    case 'click':
      tone(ctx, 520, 0.045, 'square', 0.035, 0, 680);
      break;
    case 'flag':
      tone(ctx, 410, 0.06, 'triangle', 0.045, 0, 620);
      break;
    case 'jump':
      tone(ctx, 260, 0.11, 'square', 0.04, 0, 580);
      break;
    case 'flap':
      tone(ctx, 290, 0.075, 'triangle', 0.05, 0, 490);
      break;
    case 'laser':
      tone(ctx, 780, 0.09, 'sawtooth', 0.03, 0, 210);
      break;
    case 'score':
      tone(ctx, 523 + Math.min(variant, 8) * 35, 0.08, 'square', 0.04, 0, 740 + Math.min(variant, 8) * 40);
      break;
    case 'combo':
      tone(ctx, 587.33, 0.07, 'square', 0.042, 0);
      tone(ctx, 783.99, 0.09, 'square', 0.042, 0.065);
      tone(ctx, 1046.5, 0.12, 'triangle', 0.045, 0.13);
      break;
    case 'levelUp':
      tone(ctx, 440, 0.08, 'square', 0.045, 0);
      tone(ctx, 554.37, 0.08, 'square', 0.045, 0.08);
      tone(ctx, 659.25, 0.08, 'square', 0.045, 0.16);
      tone(ctx, 880, 0.22, 'triangle', 0.055, 0.24);
      break;
    case 'win':
      tone(ctx, 523.25, 0.09, 'square', 0.045, 0);
      tone(ctx, 659.25, 0.09, 'square', 0.045, 0.09);
      tone(ctx, 783.99, 0.09, 'square', 0.045, 0.18);
      tone(ctx, 1046.5, 0.26, 'triangle', 0.055, 0.27);
      break;
    case 'hit':
      tone(ctx, 180, 0.14, 'sawtooth', 0.05, 0, 65);
      break;
    case 'wrong':
      tone(ctx, 210, 0.12, 'sawtooth', 0.04, 0, 140);
      break;
    case 'gameOver':
      tone(ctx, 360, 0.14, 'sawtooth', 0.045, 0, 260);
      tone(ctx, 260, 0.16, 'sawtooth', 0.045, 0.13, 175);
      tone(ctx, 165, 0.3, 'triangle', 0.05, 0.27, 85);
      break;
    case 'simon': {
      const f = SIMON_NOTES[((variant % 4) + 4) % 4];
      tone(ctx, f, 0.24, 'sine', 0.085, 0);
      tone(ctx, f * 1.5, 0.18, 'triangle', 0.025, 0);
      break;
    }
  }
}
