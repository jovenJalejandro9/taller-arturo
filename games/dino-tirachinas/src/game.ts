import type Phaser from 'phaser';
import { castle, floor, heroes, levelCount, perWorld, sling, type Block, type Difficulty, type Hero } from './castles';
import { affinity, cracks, ends, gravity, Structure, type Piece, type Point } from './physics';

export type { Piece, Point };
export { gravity };
export type Cue = Block | Hero | 'stretch' | 'launch' | 'pop' | 'win' | 'extra' | 'jump';
export type Signal = (cue: Cue, p: Point, strength: number) => void;

const rules = {
  peque:      { shots: 3, armour: 1, resistance: 1, gold: 3, silver: 6 },
  aventurero: { shots: 5, armour: 1.18, resistance: 2, gold: 2, silver: 3 },
  maestro:    { shots: 3, armour: 1.52, resistance: 3, gold: 1, silver: 2 },
};
const acceleration = gravity * .001 * (1000 / 60) ** 2;
const tension = .163;
const panTime = 1.95;
const hopTime = .52;
const defaultPull = { x: -107, y: 64 };
function clamp(n: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(n, hi));
}
const ease = (n: number) => n * n * (3 - 2 * n);
type Impact = { a: MatterJS.BodyType; b: MatterJS.BodyType; speed: number };

export class Game {
  scene: 'MENU' | 'MAP' | 'PLAYING' | 'EXTRA' | 'LEVEL_CLEAR' | 'GAME_OVER' = 'MENU';
  difficulty: Difficulty = 'peque';
  mode: 'campaign' | 'infinite' = 'campaign';
  infiniteStreak = 0;
  infiniteBest = 0;
  seed = 0;
  gilded = false;
  level = 1;
  score = 0;
  stars = 0;
  birdsLeft = 3;
  activeHero: Hero = 'rex';
  abilityUsed = false;
  shots = 0;
  destroyed = 0;
  detonations = 0;
  clock = 0;
  cameraX = 0;
  cameraY = 0;
  zoom = 1;
  shake = 0;
  pan = 0;
  hop = 0;
  flight = 0;
  slow = 0;
  pull?: Point;
  hitstop = 0;
  spring = { x: 0, y: 0 };
  private springVelocity = { x: 0, y: 0 };
  private structure: Structure;
  get pieces() { return this.structure.pieces; }
  get links() { return this.structure.links; }
  projectiles: Piece[] = [];
  private impacts: Impact[] = [];
  private remainder = 0;
  private cooldown = 0;
  private settled = 0;
  private celebrating = 0;
  private returned = 0;
  private previousCamera = 0;

  constructor(private physics: Phaser.Physics.Matter.MatterPhysics, private signal: Signal) {
    this.structure = new Structure(physics);
    physics.add.rectangle(860, floor + 100, 4400, 200, { isStatic: true, friction: .95, label: 'ground' });
    physics.world.on('collisionstart', (event: Phaser.Physics.Matter.Events.CollisionStartEvent) => {
      for (const { bodyA: a, bodyB: b, collision } of event.pairs) {
        const { normal } = collision;
        const vx = a.velocity.x - b.velocity.x, vy = a.velocity.y - b.velocity.y;
        const speed = Math.abs(vx * normal.x + vy * normal.y);
        if (speed > 1.15) this.impacts.push({ a, b, speed });
      }
    });
  }

