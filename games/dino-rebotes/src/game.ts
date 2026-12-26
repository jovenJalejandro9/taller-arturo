import { GameAudio, SeededRng } from '@arturo/game-core';

export const levels = ['Cueva de Cristales', 'Cascada Jurásica', 'Cráter Estelar'];
export const powers = ['giant', 'triple', 'magnet'] as const;
export type Power = (typeof powers)[number];
export const W = 800,
  H = 720,
  launchY = 76,
  catchY = 648,
  bucketWidth = 210;
export const saveKey = 'arturo_dino_rebotes_v1';
export type Point = { x: number; y: number };
type Peg = Point & { kind: 'blue' | 'gold' | 'green' | 'bumper'; r: number; orbit?: number };
type Ball = Point & { vx: number; vy: number; r: number; trail: Point[]; boost: number };
type RecordEntry = { stars: number; score: number };
type Effect = Point & { vx: number; vy: number; life: number; color: string; label?: string };
export const rainbow = ['#ff4e83', '#ff933a', '#ffeb44', '#6aff80', '#39eafa', '#a883ff'];
const speed = 645,
  gravity = 575;
const clamp = (x: number, max: number) => Math.max(-max, Math.min(max, x));

function layout(level: number) {
  const pegs: Peg[] = [];
  function add(x: number, y: number, kind: Peg['kind'], orbit?: number) {
    pegs.push({ x: W / 2 + x, y, kind, r: { blue: 15, green: 21, gold: 20, bumper: 29 }[kind], orbit });
  }
  if (level === 1) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        add(sign * (36 + i * 57), 199 + i * i * 4.8, i % 2 ? 'blue' : 'gold');
        add(sign * (36 + i * 57), 394 + i * i * 5.2, i === 1 || i === 4 ? 'gold' : 'blue');
      }
      add(sign * 163, 345, 'green');
      add(sign * 307, 415, 'blue');
      add(sign * 63, 535, 'blue');
    }
    add(0, 291, 'blue');
    add(0, 584, 'green');
  } else if (level === 2) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        add(sign * (41 + i * 54), 177 + i * 66, 'gold');
        add(sign * (97 + i * 54), 151 + i * 66, i === 3 ? 'green' : 'blue');
        if (i > 1) add(sign * (i * 54 - 72), 207 + i * 66, 'blue');
      }
      add(sign * 275, 207, 'bumper');
      add(sign * 70, 457, 'bumper');
    }
    add(0, 270, 'green');
    add(0, 565, 'green');
  } else {
    for (let i = 0; i < 20; i++) {
      add(0, 0, i % 2 ? 'blue' : 'gold', (i * Math.PI) / 10);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      add(98 * Math.cos(a), 367 + 98 * Math.sin(a), i % 2 ? 'gold' : 'blue');
    }
    add(0, 367, 'green');
    for (const sign of [-1, 1]) {
      add(sign * 308, 367, 'green');
      for (const y of [216, 286, 448, 518]) add(sign * 286, y, 'blue');
    }
    rotate(pegs, 0);
  }
  return pegs;
}

function rotate(pegs: Peg[], time: number) {
  for (const p of pegs) {
    if (p.orbit === undefined) continue;
    p.x = W / 2 + Math.cos(p.orbit + time * 0.24) * 202;
    p.y = 367 + Math.sin(p.orbit + time * 0.24) * 202;
  }
}

function move(b: Ball, pegs: Peg[], magnet: boolean, dt: number) {
  if (magnet) {
    let range = b.boost > 0 ? 330 : 195;
    let target: Peg | undefined;
    for (const p of pegs) {
      if (p.kind !== 'gold') continue;
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d < range) {
        range = d;
        target = p;
      }
    }
    if (target && range > 0) {
      const pull = (dt * (b.boost > 0 ? 2250 : 1350)) / range;
      b.vx += (target.x - b.x) * pull;
      b.vy += (target.y - b.y) * pull;
    }
  }
  b.boost -= dt;
  b.vy = Math.min(850, b.vy + gravity * dt);
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  let wall = false;
  if (b.x < b.r || b.x > W - b.r) {
    b.vx *= -0.91;
    b.x = Math.min(W - b.r, Math.max(b.r, b.x));
    wall = true;
  }
  if (b.y < b.r) {
    b.vy = Math.abs(b.vy) * 0.82;
    b.y = b.r;
    wall = true;
  }
  for (const p of pegs) {
    const dx = b.x - p.x,
      dy = b.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist >= b.r + p.r) continue;
    const nx = dist ? dx / dist : 0,
      ny = dist ? dy / dist : -1;
    const dot = b.vx * nx + b.vy * ny;
    if (p.kind === 'bumper' && dot >= 0) continue;
    if (b.r > 20 && b.boost > 0 && p.kind !== 'bumper') return { peg: p, wall };
    b.x = p.x + nx * (b.r + p.r + 0.1);
    b.y = p.y + ny * (b.r + p.r + 0.1);
    if (dot < 0) {
      const bounce = p.kind === 'bumper' ? 2.18 : 1.77;
      b.vx = clamp(b.vx - bounce * dot * nx, 830);
      b.vy = clamp(b.vy - bounce * dot * ny, 850);
    }
    return { peg: p, wall };
  }
  return { wall };
}

