import { GameAudio, SeededRng, type AssetManifest } from '@arturo/game-core';
import { Howl, Howler } from 'howler';
import { tunes } from './tunes';

export class Sound {
  private fx = new GameAudio();
  private tracks = new Map<number, Howl>();
  private biome = -1;
  private nextBeat = 0;
  private beat = 0;
  private rng = new SeededRng(1);
  private lastPop = -1;
  private bus?: GainNode;
  private grain?: AudioBuffer;
  private wheel?: { source: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode };
  get source() { return this.biome < 0 ? 'off' : this.tracks.get(this.biome)?.state() === 'loaded' ? 'track' : 'synth'; }

  load(manifest: AssetManifest) {
    Howler.autoSuspend = false;
    for (const entry of manifest.assets) {
      const match = /^bgm_(world([0-4])|win)$/.exec(entry.id);
      if (entry.kind !== 'audio' || !match) continue;
      const id = match[1] === 'win' ? 5 : Number(match[2]);
      const track = new Howl({
        src: [entry.path], volume: 0.48, loop: id !== 5,
        onload: () => { if (this.biome === id) this.startTrack(); },
        onloaderror: () => this.tracks.delete(id),
        onplayerror: () => this.tracks.delete(id),
      });
      this.tracks.set(id, track);
    }
  }

  unlock() {
    const c = Howler.ctx;
    if (c?.state === 'suspended') void c.resume().catch(() => {});
    if (!c || this.wheel) return;
    this.grain = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const data = this.grain.getChannelData(0), rng = new SeededRng(725);
    for (let i = 0; i < data.length; i++) data[i] = rng.range(-1, 1) * (0.7 + 0.3 * Math.sin(i * 0.002));
    const source = c.createBufferSource(), gain = c.createGain(), filter = c.createBiquadFilter();
    source.buffer = this.grain;
    source.loop = true;
    filter.type = 'lowpass';
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(Howler.masterGain);
    source.start();
    this.wheel = { source, gain, filter };
  }

  mute(muted: boolean) { this.fx.setMuted(muted); }

  private tone(hz: number, duration: number, peak: number, delay = 0, end = hz, type: OscillatorType = 'sine') {
    const c = Howler.ctx;
    if (this.fx.isMuted() || !c || !this.bus) return;
    const osc = c.createOscillator(), env = c.createGain(), t = c.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration * 0.62);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.009);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(env).connect(this.bus);
    osc.start(t);
    osc.stop(t + duration);
  }

  private rustle(duration: number, peak: number, cutoff: number) {
    const c = Howler.ctx;
    if (!c || !this.bus || !this.grain || this.fx.isMuted()) return;
    const src = c.createBufferSource(), band = c.createBiquadFilter(), env = c.createGain(), t = c.currentTime;
    src.buffer = this.grain;
    band.type = 'bandpass';
    band.frequency.setValueAtTime(cutoff, t);
    band.frequency.exponentialRampToValueAtTime(cutoff * 0.23, t + duration);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + duration * 0.18);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(band).connect(env).connect(this.bus);
    src.start();
    src.stop(t + duration);
  }

  pop(size: number, combo: number) {
    const now = performance.now();
    if (now - this.lastPop < 68) return;
    this.lastPop = now;
    const root = tunes[this.biome]?.root ?? 261.63;
    const pitch = root * 2 ** ([0, 2, 4, 7, 9, 12][combo % 6] / 12);
    if (size < 0.9) {
      this.tone(pitch * 2, 0.24, 0.115);
      this.tone(pitch * 5.96, 0.065, 0.025);
      this.rustle(0.053, 0.075, 1600);
    } else if (size < 2.35) {
      this.rustle(0.14, 0.19, 650);
      this.tone(173, 0.23, 0.18, 0, 87);
      this.tone(pitch * 1.5, 0.55, 0.08, 0.022);
    } else {
      this.tone(112, 0.71, 0.23, 0, 48, 'triangle');
      this.rustle(0.23, 0.22, 380);
      [1, 1.5, 2, 3].forEach((ratio, i) => this.tone(pitch * ratio, 0.52, 0.064, i * 0.049));
    }
  }

  bounce() {
    this.rustle(0.12, 0.15, 850);
    this.tone(125, 0.32, 0.155, 0, 354, 'triangle');
    this.tone(371, 0.19, 0.045, 0.014, 630);
  }
  land() {
    this.rustle(0.17, 0.12, 1250);
    this.tone(138, 0.16, 0.095, 0, 62);
  }
  turbo() { this.rustle(0.65, 0.24, 3900); }
  jump() { this.tone(375, 0.32, 0.09, 0, 835); }
  flourish(win = false) {
    const root = tunes[this.biome]?.root ?? 261.63;
    (win ? [1, 1.5, 1.25, 2, 3, 2.5, 4] : [1, 1.5, 2]).forEach((r, i) => {
      this.tone(root * r, 0.78, 0.115, i * 0.107);
      this.tone(root * r * 2.005, 0.53, 0.039, i * 0.107);
    });
    if (win) for (const r of [0.5, 0.75, 1.25]) this.tone(root * r, 2, 0.077, 0.64, root * r, 'triangle');
  }

  private startTrack() {
    const track = this.tracks.get(this.biome);
    if (track?.state() === 'loaded' && !track.playing()) track.play();
  }

  music(id: number) {
    if (this.biome === id && this.bus) return;
    this.tracks.get(this.biome)?.stop();
    this.biome = id;
    this.rng = new SeededRng(id + 51);
    this.beat = this.nextBeat = 0;
    this.bus?.disconnect();
    this.bus = Howler.ctx?.createGain();
    this.bus?.connect(Howler.masterGain);
    this.startTrack();
    if (id === 5 && this.source === 'synth') this.flourish(true);
  }

  update(speed: number) {
    const c = Howler.ctx;
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    if (this.wheel) {
      const ratio = Math.min(1, speed / 9);
      this.wheel.gain.gain.setTargetAtTime(0.14 * ratio, now, 0.055);
      this.wheel.filter.frequency.setTargetAtTime(240 + ratio * 540, now, 0.06);
      this.wheel.source.playbackRate.setTargetAtTime(0.54 + ratio, now, 0.04);
    }
    const tune = tunes[this.biome];
    if (!tune || this.source !== 'synth' || this.fx.isMuted()) return;
    this.nextBeat = Math.max(this.nextBeat, now);
    while (this.nextBeat < now + 0.12) {
      const step = this.beat % 8, chord = tune.line[Math.floor(this.beat / 8) % 4];
      const hz = (i: number) => tune.root * 2 ** (tune.scale[i] / 12);
      const delay = this.nextBeat - now;
      if (step % 4 === 0) {
        this.tone(hz(chord) * 0.5, tune.beat * 5, 0.051, delay, hz(chord) * 0.5, 'triangle');
        this.tone(hz(chord) * 0.75, tune.beat * 5, 0.029, delay);
      }
      if (tune.pattern[step] === '1') {
        const f = hz((this.rng.int(0, 4) + chord) % 7);
        this.tone(f, tune.beat * 3, 0.045, delay);
        this.tone(f * 2.009, tune.beat * 1.9, tune.bell * 0.034, delay);
      }
      this.beat++;
      this.nextBeat += tune.beat;
    }
  }
}
