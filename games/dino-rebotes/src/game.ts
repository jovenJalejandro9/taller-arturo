import { animate, chapters, layout, levels, type Kind, type Peg, type Point } from './content';

export const W = 800,
  H = 826,
  launchY = 87,
  catchY = 753,
  bucketWidth = 206;
export const powers = ['giant', 'triple', 'magnet'] as const;
export type Power = (typeof powers)[number];
export const rainbow = ['#ff4e83', '#ff933a', '#ffeb44', '#6aff80', '#39eafa', '#a883ff'];
const speed = 615,
  gravity = 580,
  step = 1 / 240;
const clamp = (x: number, max: number) => Math.max(-max, Math.min(max, x));
type Ball = Point & {
  vx: number;
  vy: number;
  r: number;
  boost: number;
  lock: number;
  gate: number;
  last: number;
  trail: Point[];
};
export type Cue = 'fire' | 'return' | 'catch' | 'refill' | 'phase' | 'win' | 'wall' | Kind;
export type Signal = (cue: Cue, x: number, y: number) => void;

export function currentY(x: number, t: number) {
  return 423 + Math.sin(x / 88 + t * 1.8) * 32;
}

// The same integration step drives previews, real shots and the offline player.
function move(b: Ball, pegs: Peg[], world: number, magnet: boolean, t: number) {
  const friend = b.lock >= 0 ? pegs.find((p) => p.id === b.lock) : undefined;
  if (friend) {
    const a = Math.atan2(friend.y - b.y, friend.x - b.x);
    b.vx = speed * Math.cos(a);
    b.vy = speed * Math.sin(a);
  } else {
    b.lock = -1;
    if (magnet) {
      let range = b.boost > 0 ? 310 : 165;
      let target: Peg | undefined;
      for (const p of pegs) {
        if (!p.target) continue;
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d < range) {
          range = d;
          target = p;
        }
      }
      if (target && range > 0) {
        const pull = (step * (b.boost > 0 ? 2160 : 1520)) / range;
        b.vx += (target.x - b.x) * pull;
        b.vy += (target.y - b.y) * pull;
      }
    }
    if (world === 1 && Math.abs(b.y - currentY(b.x, t)) < 46) b.vx += step * 1450 * Math.cos(t * 0.62);
    b.vy += gravity * step;
  }
  b.boost -= step;
  b.gate -= step;
  b.vx = clamp(b.vx, 890);
  b.vy = clamp(b.vy, 900);
  b.x += b.vx * step;
  b.y += b.vy * step;
  let wall = false;
  if (b.x < b.r || b.x > W - b.r) {
    b.vx = Math.abs(b.vx) * (b.x < b.r ? 0.9 : -0.9);
    b.x = Math.min(W - b.r, Math.max(b.r, b.x));
    wall = true;
  }
  if (b.y < b.r) {
    b.vy = Math.abs(b.vy) * 0.82;
    b.y = b.r;
    wall = true;
  }
  for (const p of pegs) {
    if ((friend && p !== friend) || (p.kind === 'star' && !p.target)) continue;
    const dx = b.x - p.x,
      dy = b.y - p.y,
      size = b.r + p.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= size * size) {
      if (p.id === b.last && d2 > (size + 6) ** 2) b.last = -1;
      continue;
    }
    if (p.kind === 'portal') {
      if (b.gate > 0) continue;
      const exits = pegs.filter((q) => q.kind === 'portal');
      const exit = exits[exits.indexOf(p) ^ 1];
      if (!exit) continue;
      b.x = exit.x;
      b.y = exit.y;
      b.trail.length = 0;
      b.gate = 0.52;
      b.vy = -386;
      b.vx = b.x > 400 ? -355 : 355;
      return { peg: p, wall };
    }
    const dist = Math.sqrt(d2);
    const nx = dist ? dx / dist : 0,
      ny = dist ? dy / dist : -1;
    const dot = b.vx * nx + b.vy * ny;
    if (p.kind === 'spring' && (dot >= 0 || p.id === b.last)) continue;
    b.last = p.id;
    b.lock = -1;
    if (p.kind === 'green') b.boost = 1.85;
    if (p.kind === 'bubble') b.vy = -520;
    else if (p.kind === 'ice') {
      b.vy = 515;
      b.vx *= 0.28;
    } else if (!(b.r > 20 && b.boost > 0) || p.kind === 'spring') {
      b.x = p.x + nx * (size + 0.1);
      b.y = p.y + ny * (size + 0.1);
      if (dot < 0) {
        const bounce = p.kind === 'spring' ? 2.13 : 1.76;
        b.vx -= bounce * dot * nx;
        b.vy -= bounce * dot * ny;
      }
    }
    return { peg: p, wall };
  }
  return { wall };
}

