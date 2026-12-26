import { SeededRng } from '@arturo/game-core';

export const powers = ['bolt', 'eggs', 'meteor'] as const;
export type Power = typeof powers[number];
export type Point = { x: number; y: number };
export type Arena = { width: number; height: number; top: number };
export type Event = 'zap' | 'gem' | 'apple' | 'hit' | 'super' | 'boom' | 'combo' | 'boss';
type Kind = 'slime' | 'compy' | 'roller' | 'bubble' | 'spino';
type Enemy = Point & { kind: Kind; hp: number; speed: number; phase: number; flash: number; eggCooldown: number };
type Drop = Point & { kind: 'apple' | 'gem'; age: number; color: number };
type Burst = Point & { age: number; big: boolean };
type Scene = 'MENU' | 'PLAYING' | 'UPGRADE' | 'LEVEL_CLEAR';

export const bossHealth = 48;
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const position = ({ x, y }: Point) => ({ x, y });
const radius = (e: Enemy) => e.kind === 'spino' ? 77 : 25;

function moveTo(p: Point, to: Point, step: number) {
  const scale = step / (distance(p, to) || 1);
  p.x += (to.x - p.x) * scale;
  p.y += (to.y - p.y) * scale;
}

export class Battle {
  scene: Scene = 'MENU';
  time = 0;
  kills = 0;
  score = 0;
  hearts = 5;
  xp = 0;
  xpLevel = 1;
  powers = { bolt: 1, eggs: 1, meteor: 1 };
  player: Point;
  facing = 1;
  moving = false;
  invulnerable = 0;
  rescues = 0;
  superTime = 0;
  enemies: Enemy[] = [];
  drops: Drop[] = [];
  bursts: Burst[] = [];
  bolt: { points: Point[]; time: number } = { points: [], time: 0 };
  meteor?: Point & { time: number };
  boss?: Enemy;
  wave?: Point & { age: number; hit: boolean };
  private nextWave = 0;
  private nextSpawn = 0.6;
  private nextBolt = 1;
  private nextMeteor = 1.65;
  private nextFruit = 6;
  private rng: SeededRng;

  constructor(public level: number, public area: Arena, seed: number, private emit: (event: Event) => void) {
    this.rng = new SeededRng(seed);
    this.player = { x: area.width / 2, y: (area.height + area.top) / 2 };
  }

  start() {
    this.scene = 'PLAYING';
    for (let i = 0; i < 10; i++) this.spawn(i / 10, true);
    this.fruit();
  }

  resize(area: Arena) {
    const points = [this.player, ...this.enemies, ...this.drops, ...this.bursts, ...this.bolt.points];
    if (this.meteor) points.push(this.meteor);
    if (this.wave) points.push(this.wave);
    for (const p of points) {
      p.x *= area.width / this.area.width;
      p.y = area.top + (p.y - this.area.top) * (area.height - area.top) / (this.area.height - this.area.top);
    }
    this.area = area;
    this.keepInside(this.player, 65);
  }

  private keepInside(p: Point, margin: number) {
    p.x = clamp(p.x, margin, this.area.width - margin);
    p.y = clamp(p.y, this.area.top + margin, this.area.height - margin);
  }

  get goal() { return [25, 36, 18][this.level - 1]; }
  get progress() {
    const duration = [45, 55, 24][this.level - 1];
    return Math.min(1, Math.max(this.time / duration, this.kills / this.goal));
  }
  get xpGoal() { return 3 + this.xpLevel * 2; }
  get eggs() {
    const count = this.powers.eggs + 1;
    return Array.from({ length: count }, (_, i) => {
      const angle = this.time * (2 + count * 0.4) + i * Math.PI * 2 / count;
      return { x: this.player.x + Math.cos(angle) * 92, y: this.player.y + Math.sin(angle) * 87 };
    });
  }

  private spawn(turn: number, initial = false) {
    const { width, height, top } = this.area;
    const a = turn * 2 * Math.PI;
    const dx = Math.cos(a), dy = Math.sin(a);
    const r = initial ? this.rng.range(0.69, 0.92) : 1 / Math.max(Math.abs(dx), Math.abs(dy)) + 0.08;
    const kinds: Kind[] = this.level === 1 ? ['slime', 'compy'] :
      this.level === 2 ? ['bubble', 'roller'] : ['roller', 'compy', 'bubble', 'slime'];
    const kind = this.rng.pick(kinds);
    this.enemies.push({
      kind, hp: kind === 'roller' ? 3 : 2,
      x: width / 2 * (1 + dx * r), y: top + (height - top) / 2 * (1 + dy * r),
      phase: this.rng.range(0, 6), speed: this.rng.range(46, 74) + this.level * 9,
      flash: 0, eggCooldown: 0,
    });
  }

