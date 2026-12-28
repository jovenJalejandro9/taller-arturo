import { SeededRng } from '@arturo/game-core';
import { MathUtils, Vector3 } from 'three';
import type { Kart } from '../physics/Kart';
import { ROAD, type Circuit } from '../track/Circuit';
import type { Entrant, RaceSound } from './Race';

export const items = ['conchaVerde', 'conchaRoja', 'huevo', 'estrella', 'confeti', 'pluma'] as const;
export type Item = typeof items[number];
type Projectile = {
  kind: 'conchaVerde' | 'conchaRoja' | 'huevo';
  owner: Kart; target?: Kart; p: Vector3; velocity: Vector3;
  s: number; lane: number; life: number; bounces: number;
};
export const waveRadius = 14;
export const waveTicks = 32;

export class Slot {
  item: Item | null = null;
  roulette = 0;
  held = 0;
  used = 0;
  collected = 0;

  give(item: Item, roll = false) {
    this.item = item;
    this.held = 0;
    this.roulette = roll ? 39 : 0;
    if (roll) this.collected++;
  }
}

// Continuous station heights keep fast shells in contact on banked curves.
function road(track: Circuit, s: number, x: number) {
  const i = Math.floor(s);
  return track.frame(i).at(x, 0.72).lerp(track.frame(i + 1).at(x, 0.72), s - i);
}

function boxes(t: Circuit) {
  const rows = [55, t.bank + 51, t.lip - 108, t.lip + t.spec.gap + 90, t.length - 156];
  if (t.id === 'crater') rows.push(510, 825);
  return rows.flatMap(s => [-8, -4, 0, 4, 8].map(lane => ({
    s, lane, p: t.frame(s).at(lane, 1.48), cooldown: 0,
  })));
}

export class Items {
  readonly boxes;
  readonly shots: Projectile[] = [];
  readonly waves: { p: Vector3; owner: Kart; age: number; hit: Set<Kart> }[] = [];
  private rng: SeededRng;

  constructor(track: Circuit, seed: number, enabled: boolean, private sound: RaceSound) {
    this.boxes = enabled ? boxes(track) : [];
    this.rng = new SeededRng(seed);
  }

  use(driver: Entrant, pack: Entrant[], back = false) {
    const { slot, k } = driver;
    const kind = slot.item;
    if (!kind || slot.roulette || k.rescue || k.spinTicks || k.finished || !this.boxes.length) return;
    slot.item = null;
    slot.used++;
    this.sound(kind, k);
    if (kind === 'estrella') {
      k.starTicks = 330;
    } else if (kind === 'pluma') {
      k.feather();
    } else if (kind === 'confeti') {
      this.waves.push({ p: k.p.clone(), age: 0, owner: k, hit: new Set() });
    } else {
      const egg = kind === 'huevo', reverse = egg || (kind === 'conchaVerde' && back);
      const dir = new Vector3(Math.sin(k.yaw), 0, -Math.cos(k.yaw)).multiplyScalar(reverse ? -1 : 1);
      const p = k.p.clone().addScaledVector(dir, egg ? 3.2 : 1.65);
      const { s, offset } = k.track.locate(p, k.s);
      if (egg) p.y = road(k.track, s, offset).y;
      const target = kind === 'conchaRoja' ? pack.find(e => e.position === driver.position - 1)?.k : undefined;
      this.shots.push({ kind, owner: k, target, p, velocity: dir.multiplyScalar(egg ? 0 : 61),
        s, lane: offset, life: egg ? 60 * 55 : 60 * 9, bounces: 0 });
    }
  }

