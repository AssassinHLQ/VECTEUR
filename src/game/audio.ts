// Procedural Web Audio soundscape (SFX + Ambient Music) for Corbusier, Renaissance, Gothic & Byzantine acoustics

import type { ArchitecturalTheme } from './types';

const PENTATONIC_HZ = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

// Subtle architectural harmonic palettes per era for the procedural ambient music loop
const AMBIENT_CHORDS: Record<ArchitecturalTheme, number[][]> = {
  corbusier: [
    [196.0, 293.66, 392.0],
    [220.0, 329.63, 440.0],
    [174.61, 261.63, 392.0],
    [196.0, 246.94, 392.0],
  ],
  renaissance: [
    [220.0, 277.18, 329.63],
    [196.0, 246.94, 293.66],
    [164.81, 246.94, 329.63],
    [146.83, 220.0, 293.66],
  ],
  gothic: [
    [146.83, 220.0, 261.63],
    [130.81, 196.0, 233.08],
    [116.54, 174.61, 220.0],
    [146.83, 174.61, 220.0],
  ],
  early_christian: [
    [174.61, 261.63, 349.23],
    [196.0, 293.66, 392.0],
    [164.81, 246.94, 329.63],
    [174.61, 220.0, 349.23],
  ],
  roman: [
    [196.0, 246.94, 293.66],
    [220.0, 277.18, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 293.66, 392.0],
  ],
  romanesque: [
    [130.81, 196.0, 261.63],
    [146.83, 220.0, 293.66],
    [116.54, 174.61, 233.08],
    [130.81, 196.0, 293.66],
  ],
  byzantine: [
    [146.83, 220.0, 293.66],
    [146.83, 233.08, 277.18],
    [146.83, 220.0, 329.63],
    [130.81, 196.0, 293.66],
  ],
  greek: [
    [220.0, 277.18, 369.99],
    [196.0, 246.94, 329.63],
    [246.94, 329.63, 440.0],
    [220.0, 293.66, 392.0],
  ],
  egyptian: [
    [146.83, 220.0, 277.18],
    [155.56, 220.0, 293.66],
    [146.83, 196.0, 277.18],
    [130.81, 196.0, 277.18],
  ],
  ancient_rome: [
    [164.81, 246.94, 329.63],
    [174.61, 261.63, 349.23],
    [196.0, 293.66, 392.0],
    [146.83, 220.0, 329.63],
  ],
};

export class ArchitecturalAudio {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private currentTheme: ArchitecturalTheme = 'corbusier';
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;
  private musicActive = false;

