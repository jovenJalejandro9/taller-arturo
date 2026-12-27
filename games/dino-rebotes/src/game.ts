import { animate, chapters, layout, levels, type Kind, type Peg, type Point, type Shield } from './content';

export const W = 800,
  H = 826,
  launchY = 87,
  catchY = 753,
  bucketWidth = 206;
export const powers = ['giant', 'triple', 'magnet'] as const;
export type Power = (typeof powers)[number];
export const difficulties = ['peque', 'aventurero', 'maestro'] as const;
export type Difficulty = (typeof difficulties)[number];
export type Mode = 'campaign' | '2p' | 'cpu';
export const rules = {
  peque: { name: 'Peque', age: '3–4 años', guide: 90, rebound: 18, trials: 6 },
  aventurero: { name: 'Aventurero', age: '5–7 años', guide: 33, rebound: 7, trials: 16 },
  maestro: { name: 'Maestro', age: 'Reto', guide: 10, rebound: 0, trials: 32 },
};
export const duelRounds = 3;
export type Checkpoint = {
  level: number;
  phase: number;
  score: number;
  ballsLeft: number;
  bestCombo: number;
  catches: number;
  bonus: boolean;
};
export const rainbow = ['#d34d48', '#ed8951', '#ffda69', '#85bb72', '#48abad', '#637eb1'];
const speed = 615,
  gravity = 580,
  substeps = 8,
  frameTime = 1 / 60;
export const baskets = [1000, 2500, 5000, 2500, 1000];
export const rimRadius = 11;
export const pointsFor = (p: Peg) => p.kind === 'green' || (p.target && p.kind !== 'gold') ? 500 : p.target ? 250 : 100;
const clamp = (x: number, max: number) => Math.max(-max, Math.min(max, x));
function angleTo({ x, y }: Point) {
  const dx = x - W / 2,
    dy = Math.max(1, y - launchY);
  const v2 = speed * speed;
  const discriminant = v2 * v2 + 2 * gravity * dy * v2 - (gravity * dx) ** 2;
  const t2 = (2 * (dx * dx + dy * dy)) / (v2 + gravity * dy + Math.sqrt(Math.max(0, discriminant)));
  return clamp(Math.atan2(dx, dy - (gravity * t2) / 2), 1.47);
}
type Ball = Point & {
  spin: number;
  rotation: number;
  impacts: number;
  contact?: Point & { angle: number; age: number };
  near: number;
  anchor: Point;
  stuck: number;
  vx: number;
  vy: number;
  r: number;
  boost: number;
  lock: number;
  gate: number;
  last: number;
  trail: Point[];
};
export type Cue = 'fire' | 'return' | 'catch' | 'rim' | 'refill' | 'phase' | 'win' | 'wall' | 'quake'
  | 'pop' | 'fever' | 'bonus' | 'pulse' | Kind;
export type Signal = (cue: Cue, x: number, y: number, peg?: Peg) => void;

export function currentY(x: number, t: number) {
  return 423 + Math.sin(x / 88 + t * 1.8) * 32;
}

function impact(b: Ball, nx: number, ny: number, vx = 0, vy = 0) {
  b.spin = clamp(b.spin * 0.46 + ((b.vy - vy) * nx - (b.vx - vx) * ny) * 0.32 / b.r, 13);
  b.impacts++;
  b.contact = { x: b.x - nx * b.r, y: b.y - ny * b.r, angle: Math.atan2(ny, nx), age: 0 };
}

function compress(p: Peg, nx: number, ny: number, approach: number) {
  if (approach >= -12) return;
  const s = p.spring ??= { dx: 0, dy: 0, vx: 0, vy: 0 };
  const impulse = Math.max(-235, approach * 0.36);
  s.vx = clamp(s.vx + impulse * nx, 245);
  s.vy = clamp(s.vy + impulse * ny, 245);
}

// Resolve against a moving round bumper in its local frame.
function bumper(b: Ball, x: number, y: number, r: number, vx: number, elasticity: number, peg?: Peg) {
  const dx = b.x - x, dy = b.y - y, size = b.r + r;
  if (dx * dx + dy * dy >= size * size) return false;
  const d = Math.hypot(dx, dy);
  const nx = d ? dx / d : 0, ny = d ? dy / d : -1;
  const vy = peg?.spring?.vy ?? 0;
  const approach = (b.vx - vx) * nx + (b.vy - vy) * ny;
  b.x = x + nx * (size + 0.05);
  b.y = y + ny * (size + 0.05);
  if (approach >= 0) return false;
  b.vx -= (1 + elasticity) * approach * nx;
  b.vy -= (1 + elasticity) * approach * ny;
  if (approach > -32) return false;
  if (peg) compress(peg, nx, ny, approach);
  impact(b, nx, ny, vx, vy);
  return true;
}

