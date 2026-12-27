import { GameAudio, SeededRng, type AssetManifest } from '@arturo/game-core';
import { Howl } from 'howler';
import type { Event } from './battle';

// Original music-box accompaniment. Each island has its own pulse, tuning and accents.
const songs = [
  { bpm: 105, root: 262, rhythm: 'x..xx.x.' }, { bpm: 91, root: 294, rhythm: 'xx..x..x' },
  { bpm: 119, root: 220, rhythm: 'x.xx..x.' }, { bpm: 82, root: 330, rhythm: 'x..x..x.' },
  { bpm: 112, root: 247, rhythm: 'x.x.xx.x' },
];
const chords = [[0, 4, 7, 12], [-3, 0, 4, 9], [-7, -3, 0, 5], [-5, -1, 2, 7]];
const pitch = (root: number, step: number) => root * 2 ** (step / 12);

export class Sound {
  private audio = new GameAudio();
  private tracks = new Map<string, Howl>();
  private playing?: Howl;
  private ctx?: AudioContext;
  private master?: GainNode;
  private paper?: AudioBuffer;
  private beat = 0;
  private nextBeat = 0;
  private lastHit = -1;
  private lastCast = -1;
  private lastGem = -1;
  private gem = 0;
  private rng: SeededRng;
  private world = 0;
  private track = '';
  failed = 0;
  get backing() { return this.playing ? this.track : 'music-box'; }

  constructor(manifest: AssetManifest, muted: boolean, seed: number) {
    this.rng = new SeededRng(seed);
    this.mute(muted);
    for (const { id, kind, path } of manifest.assets) {
      if (kind !== 'audio' || !/^bgm_(world[0-4]|boss|win)$/.test(id)) continue;
      const fallback = () => {
        this.failed++;
        this.tracks.delete(id);
        if (this.track === id) this.clear();
      };
      this.tracks.set(id, new Howl({
        src: [path], loop: id !== 'bgm_win', preload: true, volume: .44,
        onloaderror: fallback, onplayerror: fallback,
      }));
    }
  }

  unlock() {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      const ctx = this.ctx = new AudioContext();
      this.paper = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .32), ctx.sampleRate);
      const samples = this.paper.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = this.rng.range(-1, 1);
      this.connect();
    }
    if (this.ctx?.state === 'suspended') void this.ctx.resume();
  }

  private connect() {
    if (!this.ctx) return;
    this.master?.disconnect();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.audio.isMuted() ? 0 : .72;
    this.master.connect(this.ctx.destination);
  }
  mute(value: boolean) {
    this.audio.setMuted(value);
    this.clear();
    if (!value) this.bell(660);
  }
  clear() {
    this.playing?.stop();
    this.playing = undefined;
    this.track = '';
    this.connect();
  }

  private envelope(node: AudioNode, at: number, duration: number, volume: number, attack: number) {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
    node.connect(gain).connect(this.master!);
  }
  private tone(hz: number, duration: number, volume: number, delay = 0, end = hz) {
    if (!this.ctx || this.audio.isMuted()) return;
    const at = this.ctx.currentTime + delay, osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration * .7);
    this.envelope(osc, at, duration, volume, .005);
    osc.start(at);
    osc.stop(at + duration);
  }
  private bell(hz: number, delay = 0, volume = .1) {
    this.tone(hz, .48, volume, delay);
    this.tone(hz * 2, .21, volume * .37, delay);
    this.tone(hz * 3.99, .083, volume * .12, delay);
  }
  private rustle(swish: boolean, pitch: number) {
    if (!this.ctx || !this.paper) return;
    const now = this.ctx.currentTime, src = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter();
    src.buffer = this.paper;
    src.playbackRate.value = pitch;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(swish ? 600 : 2700 * pitch, now);
    filter.frequency.exponentialRampToValueAtTime(swish ? 3500 : 680, now + (swish ? .19 : .05));
    src.connect(filter);
    this.envelope(filter, now, swish ? .29 : .064, swish ? .12 : .21, swish ? .087 : .002);
    src.start(now);
  }

  music(world: number, boss: boolean, win = false) {
    if (!this.ctx || this.audio.isMuted() || document.hidden) return;
    const id = win ? 'bgm_win' : boss ? 'bgm_boss' : 'bgm_world' + world;
    if (id !== this.track) {
      this.playing?.stop();
      this.playing = undefined;
      this.world = world;
      this.track = id;
      this.beat = this.nextBeat = 0;
    }
    const song = this.tracks.get(id);
    if (!this.playing && song?.state() === 'loaded') {
      this.playing = song;
      song.play();
    }
    const now = this.ctx.currentTime;
    if (this.playing || win || now < this.nextBeat) return;
    const { root, bpm, rhythm } = songs[world], b = this.beat++, chord = chords[(b >> 3) % 4];
    this.nextBeat = Math.max(now, this.nextBeat) + 30 / (bpm + (boss ? 19 : 0));
    if (!(b % 4)) {
      this.tone(pitch(root, chord[0]) / 2, .8, .075);
      this.tone(pitch(root, chord[1]), .8, .029);
    }
    if (rhythm[b % 8] === 'x') this.bell(pitch(root, chord[(b + world + (b >> 3)) % 4]), 0, .043);
    if (boss && b % 2 === 0) this.tone(178, .12, .09, 0, 78);
  }

  celebrate() {
    const { root } = songs[this.world];
    for (const [i, step] of [0, 7, 12, 16, 19, 24].entries()) this.bell(pitch(root, step), i * .093, .14);
    for (const n of [0, 4, 7]) this.tone(pitch(root, n), .93, .067, .28);
  }
  event(event: Event) {
    if (!this.ctx || this.audio.isMuted()) return;
    const now = this.ctx.currentTime;
    const root = songs[this.world].root;
    switch (event) {
      case 'heavy': case 'hit': {
        if (now - this.lastHit < .055) return;
        this.lastHit = now;
        const rate = this.rng.range(.92, 1.08);
        this.rustle(false, rate);
        this.tone(875 * rate, .047, .13, 0, 435 * rate);
        this.tone((event === 'heavy' ? 181 : 250) * rate, .17, .24, .009, 80 * rate);
        break;
      }
      case 'cast':
        if (now - this.lastCast > .15) this.rustle(true, this.rng.range(.92, 1.08));
        this.lastCast = now;
        break;
      case 'friend': case 'pick': case 'pop':
        if (now - this.lastGem < .045) return;
        this.gem = now - this.lastGem > 1.2 ? 0 : Math.min(this.gem + 1, 5);
        this.lastGem = now;
        this.bell(pitch(root, [4, 7, 9, 12, 16, 19][this.gem]));
        break;
      case 'boss': case 'chest': case 'combo': this.celebrate(); break;
      case 'hug': case 'super': case 'boost': this.bell(root * 2); this.bell(root * 3, .11); break;
      case 'warn': case 'hint': this.bell(root); this.bell(root * 1.5, .18); break;
    }
  }
}