  spawnBoss() {
    if (this.boss || this.level !== 3 || this.scene !== 'PLAYING') return;
    const { width, height, top } = this.area;
    this.boss = {
      x: this.player.x < width / 2 ? width - 125 : 125, y: top + (height - top) * 0.38,
      kind: 'spino', hp: bossHealth, flash: 0, speed: 28, phase: 0, eggCooldown: 0,
    };
    this.enemies.push(this.boss);
    this.nextWave = this.time + 0.8;
    this.emit('boss');
  }

  private fruit() {
    const { width, height, top } = this.area;
    this.drops.push({ x: this.rng.range(60, width - 60), y: this.rng.range(top + 50, height - 50),
      kind: 'apple', age: 0, color: 0 });
  }

  private damage(e: Enemy, amount: number) {
    if (e.hp <= 0) return;
    e.hp = Math.max(0, e.hp - amount);
    e.flash = 0.18;
    if (e.hp) return;
    this.kills++;
    this.score += e === this.boss ? 500 : 10;
    this.bursts.push({ ...position(e), age: 0, big: e === this.boss });
    this.drops.push({ ...position(e), kind: 'gem', age: 0, color: this.kills % 3 });
    if (this.kills % 10 === 0 && !this.boss) this.emit('combo');
  }

  private lightning() {
    const points = [position(this.player)];
    const remaining = this.enemies.filter(e => e.hp > 0);
    for (let i = 0; i <= this.powers.bolt && remaining.length; i++) {
      const from = points[i];
      remaining.sort((a, b) => distance(a, from) - distance(b, from));
      const target = remaining.shift()!;
      if (i && distance(from, target) > 370) break;
      points.push(position(target));
      this.damage(target, (i ? 1 : 2) + this.powers.bolt - 1);
    }
    this.bolt = { points, time: 0.28 };
    this.nextBolt = this.time + 1.55 - this.powers.bolt * 0.2;
    this.emit('zap');
  }

  private attack(dt: number) {
    this.bolt.time -= dt;
    if (this.time >= this.nextBolt && this.enemies.length) this.lightning();
    const eggs = this.eggs;
    for (const e of this.enemies) {
      if (e.eggCooldown > 0 || !eggs.some(egg => distance(egg, e) < radius(e) + 18)) continue;
      e.eggCooldown = 0.45;
      this.damage(e, 1 + this.powers.eggs);
      if (e !== this.boss) moveTo(e, this.player, -75);
    }
    if (!this.meteor && this.time >= this.nextMeteor) {
      const target = this.boss ?? this.enemies.find(e => e.hp > 0);
      if (target) {
        this.meteor = { ...position(target), time: 0.85 };
        this.keepInside(this.meteor, 60);
        this.nextMeteor = this.time + 3.9 - this.powers.meteor * 0.5;
      }
    }
    if (this.meteor && (this.meteor.time -= dt) <= 0) {
      for (const e of this.enemies) {
        if (distance(this.meteor, e) < this.blastRadius + radius(e)) this.damage(e, 2 + this.powers.meteor);
      }
      this.bursts.push({ ...position(this.meteor), big: true, age: 0 });
      this.meteor = undefined;
      this.emit('boom');
    }
    this.enemies = this.enemies.filter(e => e.hp > 0);
  }

  get blastRadius() { return 83 + 25 * this.powers.meteor; }
  get waveRadius() { return this.wave ? 104 + this.wave.age * 115 : 0; }

  hurt() {
    if (this.invulnerable > 0 || this.scene !== 'PLAYING') return;
    this.invulnerable = 1.5;
    this.hearts--;
    if (!this.hearts) {
      this.hearts = 5;
      this.rescues++;
      this.superTime = this.invulnerable = 3;
    }
    this.emit(this.superTime ? 'super' : 'hit');
    for (const e of this.enemies) {
      if (!this.superTime && distance(e, this.player) > 205) continue;
      moveTo(e, this.player, e === this.boss ? -60 : -155);
      this.keepInside(e, e === this.boss ? 108 : radius(e));
    }
  }

