import { GameAudio, loadAssetManifest, SeededRng } from '@arturo/game-core';
import { Howl, Howler } from 'howler';
import type { AssetId } from './assets.generated';
import type { Mission } from './content';

const tunes = [
  { root: 293.66, beat: 0.31, scale: [0, 2, 4, 7, 9, 12, 16], line: [0, 3, 1, 4], pattern: '10110100', bell: 0.17 },
  { root: 220, beat: 0.244, scale: [0, 3, 5, 7, 10, 12, 15], line: [0, 2, 3, 2], pattern: '11010011', bell: 0.42 },
  { root: 261.63, beat: 0.28, scale: [0, 2, 4, 7, 9, 12, 14], line: [0, 4, 3, 1], pattern: '01011010', bell: 0.26 },
  { root: 329.63, beat: 0.408, scale: [0, 2, 5, 7, 9, 12, 17], line: [2, 0, 4, 3], pattern: '10010100', bell: 0.8 },
  { root: 196, beat: 0.26, scale: [0, 3, 5, 7, 9, 12, 15], line: [0, 3, 2, 1], pattern: '10101011', bell: 0.33 },
];

export class Sound {
  fx = new GameAudio();
  private voices = new Map<string, Howl>();
  private queue: AssetId[] = [];
  private speaking?: { voice: Howl; id: number };
  private biome = -1;
  private nextBeat = 0;
  private beat = 0;
  private rng = new SeededRng(1);
  private lastPop = -1;
  private bus?: GainNode;

  async load() {
    Howler.autoSuspend = false;
    const manifest = await loadAssetManifest();
    for (const entry of manifest.assets) if (entry.kind === 'audio') {
      const voice = new Howl({
        src: [entry.path], volume: 0.94, preload: true,
        onload: () => this.pump(),
        onend: id => this.finish(voice, id), onplayerror: id => this.finish(voice, id),
        onloaderror: () => {
          this.voices.delete(entry.id);
          this.pump();
        },
      });
      this.voices.set(entry.id, voice);
    }
  }

  get loaded() { return Array.from(this.voices.values()).filter(v => v.state() === 'loaded').length; }
  get playing() {
    let active = 0;
    for (const voice of this.voices.values()) if (voice.playing()) active++;
    return active;
  }
  unlock() {
    this.fx.unlock();
    if (Howler.ctx?.state === 'suspended') void Howler.ctx.resume().then(() => this.pump()).catch(() => {});
  }

  private finish(voice: Howl, id: number) {
    if (this.speaking?.voice !== voice || this.speaking.id !== id) return;
    this.speaking = undefined;
    this.pump();
  }

  private pump() {
    if (Howler.ctx && Howler.ctx.state !== 'running') return;
    while (!this.speaking && this.queue.length) {
      const voice = this.voices.get(this.queue[0]);
      // Only our queue may hold a pending play. A stale Howler load callback
      // must never start a voice after the player has changed screens.
      if (voice && voice.state() !== 'loaded') return;
      this.queue.shift();
      if (!voice) continue;
      const id = voice.play();
      if (id != null) this.speaking = { voice, id };
    }
  }

  say(...lines: AssetId[]) {
    if (this.fx.isMuted()) return;
    for (const line of lines) if (!this.queue.includes(line) && this.speaking?.voice !== this.voices.get(line)) this.queue.push(line);
    this.pump();
  }

  replace(...lines: AssetId[]) {
    this.queue = [];
    this.speaking?.voice.stop(this.speaking.id);
    this.speaking = undefined;
    this.say(...lines);
  }

  instruct(task: Mission) {
    if (task === 'egg') this.say('vo_mision_huevos');
    if (task === 'baby' || task === 'herd') this.say('vo_mision_bebes');
    if (task === 'boss') this.say('vo_ya_cabe');
  }

  mute(muted: boolean) {
    this.fx.setMuted(muted);
    if (muted) this.replace();
    if (this.bus) this.bus.gain.value = muted ? 0 : 1;
  }

  pop(n: number) {
    const now = performance.now();
    if (now - this.lastPop < 84) return;
    this.fx.playPop(n);
    this.lastPop = now;
  }

  music(id: number) {
    if (this.biome === id) return;
    this.biome = id;
    this.rng = new SeededRng(id + 51);
    this.beat = this.nextBeat = 0;
    this.bus?.disconnect();
    this.bus = undefined;
  }

  // Schedule against audio time, independent of RAF and the manual test clock.
  update() {
    if (!this.speaking && this.queue.length) this.pump();
    const c = Howler.ctx;
    if (!c || this.biome < 0 || c.state !== 'running' || this.fx.isMuted()) return;
    if (!this.bus) {
      this.bus = c.createGain();
      this.bus.connect(c.destination);
    }
    const tune = tunes[this.biome];
    const now = c.currentTime;
    this.nextBeat = Math.max(this.nextBeat, now);
    const note = (hz: number, duration: number, gain: number, type: OscillatorType = 'sine') => {
      const osc = c.createOscillator(), env = c.createGain(), t = this.nextBeat;
      osc.type = type;
      osc.frequency.value = hz;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gain * (this.speaking ? 0.34 : 1), t + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(env).connect(this.bus!);
      osc.start(t);
      osc.stop(t + duration + 0.03);
    };
    while (this.nextBeat < now + 0.12) {
      const step = this.beat % 8, chord = tune.line[Math.floor(this.beat / 8) % 4];
      const hz = (i: number) => tune.root * 2 ** (tune.scale[i] / 12);
      if (step % 4 === 0) note(hz(chord) * 0.5, tune.beat * 4, 0.072, 'triangle');
      if (tune.pattern[step] === '1') {
        const f = hz((this.rng.int(0, 4) + chord) % 7);
        note(f, tune.beat * 2.7, 0.069);
        note(f * 2.009, tune.beat * 1.8, tune.bell * 0.044);
      }
      if ((this.biome === 1 || this.biome === 4) && step % 3 === 0) note(105 + step * 3, 0.128, 0.073);
      this.beat++;
      this.nextBeat += tune.beat;
    }
  }
}