// Closest point on a rotating capsule. Surface speed is ω × radius at the
// actual contact, including the round end caps. Friction limits tangential slip.
function deflect(b: Ball, s: Shield) {
  const dx = b.x - s.x, dy = b.y - s.y;
  if (dx * dx + dy * dy > (s.half + b.r + s.r) ** 2) return;
  const ux = Math.cos(s.angle), uy = Math.sin(s.angle);
  const along = clamp(dx * ux + dy * uy, s.half);
  const x = along * ux, y = along * uy;
  const distance = Math.hypot(dx - x, dy - y);
  if (distance >= b.r + s.r) return;
  const nx = distance ? (dx - x) / distance : -uy;
  const ny = distance ? (dy - y) / distance : ux;
  const vx = -s.speed * (y + ny * s.r), vy = s.speed * (x + nx * s.r);
  b.x = s.x + x + nx * (b.r + s.r + 0.05);
  b.y = s.y + y + ny * (b.r + s.r + 0.05);
  const normal = (vx - b.vx) * nx + (vy - b.vy) * ny;
  if (normal <= 0) return;
  const surfaceTangent = vy * nx - vx * ny;
  const slip = surfaceTangent - (b.vy * nx - b.vx * ny - b.spin * b.r);
  const impulse = clamp(0.25 * slip, 0.4 * normal);
  b.vx += 1.86 * normal * nx - impulse * ny;
  b.vy += 1.86 * normal * ny + impulse * nx;
  impact(b, nx, ny, vx, vy);
  return { surfaceTangent, impulse, vx, vy };
}

// The same integration step drives previews, real shots and the offline player.
function move(b: Ball, pegs: Peg[], world: number, magnet: boolean, t: number, phaseTime: number, step: number) {
  b.rotation += b.spin * step;
  if (b.contact) b.contact.age += step;
  b.near -= step;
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
    // Magnus lift is perpendicular to velocity. Spin comes from grazing
    // contacts and decays in flight, so the launch itself remains ballistic.
    const turn = 0.021 * b.spin * step;
    const vx = b.vx;
    b.vx -= b.vy * turn;
    b.vy += vx * turn;
    b.spin *= 1 - 0.46 * step;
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
    impact(b, b.x < W / 2 ? 1 : -1, 0);
    wall = true;
  }
  if (b.y < b.r) {
    b.vy = Math.abs(b.vy) * 0.82;
    b.y = b.r;
    impact(b, 0, 1);
    wall = true;
  }
  for (const p of pegs) {
    if ((friend && p !== friend) || (p.kind === 'star' && !p.target)) continue;
    const dx = b.x - p.x,
      dy = b.y - p.y,
      size = b.r + p.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= size * size) {
      if (p.target && d2 < (size + 12) ** 2) b.near = 0.22;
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
    const a = p.offset + p.speed * phaseTime;
    const vx = (p.spring?.vx ?? 0) - p.speed * p.orbit * Math.sin(a);
    const vy = (p.spring?.vy ?? 0) + p.speed * p.orbit * Math.cos(a) * (p.orbit > 50 ? 1 : 0.38);
    const dot = (b.vx - vx) * nx + (b.vy - vy) * ny;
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
    compress(p, nx, ny, dot);
    impact(b, nx, ny, vx, vy);
    return { peg: p, wall };
  }
  return { wall };
}