  private collect(dt: number) {
    this.drops = this.drops.filter(drop => {
      drop.age += dt;
      const d = distance(drop, this.player);
      if (drop.kind === 'apple') {
        if (d > 62 || this.hearts === 5) return drop.age < 22;
        this.hearts++;
        this.emit('apple');
      } else {
        if (drop.age < 0.32) return true;
        if (d > 34) {
          if (d < 340 || drop.age > 1.1) moveTo(drop, this.player, Math.min(d, dt * 550));
          return true;
        }
        this.score += 5;
        this.xp += this.level === 2 ? 2 : 1;
        this.emit('gem');
      }
      return false;
    });
  }

  levelUp() {
    if (this.scene !== 'PLAYING' || this.xpLevel >= 7) return;
    this.xp = Math.max(0, this.xp - this.xpGoal);
    this.xpLevel++;
    this.scene = 'UPGRADE';
  }

  choose(power: Power) {
    if (this.scene !== 'UPGRADE' || !(this.powers[power] < 3)) return;
    this.powers[power]++;
    this.scene = 'PLAYING';
  }

  win() {
    if (this.scene !== 'PLAYING') return;
    this.scene = 'LEVEL_CLEAR';
    this.wave = undefined;
    this.enemies = [];
    this.boss = undefined;
  }

  step(dt: number, dx: number, dy: number) {
    if (this.scene !== 'PLAYING') return;
    this.time += dt;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    this.superTime = Math.max(0, this.superTime - dt);
    const step = dt * 295 / Math.max(1, Math.hypot(dx, dy));
    this.moving = !!(dx || dy);
    if (dx) this.facing = Math.sign(dx);
    this.player.x += dx * step;
    this.player.y += dy * step;
    this.keepInside(this.player, 65);
    if (this.time >= this.nextSpawn && this.enemies.length < 24) {
      this.spawn(this.rng.next());
      this.nextSpawn = this.time + (this.boss ? 1.6 : 0.64 - this.level * 0.07);
    }
    if (this.time >= this.nextFruit) {
      this.fruit();
      this.nextFruit = this.time + (this.level === 2 ? 5 : 8);
    }
    this.bursts = this.bursts.filter(b => (b.age += dt) < 0.65);
    for (const e of this.enemies) {
      e.flash -= dt;
      e.eggCooldown -= dt;
      const bounce = Math.sin(this.time * 6 + e.phase);
      const speed = e.kind === 'compy' ? e.speed * (1 + bounce * 0.75) : e.speed;
      if (e !== this.boss || distance(e, this.player) > 170) moveTo(e, this.player, speed * dt);
      if (e === this.boss) this.keepInside(e, 108);
      if (e.kind === 'bubble') e.x += Math.cos(this.time * 4 + e.phase) * 95 * dt;
    }
    this.attack(dt);
    if (this.boss && !this.boss.hp) return this.win();
    for (const e of this.enemies) {
      if (distance(this.player, e) < 27 + radius(e)) this.hurt();
    }
    if (this.boss && this.time >= this.nextWave) {
      this.wave = { ...position(this.boss), age: 0, hit: false };
      this.nextWave = this.time + 6;
    }
    if (this.wave) {
      this.wave.age += dt;
      if (!this.wave.hit && this.wave.age >= 1 && Math.abs(distance(this.player, this.wave) - this.waveRadius) < 25) {
        this.hurt();
        this.wave.hit = true;
      }
    }
    this.collect(dt);
    if (this.progress >= 1) {
      if (this.level !== 3) return this.win();
      this.spawnBoss();
    }
    if (this.xp >= this.xpGoal) this.levelUp();
  }

  state() {
    return {
      game: 'dino-heroe', scene: this.scene, level: this.level, score: this.score,
      hearts: this.hearts, xp: this.xp, xpLevel: this.xpLevel, enemiesCount: this.enemies.length,
      bossActive: !!this.boss, bossHp: this.boss?.hp ?? 0, powers: this.powers,
      player: position(this.player), elapsedSeconds: this.time, kills: this.kills,
      invulnerable: this.invulnerable, rescues: this.rescues, waveRadius: this.waveRadius,
      fruit: this.drops.filter(d => d.kind === 'apple').map(position),
      gems: this.drops.filter(d => d.kind === 'gem').length, boltActive: this.bolt.time > 0,
      meteorActive: !!this.meteor, eggs: this.eggs.length,
    };
  }
}
