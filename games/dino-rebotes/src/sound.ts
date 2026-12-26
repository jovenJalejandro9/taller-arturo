import { Howl, Howler } from 'howler';
import { SeededRng, type AssetManifest } from '@arturo/game-core';
import type { AssetId } from './assets.generated';
import type { Cue } from './game';

export type Voice = Extract<AssetId, `vo_${string}`>;
const scores = [
  {
    bass: 147,
    beat: 0.34,
    scale: [0, 2, 4, 7, 9],
    rhythm: 'x..x.x..x.x..x..',
    chords: [0, 3, 4, 1],
    wave: 'sine',
  },
  {
    bass: 165,
    beat: 0.23,
    scale: [0, 2, 4, 7, 9],
    rhythm: 'x.xx..x.x..xx.x.',
    chords: [0, 1, 3, 0],
    wave: 'triangle',
  },
  {
    bass: 131,
    beat: 0.39,
    scale: [0, 2, 5, 7, 9],
    rhythm: 'x..x..x.x..x..x.',
    chords: [0, 2, 1, 3],
    wave: 'sine',
  },
  {
    bass: 123,
    beat: 0.44,
    scale: [0, 3, 5, 7, 10],
    rhythm: 'x...x.x...x..x..',
    chords: [0, 4, 2, 3],
    wave: 'sine',
  },
  {
    bass: 174,
    beat: 0.26,
    scale: [0, 3, 5, 7, 10],
    rhythm: 'x.x.xx..x.xx.x.x',
    chords: [0, 3, 2, 4],
    wave: 'triangle',
  },
] as const;

export class Sound {
  private voices = new Map<string, Howl>();
  private queue: Voice[] = [];
  private speaking?: Howl;
  private voiceId?: number;
  private hidden = false;
  private unlocked = false;
  private rng: SeededRng;
  private beat = 0;
  private next = 0;
  private lastHit = -1;
  private lastFanfare = -1;
  private lastPop = -1;
  private world = -1;
  muted = false;
  loaded = 0;

  constructor(manifest: AssetManifest, seed: number) {
    // Howler doesn't see the procedural accompaniment when it checks for inactivity.
    Howler.autoSuspend = false;
    this.rng = new SeededRng(seed);
    for (const asset of manifest.assets) {
      if (asset.kind !== 'audio') continue;
      const done = (id: number) => {
        // A delayed end from an interrupted clip must not release a newer play of that clip.
        if (this.speaking === voice && id === this.voiceId) {
          this.speaking = undefined;
          this.voiceId = undefined;
          this.speak();
        }
      };
      const voice = new Howl({
        src: [asset.path],
        volume: 0.94,
        onend: done,
        onplayerror: done,
        onload: () => {
          this.loaded++;
          this.speak();
        },
        onloaderror: () => {
          this.voices.delete(asset.id);
          this.speak();
        },
      });
      this.voices.set(asset.id, voice);
    }
  }

  unlock() {
    this.unlocked = true;
    if (Howler.ctx?.state === 'suspended') void Howler.ctx.resume();
    this.speak();
  }

  private speak() {
    if (this.speaking || !this.unlocked || this.muted || this.hidden) return;
    while (this.queue.length) {
      const current = this.voices.get(this.queue[0]);
      if (current && current.state() === 'loading') return;
      this.queue.shift();
      if (!current) continue;
      const id = current.play();
      if (id == null) continue;
      this.speaking = current;
      this.voiceId = id;
      break;
    }
  }

  // Navigating cancels stale instructions. In play, cheers only fill silent gaps.
  narrate(...list: Voice[]) {
    this.queue = [];
    this.speaking?.stop(this.voiceId);
    this.speaking = undefined;
    this.voiceId = undefined;
    this.say(...list);
  }

  say(...list: Voice[]) {
    if (this.muted || this.hidden) return;
    for (const id of list) if (!this.queue.includes(id) && this.queue.length < 4) this.queue.push(id);
    this.speak();
  }

