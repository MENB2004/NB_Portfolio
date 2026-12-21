// Subtle Web Audio API sound design for Meet NB (zero external audio files).
// Provides soft welcome, confirmation, and transition tones plus an optional quiet ambient bed.

class NbAudioManager {
  private ctx: AudioContext | null = null;
  private ambientNodes: { oscA: OscillatorNode; oscB: OscillatorNode; gain: GainNode } | null = null;
  private sfxVolume = 0.25;
  private ambientEnabled = false;
  private ambientVolume = 0.08;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      try {
        this.ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
  }

  public setAmbient(enabled: boolean, volume: number) {
    this.ambientEnabled = enabled;
    this.ambientVolume = Math.max(0, Math.min(1, volume));
    if (!enabled) {
      this.stopAmbient();
      return;
    }
    this.startAmbient();
  }

  public duckAmbient(speaking: boolean) {
    if (!this.ambientNodes || !this.ctx) return;
    const target = this.ambientEnabled ? this.ambientVolume * (speaking ? 0.32 : 0.75) * 0.08 : 0.0001;
    this.ambientNodes.gain.gain.setTargetAtTime(Math.max(0.0001, target), this.ctx.currentTime, 0.25);
  }

  private startAmbient() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.ambientNodes) {
      this.duckAmbient(false);
      return;
    }
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(110, ctx.currentTime);
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(164.81, ctx.currentTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, this.ambientVolume * 0.06), ctx.currentTime + 1.2);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    oscA.start();
    oscB.start();
    this.ambientNodes = { oscA, oscB, gain };
  }

  private stopAmbient() {
    if (!this.ambientNodes || !this.ctx) return;
    const { oscA, oscB, gain } = this.ambientNodes;
    this.ambientNodes = null;
    try {
      const now = this.ctx.currentTime;
      gain.gain.setTargetAtTime(0.0001, now, 0.15);
      oscA.stop(now + 0.35);
      oscB.stop(now + 0.35);
    } catch {
      // Ignore stop errors if already ended.
    }
  }

  private chime(freq: number, dur: number, delay = 0, gainScale = 1, endFreq?: number) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), now + dur);
    }
    const peak = 0.06 * this.sfxVolume * gainScale;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  public playWelcome() {
    this.chime(392.0, 0.24, 0, 0.7);
    this.chime(523.25, 0.28, 0.11, 0.75);
    this.chime(659.25, 0.38, 0.22, 0.65);
  }

  public playConfirm() {
    this.chime(523.25, 0.14, 0, 0.6, 659.25);
  }

  public playTransition() {
    this.chime(329.63, 0.18, 0, 0.35, 392.0);
  }

  /** Subtle playful elastic stretch tone when a visitor pulls Nived's face. */
  public playStretch(hard = false) {
    if (this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hard ? 260 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(hard ? 430 : 320, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(hard ? 190 : 175, now + 0.24);
    const peak = 0.055 * this.sfxVolume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public dispose() {
    this.stopAmbient();
  }
}

export const audioManager = new NbAudioManager();