  get world() { return Math.floor((this.level - 1) / perWorld); }
  get boss() { return this.mode === 'campaign' && this.level % perWorld === 0; }
  get queue() {
    const first = heroes.indexOf(this.activeHero);
    return heroes.map((_, i) => heroes[(first + i) % heroes.length]);
  }
  selectHero(hero: Hero) {
    if (this.ready && !this.pull && heroes.includes(hero)) this.activeHero = hero;
  }
  mood(piece: Piece) {
    const { angle, position, velocity } = piece.body;
    if (Math.abs(angle) > .2 || velocity.y > 1.2) return 'dizzy';
    const near = this.projectiles.some(({ body }) =>
      Math.hypot(body.position.x - position.x, body.position.y - position.y) < 225);
    return near ? 'panic' : 'tease';
  }
  get targetsRemaining() {
    let count = 0;
    for (const p of this.pieces.values()) if (p.kind === 'target') count++;
    return count;
  }
  get flying() { return this.projectiles.length > 0; }
  get ready() { return this.scene === 'PLAYING' && !this.flying && !this.hop && !this.celebrating; }
  get hopProgress() { return 1 - this.hop / hopTime; }
  get canSkip() {
    return this.scene === 'PLAYING' && this.flying && this.flight > .9 && !this.celebrating &&
      (this.birdsLeft > 0 || !this.collapsing || this.flight > 5);
  }
  get heroPosition() {
    return { x: sling.x + (this.pull?.x ?? 0), y: sling.y + (this.pull?.y ?? 0) };
  }

  open(scene: 'MENU' | 'MAP') {
    this.mode = 'campaign';
    this.infiniteStreak = this.seed = 0;
    this.structure.clear();
    this.impacts.length = 0;
    this.hitstop = 0;
    this.spring = { x: 0, y: 0 };
    this.springVelocity = { x: 0, y: 0 };
    this.projectiles = [];
    this.pull = undefined;
    this.pan = this.hop = this.flight = this.slow = this.shake = 0;
    this.cameraX = this.cameraY = this.celebrating = this.returned = 0;
    this.zoom = 1;
    this.scene = scene;
  }

  start(level: number, seed?: number, streak = 0) {
    if (!Number.isInteger(level) || level < 1 || level > levelCount) return;
    this.open('MENU');
    this.scene = 'PLAYING';
    this.seed = (seed ?? 0) >>> 0;
    this.mode = seed === undefined ? 'campaign' : 'infinite';
    this.infiniteStreak = streak;
    this.level = seed === undefined ? level : 1 + this.seed % levelCount;
    this.clock = this.score = this.stars = this.shots = this.destroyed = this.detonations = 0;
    this.remainder = this.cooldown = this.settled = 0;
    const rule = rules[this.difficulty];
    this.birdsLeft = rule.shots + Number(this.boss && this.difficulty === 'maestro');
    this.activeHero = heroes[this.world];
    this.abilityUsed = false;
    this.pan = panTime;
    this.cameraX = 330;
    this.zoom = 1.18;
    this.structure.build(castle(level, seed), rule.armour, rule.resistance);
  }

  skipPan() {
    if (!this.pan && !this.returned) return;
    this.pan = this.returned = this.cameraX = this.cameraY = 0;
    this.zoom = 1;
  }

  aim(x = defaultPull.x, y = defaultPull.y) {
    if (!this.ready) return;
    this.skipPan();
    x = Math.min(0, x);
    const scale = Math.min(1, 144 / (Math.hypot(x, y) || 1));
    const length = Math.hypot(x, y) * scale;
    if (Math.abs(length - Math.hypot(this.pull?.x ?? 0, this.pull?.y ?? 0)) > 1)
      this.signal('stretch', sling, length / 144);
    this.pull = { x: x * scale, y: y * scale };
  }

  arc(t: number): Point {
    const p = this.heroPosition;
    return {
      x: p.x - (this.pull?.x ?? 0) * tension * t,
      y: p.y - (this.pull?.y ?? 0) * tension * t + acceleration * t * t / 2,
    };
  }

  private shoot(p: Point, velocity: Point, radius: number) {
    const body = this.physics.add.circle(p.x, p.y, radius, {
      label: this.activeHero, frictionAir: 0, friction: .57, restitution: .23,
      density: this.activeHero === 'estego' ? .007 : .004, collisionFilter: { group: -1 },
    });
    this.physics.body.setVelocity(body, velocity);
    const piece: Piece = { body, kind: 'hero', shape: 'box', w: radius * 2, h: radius * 2, origin: p, life: 1, maxLife: 1 };
    this.pieces.set(body.id, piece);
    this.projectiles.push(piece);
  }

