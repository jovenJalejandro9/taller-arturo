import { tracks, turn } from './track';
import type { Kart, Race } from './race';

export const engines = {
  peque: { name: 'Peque', cc: 50, speed: 380 },
  aventurero: { name: 'Aventurero', cc: 100, speed: 468 },
  maestro: { name: 'Maestro', cc: 150, speed: 565 },
};
export type Difficulty = keyof typeof engines;
export const modes = { quick: 'Carrera rápida', cup: 'Copa Grand Prix', mirror: 'Espejo', timeTrial: 'Contrarreloj' };
export type Mode = keyof typeof modes;
export const chassis = [
  { name: 'Clásico', cost: 0, speed: 1, turn: 1, turbo: 1, colour: '#f5ba40' },
  { name: 'Libélula', cost: 10, speed: .96, turn: 1.24, turbo: 1.08, colour: '#32b9be' },
  { name: 'Cometa', cost: 24, speed: 1.02, turn: .94, turbo: 1.36, colour: '#dc5240' },
  { name: 'Meteoro', cost: 45, speed: 1.11, turn: .88, turbo: .95, colour: '#975abc' },
  { name: 'Avispa', cost: 65, speed: 1.04, turn: 1.16, turbo: 1.19, colour: '#ffb733' },
];
export type Options = { difficulty: Difficulty; mode: Mode; chassis: number };
export const saveKey = 'arturo_dino_karts_v1';

type Sample = Pick<Kart, 'x' | 'y' | 'heading' | 'zHeight'>;
type RecordRun = { ticks: number; driver: number; chassis: number; stride: number; data: string };

// Six bytes per sample, normally 10 Hz. Decimate exceptionally long runs
// to bound the combined size of all 18 records in localStorage.
export class Recording {
  private stride = 6;
  private bytes = '';
  add(k: Sample, tick: number) {
    if (tick % this.stride) return;
    if (this.bytes.length >= 36000) {
      let half = '';
      for (let i = 0; i < this.bytes.length; i += 12) half += this.bytes.slice(i, i + 6);
      this.bytes = half;
      this.stride *= 2;
    }
    const x = Math.round(k.x) + 32768, y = Math.round(k.y) + 32768;
    this.bytes += String.fromCharCode(x >> 8, x & 255, y >> 8, y & 255,
      Math.round(turn(k.heading) * 40) + 128, Math.min(255, Math.round(k.zHeight * 120)));
  }

  save(k: Kart, ticks: number): RecordRun {
    return { ticks, driver: k.driver, chassis: k.chassis, stride: this.stride, data: btoa(this.bytes) };
  }
}

export class Replay {
  private bytes: string;
  constructor(readonly record: RecordRun) { this.bytes = atob(record.data); }

  sample(tick: number): Sample {
    const t = tick / this.record.stride, f = t % 1;
    const i = Math.min(Math.floor(t) * 6, this.bytes.length - 6);
    const j = Math.min(i + 6, this.bytes.length - 6);
    const read = (offset: number) => this.bytes.charCodeAt(offset);
    const value = (n: number) => read(n) * 256 + read(n + 1) - 32768;
    return {
      x: value(i) + (value(j) - value(i)) * f,
      y: value(i + 2) + (value(j + 2) - value(i + 2)) * f,
      heading: (read(i + 4) - 128) / 40 + turn((read(j + 4) - read(i + 4)) / 40) * f,
      zHeight: (read(i + 5) + (read(j + 5) - read(i + 5)) * f) / 120,
    };
  }
}

export class Cup {
  round = 0;
  points = [0, 0, 0, 0];
  private lastOrder = [0, 1, 2, 3];
  constructor(readonly start: number) {}
  get track() { return (this.start + this.round) % tracks.length; }
  get final() { return this.round === 2; }
  get standings() {
    return this.lastOrder.map(driver => ({ driver, points: this.points[driver] }))
      .sort((a, b) => b.points - a.points);
  }
  score(order: Kart[]) {
    this.lastOrder = order.map(k => k.driver);
    this.lastOrder.forEach((driver, i) => { this.points[driver] += [10, 7, 4, 1][i]; });
  }
}

export const stopwatch = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + (seconds % 60).toFixed(2).padStart(5, '0');

export class Profile {
  best = tracks.map(() => 0);
  difficulty: Difficulty = 'peque';
  coins = 0;
  unlockedChassis = [0];
  chassis = 0;
  cups: Record<string, number> = {};
  ghosts: Record<string, RecordRun> = {};
  get stars() { return this.best.reduce((a, b) => a + b, 0); }

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
      this.best = tracks.map((_, i) => [1, 2, 3].includes(data.best?.[i]) ? data.best[i] : 0);
      if (typeof data.difficulty === 'string' && Object.hasOwn(engines, data.difficulty)) this.difficulty = data.difficulty;
      if (Number.isSafeInteger(data.coins) && data.coins > 0) this.coins = data.coins;
      this.unlockedChassis = chassis.map((_, i) => i).filter(i => !i ||
        (Array.isArray(data.unlockedChassis) && data.unlockedChassis.includes(i)));
      if (this.unlockedChassis.includes(data.chassis)) this.chassis = data.chassis;
      for (const cc of Object.keys(engines)) {
        for (const i of tracks.keys()) {
          const key = cc + '-' + i;
          if ([1, 2, 3].includes(data.cups?.[key])) this.cups[key] = data.cups[key];
          const run = data.ghosts?.[key];
          if (Number.isSafeInteger(run?.ticks) && run.ticks > 0 && Number.isSafeInteger(run.stride) &&
            run.stride >= 6 && [0, 1, 2, 3].includes(run.driver) && Number.isInteger(run.chassis) &&
            chassis[run.chassis] && typeof run.data === 'string' && run.data.length <= 48000 &&
            run.data.length % 8 === 0 && /^[a-zA-Z0-9+/]+$/.test(run.data)) this.ghosts[key] = run;
        }
      }
    } catch { /* Use a fresh album if storage is unavailable. */ }
  }

  save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify({
        ...this, stars: this.stars, trophies: this.best.map(n => n === 3)
      }));
    } catch { /* Private browsing can still use the in-memory album. */ }
  }

  selectChassis(id: number) {
    if (!chassis[id]) return;
    if (!this.unlockedChassis.includes(id)) {
      if (this.coins < chassis[id].cost) return;
      this.coins -= chassis[id].cost;
      this.unlockedChassis.push(id);
    }
    this.chassis = id;
    this.save();
  }

  key(track: number) { return this.difficulty + '-' + track; }

  result(r: Race, cup?: Cup) {
    const id = r.course.id;
    this.coins += r.coins;
    if (r.recording) {
      const key = this.key(id);
      if (!this.ghosts[key] || this.ghosts[key].ticks > r.ticks) {
        this.ghosts[key] = r.recording.save(r.player, r.ticks);
      }
    } else {
      this.best[id] = Math.max(this.best[id], 4 - r.position, 1);
      if (cup?.final) {
        const place = cup.standings.findIndex(row => row.driver === r.player.driver) + 1;
        const key = this.key(cup.start);
        if (place < 4) this.cups[key] = Math.min(place, this.cups[key] ?? 4);
      }
    }
    this.save();
  }
}
