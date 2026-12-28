import { SeededRng, type AssetManifest } from '@arturo/game-core';
import type { Race, RaceSound } from '../gameplay/Race';
import type { Kart } from '../physics/Kart';
import type { Screen } from '../ui/Interface';

type Cue = Parameters<RaceSound>[0] | 'finish' | 'light';
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);
const glide = (param: AudioParam, value: number, time: number, smoothing = 0.045) =>
  param.setTargetAtTime(value, time, smoothing);

// Keep one motor and two filtered branches of the same wind buffer per listener.
// Changing a target never restarts the running wave, even on takeoff or landing.
function motor(ctx: AudioContext, output: AudioNode, noise: AudioBuffer) {
  const pan = ctx.createStereoPanner();
  pan.connect(output);
  function layer(source: AudioScheduledSourceNode, type: BiquadFilterType, q: number) {
    const filter = ctx.createBiquadFilter(), amp = ctx.createGain();
    filter.type = type;
    filter.Q.value = q;
    amp.gain.value = 0;
    source.connect(filter).connect(amp).connect(pan);
    return (at: number, frequency: number, gain: number) => {
      glide(filter.frequency, frequency, at);
      glide(amp.gain, gain, at);
    };
  }
  const engine = ctx.createOscillator(), air = ctx.createBufferSource();
  engine.type = 'sawtooth';
  engine.frequency.value = 58;
  air.buffer = noise;
  air.loop = true;
  const volume = layer(engine, 'lowpass', 0.6);
  const tyres = layer(air, 'bandpass', 4);
  const wing = layer(air, 'lowpass', 0.5);
  engine.start();
  air.start();
  let running = false;
  return (k?: Kart, side = 0) => {
    if (!running && !k) return;
    running = !!k;
    const at = ctx.currentTime;
    const speed = k?.speed ?? 0, boost = !!(k?.boost || k?.starTicks);
    const pitch = (58 + Math.min(42, speed) * 2.85 + (boost ? 32 : 0)) * (k?.airborne ? 0.76 : 1);
    const tier = k?.tier ?? 0, skid = k?.drift ? [620, 930, 1240, 1860][tier] : 0;
    glide(pan.pan, side, at);
    glide(engine.frequency, pitch, at, 0.075);
    volume(at, pitch * (boost ? 5 : 2.4), !k || k.rescue ? 0 : boost ? 0.17 : 0.068 + speed * 0.001);
    tyres(at, skid || 620, skid ? 0.18 + tier * 0.044 : 0);
    wing(at, 560 + 16 * speed, k?.gliding ? 0.24 : 0);
    return { pitch, skid, wind: !!k?.gliding, boost };
  };
}

// Original eight-bar call and response. The audio clock schedules short phrases
// independently of the physics step, including on slow or skipped render frames.
const roots = [48, 53, 50, 55, 52, 57, 53, 55];
const melody = [
  [76, 0, 79, 84, 0, 81, 79, 0], [77, 0, 72, 0, 76, 77, 81, 0],
  [74, 77, 0, 81, 84, 0, 81, 77], [79, 0, 0, 74, 71, 0, 74, 0],
  [76, 0, 79, 83, 0, 79, 76, 0], [72, 76, 0, 81, 0, 83, 84, 0],
  [81, 0, 77, 72, 0, 76, 77, 81], [79, 0, 74, 0, 71, 74, 0, 79],
];

class Mixer {
  private out: GainNode;
  private noise: AudioBuffer;
  private motors;
  private last = new Map<Cue, number>();
  private next = 0;
  private beat = 0;
  private song = '';
  private stem?: AudioBufferSourceNode;
  private stemVolume: GainNode;
  private playing = false;
  private racing = false;
  private final = false;
  private load?: AbortController;
  engine?: ReturnType<ReturnType<typeof motor>>;
  lastCue?: Cue;
  light = 0;

