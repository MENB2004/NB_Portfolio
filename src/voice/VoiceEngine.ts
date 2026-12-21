// Modular VoiceEngine wrapping browser SpeechSynthesis API.
// - Ranks Neural/Natural/Online English male voices first for warm friendly clarity.
// - Listens for async voiceschanged so late-loading browser voices are picked automatically.
// - Centralized pronunciation dictionary for names and technical terms.
// - Optional per-utterance rate/pitch overrides (e.g. startled hurting reactions on face drag).
// - Real word-boundary lip-sync & autoplay-block detection.

import { emitAvatarSpeaking } from '../portrait/avatarEvents';
import { createLipSyncController } from '../portrait/lipSync';
import type { VoiceProfile } from './types';

export const DEFAULT_VOICE_PROFILE: VoiceProfile = {
  rate: 0.98,
  pitch: 1.01,
  volume: 1.0,
  preferredVoices: [
    'Microsoft Prabhat Online (Natural)',
    'Microsoft Ryan Online (Natural)',
    'Microsoft Guy Online (Natural)',
    'Microsoft Christopher Online (Natural)',
    'Microsoft Eric Online (Natural)',
    'Microsoft Brian Online (Natural)',
    'Google UK English Male',
    'Rishi',
    'Daniel',
    'Oliver',
    'Alex',
    'Microsoft Mark',
    'Microsoft David',
    'Google US English',
  ],
};

/** Centralized pronunciation dictionary applied ONLY to spoken audio (captions stay authentic). */
const PRONUNCIATION_DICT: ReadonlyArray<[RegExp, string]> = [
  [/\bNived\s*B\.?/gi, 'Nih-ved B'],
  [/\bNived\b/gi, 'Nih-ved'],
  [/\bNB\b/g, 'En Bee'],
  [/\bNAAM\b/g, 'Naam'],
  [/\bVaakyaSign\b/gi, 'Vaak-ya Sign'],
  [/\bBRNWEB\b/gi, 'Burn Web'],
  [/\bPostGIS\b/gi, 'Post G I S'],
  [/\bPostgreSQL\b/gi, 'Post-gres Q L'],
  [/\bFastAPI\b/gi, 'Fast A P I'],
  [/\bSupabase\b/gi, 'Soopa-base'],
  [/\bSQLAlchemy\b/gi, 'S Q L Alchemy'],
  [/\bPyTorch\b/gi, 'Pie Torch'],
  [/\bFAISS\b/g, 'Face'],
  [/\bRecharts\b/gi, 'Ree-charts'],
  [/\bVite\b/gi, 'Veet'],
  [/\bCOLMAP\b/g, 'Call-map'],
  [/\bzxcvbn\b/gi, 'Z X C V B N'],
  [/\bICST\s*2025\b/gi, 'I C S T 2025'],
  [/\bNPTEL\b/gi, 'N P T E L'],
  [/\bM\.Tech\b/gi, 'M Tech'],
  [/\bB\.Tech\b/gi, 'B Tech'],
  [/\bAPI\b/g, 'A P I'],
  [/\bAPIs\b/g, 'A P Is'],
  [/\bUI\b/g, 'U I'],
  [/\bUIs\b/g, 'U Is'],
  [/\bCLI\b/g, 'C L I'],
  [/\bAI\b/g, 'A I'],
  [/—/g, ', '],
];

