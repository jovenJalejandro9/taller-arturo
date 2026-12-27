import RAPIER from '@dimforge/rapier3d-compat';
import { SeededRng } from '@arturo/game-core';
import { courses, missions, river, wave, worlds, zoneSizes, type Mission } from './content';

import { Ball, dt, gravity, type Point } from './rolling';
import { Relief, ramps } from './relief';
import { arena, rules, type Difficulty, type Mode } from './rules';
import { Rival, gain } from './duel';
export { dt };
export interface Item extends Point {
  kind: string; size: number; yaw: number; collected: boolean; plantedAt?: number;
}
export interface Target extends Item {
  origin: Point; index: number;
}
export interface Zone { center: number; radius: number; items: Item[]; scale: number; field: Relief }
export type Signal = 'pop' | 'bump' | 'jump' | 'task' | 'goal' | 'bridge' | 'win' | 'boost' | 'surprise' | 'rainbow' | 'land' | 'finish';
export const stickRadius = 48;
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
  herd: [0, 1, 3, 5, 6, 8], palm: [0, 2, 4, 5, 7, 8], build: [0, 1, 3, 4, 6, 8],
  slalom: [0, 1, 3, 5, 7, 8], tracks: [0, 1, 2, 4, 5, 7, 8],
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
    const field = new Relief(center, radius, i);
    zones.push({ center, radius, scale, items, field });
    const add = (kind: string, x: number, z: number, size: number) => {
      const item = { kind, x, z, size, yaw: rng.range(-0.74, 0.74), collected: false };
      const sensor = world.createCollider(RAPIER.ColliderDesc.ball(size * 0.41).setSensor(true).setTranslation(x, field.height(x, z) + size * 0.41, z));
      sensors.set(sensor.handle, item);
      items.push(item);
    };
    if (!i) {
      for (let n = 0; n < 8; n++) add(biome.small[n % biome.small.length], 1.28 + n * 1.26, Math.sin(n) * 0.27, 0.59 + n * 0.038);
      add(biome.medium[2], level % 4 === 0 ? -5.6 : -2.85, -1.7, 1.52);
    }
    // Clusters and clearings at several scales, including toys to come back for after growing.
    for (let j = 0; j < 420; j++) {
      const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * (radius - 1.7 * scale);
      const x = Math.sin(a) * r, z = center + Math.cos(a) * r;
      const large = j < 61, medium = j < 133;
      if (Math.abs(x) < scale * 2 && Math.abs(z - center) > radius * 0.75) continue;
      if (!i && ((x > -1 && x < 11 && Math.abs(z) < 1.4) || Math.hypot(x, z) < 3.2)) continue;
      if (ramps.some(r => Math.abs(x / radius - r.u) < r.width * 0.84 &&
        (z - center) / radius < r.v + 0.024 && (z - center) / radius > r.v - 1.65 * r.run)) continue;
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

export class Game extends Ball {
  readonly rivals: Rival[] = [];
  readonly limit: number | null;
  private ticks = 0;
  outcome: 'won' | 'timeout' | 'outgrown' | null = null;
  landings = 0;
  get timer() { return this.free || this.limit === null ? null : Math.max(0, this.limit - this.time); }
  get free() { return this.mode === 'free'; }
  get challenge() { return arena(this.mode); }
  get rules() { return rules[this.difficulty]; }
  floor(x: number, z: number) {
    for (const zone of this.zones) {
      if (Math.abs(z - zone.center) <= zone.radius) return zone.field.height(x, z);
    }
    return 0;
  }

  teleport(x: number, z: number) {
    this.x = x;
    this.z = z;
    this.vx = this.vz = this.bounce = 0;
    this.trail.length = 0;
    this.bounds();
    this.ground(this.island.field);
  }

  readonly worldId: number;
  readonly biome;
  readonly course;
  readonly zones: Zone[];
  readonly finale: boolean;
  readonly total: number;
  readonly world = new RAPIER.World({ x: 0, y: -gravity, z: 0 });
  private sensors = new Map<number, Item>();
  private reach = new RAPIER.Ball(1);
  private hits: Item[] = [];
  private lastPickup = -5;
  private sinceTask = 0;
  private lost = 0;
  private earned = 0;
  private loot = 0;
  private searchProgress = 0;
  private regrow: { item: Item; at: number }[] = [];
  private trail: Item[] = [];
  private airCatch = 0;
  rainbows = 0;
  gift: Item[] = [];
  playToys: Item[] = [];
  get airborne() { return this.trail; }
  private rng: SeededRng;
  private lastPad = -2;
  private knocked = new Set<Item>();
  impact = { x: 0, z: 0 };
  thrust = 0;
  time = 0;
  travelled = 0;
  idle = 0;
  count = 0;
  combo = 0;
  boostTime = 0;
  recharge = 0;
  bounce = 0;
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

  constructor(readonly level: number, seed: number, public mode: Mode = 'campaign',
    private signal: (type: Signal, item?: Item) => void = () => { }, checkpoint = 0,
    readonly difficulty: Difficulty = 'peque') {
    super();
    this.limit = mode === 'timeAttack' ? 90 : mode === 'campaign' && difficulty === 'maestro'
      ? [225, 235, 245, 255][(level - 1) % 4] : null;
    this.worldId = Math.floor((level - 1) / 4);
    this.biome = worlds[this.worldId];
    this.course = courses[level - 1];
    this.finale = level % 4 === 0;
    this.rng = new SeededRng(seed + level);
    this.world.timestep = dt;
    this.zones = populate(level, seed, this.world, this.sensors);
    this.total = this.sensors.size;
    if (this.free) this.preparePlayground();
    else if (this.challenge) {
      if (this.mode === 'duel') {
        this.rivals.push(new Rival(-1), new Rival(1));
        for (const rival of this.rivals) rival.ground(this.island.field);
      }
    } else {
      if (checkpoint === 1 || checkpoint === 2) {
        this.zone = this.stars = checkpoint;
        this.size = this.island.scale;
        this.z = this.island.center + this.island.radius - this.size;
      }
      this.beginTask();
    }
    this.ground(this.island.field);
  }

  get island() { return this.zones[this.zone]; }
  get goal() { return this.challenge ? this.rules.goal : zoneSizes[this.zone + 1]; }
  get reachRadius() { return this.size * (0.76 + this.assist * 0.36 + (this.magnet > 0 ? 1.65 : 0)); }
  get progress() {
    if (this.challenge) return Math.min(1, (this.size - 1) / (this.goal - 1));
    return this.free ? (this.size - 1) / 8 : Math.min(1, (this.zone + (this.size - this.island.scale) / (this.goal - this.island.scale)) / 3); }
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
    this.sinceTask = 0;
    if (this.finale && !this.phase) {
      this.boss = this.target('king' + this.worldId, -2.25 * scale, this.z - 2.45 * scale, this.goal * 1.32);
    }
    if (this.phase < 2) {
      this.mission = this.course[2 + this.zone * 2 + this.phase] as Mission;
      const pattern = (this.course[1] + this.zone + 2 * this.phase) % paths.length;
      const mirror = (this.phase ? -1 : 1) * (this.zone % 2 ? -1 : 1);
      const shape = paths[pattern];
      const points = [...(formations[this.mission]?.map(i => shape[i]) ?? shape)];
      if (this.rules.extra >= 1) points.push([28, 4]);
      if (this.rules.extra >= 2) points.push([58, 46]);
      const kind = missions[this.mission][1];
      const big = ['arch', 'jump', 'geyser', 'fire', 'break', 'totem', 'palm', 'slalom', 'tracks'].includes(this.mission);
      this.targets = points.map(([u, v], i) => {
        const lane = this.mission === 'slalom' || this.mission === 'tracks';
        const x = lane ? radius * mirror * (i % 2 ? 0.49 : 0.08) : radius * mirror * u * 0.01;
        const z = center + radius * (lane ? 0.64 - i * 1.33 / (points.length - 1) : v * 0.01);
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
      this.boss = this.target('king' + this.worldId, this.x, this.z - 4.5 * this.size, this.goal * 0.89);
      this.targets = [this.boss];
    }
  }

  boost() {
    if (this.done || this.recharge > 0) return;
    this.recharge = 6;
    this.boostTime = Math.max(this.boostTime, 1.65);
    this.signal('boost');
  }

  continueFree() {
    this.mode = 'free';
    this.done = false;
    this.targets = [];
    this.boss = null;
    this.gift = [];
    this.lost = this.assist = this.idle = 0;
    this.preparePlayground();
    for (const zone of this.zones) for (const item of zone.items) {
      if (item.collected) this.regrow.push({ item, at: this.time + 29 });
    }
    this.loot = Math.max(0, (this.size - 1) / 0.96);
  }

  private preparePlayground() {
    const kind = ['mushroom', 'drum', 'pearl', 'ice', 'geyser'][this.worldId];
    this.playToys = this.zones.flatMap(({ radius, scale, center }) =>
      [[0, 0.61], [-0.48, 0.29], [0.48, 0.29], [0, 0], [-0.37, -0.5], [0.37, -0.5]].map(([u, v]) => ({
        kind, x: u * radius, z: center + v * radius, size: 1.45 * scale, yaw: 0, collected: false,
      })));
  }

  private pickup(item: Item) {
    item.collected = true;
    this.count++;
    this.load(item);
    if (this.free && !this.gift.includes(item) && !this.trail.includes(item)) this.regrow.push({ item, at: this.time + 29 });
    this.combo = this.time - this.lastPickup < 0.85 ? Math.min(10, this.combo + 1) : 0;
    this.lastPickup = this.time;
    this.loot += this.challenge ? gain(item, this.size) : 0.005 + 0.004 * item.size / this.size;
    this.signal('pop', item);
    if (this.trail.includes(item) && ++this.airCatch === 5) {
      this.rainbows++;
      this.boostTime = Math.max(this.boostTime, 2.4);
      this.magnet = Math.max(this.magnet, 3);
      this.signal('rainbow', item);
    }
  }

  private hitTarget(t: Target) {
    const task = this.mission;
    t.collected = true;
    this.sinceTask = 0;
    this.earned++;
    this.searchProgress = Math.min(1, (this.phase + 1 - this.remaining / this.targets.length) * 0.5);
    if (task === 'baby' || task === 'crab' || task === 'herd' || (task === 'tracks' && this.remaining % 3 === 0)) {
      this.followers.unshift({ x: t.x, z: t.z, kind: task === 'crab' ? 'crab' : this.biome.friend });
    }
    if (task === 'build' || task === 'palm') {
      this.effects.push({ ...t, kind: task === 'build' ? 'castle' : 'palm', plantedAt: this.time, size: this.size * 1.25 });
      this.scatter(task === 'build' ? 'starfish' : 'fruit', t.x, t.z);
      this.magnet = Math.max(this.magnet, 1.4);
    }
    if (task === 'slalom' && this.next) {
      const dx = this.next.x - t.x, dz = this.next.z - t.z;
      this.boostTime = Math.max(this.boostTime, 2.1);
      this.gift = Array.from({ length: 10 }, (_, i) => ({
        kind: 'ice', x: t.x + dx * (i + 1) / 11, z: t.z + dz * (i + 1) / 11,
        size: this.size * 0.48, yaw: 0, collected: false,
      }));
    }
    if (task === 'jump' || task === 'geyser' || task === 'arch') this.launch();
    if (task === 'sing' || task === 'totem' || task === 'fire' || task === 'break' || task === 'snowman') {
      // A drumbeat, a small eruption or a pile of logs shakes loose the surrounding snacks.
      const snack = task === 'fire' ? 'spark' : task === 'break' ? 'berry' : task === 'snowman' ? 'snow' : 'fruit';
      this.scatter(snack, t.x, t.z);
    }
    if (task === 'sing' || task === 'ice' || task === 'fruit') this.boostTime = Math.max(1.15, this.boostTime);
    if (task === 'totem' || task === 'pearl' || task === 'flake') this.magnet = Math.max(3.4, this.magnet);
    if (['bloom', 'fire', 'snowman', 'sing'].includes(task)) {
      this.effects.push({ ...t, plantedAt: this.time, kind: task === 'fire' ? 'geyser' : task === 'bloom' ? 'tree' : task === 'snowman' ? 'pine' : 'totem' });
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
        this.magnet = Math.max(4, this.magnet);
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
    this.airCatch = 0;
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
    this.kick(Math.sqrt(2 * gravity * 1.24 * this.size));
    this.jumps++;
    this.boostTime = Math.max(1.35, this.boostTime);
    this.lastPad = this.time;
    this.signal('jump');
  }

  private animateTargets() {
    const { scale, radius, center } = this.island;
    for (const t of this.targets) {
      if (t.collected) continue;
      const a = this.time * 1.8 + t.index * 1.7;
      if (this.rules.flee && this.phase < 2 && ['egg', 'baby', 'crab', 'herd', 'fruit', 'pearl', 'flake', 'ice', 'bone'].includes(this.mission)) {
        const d = distance(t, this);
        if (d < 4.7 * this.size) {
          const step = dt * this.rules.flee * (3.45 + this.size * 0.95) / Math.max(0.01, d);
          t.x += (t.x - this.x) * step;
          t.z += (t.z - this.z) * step;
          const range = Math.max(1, distance(t, t.origin) / (scale * 2.45));
          t.x = t.origin.x + (t.x - t.origin.x) / range;
          t.z = t.origin.z + (t.z - t.origin.z) / range;
          t.yaw = Math.atan2(t.x - this.x, t.z - this.z);
        } else {
          t.x += (t.origin.x - t.x) * dt;
          t.z += (t.origin.z - t.z) * dt;
        }
        continue;
      }
      if (this.mission === 'herd') {
        const gallop = this.time * 0.83 + t.index * 0.67;
        t.x = t.origin.x + Math.sin(gallop) * scale * 2.25;
        t.z = t.origin.z + Math.sin(2 * gallop) * scale;
        t.yaw = Math.atan2(Math.cos(gallop), Math.cos(2 * gallop));
      }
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
      const a = this.sinceTask * [0.69, 0.76, 0.71, 0.73, 0.8][this.worldId];
      const r = this.size * Math.max(1.3, 4.5 - a * 0.29);
      const curve = [0, Math.sin(a * 3), -Math.sin(a * 2), Math.sin(a), Math.sin(a * 4)][this.worldId];
      // Start in view of the chest. Loop around the landing in smaller arcs,
      // leaving room for a child to cut across the circle and catch up early.
      b.x = b.origin.x + (this.worldId % 2 ? -1 : 1) * Math.sin(a) * r;
      b.z = b.origin.z + this.size * 4.5 - Math.cos(a) * r + curve * this.size * 0.31;
    } else {
      b.x = b.origin.x + Math.sin(this.time * 0.8) * scale * 0.85;
      b.z = b.origin.z - radius * Math.min(1, this.earned / 12);
      if (this.size < b.size && !this.flight && distance(this, b) < b.size * 0.69 && this.time - this.lastPad > 1.9) {
        this.rebound(b, 1.65);
        this.launch();
        this.scatter(this.biome.small[0], b.x, b.z);
      }
    }
    b.yaw = Math.atan2(this.x - b.x, this.z - b.z);
  }

  private bounds() {
    // Stay on the nearest point of the playable surface. At a bridge mouth
    // sliding along the bank is often closer than snapping to the rail.
    const { x, z } = this;
    let best = Infinity;
    for (let i = 0; i < this.zones.length; i++) {
      const { center, radius, scale } = this.zones[i];
      if (this.free || i === this.zone) {
        const d = Math.hypot(x, z - center);
        if (d <= radius) {
          this.x = x;
          this.z = z;
          this.zone = i;
          return;
        }
        if (d - radius < best) {
          best = d - radius;
          this.x = x * radius / d;
          this.z = center + (z - center) * radius / d;
        }
      }
      const next = this.zones[i + 1];
      if (!next || (!this.free && (this.mission !== 'gate' || i !== this.zone))) continue;
      const bx = clamp(x, -2.5 * scale, 2.5 * scale);
      const bz = clamp(z, next.center + next.radius - 2.6 * next.scale, center - radius + scale);
      const d = Math.hypot(x - bx, z - bz);
      if (d < best) {
        best = d;
        this.x = bx;
        this.z = bz;
      }
    }
  }

  private rebound(item: Item, strength = 1) {
    this.bounce = 0.36;
    const d = distance(this, item), speed = Math.hypot(this.vx, this.vz);
    const nx = d ? (this.x - item.x) / d : speed ? -this.vx / speed : 1;
    const nz = d ? (this.z - item.z) / d : speed ? -this.vz / speed : 0;
    this.impact = { x: nx, z: nz };
    const normal = this.vx * nx + this.vz * nz;
    const recoil = Math.max(1.7 + this.size, -normal * 0.77) * strength * this.rules.push;
    const impulse = Math.max(0, recoil - normal);
    this.vx += impulse * nx;
    this.vz += impulse * nz;
    this.signal('bump', item);
  }

  private contacts() {
    const reach = this.reachRadius;
    // Let a small child push past an obstacle. A fresh approach can bounce again.
    for (const t of this.knocked) {
      if (t.collected || distance(this, t) > 1.65 * (this.size + t.size)) this.knocked.delete(t);
    }
    this.reach.radius = reach;
    this.hits.length = 0;
    // All Rapier sensors are fixed. The query tree is built just once per level.
    this.world.intersectionsWithShape({ x: this.x, y: this.base + this.size / 2, z: this.z }, identity, this.reach, collider => {
      const t = this.sensors.get(collider.handle);
      if (t && !t.collected) this.hits.push(t);
      return true;
    });
    for (const item of this.hits) {
      if (item.size <= this.size || this.magnet > 0 && item.size <= this.size * 1.18) {
        this.pickup(item);
      } else if (!this.bounce && !this.flight && !this.knocked.has(item) && distance(this, item) < this.size * 0.44 + item.size * 0.37) {
        this.knocked.add(item);
        this.rebound(item, item.kind === this.biome.friend ? 1.18 : 1);
      }
    }
    for (const t of this.gift) if (!t.collected && distance(this, t) < reach + this.size * 0.3) this.pickup(t);
    for (const t of this.playToys) {
      if (t.collected || this.height > t.size || distance(this, t) > this.size * 0.6 + t.size * 0.45) continue;
      this.pickup(t);
      if (t.kind === 'mushroom' || t.kind === 'geyser') this.launch();
      if (t.kind === 'drum') this.scatter('fruit', t.x, t.z);
      if (t.kind === 'pearl') this.scatter('shell', t.x, t.z);
      if (t.kind === 'drum' || t.kind === 'pearl') this.magnet = Math.max(4, this.magnet);
      if (t.kind === 'ice') this.boostTime = Math.max(2.4, this.boostTime);
    }
    if (this.flight) {
      for (const t of this.trail) if (!t.collected && distance(this, t) < reach + this.size * 0.68) this.pickup(t);
    } else this.trail.length = 0;
    for (const t of this.targets) {
      if (this.mission === 'gate') {
        const bank = this.zones[this.zone + 1];
        if (Math.hypot(this.x, this.z - bank.center) > bank.radius) continue;
      }
      const pull = this.magnet > 0 && this.mission !== 'boss' ? 0.5 : 0;
      if (!t.collected && this.height <= t.size + pull * this.size && distance(this, t) <= this.size * (0.77 + this.assist * 0.65 + pull) + t.size * 0.43) {
        this.hitTarget(t);
        break;
      }
    }
  }

  private finish(outcome: NonNullable<Game['outcome']>) {
    this.outcome = outcome;
    this.done = true;
    this.signal('finish');
  }

  private compete() {
    this.size += (1 + this.loot - this.size) * 0.095;
    if (this.size >= this.goal) return this.finish('won');
    if (this.mode !== 'duel') return;
    for (const r of this.rivals) {
      if (r.absorbed) continue;
      r.update(this.island, this.rules.pace);
      if (r.size >= this.goal) return this.finish('outgrown');
      if (Math.hypot(r.x - this.x, r.z - this.z, r.base - this.base) > (r.size + this.size) * 0.52) continue;
      const trophy = this.target(r.side < 0 ? 'tri' : 'hatchling', r.x, r.z, r.size);
      if (this.size > r.size) {
        r.absorbed = true;
        this.pickup(trophy);
        this.loot += r.size * 0.26;
      } else if (!this.bounce) this.rebound(trophy);
    }
    if (this.rivals.every(r => r.absorbed)) this.finish('won');
  }

  step(dx: number, dz: number) {
    if (this.done) return;
    this.time = ++this.ticks * dt;
    if (this.timer === 0) return this.finish('timeout');
    this.sinceTask += dt;
    const pressure = Math.hypot(dx, dz);
    this.idle = pressure < 0.03 ? this.idle + dt : 0;
    this.recharge = Math.max(0, this.recharge - dt);
    this.boostTime = Math.max(0, this.boostTime - dt);
    // Keep dragging past the stick rim for turbo without lifting the finger.
    if (pressure >= 1.8 && !this.boostTime && !this.recharge) this.boost();
    this.bounce = Math.max(0, this.bounce - dt);
    this.magnet = Math.max(0, this.magnet - dt);
    this.animateTargets();
    const next = this.next;
    let ux = dx / Math.max(1, pressure), uz = dz / Math.max(1, pressure);
    if (next && this.difficulty === 'peque') {
      const d = Math.max(0.01, distance(this, next));
      const tx = (next.x - this.x) / d, tz = (next.z - this.z) / d;
      // Judge the finger, not our own steering. Keep the help through pickups,
      // gates and short lifts until the child is steering towards a goal again.
      const along = ux * tx + uz * tz;
      this.lost = clamp(this.lost + dt * (0.8 - along) * (along > 0.9 ? 2 : 1), 0, 10);
      this.assist = clamp(Math.max((this.lost - 6.5) / 3.5, (this.sinceTask - 8) / 7), 0, 1);
      if (pressure >= 0.03 || this.assist > 0.35) {
        const pull = clamp(1 - d / (this.size * 4.6), 0, 0.55);
        const strength = Math.max(pull, this.assist * (this.mission === 'gate' ? 0.98 : 0.81));
        ux = (1 - strength) * ux + strength * tx;
        uz = (1 - strength) * uz + strength * tz;
      }
    }
    const { center, radius, scale } = this.island;
    const v = (this.z - center) / radius, u = this.x / radius;
    const wet = Math.abs(v) <= 1 && Math.abs(u - river(v)) < 0.109;
    this.flow = false;
    this.thrust += ((this.boostTime ? 1 : 0) - this.thrust) * (1 - Math.exp(-dt * (this.boostTime ? 8 : 5)));
    let speed = (3.45 + this.size * 0.95) * (1 + 0.7 * this.thrust);
    if (this.worldId === 1 && wet) {
      this.flow = true;
      if (ux || uz) {
        speed *= 1.23;
        uz -= 0.24;
        // A straight current at the two landings keeps even a tiny ball
        // from being pinned against the bank beside the bridge.
        ux -= 0.28 * Math.cos(v * 6.8) * clamp((0.93 - Math.abs(v)) * 10, 0, 1);
      }
    }
    if (this.worldId === 2 && Math.abs(u) > wave(this.time, v) && this.time - this.lastPad > 1.75) {
      this.waveCount++;
      this.scatter('shell', this.x, this.z);
      this.lastPad = this.time;
      this.magnet = Math.max(2.3, this.magnet);
      this.signal('surprise');
    }
    if (this.worldId === 4 && wet && this.time - this.lastPad > 2.4 && (ux || uz)) this.launch();
    const driving = Math.hypot(ux, uz) > 0.02;
    const traction = this.worldId === 3 ? 0.57 : 1;
    const response = this.bounce >= 0.257 ? 0 : (driving ? 11 : 4.3) * traction;
    const oldX = this.x, oldZ = this.z;
    this.drive(this.island.field, ux * speed, uz * speed, response);
    this.bounds();
    const contact = this.settle(this.island.field);
    if (contact === 'jump') {
      this.jumps++;
      this.signal('jump');
    } else if (contact === 'land') {
      this.landings++;
      this.signal('land');
    }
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
    if (this.challenge) return this.compete();
    const part = Math.min(1, this.searchProgress * 0.79 + Math.min(0.21, this.loot));
    const target = this.island.scale + (this.goal - this.island.scale) * part;
    if (this.free) {
      this.size += (Math.min(9, 1 + this.loot * 0.96) - this.size) * 0.095;
      let restored = 0;
      while (restored < this.regrow.length && this.regrow[restored].at < this.time) {
        this.regrow[restored++].item.collected = false;
      }
      if (restored) this.regrow.splice(0, restored);
    }
    else this.size += Math.max(0, target - this.size) * 0.095;
  }
}