  public isSfxMuted(): boolean {
    return this.sfxMuted;
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  public isMuted(): boolean {
    return this.sfxMuted && this.musicMuted;
  }

  public setTheme(theme: ArchitecturalTheme): void {
    this.currentTheme = theme;
  }

  public toggleSfxMute(): boolean {
    this.sfxMuted = !this.sfxMuted;
    return this.sfxMuted;
  }

  public toggleMusicMute(): boolean {
    this.musicMuted = !this.musicMuted;
    if (this.musicMuted) {
      this.stopMusicLoop();
    } else if (this.musicActive) {
      this.startMusicLoop();
    }
    return this.musicMuted;
  }

  public toggleMute(): boolean {
    const next = !this.sfxMuted;
    this.sfxMuted = next;
    this.musicMuted = next;
    if (this.musicMuted) {
      this.stopMusicLoop();
    } else if (this.musicActive) {
      this.startMusicLoop();
    }
    return next;
  }

  public startMusic(): void {
    this.musicActive = true;
    if (!this.musicMuted) {
      this.startMusicLoop();
    }
  }

  public stopMusic(): void {
    this.musicActive = false;
    this.stopMusicLoop();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtor) return null;
      try {
        this.ctx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || this.musicMuted || typeof window === 'undefined') return;
    this.playAmbientChord();
    this.musicTimer = setInterval(() => {
      if (!this.musicMuted && this.musicActive) {
        this.playAmbientChord();
      }
    }, 4200);
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playAmbientChord(): void {
    if (this.musicMuted) return;
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === 'suspended') return;

    const palette = AMBIENT_CHORDS[this.currentTheme] ?? AMBIENT_CHORDS.corbusier;
    const chord = palette[this.musicStep % palette.length];
    this.musicStep += 1;

    const now = ctx.currentTime;
    for (let i = 0; i < chord.length; i++) {
      const freq = chord[i];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);

      const peak = i === 0 ? 0.028 : 0.014;
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(peak, now + i * 0.14 + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 4.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 4.2);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    endFreq?: number,
  ): void {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCollect(index: number): void {
    const base = PENTATONIC_HZ[index % PENTATONIC_HZ.length];
    const jitter = 0.98 + Math.random() * 0.04;
    this.playTone(base * jitter, 0.36, 'triangle', 0.13, 0);
    this.playTone(base * 1.5 * jitter, 0.45, 'sine', 0.07, 0.04);
  }

  public playPlateOn(): void {
    this.playTone(293.66, 0.24, 'sine', 0.08, 0);
    this.playTone(440.0, 0.28, 'triangle', 0.05, 0.02);
  }

  public playMechanismOpen(): void {
    this.playTone(196.0, 0.65, 'triangle', 0.12, 0);
    this.playTone(293.66, 0.55, 'sine', 0.09, 0.06);
    this.playTone(392.0, 0.6, 'sine', 0.08, 0.12);
    this.playTone(587.33, 0.72, 'triangle', 0.07, 0.18);
  }

  public playTailSever(): void {
    this.playTone(622.25, 0.11, 'triangle', 0.11, 0);
    this.playTone(220.0, 0.28, 'sine', 0.12, 0.03);
    this.playTone(329.63, 0.22, 'triangle', 0.07, 0.05);
  }

  public playTailRecall(): void {
    this.playTone(329.63, 0.2, 'sine', 0.08, 0);
    this.playTone(440.0, 0.22, 'triangle', 0.08, 0.045);
    this.playTone(659.25, 0.32, 'sine', 0.09, 0.09);
  }

  public playSwitchToggle(polarity: 0 | 1): void {
    const f1 = polarity === 1 ? 349.23 : 293.66;
    const f2 = polarity === 1 ? 523.25 : 440.0;
    this.playTone(f1, 0.18, 'triangle', 0.1, 0);
    this.playTone(f2, 0.26, 'sine', 0.09, 0.04);
  }

  public playPortalWarp(): void {
    this.playTone(392.0, 0.35, 'sine', 0.09, 0);
    this.playTone(587.33, 0.42, 'sine', 0.09, 0.05);
    this.playTone(783.99, 0.48, 'triangle', 0.07, 0.11);
  }

  public playVoidFall(): void {
    this.playTone(260.0, 0.52, 'triangle', 0.13, 0, 72.0);
    this.playTone(174.61, 0.56, 'sine', 0.11, 0.04, 58.0);
  }

  public playVoidRespawn(): void {
    this.playTone(293.66, 0.22, 'sine', 0.07, 0);
    this.playTone(440.0, 0.26, 'triangle', 0.06, 0.05);
  }

  public playLevelClear(): void {
    const chord = [261.63, 329.63, 392.0, 493.88, 587.33];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.9, idx % 2 === 0 ? 'triangle' : 'sine', 0.085, idx * 0.085);
    });
  }

  public playLevelRise(): void {
    this.playTone(220.0, 0.42, 'sine', 0.055, 0, 293.66);
    this.playTone(329.63, 0.46, 'triangle', 0.05, 0.06, 440.0);
    this.playTone(440.0, 0.52, 'sine', 0.045, 0.12, 587.33);
  }

  public playTimeSlow(active: boolean): void {
    if (active) {
      this.playTone(1320.0, 0.12, 'triangle', 0.08, 0, 520.0);
      this.playTone(880.0, 0.16, 'sine', 0.075, 0.02, 260.0);
      this.playTone(440.0, 0.48, 'triangle', 0.11, 0.05, 146.83);
      this.playTone(220.0, 0.55, 'sine', 0.09, 0.08, 110.0);
    } else {
      this.playTone(293.66, 0.24, 'sine', 0.075, 0, 440.0);
      this.playTone(440.0, 0.3, 'triangle', 0.07, 0.06, 587.33);
    }
  }

  public playUiClick(): void {
    this.playTone(523.25, 0.09, 'sine', 0.045, 0);
  }

  public dispose(): void {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