export class Game {
  scene: 'MENU' | 'PLAYING' | 'LEVEL_CLEAR' = 'MENU';
  level = 1;
  power: Power = 'giant';
  score = 0;
  ballsLeft = 12;
  balls: Ball[] = [];
  pegs = layout(1);
  records: Record<number, RecordEntry> = {};
  effects: Effect[] = [];
  time = 0;
  victoryTime = 0;
  angle = 0.18;
  hits = 0;
  catches = 0;
  boosts = 0;
  private shotTime = 0;
  private rng: SeededRng;

  constructor(
    private seed: number,
    readonly audio: GameAudio,
  ) {
    this.rng = new SeededRng(seed);
    try {
      const stored = JSON.parse(localStorage.getItem(saveKey) ?? '{}');
      for (const level of [1, 2, 3]) {
        const entry = stored?.[level];
        if (entry?.stars === 3 && Number.isFinite(entry.score)) this.records[level] = entry;
      }
    } catch {
      /* Storage may be disabled in private browsing. */
    }
  }

  get goldenRemaining() {
    return this.pegs.filter((p) => p.kind === 'gold').length;
  }
  get bucketX() {
    return W / 2 + 288 * Math.sin(this.time * 1.07);
  }
  get ready() {
    return this.scene === 'PLAYING' && !this.balls.length && this.ballsLeft > 0;
  }
  get rescue() {
    return this.scene === 'PLAYING' && !this.balls.length && this.ballsLeft === 0;
  }
  get radius() {
    return this.power === 'giant' ? 32 : 16;
  }

  snapshot() {
    return {
      game: 'dino-rebotes',
      scene: this.scene,
      level: this.level,
      score: this.score,
      ballsLeft: this.ballsLeft,
      goldenRemaining: this.goldenRemaining,
      activeBalls: this.balls.length,
      power: this.power,
      stars: this.records[this.level]?.stars ?? 0,
      angle: this.angle,
      hits: this.hits,
      catches: this.catches,
      boosts: this.boosts,
      bucketX: this.bucketX,
      pegs: this.pegs,
      balls: this.balls,
      muted: this.audio.isMuted(),
      elapsedSeconds: this.time,
    };
  }

  menu(level = this.level) {
    this.scene = 'MENU';
    this.reset(level);
  }

  start(level = this.level) {
    if (!levels[level - 1]) return;
    this.scene = 'PLAYING';
    this.reset(level);
    this.audio.playVoice('vo_hola_arturo', 30000);
  }

  private reset(level: number) {
    this.level = level;
    this.rng = new SeededRng(this.seed + level);
    this.balls = [];
    this.effects = [];
    this.ballsLeft = 12;
    this.pegs = layout(level);
    this.score = this.time = this.victoryTime = this.hits = this.catches = this.boosts = 0;
    this.angle = 0.18;
  }

  aim(angle: number) {
    if (this.ready && Number.isFinite(angle)) this.angle = clamp(angle, 1.35);
  }

  aimAt(x: number, y: number) {
    // Solve the low ballistic arc through the touched point, before deflections.
    const dx = x - W / 2,
      dy = Math.max(1, y - launchY);
    const v2 = speed * speed;
    const discriminant = v2 * v2 + 2 * gravity * dy * v2 - (gravity * dx) ** 2;
    const t2 = (2 * (dx * dx + dy * dy)) / (v2 + gravity * dy + Math.sqrt(Math.max(0, discriminant)));
    this.aim(Math.atan2(dx, dy - (gravity * t2) / 2));
  }

  private egg(angle: number): Ball {
    return {
      x: W / 2,
      y: launchY,
      vx: speed * Math.sin(angle),
      vy: speed * Math.cos(angle),
      r: this.radius,
      boost: 0,
      trail: [],
    };
  }

  // Follow the same integrator as play, on a private copy of the constellation.
  guide() {
    const b = this.egg(this.angle);
    const pegs = this.pegs.map((p) => ({ ...p }));
    const dots: Point[] = [];
    let first = 0;
    for (let i = 1; i < 360 && b.y < catchY; i++) {
      if (this.level === 3) rotate(pegs, this.time + i / 240);
      const { wall, peg } = move(b, pegs, this.power === 'magnet', 1 / 240);
      if (peg || wall) {
        if (first) break;
        first = i;
        if (peg && peg.kind !== 'bumper') pegs.splice(pegs.indexOf(peg), 1);
        if (peg?.kind === 'green') b.boost = 2;
      }
      if (i % 6 === 0) dots.push({ x: b.x, y: b.y });
      if (first && i - first >= 75) break;
    }
    return dots;
  }

