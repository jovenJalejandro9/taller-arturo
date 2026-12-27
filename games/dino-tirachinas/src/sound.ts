import { SeededRng, type AssetManifest } from '@arturo/game-core';
import type { Cue } from './game';

// The foley and backup chords share one compressor so a cascade of falling
// blocks cannot drown out the celebration or the next launch.
export class Sound {
  private ctx?: AudioContext;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private track?: AudioBufferSourceNode;
  private key = '';
  private nextBeat = 0;
  private bar = 0;
  private last = new Map<Cue, number>();
  private cache = new Map<string, AudioBuffer | null>();
  muted = false;

  constructor(private manifest: AssetManifest) {}

  get source() { return this.track ? this.key : 'synth'; }

  unlock() {
    if (!window.AudioContext) return;
    if (!this.ctx) {
      const c = this.ctx = new AudioContext();
      this.master = c.createGain();
      const limiter = c.createDynamicsCompressor();
      this.master.connect(limiter).connect(c.destination);
      this.noise = c.createBuffer(1, Math.ceil(c.sampleRate * .5), c.sampleRate);
      const rng = new SeededRng(723);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = rng.range(-1, 1);
      this.volume();
      document.addEventListener('visibilitychange', () => this.volume());
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  volume() {
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted || document.hidden ? 0 : .63, this.ctx.currentTime, .02);
  }

  private async music(key: string) {
    const c = this.ctx!;
    this.key = key;
    this.track?.stop();
    this.track = undefined;
    this.nextBeat = this.bar = 0;
    const entry = this.manifest.assets.find(a => a.kind === 'audio' && a.id === key);
    if (!entry) return;
    if (!this.cache.has(key)) {
      try {
        const response = await fetch(entry.path);
        if (!response.ok) throw new Error('audio');
        this.cache.set(key, await c.decodeAudioData(await response.arrayBuffer()));
      } catch {
        this.cache.set(key, null);
      }
    }
    const buffer = this.cache.get(key);
    if (!buffer || key !== this.key || this.track) return;
    const source = this.track = c.createBufferSource();
    source.buffer = buffer;
    source.loop = key !== 'bgm_win';
    const bed = c.createGain();
    bed.gain.value = .35;
    source.connect(bed).connect(this.master);
    source.start();
  }

  update(world: number, won: boolean) {
    if (!this.ctx) return;
    const key = won ? 'bgm_win' : 'bgm_world' + world;
    if (key !== this.key) void this.music(key);
    if (this.track || won || this.muted || this.ctx.currentTime < this.nextBeat) return;
    const root = [196, 220, 174.61][world];
    const chords = [[0, 7, 16, 21], [-5, 2, 11, 16], [-3, 4, 12, 19], [-7, 0, 9, 14]];
    const tick = this.bar++ % 16;
    const chord = chords[Math.floor(tick / 4)];
    const hz = (note: number) => root * 2 ** (note / 12);
    if (tick % 4 === 0)
      for (const n of chord.slice(0, 3)) this.tone(hz(n), 1.65, .041);
    this.tone(hz(chord[[2, 1, 3, 2][tick % 4]] + 12), .56, .023);
    this.nextBeat = this.ctx.currentTime + [.48, .57, .41][world];
  }

  private tone(hz: number, length: number, level: number, end = hz, delay = 0, type: OscillatorType | 'noise' = 'sine') {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + .009);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    gain.connect(this.master);
    if (type === 'noise') {
      const source = c.createBufferSource();
      source.buffer = this.noise;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(hz, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + length);
      source.connect(filter).connect(gain);
      source.start(t);
      source.stop(t + length);
    } else {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(hz, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + length);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + length);
    }
  }

  effect(cue: Cue, strength: number) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - (this.last.get(cue) ?? -1) < .045) return;
    this.last.set(cue, now);
    const v = Math.min(1, Math.abs(strength) / 17);
    const level = .08 + .26 * v;
    switch (cue) {
      case 'stretch':
        this.tone(140 + 260 * strength, .11, .13, 90 + 250 * strength, 0, 'triangle');
        this.tone(870, .07, .16, 270, 0, 'noise');
        break;
      case 'launch':
        this.tone(480, .26, .29, 68, 0, 'triangle');
        this.tone(1900, .47, .39, 290, .04, 'noise');
        break;
      case 'wood':
        this.tone(400, .17, level, 95, 0, 'triangle');
        for (const d of [0, .027, .09]) this.tone(3100, .09, level, 620, d, 'noise');
        break;
      case 'ice':
        for (const ratio of [1, 1.52, 2.12]) this.tone((970 + v * 240) * ratio, .5, level * .26, 890 * ratio, ratio * .03);
        break;
      case 'tnt': case 'rex': case 'stone': case 'estego': case 'trini':
        this.tone(160, .42, level + .14, 43);
        this.tone(1250, .34, level + .2, 90, 0, 'noise');
        break;
      case 'pop': case 'raptor': case 'jump': case 'balloon': case 'huevo': case 'rubber':
        this.tone(358, .21, .24, cue === 'jump' ? 630 : 1240);
        this.tone(840, .23, .1, 1430, .067);
        break;
      case 'extra': case 'win':
        [392, 493.88, 587.33, 880, 783.99].forEach((hz, i) => {
          this.tone(hz, .62, .18, hz, i * .12, 'triangle');
          this.tone(hz / 2, .75, .12, hz / 2, i * .12);
        });
    }
  }
}