export class Game {
  scene: 'MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' | 'GAME_OVER' | 'DUEL_OVER' = 'MENU';
  difficulty: Difficulty = 'peque';
  mode: Mode = 'campaign';
  duelTurn: 1 | 2 = 1;
  duelScores = [0, 0];
  lastTurnScore = 0;
  private turnStart = 0;
  private cpuFrame = 0;
  private cpuOrigin = 0;
  private cpuAngle = 0;
  private cpuBest = -1;
  private shieldHit?: ReturnType<typeof deflect>;
  level = 1;
  power: Power = 'giant';
  score = 0;
  ballsLeft = 12;
  balls: Ball[] = [];
  board = layout(1, 0);
  phase = 0;
  time = 0;
  idle = 0;
  holding = false;
  demonstrating = false;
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
  // Permanent traces of a constellation/duet and the temporary, solid lights of a shot.
  lit: Peg[] = [];
  litPegs: (Peg & { since: number })[] = [];
  resolving = false;
  private nextPop = 0;
  popped = 0;
  rimHits = 0;
  bulletTimeActive = false;
  cameraZoom = 1;
  focus = { x: W / 2, y: H / 2 };
  private pulseTime = 0;
  feverActive = false;
  feverTime = 0;
  hitStop = 0;
  bonusScore = 0;
  private landing = 0;
  motionTime = 0;
  private before = 0;
  private phaseShots = 0;
  private links = 0;
  private lastProgress = 0;
  private wave = false;
  private rescueShot = false;
  private shotTime = 0;
  private shotStart = 0;
  private finalPhase = false;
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
    // In a constellation only one star is hittable. The others still count as unfinished.
    return this.pegs.reduce((n, p) => n + Number(p.target || p.kind === 'star'), 0);
  }
  get bucketX() {
    return W / 2 + 284 * Math.sin(this.motionTime * 1.07);
  }
  get timeScale() {
    return this.hitStop > 0 ? 0 : this.bulletTimeActive ? 0.24 : 1;
  }
  get mascotMood() {
    if (this.feverActive || this.scene === 'LEVEL_CLEAR') return 'celebrate';
    if (this.bulletTimeActive || this.balls.some((b) => b.near > 0)) return 'surprised';
    if (this.balls.length && this.hits >= 3) return 'combo';
    return this.balls.length ? 'tracking' : 'idle';
  }
  get ready() {
    return this.scene === 'PLAYING' && !this.balls.length;
  }
  get cpuAiming() {
    return this.ready && this.mode === 'cpu' && this.duelTurn === 2;
  }
  get canFire() {
    return this.ready && !this.cpuAiming && this.ballsLeft > 0;
  }
  get friendly() {
    return this.mode === 'campaign' && this.difficulty === 'peque';
  }
  get turnScore() {
    return this.score - this.turnStart;
  }
  get powerAge() {
    return this.balls.length ? this.time - this.shotStart : Infinity;
  }
  get radius() {
    return this.power === 'giant' ? 32 : 17;
  }
  get hint() {
    return this.friendly && this.ready && !this.holding && (this.demonstrating || this.idle + 1e-8 >= 8);
  }
  get stars() {
    if (!this.friendly) return 1 + Number(this.bestCombo >= 8) + Number(this.catches >= 3 && this.ballsLeft >= 3);
    return this.bonusScore ? 3 : 1 + Number(this.bestCombo >= 4) + Number(this.catches > 0);
  }
  get wake() {
    return this.board.mission === 'tickle' ? Math.floor((12 - this.remaining) / 4) : 0;
  }
  get assisted() {
    return this.friendly && (this.misses >= 2 || this.bonus || this.sweep || this.demonstrating);
  }
  private get sweep() {
    return this.phaseShots >= (this.board.mission === 'sky' ? 6 : 4) ||
      (this.phaseShots >= 2 && this.phaseTime > 20);
  }

  snapshot() {
    return {
      game: 'dino-rebotes',
      difficulty: this.difficulty,
      mode: this.mode,
      duelTurn: this.duelTurn,
      duelScores: [...this.duelScores],
      turnScore: this.turnScore,
      lastTurnScore: this.lastTurnScore,
      cpuAiming: this.cpuAiming,
      cpuTrials: Math.min(this.cpuFrame, rules[this.difficulty].trials),
      cpuAngle: this.cpuAngle,
      cpuExpectedScore: this.cpuFrame ? this.cpuBest : 0,
      magnusSpin: this.balls[0]?.spin ?? 0,
      springDisplacements: [...this.pegs, ...this.litPegs, ...this.lit]
        .flatMap(p => p.spring ? [{ id: p.id, ...p.spring }] : []),
      shields: this.board.shields,
      shieldHit: this.shieldHit,
      scene: this.scene,
      level: this.level,
      boss: this.info.boss,
      wake: this.wake,
      world: this.info.world + 1,
      phase: this.phase + 1,
      mission: this.board.mission,
      score: this.score,
      ballsLeft: this.ballsLeft,
      goldenRemaining: this.remaining,
      targetsRemaining: this.remaining,
      litPegsCount: this.litPegs.length,
      litPegs: this.litPegs,
      cascading: this.resolving && !!this.litPegs.length,
      popped: this.popped,
      ready: this.canFire,
      rimHits: this.rimHits,
      bulletTimeActive: this.bulletTimeActive,
      cameraZoom: this.cameraZoom,
      timeScale: this.timeScale,
      hitStop: this.hitStop,
      feverActive: this.feverActive,
      bonusScore: this.bonusScore,
      mascotMood: this.mascotMood,
      activeBalls: this.resolving ? 0 : this.balls.length,
      power: this.power,
      angle: this.angle,
      shots: this.shots,
      phaseShots: this.phaseShots,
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
      demonstrating: this.demonstrating,
      assisted: this.assisted,
      misses: this.misses,
    };
  }

  checkpoint(): Checkpoint {
    const { level, phase, score, ballsLeft, bestCombo, catches, bonus } = this;
    return { level, phase, score, ballsLeft, bestCombo, catches, bonus };
  }

  start(level: number, save?: Checkpoint, mode: Mode = 'campaign') {
    if (!levels[level - 1]) return;
    this.previewKey = '';
    this.level = level;
    this.mode = mode;
    this.duelTurn = 1;
    this.duelScores = [0, 0];
    this.lastTurnScore = this.turnStart = this.cpuFrame = this.cpuAngle = 0;
    this.shieldHit = undefined;
    this.scene = 'PLAYING';
    this.balls = [];
    this.ballsLeft = mode !== 'campaign' ? duelRounds * 2 : this.friendly ? 12
      : chapters(level).length * (this.difficulty === 'maestro' ? 5 : 8);
    this.score = this.time = this.victoryTime = this.hits = this.catches = this.boosts = 0;
    this.shots = this.rescued = this.bestCombo = 0;
    this.motionTime = this.popped = this.rimHits = this.bonusScore = this.feverTime = 0;
    this.hitStop = this.pulseTime = this.landing = 0;
    this.cameraZoom = 1;
    this.feverActive = this.bulletTimeActive = this.resolving = false;
    this.bonus = false;
    this.holding = this.demonstrating = false;
    if (this.friendly && save && save.level === level) {
      this.score = save.score;
      this.ballsLeft = save.ballsLeft;
      this.bestCombo = save.bestCombo;
      this.catches = save.catches;
      this.bonus = save.bonus;
      this.rescued = chapters(level).slice(0, save.phase).includes('rescue') ? 8 : 0;
      this.loadPhase(save.phase);
    } else this.loadPhase(0);
  }

  private loadPhase(phase: number) {
    this.phase = phase;
    this.finalPhase = phase + 1 === chapters(this.level).length;
    this.phaseTime = this.phaseShots = this.misses = this.idle = 0;
    this.board = layout(this.level, phase);
    for (const s of this.board.shields) s.speed *= this.difficulty === 'maestro' ? 1.4 : this.friendly ? 0.75 : 1;
    this.lit = [];
    this.litPegs = [];
    this.angle = this.friendly ? angleTo(this.suggestion()) : 0;
  }

  get scrollOffset() {
    return this.phase && this.phaseTime < 0.36 ? 245 * (1 - this.phaseTime / 0.36) ** 3 : 0;
  }

  suggestion() {
    let best: Peg | undefined;
    for (const p of this.pegs) if (p.target && (!best || p.y < best.y)) best = p;
    return best ?? { x: 400, y: 430 };
  }

  interact() {
    this.idle = 0;
    this.demonstrating = false;
  }

  aim(angle: number) {
    if (!this.canFire || !Number.isFinite(angle)) return;
    this.interact();
    this.angle = clamp(angle, 1.47);
  }

  aimAt(p: Point) {
    this.aim(angleTo(p));
  }

  private egg(angle: number): Ball {
    let lock = -1;
    if (this.assisted) {
      let best = Infinity;
      for (const p of this.pegs) {
        if (!p.target) continue;
        const d = Math.abs(angle - angleTo(p));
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
      spin: 0,
      rotation: 0,
      impacts: 0,
      near: 0,
      anchor: { x: 400, y: launchY },
      stuck: 0,
      trail: [],
      lock,
    };
  }

  // Reuse a simulation without effects. A preview follows the central egg, including
  // collisions caused by the other two eggs, boosts, portals and changing objectives.
  private preview?: Game;
  private previewKey = '';
  private dots: Point[] = [];
  firstBounce?: Point;
  private simulation() {
    const sim = (this.preview ??= new Game());
    const copy = (p: Peg) => ({ ...p, spring: p.spring && { ...p.spring } });
    Object.assign(sim, this, {
      signal: () => {},
      preview: undefined,
      board: { ...this.board, pegs: this.pegs.map(copy), shields: this.board.shields.map(s => ({ ...s })) },
      duelScores: [...this.duelScores],
      lit: this.lit.map(copy),
      litPegs: [],
      balls: [],
    });
    return sim;
  }

  guide() {
    if (!this.ready) return [];
    const moving = this.info.world === 1 || this.board.shields.length || this.pegs.some((p) => p.orbit || p.spring);
    const key = [this.level, this.phase, this.shots, this.power, this.angle, this.assisted, this.difficulty,
      moving || (this.dots.at(-1)?.y ?? 0) > catchY - 100 ? this.time : 0].join('/');
    if (this.previewKey === key) return this.dots;
    const sim = this.simulation();
    this.previewKey = key;
    this.dots = [];
    this.firstBounce = undefined;
    sim.launch();
    const egg = sim.balls[0];
    const rule = rules[this.difficulty];
    let last = rule.guide;
    for (let frame = 1; frame <= last; frame++) {
      const impacts = egg.impacts;
      sim.tick();
      if (!sim.balls.includes(egg) || sim.resolving || sim.phase !== this.phase || egg.y >= catchY) break;
      if (egg.impacts !== impacts) {
        if (this.firstBounce) break;
        this.firstBounce = { x: egg.x, y: egg.y };
        last = Math.min(last, frame + rule.rebound);
      }
      if (frame % 2) this.dots.push({ x: egg.x, y: egg.y });
    }
    return this.dots;
  }

  fire() {
    if (this.canFire) this.launch();
  }

  private launch() {
    this.shieldHit = undefined;
    this.shots++;
    this.shotStart = this.time;
    this.ballsLeft--;
    this.before = this.remaining;
    this.hits = this.shotTime = this.idle = this.popped = 0;
    this.lantern = false;
    this.lastProgress = 0;
    this.wave = this.power === 'giant';
    this.rescueShot = this.friendly && (this.sweep || this.misses >= 2);
    this.links = this.rescueShot ? 4 : this.power === 'magnet' ? 2 : 0;
    this.balls = (this.power === 'triple' ? [0, -0.27, 0.27] : [0]).map((offset) =>
      this.egg(this.angle + offset),
    );
    this.bonus = false;
    this.phaseShots++;
    this.signal('fire', 400, launchY);
  }

  private award(points: number) {
    this.score += points;
    if (this.mode !== 'campaign') this.duelScores[this.duelTurn - 1] += points;
  }

  private collect(p: Peg) {
    const index = this.pegs.indexOf(p);
    if (index < 0) return; // A duet or a flower can already have collected it.
    if (p.target) this.lastProgress = this.shotTime;
    if (p.kind !== 'spring' && p.kind !== 'portal') this.pegs.splice(index, 1);
    if (p.kind === 'gold' || p.kind === 'blue' || p.kind === 'ice' || p.kind === 'comet' || p.kind === 'feather')
      this.litPegs.push({ ...p, since: this.time });
    if (p.kind === 'star') {
      this.lit.push(p);
      const next = this.pegs.find((q) => q.kind === 'star');
      if (next) next.target = true;
    }
    if (p.kind === 'light' || p.kind === 'note') this.lit.push(p);
    if (p.kind === 'baby') this.rescued++;
    this.hits++;
    this.bestCombo = Math.max(this.bestCombo, this.hits);
    this.award(pointsFor(p));
    this.signal(p.kind, p.x, p.y, p);
    if (p.kind === 'note') {
      const twin = this.pegs.find((q) => q.id === (p.id ^ 1));
      if (twin) this.collect(twin);
    }
    if (p.kind === 'feather' && (this.remaining === 8 || this.remaining === 4)) {
      // Turn the carousel without jumping the feathers, then ease up for the last four.
      for (const q of [...this.pegs, ...this.litPegs]) {
        const nextSpeed = this.wake === 1 ? -q.speed * 1.25 : -q.speed * 0.52;
        q.offset += (q.speed - nextSpeed) * this.phaseTime;
        q.speed = nextSpeed;
      }
    }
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
    const quake = p.target && p.kind !== 'star' && this.wave;
    if (p.kind === 'flower' || quake) {
      if (quake) {
        this.wave = false;
        this.signal('quake', p.x, p.y);
      }
      const radius = quake ? 212 : 165;
      for (const q of this.pegs.slice()) {
        if (q.target && Math.hypot(q.x - p.x, q.y - p.y) <= radius) this.collect(q);
      }
    }
    if (p.target && this.links && (p.kind !== 'star' || this.rescueShot)) {
      let next: Peg | undefined;
      let range = this.rescueShot ? Infinity : 360;
      for (const q of this.pegs) {
        if (!q.target) continue;
        const distance = Math.hypot(q.x - p.x, q.y - p.y);
        if (distance < range) {
          range = distance;
          next = q;
        }
      }
      if (next) {
        this.links--;
        b.lock = next.id;
      }
    }
    if (!this.remaining) {
      this.balls = [b];
      this.bulletTimeActive = false;
      if (this.finalPhase) {
        this.feverActive = true;
        this.hitStop = 0.065;
        b.lock = -1;
        b.vx = clamp(b.vx, 375);
        b.vy = -230;
        this.signal('fever', p.x, p.y);
      } else this.settle();
    }
  }

  // Keep the finishing egg for its absorption animation until the last crystal pops.
  private settle() {
    this.resolving = true;
    this.bulletTimeActive = false;
    this.nextPop = this.time + 0.055;
    this.landing = this.time;
    this.misses = this.remaining === this.before ? this.misses + 1 : 0;
    this.refill();
    if (this.friendly && this.misses) this.angle = angleTo(this.suggestion());
  }

  get fade() {
    return this.resolving ? Math.max(0, 1 - (this.time - this.landing) / 0.18) : 1;
  }

  private pop(index: number) {
    const [p] = this.litPegs.splice(index, 1);
    this.popped++;
    this.signal('pop', p.x, p.y, p);
  }

  private resolve() {
    if (this.litPegs.length && this.time + 1e-8 >= this.nextPop) {
      this.pop(0);
      this.nextPop += 0.055;
    }
    if (this.litPegs.length || this.fade > 0 || this.cameraZoom > 1 || (this.feverActive && this.feverTime < 1.9)) return;
    const [b] = this.balls;
    this.balls = [];
    this.resolving = false;
    if (this.mode !== 'campaign') {
      this.lastTurnScore = this.turnScore;
      this.turnStart = this.score;
      if (!this.ballsLeft || this.feverActive) {
        this.feverActive = false;
        this.scene = 'DUEL_OVER';
        return;
      }
      this.duelTurn = this.duelTurn === 1 ? 2 : 1;
      this.cpuFrame = 0;
      this.cpuBest = -1;
      this.angle = 0;
      this.idle = 0;
    } else if (!this.ballsLeft && !this.feverActive) {
      this.scene = 'GAME_OVER';
      return;
    }
    if (this.remaining) return;
    if (this.feverActive) {
      this.feverActive = false;
      this.scene = 'LEVEL_CLEAR';
      this.signal('win', b.x, b.y);
    } else {
      this.loadPhase(this.phase + 1);
      this.signal('phase', b.x, b.y);
    }
  }

  private refill() {
    if (!this.friendly || this.ballsLeft > 0) return;
    this.ballsLeft = 5;
    this.signal('refill', 400, 400);
  }

  private trackTarget() {
    this.bulletTimeActive = false;
    if (!this.resolving && !this.feverActive && this.remaining === 1) {
      const p = this.pegs.find((q) => q.target)!;
      let closest = 155;
      for (const b of this.balls) {
        const dx = p.x - b.x, dy = p.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d >= closest) continue;
        // Test the swept centre line in the moving target's reference frame.
        const a = p.offset + p.speed * this.phaseTime;
        const vx = b.vx + p.speed * p.orbit * Math.sin(a);
        const vy = b.vy - p.speed * p.orbit * Math.cos(a) * (p.orbit > 50 ? 1 : 0.38);
        const v = Math.hypot(vx, vy);
        if (b.lock !== p.id && (v < 45 || dx * vx + dy * vy <= 0 ||
            Math.abs(dx * vy - dy * vx) > (p.r + b.r) * v)) continue;
        closest = d;
        this.bulletTimeActive = true;
        this.focus = { x: (b.x + p.x) / 2, y: (b.y + p.y) / 2 };
      }
    }
    if (this.bulletTimeActive) {
      if ((this.pulseTime -= frameTime) <= 0) {
        this.signal('pulse', this.focus.x, this.focus.y);
        this.pulseTime = 0.34;
      }
    } else this.pulseTime = 0;
    if (this.hitStop <= 0) {
      const target = this.bulletTimeActive ? 1.42 : 1;
      this.cameraZoom += (target - this.cameraZoom) * 0.19;
      if (Math.abs(this.cameraZoom - target) < 0.004) this.cameraZoom = target;
    }
  }

  private rims(b: Ball) {
    const fever = this.feverActive;
    if (b.y < catchY - rimRadius - b.r || b.y >= catchY) return;
    const vx = fever ? 0 : 284 * 1.07 * Math.cos(this.motionTime * 1.07);
    for (let i = 0; i < (fever ? 4 : 2); i++) {
      const x = fever ? (i + 1) * W / 5 : this.bucketX + (i - 0.5) * bucketWidth;
      if (bumper(b, x, catchY, rimRadius, vx, fever ? 0.38 : 0.87)) {
        // Break a perfectly vertical balance on top of a divider.
        if (Math.abs(b.vx) < 90) b.vx = b.x < x ? -90 : 90;
        if (fever) b.vx = Math.sign(b.x - x || 1) * Math.max(185, Math.abs(b.vx));
        this.rimHits++;
        this.signal('rim', x, catchY);
      }
    }
  }

  private checkStuck(b: Ball, dt: number) {
    if (Math.hypot(b.anchor.x - b.x, b.anchor.y - b.y) > 24) {
      b.anchor.x = b.x;
      b.anchor.y = b.y;
      b.stuck = 0;
    } else if ((b.stuck += dt) > 0.75) {
      for (let k = this.litPegs.length - 1; k >= 0; k--) {
        const p = this.litPegs[k];
        if (Math.hypot(b.x - p.x, b.y - p.y) < p.r + b.r + 24) this.pop(k);
      }
      b.vy = 190;
      b.stuck = 0;
    }
  }

  // Deterministic entry to the last approach. The actual collision, zoom, bonus
  // and prize still run through the same simulation as a normal shot.
  triggerLastTargetDrama() {
    if (!this.canFire || this.mode !== 'campaign') return;
    this.loadPhase(chapters(this.level).length - 1);
    this.phaseTime = 1;
    const p = this.pegs.filter((q) => q.kind === 'star' || q.kind === 'feather').at(-1)!;
    p.target = true;
    animate(p, this.phaseTime);
    this.board.pegs = [p];
    this.fire();
    const [b] = this.balls;
    this.balls = [b];
    b.x = p.x;
    b.y = p.y - 150;
    b.lock = p.id;
    b.vx = 0;
    b.vy = speed;
    this.trackTarget();
  }

  private advanceBoard(dt: number) {
    this.motionTime += dt;
    this.phaseTime += dt;
    for (const s of this.board.shields) s.angle += s.speed * dt;
    for (const p of this.pegs) animate(p, this.phaseTime, dt);
    for (const p of this.litPegs) animate(p, this.phaseTime, dt);
    for (const p of this.lit) animate(p, this.phaseTime, dt);
  }

  // Budget one roll-out per frame. Advance moving targets to the exact
  // release frame first, then play the whole shot without emitting effects.
  private think() {
    const release = 102;
    const trials = rules[this.difficulty].trials;
    const frame = ++this.cpuFrame;
    if (frame <= trials) {
      const sim = this.simulation();
      for (let i = frame; i < release; i++) {
        sim.time += frameTime;
        sim.advanceBoard(frameTime);
      }
      const targets = sim.pegs.filter(p => p.target);
      const k = frame - 1;
      const angle = k % 2 ? angleTo(targets[Math.floor(k * targets.length / trials)])
        : (k / (trials - 2) - 0.5) * 2.45;
      sim.angle = angle;
      sim.launch();
      while (sim.balls.length && !sim.resolving) sim.tick();
      const score = sim.score - this.score;
      if (score > this.cpuBest) {
        this.cpuBest = score;
        this.cpuAngle = angle;
      }
      this.angle = this.cpuOrigin = -0.62 * Math.sin(frame / trials * 1.8);
    } else {
      const t = Math.min(1, (frame - trials) / (release - trials - 15));
      this.angle = this.cpuOrigin + (this.cpuAngle - this.cpuOrigin) * t * t * (3 - 2 * t);
      if (frame === release) {
        this.angle = this.cpuAngle;
        this.launch();
      }
    }
  }

  tick() {
    if (this.scene === 'LEVEL_CLEAR') this.victoryTime += frameTime;
    if (this.scene !== 'PLAYING') return;
    this.time += frameTime;
    if (this.ready) {
      if (!this.holding) this.idle += frameTime;
      this.advanceBoard(frameTime);
      if (this.cpuAiming) this.think();
      else if (this.hint) {
        this.angle = angleTo(this.suggestion());
        if (this.idle + 1e-8 >= (this.demonstrating ? 2.5 : 11)) {
          this.demonstrating = true;
          this.fire();
        }
      }
      return;
    }
    this.trackTarget();
    if (this.feverActive) this.feverTime += frameTime;
    if (this.resolving) {
      this.resolve();
      return;
    }
    for (let i = 0; i < substeps; i++) {
      const step = frameTime / substeps;
      if (this.hitStop > 0) {
        this.hitStop = Math.max(0, this.hitStop - step);
        continue;
      }
      const dt = step * this.timeScale;
      this.advanceBoard(dt);
      this.shotTime += dt;
      for (let j = this.balls.length - 1; j >= 0; j--) {
        const b = this.balls[j];
        if (this.feverActive) b.vy += 550 * dt;
        if (i === 0) {
          const dot = b.trail.length < 17 ? { x: 0, y: 0 } : b.trail.pop()!;
          dot.x = b.x;
          dot.y = b.y;
          b.trail.unshift(dot);
        }
        const { peg, wall } = move(
          b, this.feverActive ? [] : this.pegs, this.feverActive ? -1 : this.info.world,
          this.power === 'magnet' || (this.friendly && this.misses > 0), this.motionTime, this.phaseTime, dt,
        );
        if (wall) this.signal('wall', b.x, b.y);
        if (peg) {
          this.hit(peg, b);
          if (this.resolving || this.feverActive) return;
        }
        this.rims(b);
        if (this.feverActive) {
          if (b.y >= catchY) {
            this.bonusScore = baskets[Math.floor(b.x * 5 / W)];
            this.award(this.bonusScore);
            this.signal('bonus', b.x, catchY);
            this.settle();
            return;
          }
          continue;
        }
        if (b.lock < 0 && !(b.r > 20 && b.boost > 0)) {
          for (const shield of this.board.shields) {
            const hit = deflect(b, shield);
            if (hit) {
              this.shieldHit = hit;
              this.signal('wall', b.x, b.y);
            }
          }
          for (const p of this.litPegs) {
            if ((p.kind === 'gold' || p.kind === 'blue') && bumper(b, p.x, p.y, p.r, p.spring?.vx ?? 0, 0.76, p))
              this.signal('wall', b.x, b.y);
          }
        }
        this.checkStuck(b, dt);
        const caught = b.vy > 0 && b.y >= catchY && b.y < catchY + 5 && Math.abs(b.x - this.bucketX) < bucketWidth / 2;
        // The 5.5 s safety limit includes slow motion, zoom release, cascade and bonus fall.
        const tail = this.finalPhase ? 2.45 : Math.max(0.45, this.litPegs.length * 0.055);
        const elapsed = this.time - this.shotStart;
        const stalled = this.bulletTimeActive
          ? elapsed >= (this.finalPhase ? 3.5 : 5 - this.litPegs.length * 0.055)
          : this.shotTime - this.lastProgress > 2 || elapsed >= 5.34 - tail;
        if (caught || b.y > H + b.r || stalled) {
          if (!caught && b.y < H && stalled) this.signal('return', b.x, b.y);
          if (caught) {
            if (this.friendly) this.ballsLeft++;
            else this.award(250);
            this.catches++;
            if (this.friendly && this.catches % 3 === 0) this.bonus = true;
            this.signal('catch', b.x, catchY - 30);
          }
          if (this.balls.length === 1) {
            this.settle();
            return;
          }
          this.balls.splice(j, 1);
        }
      }
    }
  }
}