export class Game {
  scene: 'MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' = 'MENU';
  level = 1;
  power: Power = 'giant';
  score = 0;
  ballsLeft = 12;
  balls: Ball[] = [];
  board = layout(1, 0);
  phase = 0;
  time = 0;
  idle = 0;
  victoryTime = 0;
  phaseTime = 0;
  angle = 0;
  hits = 0;
  catches = 0;
  boosts = 0;
  shots = 0;
  misses = 0;
  bestCombo = 0;
  rescued = 0;
  lit: Point[] = [];
  private before = 0;
  private shotTime = 0;
  private bonus = false;
  private lantern = false;
  constructor(private signal: Signal = () => {}) {}

  get info() {
    return levels[this.level - 1];
  }
  get pegs() {
    return this.board.pegs;
  }
  get remaining() {
    return this.pegs.reduce((n, p) => n + Number(p.target), 0);
  }
  get bucketX() {
    return W / 2 + 284 * Math.sin(this.time * 1.07);
  }
  get ready() {
    return this.scene === 'PLAYING' && !this.balls.length;
  }
  get radius() {
    return this.power === 'giant' ? 32 : 17;
  }
  get hint() {
    return this.ready && this.idle + 1e-8 >= 8;
  }
  get stars() {
    return 1 + Number(this.bestCombo >= 4) + Number(this.catches > 0);
  }
  get assisted() {
    return this.misses >= 2 || this.bonus;
  }

  snapshot() {
    return {
      game: 'dino-rebotes',
      scene: this.scene,
      level: this.level,
      boss: this.info.boss,
      world: this.info.world + 1,
      phase: this.phase + 1,
      mission: this.board.mission,
      score: this.score,
      ballsLeft: this.ballsLeft,
      goldenRemaining: this.remaining,
      activeBalls: this.balls.length,
      power: this.power,
      angle: this.angle,
      shots: this.shots,
      hits: this.hits,
      catches: this.catches,
      boosts: this.boosts,
      bestCombo: this.bestCombo,
      bucketX: this.bucketX,
      pegs: this.pegs,
      balls: this.balls,
      rescued: this.rescued,
      elapsedSeconds: this.time,
      hint: this.hint,
      assisted: this.assisted,
      misses: this.misses,
    };
  }

  start(level: number) {
    if (!levels[level - 1]) return;
    this.level = level;
    this.scene = 'PLAYING';
    this.balls = [];
    this.ballsLeft = 12;
    this.score = this.time = this.victoryTime = this.hits = this.catches = this.boosts = 0;
    this.shots = this.rescued = this.bestCombo = 0;
    this.bonus = false;
    this.loadPhase(0);
  }

  private loadPhase(phase: number) {
    this.phase = phase;
    this.phaseTime = this.misses = this.idle = 0;
    this.board = layout(this.level, phase);
    this.lit = [];
    this.aimAt(this.suggestion());
  }

  get scrollOffset() {
    return this.phase && this.phaseTime < 0.36 ? 245 * (1 - this.phaseTime / 0.36) ** 3 : 0;
  }

  suggestion() {
    return this.pegs.filter((p) => p.target).sort((a, b) => a.y - b.y)[0] ?? { x: 400, y: 430 };
  }

  aim(angle: number) {
    if (!this.ready || !Number.isFinite(angle)) return;
    this.idle = 0;
    this.angle = clamp(angle, 1.47);
  }

  aimAt({ x, y }: Point) {
    const dx = x - W / 2,
      dy = Math.max(1, y - launchY);
    const v2 = speed * speed;
    const discriminant = v2 * v2 + 2 * gravity * dy * v2 - (gravity * dx) ** 2;
    const t2 = (2 * (dx * dx + dy * dy)) / (v2 + gravity * dy + Math.sqrt(Math.max(0, discriminant)));
    this.aim(Math.atan2(dx, dy - (gravity * t2) / 2));
  }

  private egg(angle: number): Ball {
    let lock = -1;
    if (this.assisted) {
      let best = Infinity;
      for (const p of this.pegs) {
        if (!p.target) continue;
        const d = Math.abs(angle - Math.atan2(p.x - 400, p.y - launchY));
        if (d < best) {
          best = d;
          lock = p.id;
        }
      }
    }
    return {
      x: 400,
      y: launchY,
      vx: speed * Math.sin(angle),
      vy: speed * Math.cos(angle),
      r: this.radius,
      boost: 0,
      gate: 0,
      last: -1,
      trail: [],
      lock,
    };
  }

  guide() {
    const b = this.egg(this.angle);
    const pegs = this.pegs.map((p) => ({ ...p }));
    const dots: Point[] = [];
    let first = 0;
    for (let i = 1; i < 360 && b.y < catchY; i++) {
      for (const p of pegs) animate(p, this.phaseTime + i * step);
      const { wall, peg } = move(
        b,
        pegs,
        this.info.world,
        this.power === 'magnet' || this.misses > 0,
        this.time + i * step,
      );
      if (peg || wall) {
        if (first) break;
        first = i;
        if (peg && peg.kind !== 'spring' && peg.kind !== 'portal') pegs.splice(pegs.indexOf(peg), 1);
        if (peg?.kind === 'star') {
          const next = pegs.find((p) => p.kind === 'star');
          if (next) next.target = true;
        }
        if (peg?.kind === 'flower') {
          for (let j = pegs.length - 1; j >= 0; j--) {
            const p = pegs[j];
            if (p.target && Math.hypot(p.x - peg.x, p.y - peg.y) <= 165) pegs.splice(j, 1);
          }
        }
      }
      if (i % 6 === 0) dots.push({ x: b.x, y: b.y });
      if (first && i - first >= 75) break;
    }
    return dots;
  }

