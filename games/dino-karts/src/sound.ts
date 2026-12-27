import { type AssetManifest, SeededRng } from '@arturo/game-core';
import { type Cue, cruise } from './race';

// Sound is unlocked on the first gesture. The engine is continuous, while
// paper foley and the fallback music box use short, enveloped voices.
export class Sound {
  private ctx?: AudioContext;
  private bus?: GainNode;
  private motor?: OscillatorNode;
  private rumble?: GainNode;
  private paper?: AudioBuffer;
  private song?: HTMLAudioElement;
  private nextBeat = 0;
  private beat = 0;
  private music = '';
  muted = false;
  bgmSource = 'fallback';

  constructor(private manifest: AssetManifest) { }

  unlock() {
    if (!window.AudioContext) return;
    if (!this.ctx) {
      const c = this.ctx = new AudioContext();
      this.bus = c.createGain();
      this.bus.connect(c.destination);
      this.bus.gain.value = this.muted ? 0 : .58;
      this.motor = c.createOscillator();
      this.motor.type = 'triangle';
      this.rumble = c.createGain();
      this.rumble.gain.value = 0;
      this.motor.connect(this.rumble).connect(this.bus);
      this.motor.start();
      const rng = new SeededRng(8753);
      this.paper = c.createBuffer(1, c.sampleRate * .65, c.sampleRate);
      const samples = this.paper.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = rng.range(-1, 1);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => { });
  }

  toggle() {
    this.muted = !this.muted;
    if (this.song) this.song.muted = this.muted;
    if (this.bus) this.bus.gain.setTargetAtTime(this.muted ? 0 : .58, this.ctx!.currentTime, .02);
  }

  play(id: string) {
    this.stop();
    this.music = id;
    const asset = this.manifest.assets.find(entry => entry.id === id);
    if (asset) {
      const song = this.song = new Audio(asset.path);
      this.bgmSource = id;
      song.loop = id !== 'bgm_win';
      song.muted = this.muted;
      song.volume = .35;
      void song.play().catch(() => {
        if (this.song === song) this.bgmSource = 'fallback';
      });
    }
    if (id === 'bgm_win') {
      [392, 523.25, 659.26, 784, 1046.5, 1318.51, 1046.5].forEach((hz, i) => {
        this.tone(hz, .48, .12, .128 * i);
        this.tone(hz / 2, .61, .07, .128 * i);
      });
    }
  }

  pause(paused: boolean) {
    if (paused) {
      this.song?.pause();
      void this.ctx?.suspend();
    } else {
      this.unlock();
      void this.song?.play().catch(() => { this.bgmSource = 'fallback'; });
    }
  }

  stop() {
    this.song?.pause();
    this.song = undefined;
    this.music = '';
    this.bgmSource = 'fallback';
    this.beat = this.nextBeat = 0;
    this.rumble?.gain.setTargetAtTime(0, this.ctx!.currentTime, .055);
  }

  private tone(hz: number, duration: number, level: number, delay = 0, end = hz) {
    const c = this.ctx;
    if (!c || this.muted) return;
    const o = c.createOscillator(), gain = c.createGain(), start = c.currentTime + delay;
    o.frequency.setValueAtTime(hz, start);
    o.frequency.exponentialRampToValueAtTime(end, start + duration * .64);
    gain.gain.setValueAtTime(.00001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + .013);
    gain.gain.exponentialRampToValueAtTime(.00001, start + duration);
    o.connect(gain).connect(this.bus!);
    o.start(start);
    o.stop(start + duration);
  }

  private rustle(duration: number) {
    const c = this.ctx;
    if (!c || this.muted) return;
    const src = c.createBufferSource(), gain = c.createGain(), filter = c.createBiquadFilter();
    const t = c.currentTime;
    src.buffer = this.paper!;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, t);
    filter.frequency.exponentialRampToValueAtTime(310, t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.16, t + duration * .16);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    src.connect(filter).connect(gain).connect(this.bus!);
    src.start(t);
    src.stop(t + duration);
  }

  cue(name: Cue, charge = 1) {
    switch (name) {
      case 'hop': this.tone(283, .25, .16, 0, 690); this.rustle(.13); break;
      case 'wall': this.tone(277, .29, .135, 0, 120); this.rustle(.21); break;
      case 'boost': this.rustle(.63); this.tone(230, .41, .068, 0, 648); break;
      case 'spark':
        this.tone(540 + charge * 164, .22, .07);
        this.tone(810 + charge * 246, .19, .04, .05);
        this.rustle(.12);
        break;
      case 'lap': this.tone(784, .5, .15); this.tone(1046.5, .65, .16, .12); break;
      case 'coin': this.tone(920 + charge * 44, .18, .07, 0, 1640); break;
      case 'egg': case 'shell': this.tone(430, .34, .1, 0, 95); this.rustle(.25); break;
      case 'magnet': this.tone(370, .52, .12, 0, 1480); break;
      case 'confetti': this.rustle(.55); this.tone(680, .29, .13, 0, 280); break;
      case 'star': case 'shield': case 'box':
        [659.26, 784, 987.77].forEach((hz, i) => this.tone(hz, .27, .078, i * .06));
    }
  }

  update(speed: number, boost: boolean) {
    const c = this.ctx;
    if (!c || !this.music || this.muted) return;
    const t = c.currentTime;
    this.motor!.frequency.setTargetAtTime(50 + speed / cruise * 45 + Math.sin(t * 23) * 2 + (boost ? 19 : 0), t, .064);
    this.rumble!.gain.setTargetAtTime(.035 + speed / cruise * .02, t, .1);
    if (this.bgmSource !== 'fallback' || t < this.nextBeat) return;
    const chords = [[261.63, 329.63, 392, 523.25], [220, 261.63, 329.63, 440],
    [174.61, 220, 261.63, 349.23], [196, 246.94, 293.66, 392]];
    const chord = chords[Math.floor(this.beat / 8) % 4];
    const step = this.beat % 8;
    if (step % 4 === 0) this.tone(chord[0] * .5, .85, .085);
    this.tone(chord[[1, 2, 3, 1, 2, 0, 1, 2][step]], .39, .058);
    if (step === 2 || step === 5) this.tone(chord[step === 2 ? 2 : 1] * 2, .51, .044);
    this.nextBeat = t + (this.music === 'bgm_track2' ? .19 : .234);
    this.beat++;
  }
}
