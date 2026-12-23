import type { CollectibleKind } from './types';

class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureCtx();
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.tone(520, 620, 0.065, 'triangle', 0.08);
  }

  public playLaneHop() {
    this.tone(330, 520, 0.085, 'sine', 0.09);
  }

  public playJump() {
    this.tone(290, 640, 0.15, 'sine', 0.12);
    this.tone(440, 760, 0.1, 'triangle', 0.06, 0.03);
  }

  public playCollect(kind: CollectibleKind) {
    if (kind === 'clover') {
      this.tone(587.3, 784, 0.11, 'sine', 0.1);
      this.tone(880, 1046.5, 0.12, 'triangle', 0.05, 0.045);
    } else if (kind === 'star') {
      this.tone(659.2, 880, 0.09, 'sine', 0.1);
      this.tone(987.8, 1174.7, 0.12, 'sine', 0.1, 0.055);
      this.tone(1318.5, 1318.5, 0.14, 'triangle', 0.06, 0.1);
    } else if (kind === 'peach') {
      // peach yummy chime!
      this.tone(523.3, 659.2, 0.1, 'sine', 0.11);
      this.tone(659.2, 784, 0.1, 'sine', 0.11, 0.06);
      this.tone(784, 1046.5, 0.16, 'triangle', 0.1, 0.12);
    } else {
      // extra life heart healing sparkle chime!
      this.tone(523.3, 659.2, 0.12, 'sine', 0.12);
      this.tone(659.2, 784, 0.12, 'sine', 0.12, 0.07);
      this.tone(1046.5, 1318.5, 0.22, 'triangle', 0.1, 0.14);
    }
  }

  public playDoubleJump() {
    this.tone(420, 860, 0.16, 'sine', 0.12);
    this.tone(620, 1040, 0.13, 'triangle', 0.08, 0.03);
  }

  public playLifeSaved() {
    this.tone(360, 220, 0.12, 'triangle', 0.12);
    this.tone(440, 620, 0.14, 'sine', 0.1, 0.1);
  }

  public playPoke(variant = 0) {
    const patterns = [
      () => { this.tone(390, 590, 0.09, 'sine', 0.11); this.tone(590, 510, 0.08, 'sine', 0.07, 0.07); },
      () => { this.tone(480, 700, 0.11, 'triangle', 0.09); },
      () => { this.tone(320, 480, 0.07, 'sine', 0.1); this.tone(450, 680, 0.09, 'sine', 0.1, 0.07); },
      () => { this.tone(520, 420, 0.08, 'sine', 0.09); this.tone(420, 620, 0.11, 'sine', 0.1, 0.07); },
    ];
    patterns[variant % patterns.length]();
  }

  public playDodge() {
    this.tone(620, 880, 0.09, 'triangle', 0.055);
  }

  public playLevelUp() {
    this.tone(523.3, 523.3, 0.1, 'triangle', 0.09);
    this.tone(659.2, 659.2, 0.1, 'triangle', 0.09, 0.085);
    this.tone(784, 1046.5, 0.22, 'sine', 0.11, 0.17);
  }

  public playBonk() {
    this.tone(240, 110, 0.22, 'triangle', 0.14);
    this.tone(340, 180, 0.18, 'sine', 0.09, 0.05);
  }
}

export const sound = new SoundManager();