  fire() {
    if (!this.ready) return;
    this.shots++;
    this.ballsLeft--;
    this.before = this.remaining;
    this.hits = this.shotTime = this.idle = 0;
    this.lantern = false;
    this.balls = (this.power === 'triple' ? [0, -0.27, 0.27] : [0]).map((offset) =>
      this.egg(this.angle + offset),
    );
    this.bonus = false;
    this.signal('fire', 400, launchY);
  }

  private collect(p: Peg) {
    if (p.kind !== 'spring' && p.kind !== 'portal') this.pegs.splice(this.pegs.indexOf(p), 1);
    if (p.kind === 'star') {
      this.lit.push({ x: p.x, y: p.y });
      const next = this.pegs.find((q) => q.kind === 'star');
      if (next) next.target = true;
    }
    if (p.kind === 'light') this.lit.push({ x: p.x, y: p.y });
    if (p.kind === 'baby') this.rescued++;
    this.hits++;
    this.bestCombo = Math.max(this.bestCombo, this.hits);
    this.score += (p.target ? 100 : 25) * Math.min(this.hits, 8);
    this.signal(p.kind, p.x, p.y);
  }

  private hit(p: Peg, b: Ball) {
    this.collect(p);
    if (p.kind === 'green') {
      this.boosts++;
      if (this.power === 'triple' && this.balls.length <= 5) {
        const angle = Math.atan2(b.vx, b.vy);
        for (const offset of [-0.62, 0.62])
          this.balls.push({ ...this.egg(angle + offset), x: b.x, y: b.y, boost: 1.85, lock: -1 });
      }
    }
    // Each third lit firefly sends one flash to its nearest sleeping neighbour.
    if (p.kind === 'light' && !this.lantern && this.lit.length % 3 === 0) {
      this.lantern = true;
      const d = (q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
      const nearest = this.pegs.filter((q) => q.kind === 'light').sort((a, b) => d(a) - d(b))[0];
      if (nearest) this.collect(nearest);
    }
    if (p.kind === 'flower') {
      for (const q of this.pegs.slice()) {
        if (q.target && Math.hypot(q.x - p.x, q.y - p.y) <= 165) this.collect(q);
      }
    }
    if (this.remaining) return;
    this.balls.length = 0;
    this.refill();
    if (this.phase + 1 < chapters(this.level).length) {
      this.loadPhase(this.phase + 1);
      this.signal('phase', p.x, p.y);
    } else {
      this.scene = 'LEVEL_CLEAR';
      this.signal('win', p.x, p.y);
    }
  }

  private refill() {
    if (this.ballsLeft > 0) return;
    this.ballsLeft = 5;
    this.signal('refill', 400, 400);
  }

  tick() {
    if (this.scene === 'LEVEL_CLEAR') this.victoryTime += 1 / 60;
    if (this.scene !== 'PLAYING') return;
    if (this.ready) {
      this.idle += 1 / 60;
      this.time += 1 / 60;
      this.phaseTime += 1 / 60;
      for (const p of this.pegs) animate(p, this.phaseTime);
      return;
    }
    for (let i = 0; i < 4; i++) {
      this.time += step;
      this.phaseTime += step;
      this.shotTime += step;
      for (const p of this.pegs) animate(p, this.phaseTime);
      for (let j = this.balls.length - 1; j >= 0; j--) {
        const b = this.balls[j];
        if (i === 0) {
          const dot = b.trail.length < 17 ? { x: 0, y: 0 } : b.trail.pop()!;
          dot.x = b.x;
          dot.y = b.y;
          b.trail.unshift(dot);
        }
        const { peg, wall } = move(
          b,
          this.pegs,
          this.info.world,
          this.power === 'magnet' || this.misses > 0,
          this.time,
        );
        if (wall) this.signal('wall', b.x, b.y);
        if (peg) {
          this.hit(peg, b);
          if (!this.balls.length) return;
        }
        const caught = b.y >= catchY && b.y < catchY + 5 && Math.abs(b.x - this.bucketX) <= bucketWidth / 2;
        if (caught || b.y > H + b.r || this.shotTime > 5.5) {
          if (!caught && b.y < H && this.shotTime > 5.5) this.signal('return', b.x, b.y);
          this.balls.splice(j, 1);
          if (caught) {
            this.ballsLeft++;
            this.catches++;
            if (this.catches % 3 === 0) this.bonus = true;
            this.signal('catch', b.x, catchY - 30);
          }
          if (!this.balls.length) {
            this.misses = this.remaining === this.before ? this.misses + 1 : 0;
            this.refill();
            if (this.misses) this.aimAt(this.suggestion());
            return;
          }
        }
      }
    }
  }
}