export function formatForSpeech(text: string): string {
  let out = text;
  for (const [pattern, replacement] of PRONUNCIATION_DICT) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

function scoreVoice(v: SpeechSynthesisVoice, profile: VoiceProfile): number {
  const name = v.name;
  const lang = v.lang.toLowerCase();
  if (!lang.startsWith('en')) return -100;

  let score = 0;
  const prefIdx = profile.preferredVoices.findIndex(p => name.includes(p));
  if (prefIdx >= 0) score += 120 - prefIdx * 5;
  if (/natural|neural|online|enhanced|premium/i.test(name)) score += 45;
  if (/male|prabhat|ryan|guy|daniel|rishi|david|mark|christopher|eric|brian|oliver|alex|george/i.test(name)) {
    score += 24;
  }
  if (/en-in/i.test(lang)) score += 12;
  else if (/en-gb/i.test(lang)) score += 10;
  else if (/en-us/i.test(lang)) score += 6;
  return score;
}

function selectVoice(profile: VoiceProfile): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -999;
  for (const v of voices) {
    const s = scoreVoice(v, profile);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return best ?? voices[0] ?? null;
}

export class VoiceEngine {
  private profile: VoiceProfile;
  private lipSync = createLipSyncController();
  private captionTimer = 0;
  private blockWatchTimer = 0;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  public readonly supported: boolean;

  constructor(profile: VoiceProfile = DEFAULT_VOICE_PROFILE) {
    this.profile = profile;
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    if (this.supported) {
      try {
        // Trigger async voice population on Chrome/Edge right away.
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices();
        };
      } catch {
        // Ignore restricted browser environments.
      }
    }
  }

  public speak(
    displayText: string,
    options: {
      muted: boolean;
      rate?: number;
      pitch?: number;
      onStart?: () => void;
      onEnd?: () => void;
      onBlocked?: () => void;
      onError?: () => void;
    },
  ) {
    this.cancel();

    const rate = options.rate ?? this.profile.rate;
    const pitch = options.pitch ?? this.profile.pitch;

    // Caption-only / muted fallback with live lip-sync cadence.
    if (!this.supported || options.muted) {
      options.onStart?.();
      emitAvatarSpeaking(true);
      this.lipSync.scheduleSentence(displayText, rate);
      const readMs = Math.max(1600, Math.min(9500, displayText.length * 44));
      this.captionTimer = window.setTimeout(() => {
        this.lipSync.stop();
        emitAvatarSpeaking(false);
        options.onEnd?.();
      }, readMs);
      return;
    }

    const spokenText = formatForSpeech(displayText);

    try {
      const utterance = new SpeechSynthesisUtterance(spokenText);
      const voice = selectVoice(this.profile);
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || 'en-US';
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.volume = this.profile.volume;

      let started = false;
      let sawBoundary = false;

      // Detect browser autoplay block if onstart never fires within 650ms.
      this.blockWatchTimer = window.setTimeout(() => {
        if (!started && this.currentUtterance === utterance) {
          options.onBlocked?.();
        }
      }, 650);

      utterance.onstart = () => {
        started = true;
        window.clearTimeout(this.blockWatchTimer);
        emitAvatarSpeaking(true);
        options.onStart?.();
        this.captionTimer = window.setTimeout(() => {
          if (!sawBoundary && this.currentUtterance === utterance) {
            this.lipSync.scheduleSentence(displayText, rate);
          }
        }, 160);
      };

      utterance.onboundary = event => {
        if (event.name && event.name !== 'word') return;
        sawBoundary = true;
        window.clearTimeout(this.captionTimer);
        const charIdx = event.charIndex ?? 0;
        const word = spokenText.slice(charIdx).match(/^[^\s.,!?;:—-]+/)?.[0] ?? '';
        if (word) this.lipSync.scheduleWord(word, rate);
      };

      utterance.onend = () => {
        if (this.currentUtterance !== utterance) return;
        this.currentUtterance = null;
        window.clearTimeout(this.captionTimer);
        window.clearTimeout(this.blockWatchTimer);
        this.lipSync.stop();
        emitAvatarSpeaking(false);
        options.onEnd?.();
      };

      utterance.onerror = event => {
        if (this.currentUtterance !== utterance) return;
        this.currentUtterance = null;
        window.clearTimeout(this.captionTimer);
        window.clearTimeout(this.blockWatchTimer);
        this.lipSync.stop();
        emitAvatarSpeaking(false);
        if (event.error === 'not-allowed' || event.error === 'audio-busy') {
          options.onBlocked?.();
        } else if (event.error !== 'interrupted' && event.error !== 'canceled') {
          options.onError?.();
        }
      };

      this.currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {
      this.lipSync.stop();
      emitAvatarSpeaking(false);
      options.onBlocked?.();
    }
  }

  public pause() {
    this.lipSync.stop();
    emitAvatarSpeaking(false);
    if (this.supported) {
      try {
        window.speechSynthesis.pause();
      } catch {
        // Ignore browser pause restrictions.
      }
    }
  }

  public resume() {
    if (this.supported) {
      try {
        window.speechSynthesis.resume();
        emitAvatarSpeaking(true);
      } catch {
        // Ignore browser resume restrictions.
      }
    }
  }

  public cancel() {
    window.clearTimeout(this.captionTimer);
    window.clearTimeout(this.blockWatchTimer);
    this.currentUtterance = null;
    this.lipSync.stop();
    emitAvatarSpeaking(false);
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser cancel restrictions.
      }
    }
  }
}
