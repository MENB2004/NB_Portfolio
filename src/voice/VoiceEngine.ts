// Centralized human-recorded audio narration engine for Meet NB.
// - Plays real recorded audio files (.mp3 / .m4a / .ogg / .wav) via a single HTMLAudioElement
//   for consistent voice quality across Windows, Android, iOS, and all modern browsers.
// - Supports modular multi-clip sequences (e.g. visitor name clip + greeting clip) with natural pauses.
// - Uses real Web Audio amplitude envelope analysis when available to drive live portrait lip-sync.
// - STRICTLY NEVER falls back to robotic browser SpeechSynthesis when a recording is missing:
//   instead, keeps synchronized captions visible with gentle reading cadence.

import { emitAvatarLipShape, emitAvatarSpeaking } from '../portrait/avatarEvents';
import { createLipSyncController } from '../portrait/lipSync';
import { resolveClipUrl } from './audioManifest';

export interface PlayOptions {
  muted: boolean;
  volume: number;
  gapMs?: number;
  onStart?: (mode: 'audio' | 'caption-only') => void;
  onEnd?: () => void;
  onBlocked?: () => void;
  onMissing?: () => void;
  onError?: () => void;
}

export class VoiceEngine {
  private audio: HTMLAudioElement | null = null;
  private lipSync = createLipSyncController();
  private captionTimer = 0;
  private gapTimer = 0;
  private activeToken = 0;
  private queue: string[] = [];
  private queueIndex = 0;
  private currentOptions: PlayOptions | null = null;
  private currentText = '';
  private volume = 1;
  private muted = false;
  private paused = false;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private sampleBuf: Uint8Array<ArrayBuffer> | null = null;
  private meterRaf = 0;
  public readonly supported: boolean;

  constructor() {
    this.supported = typeof window !== 'undefined' && typeof Audio !== 'undefined';
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (!this.supported) return null;
    if (!this.audio) {
      const el = new Audio();
      el.preload = 'auto';
      el.crossOrigin = 'anonymous';
      this.audio = el;
    }
    return this.audio;
  }