  launch() {
    if (!this.ready) return;
    if (!this.pull) this.aim();
    const p = this.heroPosition;
    const next = this.arc(1);
    const length = Math.hypot(this.pull!.x, this.pull!.y);
    this.pull = undefined;
    if (length < 18) return;
    this.spring = { x: p.x - sling.x, y: p.y - sling.y };
    // Matter uses Verlet integration. Offset the first displacement by half
    // a gravity step so every subsequent frame lies on the preview parabola.
    this.shoot(p, { x: next.x - p.x, y: next.y - p.y - acceleration }, 35);
    this.shots++;
    this.birdsLeft--;
    this.flight = this.settled = 0;
    this.signal('launch', p, length / 144);
  }

  activate() {
    const lead = this.projectiles[0];
    if (this.scene !== 'PLAYING' || !lead || this.abilityUsed || this.celebrating || lead.body.position.y >= floor - 35) return;
    this.abilityUsed = true;
    const p = { ...lead.body.position };
    const v = { ...lead.body.velocity };
    this.signal(this.activeHero, p, 1);
    if (this.activeHero === 'rex') {
      this.blast(p, 232, 15);
    } else if (this.activeHero === 'raptor') {
      this.physics.body.scale(lead.body, .72, .72);
      lead.w = lead.h = 50;
      for (const sign of [-1, 1]) {
        this.shoot({ x: p.x, y: p.y + sign * 18 }, { x: v.x * .96, y: v.y + sign * 5.2 }, 25);
      }
    } else if (this.activeHero === 'huevo') {
      this.physics.body.setVelocity(lead.body, { x: v.x * .27, y: 23 });
    } else if (this.activeHero === 'trini') {
      this.physics.body.setDensity(lead.body, .012);
      this.physics.body.setVelocity(lead.body, { x: 33, y: 0 });
    } else {
      this.physics.body.setDensity(lead.body, .027);
      this.physics.body.setVelocity(lead.body, { x: v.x * .08, y: 26 });
    }
  }

  private slowMotion(energy: number) {
    this.shake = Math.max(this.shake, Math.min(10, energy * .025));
    if (this.cooldown <= 0) {
      if (energy >= 300) this.hitstop = 2;
      this.slow = .18;
      this.cooldown = .65;
    }
  }