  private move(o: Projectile, dt: number) {
    const t = o.owner.track;
    if (o.kind === 'huevo') return;
    if (o.kind === 'conchaRoja') {
      const target = o.target;
      const ahead = target && !target.finished ? target : undefined;
      // Follow the same branch even at the bridge and around the spiral.
      const separation = ahead ? t.wrap(ahead.s - o.s) : Infinity;
      o.s = t.wrap(o.s + 66 * dt);
      o.lane += MathUtils.clamp((ahead?.offset ?? 0) - o.lane, -24 * dt, 24 * dt);
      const p = road(t, o.s, o.lane);
      if (ahead && separation < 38) p.y = MathUtils.lerp(ahead.p.y, p.y, MathUtils.smoothstep(separation, 3, 38));
      o.p.copy(p);
    } else {
      o.p.addScaledVector(o.velocity, dt);
      const location = t.locate(o.p, o.s);
      o.s = location.s;
      const side = Math.sign(location.offset), edge = ROAD - 0.64;
      o.lane = MathUtils.clamp(location.offset, -edge, edge);
      if (Math.abs(location.offset) > edge) {
        const n = t.frame(o.s).right.clone().setY(0).multiplyScalar(side);
        if (o.velocity.dot(n) > 0) {
          o.velocity.reflect(n);
          o.bounces++;
        }
        o.p.addScaledVector(n, edge - Math.abs(location.offset));
      }
      o.p.y = Math.max(road(t, o.s, o.lane).y, o.p.y - dt * 30);
    }
  }

  step(pack: Entrant[], dt: number) {
    if (!this.boxes.length) return;
    for (const box of this.boxes) if (box.cooldown) box.cooldown--;
    for (const driver of pack) {
      const { k, slot } = driver;
      if (k.finished || k.rescue) continue;
      if (slot.roulette) slot.roulette--;
      else if (slot.item) {
        slot.held++;
        const nearRamp = k.s > k.track.lip - 64 && k.s < k.track.lip + k.track.spec.gap;
        const wait = slot.item === 'pluma' && (nearRamp || k.airborne);
        if (!k.cpu && k.difficulty === 'peque' && slot.held >= 210 && !wait) this.use(driver, pack);
      } else {
        const box = this.boxes.find(b => !b.cooldown && Math.abs(k.s - b.s) < 3 && b.p.distanceToSquared(k.p) < 2.45 ** 2);
        if (box) {
          box.cooldown = 240;
          const leading = driver.position === 1;
          const pool: readonly Item[] = k.cpu && k.difficulty === 'peque' ? ['huevo', 'confeti', 'pluma', 'conchaVerde']
            : leading ? ['huevo', 'conchaVerde', 'confeti', 'pluma'] : items;
          slot.give(this.rng.pick(pool), true);
          this.sound('box', k);
        }
      }
    }
    for (let i = this.waves.length - 1; i >= 0; --i) {
      const wave = this.waves[i], radius = ++wave.age * waveRadius / waveTicks;
      for (const { k } of pack) {
        if (k === wave.owner || k.starTicks || k.finished || k.rescue || wave.hit.has(k) || k.p.distanceTo(wave.p) > radius + 1) continue;
        wave.hit.add(k);
        const dir = k.p.clone().sub(wave.p).normalize();
        k.v.addScaledVector(dir, 15 / k.suspension.massRatio);
        k.v.y = Math.max(k.v.y, 3.8);
        k.airborne = true;
      }
      for (const o of this.shots) if (o.p.distanceTo(wave.p) <= radius + 1.6) o.life = 0;
      if (wave.age === waveTicks) this.waves.splice(i, 1);
    }
    for (let i = this.shots.length - 1; i >= 0; --i) {
      const o = this.shots[i];
      if (--o.life > 0) {
        this.move(o, dt);
        for (const { k } of pack) {
          if (k === o.owner || k.finished || k.rescue || k.p.distanceToSquared(o.p) > 2.05 ** 2) continue;
          k.spin();
          this.sound(o.kind === 'huevo' ? 'crack' : 'shellHit', k);
          o.life = 0;
          break;
        }
      }
      if (o.life <= 0) this.shots.splice(i, 1);
    }
  }
}
