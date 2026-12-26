import type { AssetManifest } from '@arturo/game-core';
import type { Cue } from './game';

// C major and F Lydian share the same seven notes. All the upper notes
// resolve within that collection, even across a change of landscape.
const worlds = [
  { root: 130.81, beat: 0.39, alias: 'cueva' },
  { root: 174.61, beat: 0.31, alias: 'cascada' },
  { root: 130.81, beat: 0.44, alias: 'lago' },
  { root: 174.61, beat: 0.48, alias: 'bosque' },
  { root: 130.81, beat: 0.33, alias: 'crater' },
];
const major = [[0, 7, 12, 16, 21], [-3, 4, 12, 16, 19], [-7, 0, 9, 16, 19], [-5, 2, 11, 14, 19]];
const lydian = [[0, 7, 12, 16, 21], [2, 9, 14, 18, 21], [-5, 2, 11, 14, 19], [0, 7, 11, 16, 18]];
const pitch = (root: number, interval: number) => root * 2 ** (interval / 12);
const pentatonic = [0, 2, 4, 7, 9];

type Layer = { key: string; gain: GainNode; track?: AudioBufferSourceNode };

export class Sound {
  private ctx?: AudioContext;
  private master!: GainNode;
  private bed!: GainNode;
  private layer?: Layer;
  private buffers = new Map<string, AudioBuffer | null>();
  private paths = new Map<string, string>();
  private hidden = false;
  private beat = 0;
  private next = 0;
  private nextHit = 0;
  private world = 0;
  private duck = 1;
  muted = false;

  constructor(manifest: AssetManifest) {
    for (const asset of manifest.assets)
      if (asset.kind === 'audio' && asset.id.startsWith('bgm_')) this.paths.set(asset.id, asset.path);
  }

  get source() {
    return this.layer?.track ? this.layer.key : 'synth';
  }

  get musicLevel() {
    return this.duck;
  }

  unlock() {
    if (!this.ctx) {
      if (!window.AudioContext) return;
      const ctx = this.ctx = new AudioContext();
      this.master = ctx.createGain();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -15;
      limiter.ratio.value = 5;
      this.master.connect(limiter).connect(ctx.destination);
      this.bed = ctx.createGain();
      this.bed.connect(this.master);
      this.volume();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  private volume() {
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted || this.hidden ? 0 : 0.82, this.ctx.currentTime, 0.012);
  }

  background(hidden: boolean) {
    this.hidden = hidden;
    this.volume();
  }

  toggle() {
    this.muted = !this.muted;
    this.volume();
    if (!this.muted) this.effect('green', 4);
  }

  private async load(key: string) {
    this.buffers.set(key, null);
    try {
      const response = await fetch(this.paths.get(key)!);
      if (response.ok) this.buffers.set(key, await this.ctx!.decodeAudioData(await response.arrayBuffer()));
    } catch {
      // A missing or undecodable optional track leaves the live ensemble playing.
    }
  }

  private crossfade(key: string, buffer?: AudioBuffer) {
    if (this.layer?.key === key) return;
    const ctx = this.ctx!, now = ctx.currentTime;
    if (this.layer) {
      const { gain, track } = this.layer;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.7);
      track?.stop(now + 0.72);
    }
    const gain = ctx.createGain();
    gain.connect(this.bed);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(buffer ? 0.38 : 1, now + 0.65);
    this.layer = { key, gain };
    if (buffer) {
      const track = this.layer.track = ctx.createBufferSource();
      track.buffer = buffer;
      track.loop = true;
      track.connect(gain);
      track.start();
    }
    this.next = now;
    this.beat = 0;
  }

  // Partial envelopes give the wood a short attack, while the harp and pads
  // have a softer upper register. Filter and stereo position are per note.
  private note(hz: number, start: number, length: number, level: number, pan: number,
    out = this.master, pad = false, bend = 1) {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(pad ? 1100 : 3400, start);
    filter.frequency.exponentialRampToValueAtTime(pad ? 640 : 1250, start + length);
    stereo.pan.value = pan;
    filter.connect(stereo).connect(out);
    const partials = pad ? [[1, 1, 1], [1.003, 0.38, 1], [2, 0.13, 1]]
      : [[1, 1, 1], [2, 0.35, 0.68], [4.01, 0.25, 0.22], [3, 0.1, 0.55]];
    for (const [multiple, amplitude, decay] of partials) {
      const osc = ctx.createOscillator(), envelope = ctx.createGain();
      const end = start + length * decay;
      osc.frequency.setValueAtTime(hz * multiple, start);
      if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(hz * multiple * bend, end);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(level * amplitude, start + (pad ? 0.36 : 0.008));
      if (pad) envelope.gain.linearRampToValueAtTime(level * amplitude * 0.68, end - 0.68);
      envelope.gain.exponentialRampToValueAtTime(0.00005, end);
      osc.connect(envelope).connect(filter);
      osc.start(start);
      osc.stop(end + 0.01);
    }
  }

