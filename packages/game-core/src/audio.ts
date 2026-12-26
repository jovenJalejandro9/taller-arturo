import { Howl, Howler } from 'howler';
import { loadAssetManifest, type AssetManifest } from './assets.ts';

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export class GameAudio {
  private ctx: AudioContext | null = null;
  private voices = new Map<string, Howl>();
  private muted = false;
  private lastVoiceAt = 0;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    Howler.mute(muted);
  }

  toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  unlock(): void {
    try {
      if (!this.ctx && typeof AudioContext !== 'undefined') {
        this.ctx = new AudioContext();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore in headless/test environments without audio device
    }
  }

  async loadFromManifest(url = './assets/asset-manifest.json'): Promise<AssetManifest | null> {
    try {
      const manifest = await loadAssetManifest(url);
      for (const entry of manifest.assets) {
        if (entry.kind === 'audio') {
          this.voices.set(
            entry.id,
            new Howl({
              src: [entry.path],
              preload: true,
              volume: entry.id.startsWith('vo_') ? 0.95 : 0.65,
            }),
          );
        }
      }
      return manifest;
    } catch {
      return null;
    }
  }

  playVoice(id: string, cooldownMs = 1400): void {
    if (this.muted) return;
    const now = Date.now();
    if (now - this.lastVoiceAt < cooldownMs) return;
    const howl = this.voices.get(id);
    if (!howl) return;
    this.lastVoiceAt = now;
    howl.stop();
    howl.play();
  }

  playTone(freq: number, duration = 0.14, type: OscillatorType = 'triangle', gainPeak = 0.18): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors in headless mode
    }
  }

  playPop(step = 0): void {
    const freq = PENTATONIC_HZ[Math.abs(step) % PENTATONIC_HZ.length];
    this.playTone(freq, 0.12, 'sine', 0.18);
  }

  playBoing(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // Ignore
    }
  }

  playFanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((hz, idx) => {
      window.setTimeout(() => this.playTone(hz, 0.22, 'triangle', 0.2), idx * 95);
    });
  }
}