  fire() {
    if (!this.ready) return;
    this.ballsLeft--;
    this.hits = this.shotTime = 0;
    this.balls = (this.power === 'triple' ? [0, -0.27, 0.27] : [0]).map((offset) =>
      this.egg(this.angle + offset),
    );
    this.audio.playBoing();
  }

  grantExtraBalls() {
    if (!this.rescue) return;
    this.ballsLeft = 5;
    this.audio.playBoing();
  }

  private burst(x: number, y: number, count: number, label?: string) {
    if (label) this.effects.push({ x, y, vx: 0, vy: -115, life: 0.9, color: '#fff79e', label });
    for (let i = 0; i < count; i++) {
      this.effects.push({
        x,
        y,
        vx: this.rng.range(-205, 205),
        vy: this.rng.range(-285, 60),
        life: this.rng.range(0.35, 0.8),
        color: this.rng.pick(rainbow),
      });
    }
  }

  clearLevel() {
    if (this.scene !== 'PLAYING') return;
    this.scene = 'LEVEL_CLEAR';
    this.pegs = this.pegs.filter((p) => p.kind !== 'gold');
    this.records[this.level] = {
      stars: 3,
      score: Math.max(this.score, this.records[this.level]?.score ?? 0),
    };
    try {
      localStorage.setItem(saveKey, JSON.stringify(this.records));
    } catch {
      /* Keep in memory. */
    }
    this.audio.playFanfare();
    this.audio.playVoice(
      this.level === 3 ? 'vo_ganaste_arturo' : this.level === 2 ? 'vo_nivel_superado' : 'vo_increible_arturo',
      0,
    );
    for (let i = 0; i < 175; i++) {
      this.effects.push({
        x: this.rng.range(0, W),
        y: this.rng.range(-H, 200),
        vx: this.rng.range(-85, 85),
        vy: this.rng.range(60, 300),
        life: 4,
        color: this.rng.pick(rainbow),
      });
    }
  }

  private hit(p: Peg, b: Ball) {
    if (p.kind !== 'bumper') this.pegs.splice(this.pegs.indexOf(p), 1);
    const points = p.kind === 'gold' ? 100 : 25;
    this.score += points;
    this.audio.playPop(this.hits++);
    this.burst(p.x, p.y, 16, '+' + points);
    if (p.kind === 'gold' && !this.goldenRemaining) this.clearLevel();
    else if (p.kind === 'green') {
      this.boosts++;
      b.boost = 2;
      if (this.power === 'triple' && this.balls.length <= 7) {
        const angle = Math.atan2(b.vx, b.vy);
        for (const offset of [-0.55, 0.55]) {
          this.balls.push({ ...this.egg(angle + offset), x: b.x, y: b.y, boost: 2 });
        }
      }
      this.audio.playVoice('vo_poder_nuevo');
    } else if (this.hits === 5) this.audio.playVoice('vo_super_combo');
  }

  step(dt: number) {
    if (this.scene === 'MENU') return;
    const won = this.scene === 'LEVEL_CLEAR';
    if (won) this.victoryTime += dt;
    const slow = won && this.victoryTime < 0.85;
    for (const e of this.effects) {
      const delta = slow && e.life < 1 ? dt * 0.18 : dt;
      e.life -= delta;
      e.x += e.vx * delta;
      e.y += e.vy * delta;
      e.vy += (e.label ? 90 : 360) * delta;
    }
    this.effects = this.effects.filter((e) => e.life > 0 && e.y < H + 40);
    if (won && !slow) {
      this.balls = [];
      return;
    }
    const sub = (dt * (slow ? 0.16 : 1)) / 4;
    for (let i = 0; i < 4; i++) {
      this.time += sub;
      this.shotTime += sub;
      if (this.level === 3) rotate(this.pegs, this.time);
      for (let j = this.balls.length - 1; j >= 0; j--) {
        const b = this.balls[j];
        if (i === 0) {
          b.trail.unshift({ x: b.x, y: b.y });
          if (b.trail.length > 19) b.trail.pop();
        }
        const { peg, wall } = move(b, won ? [] : this.pegs, this.power === 'magnet', sub);
        if (wall && !won) this.audio.playPop(this.hits++);
        if (peg) {
          this.hit(peg, b);
          if (this.scene === 'LEVEL_CLEAR') return;
        }
        const caught = b.y >= catchY && b.y < catchY + 5 && Math.abs(b.x - this.bucketX) <= bucketWidth / 2;
        if (caught || b.y > H + b.r || this.shotTime > 14) {
          this.balls.splice(j, 1);
          if (caught && !won) {
            this.ballsLeft++;
            this.catches++;
            this.audio.playBoing();
            this.burst(b.x, catchY - 35, 24, '+1');
          }
          if (this.rescue) this.audio.playVoice('vo_huevos_extra', 0);
        }
      }
    }
  }
}
