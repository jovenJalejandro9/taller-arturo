import RAPIER from '@dimforge/rapier3d-compat';
import { SeededRng } from '@arturo/game-core';
import { courses, missions, river, wave, worlds, zoneSizes, type Mission } from './content';

export interface Point { x: number; z: number }
export interface Item extends Point {
  kind: string; size: number; yaw: number; collected: boolean;
}
export interface Target extends Item {
  origin: Point; index: number;
}
export interface Zone { center: number; radius: number; items: Item[]; scale: number }
export type Signal = 'pop' | 'bump' | 'jump' | 'task' | 'goal' | 'bridge' | 'win' | 'boost' | 'surprise';
export const dt = 1 / 60;
const identity = { x: 0, y: 0, z: 0, w: 1 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

// Illustrated as two halves of a clover, a river bend, a fan, or a switchback.
// The companion search is reflected across the island, then back towards the exit.
const paths = [
  [[6, 63], [38, 70], [72, 40], [57, 8], [22, 23], [6, -13], [45, -31], [61, -57], [18, -73]],
  [[4, 66], [45, 49], [11, 22], [52, 10], [79, -12], [44, -27], [7, -9], [16, -49], [43, -73]],
  [[9, 62], [52, 59], [29, 24], [71, 16], [42, -12], [76, -36], [31, -47], [5, -24], [13, -75]],
  [[6, 60], [27, 27], [63, 53], [81, 9], [39, -8], [6, 0], [24, -34], [57, -54], [12, -80]],
];

// Spacing and count reflect how each group behaves, rather than a universal quota.
// Babies scatter in families, drums sound in triplets and arches form slalom pairs.
const formations: Partial<Record<Mission, number[]>> = {
  baby: [0, 2, 4, 6, 8], crab: [0, 2, 3, 5, 7, 8], jump: [0, 1, 3, 4, 6, 8],
  arch: [0, 2, 4, 5, 7, 8], break: [0, 2, 4, 7, 8], sing: [0, 1, 2, 5, 6, 7],
  fruit: [0, 1, 2, 3, 4, 6, 7, 8], bloom: [0, 1, 3, 4, 5, 7, 8], pearl: [0, 2, 3, 5, 6, 8],
  totem: [0, 2, 4, 6, 8], snowman: [0, 2, 4, 6, 8], ice: [0, 1, 2, 3, 5, 6, 7, 8],
  geyser: [0, 2, 3, 4, 5, 7, 8], fire: [0, 1, 3, 4, 6, 8], bone: [0, 1, 2, 4, 5, 7, 8],
};

function populate(level: number, seed: number, world: RAPIER.World, sensors: Map<number, Item>) {
  const biome = worlds[Math.floor((level - 1) / 4)];
  const rng = new SeededRng(seed + level * 197);
  const zones: Zone[] = [];
  for (let i = 0; i < 3; i++) {
    const scale = zoneSizes[i], radius = [38, 51, 70][i] * (1 + (level - 1) % 4 * 0.035);
    const prev = zones[i - 1];
    const center = prev ? prev.center - prev.radius - 6 * scale - radius : -radius * 0.72;
    const items: Item[] = [];
    zones.push({ center, radius, scale, items });
    const add = (kind: string, x: number, z: number, size: number) => {
      const item = { kind, x, z, size, yaw: rng.range(-0.74, 0.74), collected: false };
      const sensor = world.createCollider(RAPIER.ColliderDesc.ball(size * 0.41).setSensor(true).setTranslation(x, 0, z));
      sensors.set(sensor.handle, item);
      items.push(item);
    };
    if (!i) {
      for (let n = 0; n < 8; n++) add(biome.small[n % biome.small.length], 1.28 + n * 1.26, Math.sin(n) * 0.27, 0.59 + n * 0.038);
      add(biome.medium[2], -2.85, -1.7, 1.52);
    }
    // Clusters and clearings at several scales, including toys to come back for after growing.
    for (let j = 0; j < 420; j++) {
      const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * (radius - 1.7 * scale);
      const x = Math.sin(a) * r, z = center + Math.cos(a) * r;
      const large = j < 61, medium = j < 133;
      if (Math.abs(x) < scale * 2 && Math.abs(z - center) > radius * 0.75) continue;
      if (!i && ((x > -1 && x < 11 && Math.abs(z) < 1.4) || Math.hypot(x, z) < 3.2)) continue;
      const spacing = large ? 1.44 : medium ? 1.05 : 0.83;
      if (items.some(t => Math.abs(t.x - x) < scale * 2.35 && Math.hypot(t.x - x, t.z - z) < scale * spacing + t.size * 0.49)) continue;
      if (large) {
        add(rng.pick(biome.big), x, z, scale * rng.range(1.17, 1.78));
      } else if (medium) {
        add(rng.pick(biome.medium), x, z, scale * rng.range(0.78, 1.28));
      } else {
        const snack = rng.pick(biome.small);
        for (let n = 0; n < 3; n++) {
          const s = 0.96 * scale * (n - 1);
          add(snack, x + Math.cos(a) * s, z - Math.sin(a) * s, scale * rng.range(0.42, 0.71));
        }
      }
    }
    // A row of logs guards each landing until the first two missions are complete.
    if (i < 2) for (let j = -2; j <= 2; j++) {
      add('log', j * scale * 1.54, center - radius * 0.975, zoneSizes[i + 1] * 0.98);
    }
  }
  world.updateSceneQueries();
  return zones;
}

export class Game implements Point {
  readonly worldId: number;
  readonly biome;
  readonly course;
  readonly zones: Zone[];
  readonly finale: boolean;
  readonly total: number;
  readonly world = new RAPIER.World({ x: 0, y: 0, z: 0 });
  private sensors = new Map<number, Item>();
  private reach = new RAPIER.Ball(1);
  private hits: Item[] = [];
  private lastPickup = -5;
  private sinceTask = 0;
  private earned = 0;
  private loot = 0;
  private searchProgress = 0;
  private regrow: { item: Item; at: number }[] = [];
  private trail: Item[] = [];
  gift: Item[] = [];
  get airborne() { return this.trail; }
  private rng: SeededRng;
  private lastPad = -2;
  private knocked = new Set<Item>();
  x = 0;
  z = 0;
  vx = 0;
  vz = 0;
  size = 1;
  time = 0;
  travelled = 0;
  idle = 0;
  count = 0;
  combo = 0;
  boostTime = 0;
  bounce = 0;
  flight = 0;
  magnet = 0;
  waveCount = 0;
  jumps = 0;
  snow = 0;
  zone = 0;
  phase = 0;
  stars = 0;
  mission: Mission = 'egg';
  targets: Target[] = [];
  followers: (Point & { kind: string })[] = [];
  effects: Item[] = [];
  done = false;
  befriended = false;
  boss: Target | null = null;
  chests = 0;
  prize = 0;
  assist = 0;
  flow = false;

  constructor(readonly level: number, seed: number, public free = false,
    private signal: (type: Signal, item?: Item) => void = () => { }) {
    this.worldId = Math.floor((level - 1) / 4);
    this.biome = worlds[this.worldId];
    this.course = courses[level - 1];
    this.finale = level % 4 === 0;
    this.rng = new SeededRng(seed + level);
    this.world.timestep = dt;
    this.zones = populate(level, seed, this.world, this.sensors);
    this.total = this.sensors.size;
    if (!free) this.beginTask();
  }

  get island() { return this.zones[this.zone]; }
  get goal() { return zoneSizes[this.zone + 1]; }
  get height() { return Math.sin(Math.PI * this.flight) * this.size * 1.24; }
  get progress() { return this.free ? (this.size - 1) / 8 : Math.min(1, (this.zone + (this.size - this.island.scale) / (this.goal - this.island.scale)) / 3); }
  get remaining() { return this.targets.reduce((n, t) => n + +!t.collected, 0); }
  get next() {
    let best: Target | undefined, nearest = Infinity;
    for (const t of this.targets) {
      if (t.collected) continue;
      const d = distance(t, this);
      if (d < nearest) { best = t; nearest = d; }
    }
    return best;
  }

  private target(kind: string, x: number, z: number, size: number, index = 0): Target {
    return { kind, x, z, size, index, origin: { x, z }, yaw: 0, collected: false };
  }

  private beginTask() {
    const { radius, center, scale } = this.island;
    this.sinceTask = this.assist = 0;
    if (this.finale && !this.phase) {
      this.boss = this.target('king' + this.worldId, -2.6 * scale, center + radius * 0.61, this.goal * 1.32);
    }
    if (this.phase < 2) {
      this.mission = this.course[2 + this.zone * 2 + this.phase] as Mission;
      const pattern = (this.course[1] + this.zone + 2 * this.phase) % paths.length;
      const mirror = (this.phase ? -1 : 1) * (this.zone % 2 ? -1 : 1);
      const shape = paths[pattern];
      const points = formations[this.mission]?.map(i => shape[i]) ?? shape;
      const kind = missions[this.mission][1];
      const big = ['arch', 'jump', 'geyser', 'fire', 'break', 'totem'].includes(this.mission);
      this.targets = points.map(([u, v], i) => {
        const x = radius * mirror * u * 0.01;
        const z = center + radius * v * 0.01;
        return this.target(kind, x, z, scale * (big ? 1.42 : 1.02) * (this.phase ? 1.26 : 1), i);
      });
    } else if (this.phase === 2) {
      this.mission = this.zone < 2 && this.followers.length ? 'nest' : 'chest';
      this.targets = [this.target(missions[this.mission][1], 0, center - radius * (this.zone === 2 ? 0.29 : 0.88), this.goal * 1.24)];
    } else if (this.zone < 2) {
      this.mission = 'gate';
      const next = this.zones[this.zone + 1];
      this.targets = [this.target('gate', 0, next.center + next.radius - next.scale * 2.58, this.goal * 1.65)];
    } else {
      this.mission = 'boss';
      this.boss = this.target('king' + this.worldId, radius * 0.42, center - radius * 0.47, this.goal * 0.89);
      this.targets = [this.boss];
    }
  }

  boost() {
    if (this.done) return;
    this.boostTime = 1.65;
    this.signal('boost');
  }

  continueFree() {
    this.free = true;
    this.done = false;
    this.targets = [];
    this.boss = null;
    this.gift = [];
    this.loot = Math.max(0, (this.size - 1) / 0.96);
  }

  private pickup(item: Item) {
    item.collected = true;
    this.count++;
    if (this.free && !this.gift.includes(item) && !this.trail.includes(item)) this.regrow.push({ item, at: this.time + 29 });
    this.combo = this.time - this.lastPickup < 0.85 ? Math.min(10, this.combo + 1) : 0;
    this.lastPickup = this.time;
    this.loot += 0.005 + 0.004 * item.size / this.size;
    this.signal('pop', item);
  }

  private hitTarget(t: Target) {
    const task = this.mission;
    t.collected = true;
    this.sinceTask = 0;
    this.earned++;
    this.searchProgress = Math.min(1, (this.phase + 1 - this.remaining / this.targets.length) * 0.5);
    if (task === 'baby' || task === 'crab') this.followers.unshift({ x: t.x, z: t.z, kind: task === 'crab' ? 'crab' : this.biome.friend });
    if (task === 'jump' || task === 'geyser' || task === 'arch') this.launch();
    if (task === 'sing' || task === 'totem' || task === 'fire' || task === 'break' || task === 'snowman') {
      // A drumbeat, a small eruption or a pile of logs shakes loose the surrounding snacks.
      const snack = task === 'fire' ? 'spark' : task === 'break' ? 'berry' : task === 'snowman' ? 'snow' : 'fruit';
      this.scatter(snack, t.x, t.z);
    }
    if (task === 'sing' || task === 'ice' || task === 'fruit') this.boostTime = 1.15;
    if (task === 'totem' || task === 'pearl' || task === 'flake') this.magnet = 3.4;
    if (['bloom', 'fire', 'snowman', 'sing'].includes(task)) {
      this.effects.push({ ...t, kind: task === 'fire' ? 'geyser' : task === 'bloom' ? 'tree' : task === 'snowman' ? 'pine' : 'totem' });
    }
    if (task === 'chest') {
      this.chests++;
      this.prize = this.rng.int(1, 3);
      if (this.prize === 1) this.magnet = 8;
      if (this.prize === 2) this.launch();
      if (this.prize === 3) this.boostTime = 4;
    }
    if (task === 'nest') {
      this.followers = [];
      this.scatter('egg', t.x, t.z);
    }
    this.signal('goal', t);
    if (this.remaining) {
      if (this.remaining === 4) {
        this.magnet = 4;
        this.signal('surprise', t);
      }
      return;
    }
    if (task === 'gate') {
      this.zone++;
      this.phase = this.loot = this.earned = this.searchProgress = 0;
      this.effects = [];
      this.boss = null;
      this.signal('bridge', t);
    } else {
      this.phase++;
      if (this.phase === 3) {
        this.stars = this.zone + 1;
        this.size = this.goal;
        this.boss = null;
        this.followers = [];
      }
    }
    if (this.zone === 2 && (task === 'boss' || (task === 'chest' && !this.finale))) {
      this.befriended = task === 'boss';
      this.done = !this.free;
      this.targets = [];
      if (this.done) this.signal('win');
      return;
    }
    this.beginTask();
    this.signal('task');
  }

  private scatter(kind: string, x: number, z: number) {
    this.gift = Array.from({ length: 10 }, (_, i) => {
      const a = i * Math.PI / 5;
      const r = this.size * (1.84 + i % 2 * 0.53);
      return { kind, x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, size: this.size * 0.43, yaw: a, collected: false };
    });
  }

  private launch() {
    const d = Math.hypot(this.vx, this.vz);
    if (d > 0.1) {
      // Sky snacks follow the takeoff direction, within reach for a single drag.
      const speed = (3.45 + this.size * 0.95) * 1.7;
      this.trail = Array.from({ length: 7 }, (_, i) => {
        const travel = (i + 1) * speed * 0.107;
        return {
          kind: this.worldId === 4 ? 'spark' : 'berry', size: this.size * 0.4,
          x: this.x + this.vx * travel / d, z: this.z + this.vz * travel / d, yaw: 0, collected: false
        };
      });
    }
    this.flight = 1;
    this.jumps++;
    this.boostTime = 1.35;
    this.lastPad = this.time;
    this.signal('jump');
  }

  private animateTargets() {
    const { scale, radius, center } = this.island;
    for (const t of this.targets) {
      if (t.collected) continue;
      const a = this.time * 1.8 + t.index * 1.7;
      if (this.mission === 'crab' || this.mission === 'baby') {
        t.x = t.origin.x + Math.sin(a) * scale * (this.mission === 'crab' ? 1.6 : 0.65);
        t.z = t.origin.z + Math.cos(a) * scale * 0.52;
      }
      if (this.mission === 'shell') {
        t.x = t.origin.x + (wave(this.time, (t.z - center) / radius) - 0.56) * 8 * scale;
      }
    }
    if (!this.boss) return;
    const b = this.boss;
    if (this.mission === 'boss') {
      // The giant plays chase, then turns back for a cuddle. No countdown.
      const speed = this.biome.friend === 'fin' ? 0.41 : 0.34;
      const a = this.sinceTask * speed;
      const r = radius * Math.max(0.14, 0.62 - a * 0.048);
      const turn = a - 0.84;
      const curve = [Math.sin(turn * 2), Math.cos(turn), Math.sin(turn * 3), Math.cos(turn * 2), Math.sin(turn * 4)][this.worldId];
      b.x = Math.cos(turn) * r;
      b.z = center + (Math.sin(turn) * 0.77 + curve * 0.23) * r;
      if (distance(this, b) < b.size * 1.72) this.magnet = Math.max(this.magnet, 0.25);
    } else {
      b.x = b.origin.x + Math.sin(this.time * 0.8) * scale * 1.5;
      b.z = b.origin.z - radius * Math.min(1, this.earned / 12);
      if (distance(this, b) < b.size * 0.69 && this.time - this.lastPad > 1.9) {
        this.launch();
        this.scatter(this.biome.small[0], b.x, b.z);
      }
    }
    b.yaw = Math.atan2(this.x - b.x, this.z - b.z);
  }

  private freeBounds() {
    // All bridges work in both directions in the sandbox, even after a victory.
    for (let i = 0; i < 2; i++) {
      const current = this.zones[i], next = this.zones[i + 1];
      if (this.z < current.center - current.radius + 0.68 * current.scale && this.z > next.center + next.radius - 0.68 * next.scale
        && Math.abs(this.x) < 4.5 * current.scale) {
        this.x = clamp(this.x, -2.61 * current.scale, 2.61 * current.scale);
        this.zone = this.z > next.center + next.radius ? i : i + 1;
        return;
      }
    }
    for (let i = 0; i < 3; i++) {
      const zone = this.zones[i];
      if (Math.hypot(this.x, this.z - zone.center) <= zone.radius) {
        this.zone = i;
        return;
      }
    }
    this.bounds();
  }

  private bounds() {
    const { center, radius, scale } = this.island;
    const crossing = this.mission === 'gate' && this.z < center - radius * 0.96;
    if (crossing && Math.abs(this.x) < 4.5 * scale) {
      this.x = clamp(this.x, -2.4 * scale, 2.4 * scale);
      return;
    }
    const r = Math.hypot(this.x, this.z - center);
    if (r > radius) {
      this.x *= radius / r;
      this.z = center + (this.z - center) * radius / r;
    }
  }

  private contacts() {
    const reach = this.size * (0.76 + this.assist * 0.36 + (this.magnet > 0 ? 1.65 : 0));
    this.reach.radius = reach;
    this.hits.length = 0;
    // All Rapier sensors are fixed. The query tree is built just once per level.
    this.world.intersectionsWithShape({ x: this.x, y: 0, z: this.z }, identity, this.reach, collider => {
      const t = this.sensors.get(collider.handle);
      if (t && !t.collected) this.hits.push(t);
      return true;
    });
    for (const item of this.hits) {
      if (item.size <= this.size || this.magnet > 0 && item.size <= this.size * 1.18) {
        this.pickup(item);
      } else if (!this.bounce && !this.flight && !this.knocked.has(item) && distance(this, item) < this.size * 0.44 + item.size * 0.37) {
        this.knocked.add(item);
        this.bounce = 0.36;
        this.vx = (this.x - item.x) * 3;
        this.vz = (this.z - item.z) * 3;
        this.signal('bump', item);
      }
    }
    for (const t of this.gift) if (!t.collected && distance(this, t) < reach + this.size * 0.3) this.pickup(t);
    if (this.flight) {
      for (const t of this.trail) if (!t.collected && distance(this, t) < reach + this.size * 0.68) this.pickup(t);
    } else this.trail.length = 0;
    for (const t of this.targets) {
      if (!t.collected && distance(this, t) <= this.size * (0.77 + this.assist + (this.magnet > 0 ? 0.5 : 0)) + t.size * 0.43) {
        this.hitTarget(t);
        break;
      }
    }
  }

  step(dx: number, dz: number) {
    if (this.done) return;
    this.time += dt;
    this.sinceTask += dt;
    const pressure = Math.hypot(dx, dz);
    this.idle = pressure < 0.03 ? this.idle + dt : 0;
    this.assist = this.free ? 0 : clamp((this.sinceTask - 7) / 9, 0, 1);
    this.boostTime = Math.max(0, this.boostTime - dt);
    this.bounce = Math.max(0, this.bounce - dt);
    this.flight = Math.max(0, this.flight - dt * 1.14);
    this.magnet = Math.max(0, this.magnet - dt);
    this.animateTargets();
    const next = this.next;
    let ux = dx / Math.max(1, pressure), uz = dz / Math.max(1, pressure);
    if (next && (pressure || this.idle > 12)) {
      const d = Math.max(0.01, distance(this, next));
      const pull = clamp(1 - d / (this.size * 4.6), 0, 0.55);
      const strength = Math.max(pull, this.assist * 0.92);
      ux = (1 - strength) * ux + strength * (next.x - this.x) / d;
      uz = (1 - strength) * uz + strength * (next.z - this.z) / d;
    }
    const { center, radius, scale } = this.island;
    const v = (this.z - center) / radius, u = this.x / radius;
    const wet = Math.abs(u - river(v)) < 0.109;
    this.flow = false;
    let speed = (3.45 + this.size * 0.95) * (this.boostTime ? 1.7 : 1);
    if (this.worldId === 1 && wet) {
      this.flow = true;
      if (ux || uz) {
        speed *= 1.23;
        uz -= 0.24;
        ux -= 0.28 * Math.cos(v * 6.8);
      }
    }
    if (this.worldId === 2 && Math.abs(u) > wave(this.time, v) && this.time - this.lastPad > 1.75) {
      this.waveCount++;
      this.scatter('shell', this.x, this.z);
      this.lastPad = this.time;
      this.magnet = 2.3;
      this.signal('surprise');
    }
    if (this.worldId === 4 && wet && this.time - this.lastPad > 2.4 && pressure) this.launch();
    if (this.bounce < 0.257) {
      const grip = this.worldId === 3 ? 0.12 : 0.23;
      this.vx += (ux * speed - this.vx) * grip;
      this.vz += (uz * speed - this.vz) * grip;
    }
    const oldX = this.x, oldZ = this.z;
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    if (this.free) this.freeBounds();
    else this.bounds();
    const dist = Math.hypot(this.x - oldX, this.z - oldZ);
    this.travelled += dist;
    if (this.worldId === 3) {
      this.snow += dist;
      this.loot += dist * 0.002 / scale;
    }
    let tail: Point = this;
    for (const f of this.followers) {
      const d = distance(tail, f);
      const gap = this.size * (tail === this ? 1.06 : 0.63);
      if (d > gap) {
        f.x += (tail.x - f.x) * (1 - gap / d);
        f.z += (tail.z - f.z) * (1 - gap / d);
      }
      tail = f;
    }
    this.contacts();
    const part = Math.min(1, this.searchProgress * 0.79 + Math.min(0.21, this.loot));
    const target = this.island.scale + (this.goal - this.island.scale) * part;
    if (this.free) {
      this.size += (Math.min(9, 1 + this.loot * 0.96) - this.size) * 0.13;
      while (this.regrow.length && this.regrow[0].at < this.time) {
        const { item } = this.regrow.shift()!;
        item.collected = false;
      }
    }
    else this.size += Math.max(0, target - this.size) * 0.14;
  }
}