  private blast(p: Point, radius: number, power: number) {
    this.slowMotion(power ** 2);
    for (const piece of [...this.pieces.values()]) {
      const { body, kind } = piece;
      if (body.isStatic) continue;
      const dx = body.position.x - p.x, dy = body.position.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d >= radius || !this.pieces.has(body.id)) continue;
      const impulse = power * (1 - d / radius);
      const force = impulse / Math.max(1, d) * Math.min(1.3, 5 / body.mass);
      this.physics.body.set(body, 'isSleeping', false);
      this.physics.body.setVelocity(body, {
        x: body.velocity.x + dx * force, y: body.velocity.y + dy * force - impulse * .34,
      });
      if (kind !== 'hero') this.damage(piece, impulse * 1.55);
    }
  }

  private damage(piece: Piece, strength: number) {
    const { kind, body } = piece;
    if (kind === 'hero' || body.isStatic || strength < 1.35 || !this.pieces.has(body.id)) return;
    if (kind === 'target' && strength < 2) return;
    if (kind === 'tnt' && strength < 3) return;
    piece.life -= strength;
    const broken = piece.life <= 0;
    this.signal(kind === 'target' ? 'pop' : kind, body.position, broken ? strength : -strength);
    if (!broken) return;
    this.structure.remove(body);
    this.structure.split(piece, this.shots);
    // Removing a sleeping support does not itself wake the floor above.
    for (const other of this.pieces.values())
      if (!other.body.isStatic && other.body.isSleeping) this.physics.body.set(other.body, 'isSleeping', false);
    if (kind === 'target') {
      this.score += 1000;
      if (!this.targetsRemaining) this.celebrating = .95;
    } else {
      this.destroyed++;
      this.score += 100;
      if (kind === 'tnt') {
        this.detonations++;
        this.blast(body.position, 248, 28);
      }
    }
  }

  private collide({ a, b, speed }: Impact) {
    const left = this.pieces.get(a.id), right = this.pieces.get(b.id);
    const hero = left?.kind === 'hero' ? left : right?.kind === 'hero' ? right : undefined;
    if (!hero && speed < 3) return;
    if (hero && (left?.kind === 'rubber' || right?.kind === 'rubber'))
      this.signal('rubber', hero.body.position, speed);
    const meteor = hero && this.activeHero === 'estego' && this.abilityUsed;
    if (hero && left && right && speed > 5) {
      const reducedMass = 1 / (a.inverseMass + b.inverseMass);
      this.slowMotion(.5 * reducedMass * speed ** 2);
    }
    if (hero && this.activeHero === 'huevo' && this.abilityUsed && hero.life > 0) {
      hero.life = 0;
      this.signal('tnt', hero.body.position, 24);
      this.blast(hero.body.position, 204, 24);
    }
    for (const piece of [left, right]) {
      if (!piece || piece.kind === 'hero') continue;
      // A single hit can break a beam only once, even when the solver
      // registers a new contact against each freshly separated half.
      if (piece.fragment && hero && piece.born === this.shots) continue;
      const factor = hero ? affinity[this.activeHero][piece.kind] : .83;
      const strength = meteor ? Math.max(48, speed * factor) : speed * factor;
      this.damage(piece, strength);
    }
    if (meteor && left && right && !a.isStatic && !b.isStatic)
      this.physics.body.setVelocity(hero.body, { x: 0, y: 21 });
  }

  next() {
    if (!this.canSkip) return;
    for (const hero of this.projectiles) {
      this.structure.remove(hero.body);
    }
    this.projectiles = [];
    this.flight = 0;
    this.abilityUsed = false;
    this.activeHero = this.queue[1];
    this.previousCamera = this.cameraX;
    this.returned = .62;
    if (this.birdsLeft) this.jump();
    else if (this.difficulty === 'peque') this.scene = 'EXTRA';
    else {
      this.scene = 'GAME_OVER';
      this.infiniteStreak = 0;
    }
  }

  grantExtra() {
    if (this.scene !== 'EXTRA') return;
    this.birdsLeft = 3;
    this.scene = 'PLAYING';
    this.signal('extra', sling, 1);
    this.jump();
  }

  private jump() {
    this.signal('jump', sling, 1);
    this.hop = hopTime;
  }

  private get collapsing() {
    return [...this.pieces.values()].some(({ kind, body }) =>
      kind !== 'hero' && kind !== 'balloon' && body.position.x > 0 && body.position.x < 1400 && body.speed > .5);
  }

  private step() {
    this.structure.beforeStep();
    this.physics.world.step(1000 / 60);
    this.structure.cut(this.projectiles);
    for (const impact of this.impacts) this.collide(impact);
    this.impacts.length = 0;
    for (const piece of this.pieces.values()) {
      const p = piece.body.position;
      if (piece.kind === 'balloon' && p.y < -200) this.structure.remove(piece.body);
      if (piece.kind !== 'target') continue;
      if (p.x < 25 || p.x > 1260 || p.y > floor + 60) this.damage(piece, piece.maxLife);
      else if (!piece.toppled && (p.y > piece.origin.y + 48 || Math.abs(piece.body.angle) > .71 ||
          Math.abs(p.x - piece.origin.x) > 64)) {
        piece.toppled = true;
        this.damage(piece, 4);
      }
    }
  }

  private camera(dt: number) {
    if (this.pan) {
      this.pan = Math.max(0, this.pan - dt);
      const t = ease(Math.min(1, this.pan / 1.45));
      this.cameraX = 330 * t;
      this.zoom = 1 + .18 * t;
    } else if (this.flying) {
      const { x, y } = this.projectiles[0].body.position;
      const height = clamp((sling.y - y) / 420, 0, 1);
      const lookAhead = clamp(this.projectiles[0].body.velocity.x * 3, -48, 65);
      this.cameraX += (clamp(x + lookAhead - 490, 0, 346) - this.cameraX) * .145;
      this.cameraY += (Math.min(0, y - 146) - this.cameraY) * .18;
      this.zoom += (1 - .12 * height - this.zoom) * .12;
    } else if (this.returned) {
      this.returned = Math.max(0, this.returned - dt);
      const t = ease(this.returned / .62);
      this.cameraX = this.previousCamera * t;
      this.cameraY *= t;
      this.zoom += (1 - this.zoom) * (1 - t);
    }
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  tick(dt: number) {
    this.clock += dt;
    if (this.scene !== 'PLAYING') return;
    // Semi-implicit damped oscillator, integrated at the same fixed tick
    // as the launcher. Hitstop holds only two frames of a heavy collision.
    for (const axis of ['x', 'y'] as const) {
      this.springVelocity[axis] += (-640 * this.spring[axis] - 16 * this.springVelocity[axis]) * dt;
      this.spring[axis] += this.springVelocity[axis] * dt;
    }
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.camera(dt);
    this.hop = Math.max(0, this.hop - dt);
    this.cooldown -= dt;
    this.remainder += this.slow > 0 ? .35 : 1;
    this.slow = Math.max(0, this.slow - dt);
    if (this.remainder >= 1) {
      this.remainder--;
      this.step();
    }
    if (this.celebrating) {
      this.celebrating -= dt;
      if (this.celebrating <= 0) {
        this.scene = 'LEVEL_CLEAR';
        const { gold, silver } = rules[this.difficulty];
        this.stars = this.shots <= gold ? 3 : this.shots <= silver ? 2 : 1;
        if (this.mode === 'infinite') {
          this.infiniteStreak++;
          this.infiniteBest = Math.max(this.infiniteBest, this.infiniteStreak);
        }
        this.signal('win', { x: 640, y: 340 }, 1);
      }
    } else if (this.flying) {
      this.flight += dt;
      const moving = [...this.pieces.values()].some(({ body }) =>
        body.position.x > -100 && body.position.x < 1650 && !body.isSleeping && body.speed > .5);
      this.settled = moving ? 0 : this.settled + dt;
      if (this.settled > .42 || this.flight > 4.8) this.next();
    }
  }

  clearLevel() {
    if (this.scene !== 'PLAYING') return;
    for (const p of this.pieces.values()) if (p.kind === 'target') this.damage(p, p.maxLife);
  }

  snapshot() {
    const bodies = [...this.pieces.values()].map(p => ({
      kind: p.kind, shape: p.shape, x: p.body.position.x, y: p.body.position.y,
      w: p.w, h: p.h, angle: p.body.angle, sleeping: p.body.isSleeping, life: p.life,
      vx: p.body.velocity.x, vy: p.body.velocity.y, spin: p.body.angularVelocity,
      cracks: cracks(p), fragment: !!p.fragment, boss: !!p.boss,
      mood: p.kind === 'target' ? this.mood(p) : undefined,
    }));
    return {
      difficulty: this.difficulty, mode: this.mode, infiniteStreak: this.infiniteStreak,
      infiniteBest: this.infiniteBest, seed: this.seed, boss: this.boss, heroes: this.queue,
      hitstop: this.hitstop, spring: this.spring, gilded: this.gilded,
      constraints: [...this.links].map(link => ({ type: link.type, ...ends(link) })),
      fragments: bodies.filter(p => p.fragment).length, bodies,
      game: 'dino-tirachinas', scene: this.scene, level: this.level, world: this.world + 1,
      score: this.score, stars: this.stars, birdsLeft: this.birdsLeft, activeHero: this.activeHero,
      abilityUsed: this.abilityUsed, targetsRemaining: this.targetsRemaining, shots: this.shots,
      cameraX: this.cameraX, zoom: this.zoom, bulletTimeActive: this.slow > 0, panning: this.pan > 0,
      ready: this.ready, pull: this.pull, destroyed: this.destroyed, detonations: this.detonations,
      projectiles: this.projectiles.map(p => ({ ...p.body.position })),
    };
  }
}