  music(world: number, paused: boolean, drama: boolean, fever: boolean) {
    this.world = world;
    if (!this.ctx || this.hidden || this.muted) return;
    const now = this.ctx.currentTime;
    const duck = paused ? 0 : drama ? 0.22 : 1;
    if (duck !== this.duck) {
      this.duck = duck;
      this.bed.gain.setTargetAtTime(duck, now, drama ? 0.044 : 0.12);
    }
    if (paused) return;
    const { root, beat, alias } = worlds[world];
    const key = fever ? 'bgm_fever' : this.paths.has('bgm_world' + world) ? 'bgm_world' + world : 'bgm_' + alias;
    for (const id of [key, 'bgm_fever']) {
      if (this.paths.has(id) && !this.buffers.has(id)) void this.load(id);
    }
    const buffer = this.buffers.get(key);
    if (buffer) return this.crossfade(key, buffer);
    this.crossfade('synth-' + world + (fever ? '-fever' : ''));
    if (this.next > now + 0.09) return;
    const i = this.beat++, start = Math.max(now, this.next);
    const chord = (world % 2 ? lydian : major)[fever ? 0 : Math.floor(i / 8) % 4];
    const duration = fever ? 0.22 : beat;
    const out = this.layer!.gain;
    if (i % 8 === 0) chord.forEach((v, j) =>
      this.note(pitch(root, v), start + j * 0.034, duration * 8 + 0.75, j ? 0.021 : 0.039, (j - 2) * 0.24, out, true));
    const degree = [1, -1, 3, 2, -1, 4, 3, -1][i % 8];
    if (degree >= 0) this.note(pitch(root, chord[degree] + 12), start, 1.16, 0.044, i % 2 ? -0.3 : 0.3, out);
    this.next = start + duration;
  }

  effect(cue: Cue, combo: number, world = this.world) {
    if (!this.ctx || this.muted || this.hidden) return;
    const now = this.ctx.currentTime, { root } = worlds[world];
    const chime = (interval: number, delay: number, level: number, pan = 0) =>
      this.note(pitch(root, interval), now + delay, 0.83, level, pan);
    if (cue === 'fever') {
      // Original call and response in parallel thirds and sixths.
      [[12, 16], [19, 24], [16, 21], [19, 26], [24, 28], [21, 28], [19, 24]].forEach(([low, high], i) => {
        chime(low, i * 0.155, 0.084, -0.27);
        chime(high, i * 0.155 + 0.025, 0.078, 0.27);
      });
    } else if (cue === 'win' || cue === 'phase' || cue === 'catch' || cue === 'bonus' || cue === 'refill') {
      [12, 16, 19, 24].forEach((v, i) => chime(v, i * 0.082, 0.086));
    } else if (cue === 'pulse') {
      this.note(root * 0.5, now, 0.24, 0.12, 0);
      this.note(root * 0.5, now + 0.12, 0.14, 0.075, 0);
    } else if (cue === 'fire' || cue === 'rim' || cue === 'wall' || cue === 'quake' || cue === 'return') {
      const bounce = cue === 'rim';
      this.note(root * (bounce ? 1.5 : 1), now, bounce ? 0.32 : 0.19, 0.08, 0, this.master, false, bounce ? 2 : 0.5);
      if (cue === 'fire') this.nextHit = now;
    } else {
      const pop = cue === 'pop';
      const n = Math.min(16, Math.max(0, combo - 1));
      const interval = pentatonic[n % 5] + (pop ? 24 : Math.floor(n / 5) * 12);
      const start = Math.max(now, this.nextHit);
      if (start - now > 0.45) return;
      this.nextHit = start + (pop ? 0.055 : 0.037);
      this.note(pitch(root, interval), start, pop ? 0.34 : 0.68, pop ? 0.052 : 0.114, n % 2 ? 0.21 : -0.21);
      if (!pop) chime(interval + 12, start - now + 0.024, 0.023);
    }
  }
}