  private ensureAnalyser(el: HTMLAudioElement) {
    if (this.analyser || typeof window === 'undefined') return;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      this.audioCtx = ctx;
      this.sourceNode = source;
      this.analyser = analyser;
      this.sampleBuf = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      // Safe fallback to cadence lip-sync if analyser cannot attach.
    }
  }

  private startEnvelopeMeter(token: number) {
    cancelAnimationFrame(this.meterRaf);
    const analyser = this.analyser;
    const buf = this.sampleBuf;
    if (!analyser || !buf) {
      this.lipSync.scheduleSentence(this.currentText, 1);
      return;
    }

    const tick = () => {
      if (token !== this.activeToken || this.paused) return;
      analyser.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i += 1) {
        const v = (buf[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / buf.length);
      const open = Math.min(0.92, Math.max(0, (rms - 0.018) * 6.5));
      emitAvatarLipShape({
        open,
        width: 0.94 + open * 0.12,
        round: open > 0.45 ? 0.35 : 0.08,
      });
      this.meterRaf = requestAnimationFrame(tick);
    };
    this.meterRaf = requestAnimationFrame(tick);
  }

  private stopEnvelopeMeter() {
    cancelAnimationFrame(this.meterRaf);
    this.meterRaf = 0;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audio) {
      this.audio.volume = this.muted ? 0 : this.volume;
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.audio) {
      this.audio.muted = muted;
      this.audio.volume = muted ? 0 : this.volume;
    }
  }

  /**
   * Plays one or more recorded human audio clips sequentially with natural gaps.
   * If no matching recording exists yet (or audio is muted), keeps synchronized text
   * transcripts active with gentle reading cadence — NEVER using robotic browser TTS.
   */
  public play(clipIds: string[], displayText: string, options: PlayOptions) {
    this.cancel();
    const token = ++this.activeToken;
    this.currentText = displayText;
    this.currentOptions = options;
    this.volume = Math.max(0, Math.min(1, options.volume));
    this.muted = options.muted;
    this.paused = false;

    const resolved = clipIds
      .map(id => resolveClipUrl(id))
      .filter((url): url is string => Boolean(url));

    // Caption-only mode when user muted audio OR real recording has not been provided yet.
    if (!this.supported || options.muted || resolved.length === 0) {
      if (resolved.length === 0 && !options.muted) {
        options.onMissing?.();
      }
      options.onStart?.('caption-only');
      emitAvatarSpeaking(true);
      this.lipSync.scheduleSentence(displayText, 0.98);
      const readMs = Math.max(2200, Math.min(9500, displayText.length * 46));
      this.captionTimer = window.setTimeout(() => {
        if (token !== this.activeToken) return;
        this.lipSync.stop();
        emitAvatarSpeaking(false);
        options.onEnd?.();
      }, readMs);
      return;
    }

    this.queue = resolved;
    this.queueIndex = 0;
    this.playNextInQueue(token);
  }

  private playNextInQueue(token: number) {
    if (token !== this.activeToken) return;
    const opts = this.currentOptions;
    const el = this.ensureAudio();
    if (!el || !opts) return;

    const url = this.queue[this.queueIndex];
    if (!url) {
      this.stopEnvelopeMeter();
      this.lipSync.stop();
      emitAvatarSpeaking(false);
      opts.onEnd?.();
      return;
    }

    el.src = url;
    el.muted = this.muted;
    el.volume = this.muted ? 0 : this.volume;

    el.onended = () => {
      if (token !== this.activeToken) return;
      this.stopEnvelopeMeter();
      this.queueIndex += 1;
      if (this.queueIndex < this.queue.length) {
        emitAvatarLipShape({ open: 0, width: 1, round: 0 });
        const gap = Math.max(80, opts.gapMs ?? 190);
        this.gapTimer = window.setTimeout(() => this.playNextInQueue(token), gap);
      } else {
        this.lipSync.stop();
        emitAvatarSpeaking(false);
        opts.onEnd?.();
      }
    };

    el.onerror = () => {
      if (token !== this.activeToken) return;
      this.stopEnvelopeMeter();
      this.lipSync.stop();
      emitAvatarSpeaking(false);
      opts.onError?.();
    };

    this.ensureAnalyser(el);
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          if (token !== this.activeToken) return;
          emitAvatarSpeaking(true);
          if (this.queueIndex === 0) opts.onStart?.('audio');
          this.startEnvelopeMeter(token);
        })
        .catch(err => {
          if (token !== this.activeToken) return;
          this.stopEnvelopeMeter();
          emitAvatarSpeaking(false);
          const name = err && typeof err === 'object' && 'name' in err ? String(err.name) : '';
          if (name === 'NotAllowedError') {
            opts.onBlocked?.();
          } else {
            opts.onError?.();
          }
        });
    } else {
      emitAvatarSpeaking(true);
      if (this.queueIndex === 0) opts.onStart?.('audio');
      this.startEnvelopeMeter(token);
    }
  }

  public pause() {
    this.paused = true;
    window.clearTimeout(this.captionTimer);
    window.clearTimeout(this.gapTimer);
    this.stopEnvelopeMeter();
    this.lipSync.stop();
    emitAvatarSpeaking(false);
    if (this.audio && !this.audio.paused) {
      try {
        this.audio.pause();
      } catch {
        // Ignore browser pause restrictions.
      }
    }
  }

  public resume() {
    if (!this.paused) return;
    this.paused = false;
    const token = this.activeToken;
    if (this.audio && this.audio.src && this.queue.length > 0) {
      if (this.audioCtx?.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      this.audio
        .play()
        .then(() => {
          if (token !== this.activeToken) return;
          emitAvatarSpeaking(true);
          this.startEnvelopeMeter(token);
        })
        .catch(() => {
          this.currentOptions?.onBlocked?.();
        });
    }
  }

  public cancel() {
    this.activeToken += 1;
    this.paused = false;
    this.queue = [];
    this.queueIndex = 0;
    window.clearTimeout(this.captionTimer);
    window.clearTimeout(this.gapTimer);
    this.stopEnvelopeMeter();
    this.lipSync.stop();
    emitAvatarSpeaking(false);
    if (this.audio) {
      this.audio.onended = null;
      this.audio.onerror = null;
      try {
        this.audio.pause();
        this.audio.currentTime = 0;
      } catch {
        // Ignore reset restrictions.
      }
    }
  }

  public dispose() {
    this.cancel();
    if (this.sourceNode) {
      try {
        this.sourceNode.disconnect();
      } catch {
        // Ignore disconnect errors.
      }
      this.sourceNode = null;
    }
    this.analyser = null;
    this.audioCtx = null;
  }
}