  cheer(id: Voice) {
    if (!this.speaking && !this.queue.length) this.say(id);
  }

  background(hidden: boolean) {
    this.hidden = hidden;
    if (hidden) this.narrate();
    Howler.mute(this.muted || hidden);
  }

  toggle() {
    this.muted = !this.muted;
    this.narrate();
    Howler.mute(this.muted || this.hidden);
    if (!this.muted) this.effect('green', 4);
  }

  private tone(hz: number, duration: number, gain: number, wave: OscillatorType, delay = 0, sweep = 1) {
    const ctx = Howler.ctx;
    if (!ctx || !this.unlocked || this.muted || this.hidden || ctx.state !== 'running') return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator(),
      envelope = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(hz * sweep, start + duration);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain * (this.speaking ? 0.44 : 1), start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(envelope);
    envelope.connect(Howler.masterGain);
    osc.onended = () => {
      osc.disconnect();
      envelope.disconnect();
    };
    osc.start(start);
    osc.stop(start + duration + 0.01);
  }

  music(world: number, paused: boolean) {
    if (!Howler.ctx || !this.unlocked || this.muted || this.hidden || paused) return;
    if (this.world !== world) {
      this.world = world;
      this.beat = this.next = 0;
    }
    const now = Howler.ctx.currentTime;
    if (this.next > now + 0.04) return;
    const { beat, scale, bass, rhythm, chords, wave } = scores[world];
    const i = this.beat++,
      root = chords[(i >> 3) % 4];
    const pitch = (n: number) => bass * 2 ** (Math.floor(n / 5) + scale[n % 5] / 12);
    const delay = Math.max(0, this.next - now);
    if (i % 4 === 0) this.tone(pitch(root), beat * 4, 0.051, 'sine', delay);
    if (rhythm[i % 16] === 'x') {
      const note = pitch(root + 5 + this.rng.pick([0, 2, 3, 5]));
      this.tone(note, beat * 2.7, 0.044, wave, delay, world === 2 ? 1.16 : 1);
      if (world === 0 || world === 3) this.tone(note * 2, beat * 1.6, 0.019, 'sine', delay + beat * 0.55);
    }
    if ((world === 1 || world === 4) && i % 4 === 2) this.tone(212, 0.09, 0.055, 'sine', delay, 0.45);
    this.next = now + delay + beat;
  }

  effect(cue: Cue, combo: number) {
    if (!Howler.ctx || !this.unlocked || this.muted || this.hidden) return;
    const now = Howler.ctx.currentTime;
    if (cue === 'win' || cue === 'phase') {
      if (now - this.lastFanfare < 0.65) return;
      this.lastFanfare = now;
      const notes = cue === 'win' ? [392, 494, 587, 784, 988, 1175, 1568] : [392, 587, 784];
      notes.forEach((f, i) => this.tone(f, 0.44, 0.115, 'triangle', i * 0.102));
    } else if (cue === 'fire' || cue === 'catch' || cue === 'refill') {
      if (now - this.lastPop < 0.055) return;
      this.lastPop = now;
      this.tone(cue === 'fire' ? 152 : 310, 0.24, 0.12, 'sine', 0, 2.4);
    } else if (now - this.lastHit > 0.045) {
      this.lastHit = now;
      const n = Math.min(12, Math.max(0, combo - 1));
      const f = 294 * 2 ** (Math.floor(n / 5) + [0, 2, 4, 7, 9][n % 5] / 12);
      this.tone(
        cue === 'wall' ? 196 : f,
        0.2,
        0.125,
        'sine',
        0,
        cue === 'bubble' || cue === 'spring' ? 1.8 : cue === 'portal' ? 0.4 : 1,
      );
      if (['light', 'green', 'baby', 'star', 'ice', 'note'].includes(cue))
        this.tone(f * 1.5, 0.34, 0.08, 'sine', 0.065);
    }
  }
}
