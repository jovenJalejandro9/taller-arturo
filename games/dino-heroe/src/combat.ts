import { clamp, distance, position, type Point, type Power } from './adventure';
import type { Strike } from './motion';

export const difficulties = ['peque', 'aventurero', 'maestro'] as const;
export type Difficulty = typeof difficulties[number];
export const rules = {
  peque: { name: 'Peque', age: '3–4 años', hearts: 0, speed: 1, windup: 1.25, cadence: 1 },
  aventurero: { name: 'Aventurero', age: '5–7 años', hearts: 5, speed: 1.1, windup: .85, cadence: .81 },
  maestro: { name: 'Maestro', age: 'Reto', hearts: 3, speed: 1.31, windup: .62, cadence: .64 },
};
export const recipes = [
  { id: 'cyclone', name: 'Ciclón eléctrico', pair: ['bolt', 'wind'], color: '#58fff6' },
  { id: 'glacier', name: 'Órbita polar', pair: ['eggs', 'snow'], color: '#98d6ff' },
  { id: 'nova', name: 'Supernova', pair: ['meteor', 'sun'], color: '#ffac42' },
  { id: 'chorus', name: 'Coro de corazones', pair: ['love', 'music'], color: '#ff98ce' },
] as const;
export type Recipe = typeof recipes[number];
export function unlockedRecipes(powers: Record<Power, number>) {
  return recipes.filter(r => r.pair.every(p => powers[p] >= 2));
}
// Prefer a pair the player has already started. Used for both cards and treasure.
export function nextRecipe(powers: Record<Power, number>) {
  const strength = (r: Recipe) => r.pair.reduce((s, p) => s + Math.min(powers[p], 2), 0);
  return recipes.filter(r => strength(r) < 4).sort((a, b) => strength(b) - strength(a))[0];
}

export type Zone = Point & { radius: number; left: number; duration: number };
export type Visitor = Point & {
  kind: string; phase: number; speed: number; hidden: boolean; chill: number; joy: number;
  hp: number; maxHp: number; radius: number; boss: boolean; ready: number; zones: Zone[];
  strike?: Strike;
};

// Separate discs along their contact normal. The outer band starts steering
// before contact and the remaining passes resolve corners and dense groups.
export function separate(crowd: Visitor[], knock: (target: Visitor, source: Visitor) => void) {
  for (let pass = 0; pass < 5; pass++) {
    let crowded = false;
    for (let i = 0; i < crowd.length; i++) {
      const a = crowd[i];
      for (let j = i + 1; j < crowd.length; j++) {
        const b = crowd[j], span = a.radius + b.radius;
        const dx = b.x - a.x, dy = b.y - a.y;
        if (Math.abs(dx) > span + 14 || Math.abs(dy) > span + 14) continue;
        const d = Math.hypot(dx, dy);
        if (d >= span + 14) continue;
        const nx = d ? dx / d : 1, ny = d ? dy / d : 0;
        if (!pass && d < span + 4) {
          const transfer = (source: Visitor, target: Visitor, sign: number) => {
            const s = source.strike;
            if (!s?.heavy || s.frozen || target.joy || target.boss || target.strike) return;
            const incoming = sign * s.speed * (Math.cos(s.angle) * nx + Math.sin(s.angle) * ny);
            if (incoming > 115) {
              knock(target, source);
              s.speed *= .35;
            }
          };
          transfer(a, b, 1);
          transfer(b, a, -1);
        }
        const push = Math.max(0, span - d) + (pass ? 0 : (span + 14 - d) * .075);
        if (push <= .01) continue;
        crowded = true;
        const fraction = b.radius ** 2 / (a.radius ** 2 + b.radius ** 2);
        a.x -= push * nx * fraction; a.y -= push * ny * fraction;
        b.x += push * nx * (1 - fraction); b.y += push * ny * (1 - fraction);
      }
    }
    if (!crowded) break;
  }
}

export const dashDelay = 2.4;
export class Dash {
  cooldown = 0;
  immune = 0;
  private frames = 0;
  private direction = { x: 0, y: 0 };
  trail: (Point & { life: number; lift: number })[] = [];
  get active() { return this.frames > 0; }
  get lift() { return Math.sin(this.frames / 12 * Math.PI) * 47; }

  start(direction: Point) {
    if (this.cooldown > 0) return false;
    const d = Math.hypot(direction.x, direction.y) || 1;
    this.direction = { x: direction.x / d, y: direction.y / d };
    this.frames = 12;
    this.cooldown = dashDelay;
    this.immune = .35;
    return true;
  }

  step(dt: number, p: Point) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.immune = Math.max(0, this.immune - dt);
    for (const t of this.trail) t.life -= dt;
    if (this.trail[0]?.life <= 0) this.trail.shift();
    if (!this.frames) return;
    if (this.frames % 2 === 0) this.trail.push({ ...position(p), life: .32, lift: this.lift });
    const delta = dt * (670 + 62 * this.frames--);
    p.x += this.direction.x * delta;
    p.y += this.direction.y * delta;
  }
}

export class Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age = 0;
  bounces = 0;
  returning = false;
  private hit = new Set<Visitor>();
  trail: Point[] = [];
  constructor(p: Point, angle: number, readonly kind: 'boomerang' | 'ricochet', readonly evolved: boolean) {
    this.x = p.x;
    this.y = p.y;
    this.vx = 640 * Math.cos(angle);
    this.vy = 640 * Math.sin(angle);
  }
  step(dt: number, player: Point, targets: Visitor[], onHit: (v: Visitor) => void) {
    this.age += dt;
    this.trail.push(position(this));
    if (this.trail.length > 8) this.trail.shift();
    if (this.kind === 'boomerang') {
      if (this.age >= .5) {
        if (!this.returning) this.hit.clear();
        this.returning = true;
        const d = distance(player, this);
        if (d < 42) return false;
        const turn = clamp(dt * 9, 0, 1);
        this.vx += ((player.x - this.x) * 900 / d - this.vx) * turn;
        this.vy += ((player.y - this.y) * 900 / d - this.vy) * turn;
      } else {
        const turn = dt * .86;
        [this.vx, this.vy] = [this.vx - turn * this.vy, this.vy + turn * this.vx];
      }
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    for (const v of targets) {
      if (v.joy || v.hidden || this.hit.has(v)) continue;
      const d = distance(this, v);
      if (d > v.radius + (this.evolved ? 33 : 20)) continue;
      this.hit.add(v);
      onHit(v);
      if (this.kind === 'ricochet') {
        // Reflect the incident velocity about the actual surface normal.
        const nx = (this.x - v.x) / (d || 1), ny = (this.y - v.y) / (d || 1);
        const dot = this.vx * nx + this.vy * ny;
        if (dot < 0) {
          this.vx -= 2 * dot * nx;
          this.vy -= 2 * dot * ny;
          this.bounces++;
        }
        if (this.bounces >= (this.evolved ? 5 : 3)) return false;
      }
    }
    return this.age < 2 && distance(this, player) < 1000;
  }
}