  constructor(readonly ctx: AudioContext, private manifest: AssetManifest) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    this.stemVolume = ctx.createGain();
    this.stemVolume.connect(this.out);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const samples = this.noise.getChannelData(0), rng = new SeededRng(2468);
    for (let i = 0; i < samples.length; i++) samples[i] = rng.range(-1, 1);
    this.motors = [motor(ctx, this.out, this.noise), motor(ctx, this.out, this.noise)];
    window.setInterval(() => this.schedule(), 55);
  }

  get tempo() { return this.final ? 144 : this.racing ? 132 : 108; }
  get music() { return this.stem ? this.song : 'procedural'; }

  private note(at: number, frequency: number, duration: number, level: number, type: OscillatorType | 'noise' = 'triangle',
    end = frequency, pan = 0) {
    const ctx = this.ctx, gain = ctx.createGain(), stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    gain.connect(stereo).connect(this.out);
    let source: AudioScheduledSourceNode;
    if (type === 'noise') {
      const hiss = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      hiss.buffer = this.noise;
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      hiss.connect(filter).connect(gain);
      source = hiss;
    } else {
      const tone = ctx.createOscillator();
      tone.type = type;
      tone.frequency.setValueAtTime(frequency, at);
      if (frequency !== end) tone.frequency.exponentialRampToValueAtTime(end, at + duration);
      tone.connect(gain);
      source = tone;
    }
    source.start(at);
    source.stop(at + duration);
  }

  private schedule() {
    if (!this.playing || this.ctx.state !== 'running' || this.stem) return;
    const now = this.ctx.currentTime;
    this.next = Math.max(this.next, now);
    while (this.next < now + 0.14) {
      const t = this.next, i = this.beat % 8, bar = Math.floor(this.beat / 8) % roots.length;
      const lead = melody[bar][i], root = roots[bar];
      if (lead) {
        this.note(t, hz(lead), 0.32, 0.085, 'sine', undefined, 0.14);
        this.note(t, hz(lead + 12), 0.09, 0.023);
      }
      if (i % 4 === 0) this.note(t, hz(root + (i ? 7 : 0)), 0.44, 0.11, 'triangle', undefined, -0.15);
      if (this.racing && i % 4 === 2) this.note(t, 860, 0.12, 0.048, 'triangle', 370);
      if (this.final) {
        this.note(t, 6200, 0.075, i % 2 ? 0.07 : 0.035, 'noise', undefined, i % 2 ? 0.45 : -0.45);
        if (!(i % 2)) this.note(t, 153, 0.17, 0.14, 'sine', 52);
      }
      this.next += 30 / this.tempo;
      this.beat++;
    }
  }

  private async select(song: string) {
    this.song = song;
    this.load?.abort();
    this.beat = 0;
    this.next = this.ctx.currentTime;
    this.stem?.stop();
    this.stem = undefined;
    const entry = this.manifest.assets.find(a => a.id === song && a.kind === 'audio');
    if (!entry) return;
    const { signal } = this.load = new AbortController();
    try {
      const response = await fetch(entry.path, { signal });
      if (!response.ok) return;
      const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer());
      if (signal.aborted) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = this.final ? 1.06 : 1;
      source.connect(this.stemVolume);
      this.stemVolume.gain.value = 0;
      glide(this.stemVolume.gain, 0.38, this.ctx.currentTime, 0.14);
      source.start();
      this.stem = source;
    } catch { /* Optional recording missing, superseded or unsupported. Keep the score playing. */ }
  }

  sync(screen: Screen, race: Race, enabled: boolean) {
    const k = race.pack[0].k, second = race.p2?.k;
    const game = screen === 'PLAYING' || screen === 'PAUSED';
    const song = 'bgm_' + (game ? k.track.id : 'menu');
    const on = enabled && screen !== 'PAUSED';
    const final = game && (k.lap === 3 || second?.lap === 3);
    const now = this.ctx.currentTime;
    if (this.playing !== on) glide(this.out.gain, on ? 0.83 : 0, now, 0.009);
    this.playing = on;
    this.racing = game;
    if (this.final !== final && this.stem) glide(this.stem.playbackRate, final ? 1.06 : 1, now, 0.32);
    this.final = final;
    if (on && song !== this.song) void this.select(song);
    this.engine = this.motors[0](on && game && !k.finished ? k : undefined, second ? -0.53 : 0);
    this.motors[1](on && game && !second?.finished ? second : undefined, second ? 0.53 : 0);
  }

  cue(id: Cue, race: Race, source?: Kart) {
    const t = this.ctx.currentTime;
    const player = race.pack[0].k, second = race.p2?.k;
    const listener = source && second && source.p.distanceTo(second.p) < source.p.distanceTo(player.p) ? second : player;
    const distance = source?.p.distanceTo(listener.p) ?? 0;
    if (distance > 32 || (source?.cpu && player.finished && !second)) return;
    // Limit contacts in a pile-up, and bound the polyphony during fast-forward.
    if (id !== 'light' && t - (this.last.get(id) ?? -1) < 0.06) return;
    this.last.set(id, t);
    this.lastCue = id;
    const pan = !source ? 0 : second ? (listener === player ? -0.6 : 0.6) :
      Math.tanh(((source.p.x - player.p.x) * Math.cos(player.yaw) + (source.p.z - player.p.z) * Math.sin(player.yaw)) / 9);
    const level = 0.2 / (1 + distance * 0.16);
    const ping = (f: number, duration: number, end = f, type: OscillatorType | 'noise' = 'triangle', delay = 0) =>
      this.note(t + delay, f, duration, level, type, end, pan);
    switch (id) {
      case 'light': {
        this.light = race.countdown;
        const f = [1046, 784, 659, 523][this.light];
        ping(f, this.light ? 0.3 : 0.61);
        ping(f * 1.5, 0.16, undefined, 'sine');
        break;
      }
      case 'finish':
      case 'finalLap': {
        const finish = id === 'finish';
        const notes = finish ? [67, 72, 76, 79, 0, 77, 81, 84] : [76, 81, 83, 88];
        notes.forEach((n, i) => {
          if (!n) return;
          const time = i * (finish ? 0.13 : 0.09), length = i === notes.length - 1 ? 0.78 : 0.24;
          ping(hz(n), length, undefined, 'triangle', time);
          if (finish) ping(hz(n - 12), length, undefined, 'sine', time);
        });
        break;
      }
      case 'coin': case 'ring': {
        const f = id === 'coin' ? 1175 : 880;
        ping(f, 0.22, f, 'sine');
        ping(f * 1.5, 0.37, undefined, 'sine', 0.067);
        ping(f * 3.03, 0.087, undefined, 'sine');
        break;
      }
      case 'box': ping(2200, 0.075, 430); ping(480, 0.12, 1400, 'sine', 0.04); break;
      case 'confeti': ping(195, 0.3, 70); ping(3200, 0.44, undefined, 'noise'); break;
      case 'shellHit': ping(890, 0.23, 76); ping(2100, 0.095, undefined, 'noise'); break;
      case 'crack': ping(5100, 0.14, undefined, 'noise'); ping(412, 0.35, 44, 'sine', 0.05); break;
      case 'huevo': ping(360, 0.16, 110, 'sine'); break;
      case 'conchaRoja': case 'conchaVerde': ping(id === 'conchaRoja' ? 660 : 440, 0.27, 128); break;
      case 'pluma': ping(450, 0.4, 1250, 'sine'); break;
      case 'estrella': [660, 880, 1320, 1760].forEach((f, i) => ping(f, 0.35, f, 'sine', i * 0.07)); break;
      case 'rocket': ping(154, 0.56, 890); ping(1200, 0.52, undefined, 'noise'); break;
      case 'puff': ping(180, 0.21, 43); ping(108, 0.24, 48, 'triangle', 0.19); break;
      case 'land': case 'bump': {
        const ice = source?.surface === 'ice';
        const wood = source?.track.bridge !== undefined && Math.abs(source.s - source.track.bridge) < 32;
        ping(ice ? 1860 : wood ? 460 : 210, 0.21, ice ? 1040 : wood ? 139 : 55);
        ping(ice ? 5400 : wood ? 1300 : 680, 0.13, undefined, 'noise');
      }
    }
  }
}

export class SoundEngine {
  private mixer?: Mixer;
  private screen: Screen = 'MENU';

  constructor(private manifest: AssetManifest, public muted: boolean) {}

  get active() {
    return !this.muted && !document.hidden && this.screen !== 'PAUSED' && this.mixer?.ctx.state === 'running';
  }

  get state() {
    const m = this.mixer;
    return { music: m?.music, tempo: m?.tempo, engine: m?.engine, cue: m?.lastCue, light: m?.light };
  }

  unlock(race: Race) {
    if (this.muted || !window.AudioContext || this.active) return;
    try {
      this.mixer ??= new Mixer(new AudioContext(), this.manifest);
      const { ctx } = this.mixer;
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
      this.sync(this.screen, race);
    } catch { /* A device may deny audio. Retry on the next gesture. */ }
  }

  sync(screen: Screen, race: Race) {
    this.screen = screen;
    this.mixer?.sync(screen, race, !this.muted && !document.hidden);
  }

  cue(id: Cue, race: Race, source?: Kart) {
    if (!this.muted && this.screen !== 'PAUSED' && !document.hidden) this.mixer?.cue(id, race, source);
  }
}
