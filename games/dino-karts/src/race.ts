import { SeededRng } from '@arturo/game-core';
import { type Frame, type Point, type Surface, Course, clamp, halfWidth, mix, offset, turn } from './track';
import { chassis, engines, type Options, Recording, Replay } from './championship';

export const drivers = [
  { name: 'Rex', colour: '#579343', dark: '#265438', mass: 1.17 },
  { name: 'Chispa', colour: '#e38a2c', dark: '#9e4320', mass: .88 },
  { name: 'Ola', colour: '#32b5c5', dark: '#146283', mass: .98 },
  { name: 'Trini', colour: '#ac7dc1', dark: '#663f84', mass: 1.28 },
];
export const rainbow = ['#fa5f5a', '#ffad3f', '#fff195', '#6ee498', '#4ee0ff', '#af91fc'];
export const totalLaps = 3;
export const cruise = engines.peque.speed;
export const items = ['egg', 'star', 'shield', 'magnet', 'shell', 'confetti'] as const;
export type Item = typeof items[number];
export type Cue = 'hop' | 'spark' | 'boost' | 'wall' | 'box' | 'lap' | 'coin' | Item;
export type Controls = { steer: number; drift: boolean; use: boolean };
type Trail = Frame & { boosted: boolean };
type Particle = Point & { vx: number; vy: number; life: number; size: number; colour: string; kind?: Surface };
const lanes = [0, -117, 118, 0];
const friction = {
  cardboard: { grip: 10, speed: 1, dust: '#ffefc2' },
  grass: { grip: 5, speed: .57, dust: '#b2da60' },
  sand: { grip: 4, speed: .49, dust: '#ffc663' },
  ice: { grip: 1.45, speed: .99, dust: '#c4fbff' },
  water: { grip: 2.8, speed: .75, dust: '#72deff' },
};

export class Kart {
  velocity = { x: 0, y: 0 };
  x: number;
  y: number;
  heading: number;
  steer = 0;
  surface: Surface = 'cardboard';
  height = 0;
  vz = 0;
  compression = 0;
  springVelocity = 0;
  boostTimer = 0;
  driftTime = 0;
  driftCharge = 0;
  wallTimer = 0;
  collisions = 0;
  contacts = 0;
  shield = 0;
  star = 0;
  skid = 0;
  draft = 0;
  topSpeed = 0;
  finishTick = 0;
  trail: Trail[] = [];
  get speed() { return Math.hypot(this.velocity.x, this.velocity.y); }
  get slipAngle() { return this.speed ? turn(Math.atan2(this.velocity.y, this.velocity.x) - this.heading) : 0; }
  get zHeight() { return this.height / 26; }
  get mass() { return drivers[this.driver].mass * (this.shield || this.star ? 3 : 1); }

  constructor(readonly driver: number, public distance: number, public lane: number, course: Course,
    readonly chassis = 0) {
    const p = course.at(distance, lane);
    this.x = p.x;
    this.y = p.y;
    this.heading = p.angle;
  }

  jump(dt: number) {
    if (this.vz || this.height) {
      this.vz -= 1800 * dt;
      this.height += this.vz * dt;
      if (this.height <= 0) {
        this.springVelocity = Math.min(7, -this.vz / 72);
        this.vz = this.height = 0;
      }
    }
    this.springVelocity -= (330 * this.compression + 17 * this.springVelocity) * dt;
    this.compression += this.springVelocity * dt;
  }
}

// Resolve overlap and exchange equal, opposite normal impulses. Tangential
// momentum survives a glancing blow. A shield increases restitution.
export function collide(a: Kart, b: Kart) {
  const gap = Math.hypot(b.x - a.x, b.y - a.y);
  if (gap >= 85 || Math.abs(a.height - b.height) > 18) return;
  const nx = gap ? (b.x - a.x) / gap : 1, ny = gap ? (b.y - a.y) / gap : 0;
  const relative = (a.velocity.x - b.velocity.x) * nx + (a.velocity.y - b.velocity.y) * ny;
  const inverse = 1 / a.mass + 1 / b.mass;
  const bounce = a.shield || a.star || b.shield || b.star ? .96 : .43;
  const impulse = Math.max(0, relative) * (1 + bounce) / inverse;
  for (const k of [a, b]) {
    const scale = (k === a ? -1 : 1) / k.mass;
    k.x += nx * (85 - gap) * scale / inverse;
    k.y += ny * (85 - gap) * scale / inverse;
    k.velocity.x += nx * impulse * scale;
    k.velocity.y += ny * impulse * scale;
    if (relative > 25) k.contacts++;
  }
}

export class Race {
  readonly course: Course;
  readonly karts: Kart[];
  readonly player: Kart;
  readonly camera = { x: 0, y: 0, zoom: 1 };
  readonly particles: Particle[] = [];
  readonly marks: { a: Frame; b: Frame; deck: boolean }[] = [];
  readonly eggs: (Point & { life: number; deck: boolean })[] = [];
  readonly taken = new Set<number>();
  readonly recording?: Recording;
  readonly ghost?: Kart;
  private readonly random: SeededRng;
  private readonly effects: SeededRng;
  shell?: Point & { target: Kart; life: number };
  coins = 0;
  magnet = 0;
  item: Item | null = null;
  itemTime = 0;
  wave = 0;
  ticks = 0;
  finished = false;
  lap = 1;
  lapMessage = 0;
  lastBox = -1;
  lastPower: Item | null = null;

  constructor(track: number, driver: number, seed: number,
    private readonly cue: (sound: Cue, level?: number) => void,
    readonly options: Options, readonly replay?: Replay) {
    this.course = new Course(track, options.mode === 'mirror');
    this.random = new SeededRng(seed);
    this.effects = new SeededRng(seed + 317);
    const trial = options.mode === 'timeTrial';
    this.karts = (trial ? [0] : lanes).map((lane, i) =>
      new Kart((driver + i) % drivers.length, [0, 102, 157, 256][i], lane * this.course.sign,
        this.course, i ? 0 : options.chassis));
    this.player = this.karts[0];
    this.camera.x = 115 * this.course.sign;
    if (trial) {
      this.recording = new Recording();
      this.recording.add(this.player, 0);
      if (replay) this.ghost = new Kart(replay.record.driver, 0, 0, this.course, replay.record.chassis);
    }
  }

  get time() { return this.ticks / 60; }
  get order() {
    return [...this.karts].sort((a, b) => a.finishTick && b.finishTick ? a.finishTick - b.finishTick :
      a.finishTick ? -1 : b.finishTick ? 1 : b.distance - a.distance);
  }
  get position() { return this.order.indexOf(this.player) + 1; }

  finish() {
    this.lap = totalLaps;
    this.finished = true;
  }

  private burst(count: number, radius: number, gold = false, source = this.player) {
    const r = this.effects;
    for (let i = 0; i < count; i++) {
      const angle = r.range(0, 2 * Math.PI), speed = r.range(65, radius);
      this.particles.push({
        x: source.x, y: source.y - 20,
        vx: source.velocity.x * .6 + Math.cos(angle) * speed,
        vy: source.velocity.y * .6 + Math.sin(angle) * speed - 60,
        life: r.range(.4, 1), size: r.range(3, 10),
        colour: gold ? r.pick(['#fff9c6', '#ffd556', '#e89422']) : r.pick(rainbow)
      });
    }
  }

  useItem() {
    if (!this.item || this.finished) return;
    this.lastPower = this.item;
    this.cue(this.item);
    const p = this.player;
    switch (this.item) {
      case 'star':
        p.star = 2.8;
        this.boost(p, p.star);
        break;
      case 'shield': p.shield = 5; break;
      case 'magnet': this.magnet = 6; break;
      case 'egg':
        this.eggs.push({ ...offset({ x: p.x, y: p.y, angle: p.heading }, 0, -79),
          life: 19, deck: this.course.deck(p.distance) });
        break;
      case 'shell': {
        const rivals = this.order.filter(k => k !== p && !k.finishTick);
        const target = rivals.filter(k => k.distance > p.distance).pop() ?? rivals[0];
        if (target) this.shell = { x: p.x, y: p.y, target, life: 4 };
        break;
      }
      case 'confetti':
        this.wave = .8;
        for (const k of this.karts.slice(1)) {
          const d = Math.hypot(p.x - k.x, p.y - k.y);
          if (d < 430 && d && this.course.deck(k.distance) === this.course.deck(p.distance)) {
            const strength = (560 - d) / (d * k.mass);
            k.velocity.x += (k.x - p.x) * strength;
            k.velocity.y += (k.y - p.y) * strength;
          }
        }
    }
    this.burst(38, 330, this.item !== 'confetti');
    this.item = null;
    this.itemTime = 0;
  }

  private hazards(dt: number) {
    for (let i = this.eggs.length - 1; i >= 0; i--) {
      const egg = this.eggs[i];
      egg.life -= dt;
      for (const k of this.karts.slice(1)) {
        if (k.finishTick || k.height || this.course.deck(k.distance) !== egg.deck || Math.hypot(k.x - egg.x, k.y - egg.y) > 60) continue;
        k.skid = .76;
        this.burst(13, 135, true, k);
        egg.life = 0;
        break;
      }
      if (egg.life <= 0) this.eggs.splice(i, 1);
    }
    const s = this.shell;
    if (s) {
      const k = s.target, gap = Math.hypot(k.x - s.x, k.y - s.y);
      if (gap < 51) {
        k.skid = .45;
        k.velocity.x *= .48;
        k.velocity.y *= .48;
        this.burst(23, 235, false, k);
        this.shell = undefined;
      } else {
        s.x += (k.x - s.x) / gap * dt * 940;
        s.y += (k.y - s.y) / gap * dt * 940;
        if ((s.life -= dt) <= 0) this.shell = undefined;
      }
    }
  }

  private boost(k: Kart, duration: number) {
    k.boostTimer = Math.max(duration * chassis[k.chassis].turbo, k.boostTimer);
    const thrust = Math.max(0, engines[this.options.difficulty].speed * 1.38 - k.speed);
    k.velocity.x += Math.cos(k.heading) * thrust;
    k.velocity.y += Math.sin(k.heading) * thrust;
    if (k === this.player) {
      this.cue('boost');
      this.burst(25, 205, true);
    }
  }

  private drift(dt: number, held: boolean) {
    const p = this.player;
    if (held) {
      if (!p.driftTime) {
        if (!p.height) p.vz = 319;
        this.cue('hop');
      }
      p.driftTime += dt;
      const charge = p.driftTime < .31 ? 0 : p.driftTime < .85 ? 1 : p.driftTime < 1.53 ? 2 : 3;
      if (p.driftCharge < charge) this.cue('spark', charge);
      p.driftCharge = charge;
    } else if (p.driftTime) {
      if (p.driftCharge) this.boost(p, .42 + .37 * p.driftCharge);
      p.driftTime = p.driftCharge = 0;
    }
  }

  // Only opponents and 50cc use a pursuit target. On higher classes releasing
  // steering keeps the nose pointing in the same world direction.
  private steer(k: Kart, index: number, dt: number, input: number) {
    const c = this.course, level = this.options.difficulty;
    const slide = k.driftTime > 0;
    const handling = chassis[k.chassis].turn;
    if (!index && level !== 'peque') {
      k.steer = mix(k.steer, input, dt * 14);
      const counter = k.steer * k.slipAngle > 0;
      const yawRate = slide ? (counter ? 3.65 : 3.04) : 2.54;
      k.heading = turn(k.heading + dt * k.steer * handling * yawRate);
      return;
    }
    const ahead = 163 + k.speed * .135;
    let lane = input * 325;
    if (index) {
      lane = c.sign * (lanes[index] * .83 + 32 * Math.sin(this.time * 1.32 + index * 2));
      if (level === 'maestro') {
        const bend = turn(c.at(k.distance + 290).angle - c.at(k.distance).angle);
        lane = clamp(bend * 155, -122, 122) + lane * .32;
        const pad = c.pads.find(p => c.local(p.at - k.distance) < 390 && Math.abs(p.lane) < 150);
        if (pad) lane = pad.lane;
        if (c.patches.some(p => p.kind === 'water' && c.local(p.at - k.distance) < 310)) lane = -lane;
      }
    } else if (k.wallTimer) lane = 0;
    const target = c.at(k.distance + ahead, lane);
    const aim = Math.atan2(target.y - k.y, target.x - k.x);
    const error = turn(aim - k.heading);
    k.steer = mix(k.steer, index ? clamp(error * 3, -1, 1) : input, dt * 10);
    k.heading = turn(k.heading + clamp(error * 8, -3.4, 3.4) * dt * handling + (k.skid ? 7 * dt : 0));
  }

  private drive(k: Kart, index: number, dt: number, control: Controls) {
    const level = this.options.difficulty;
    const v = k.velocity, speed = k.speed;
    const surface = friction[k.surface];
    const slide = k.driftTime > 0;
    this.steer(k, index, dt, control.steer);
    const drafting = this.karts.some(other => {
      const lead = other.distance - k.distance;
      return lead > 84 && lead < 355 && Math.abs(k.lane - other.lane) < 55 && !other.finishTick;
    });
    k.draft = clamp(k.draft + dt * (drafting ? 1.4 : -1.9), 0, 1);
    const pace = !index ? 1 : level === 'peque' ?
      clamp(.92 - (k.distance - this.player.distance) / 1150 + .012 * index, .75, 1.15) :
      level === 'maestro' ? 1.016 + index * .014 : .902 + index * .018;
    const drive = engines[level].speed * chassis[k.chassis].speed * (index ? pace : 1 + .012 * this.coins);
    k.topSpeed = drive * (k.boostTimer ? 1.38 : 1 + .095 * k.draft);
    const target = k.topSpeed * (k.skid ? .5 : k.height || k.boostTimer ? 1 : surface.speed);
    const grip = k.skid ? .65 : k.height ? .7 : surface.grip * (slide ? .265 : 1);
    const angle = k.heading + k.slipAngle * Math.exp(-grip * dt);
    const next = mix(speed, target, dt * (speed > target ? 3.8 : 1.79));
    v.x = Math.cos(angle) * next;
    v.y = Math.sin(angle) * next;
    k.x += v.x * dt;
    k.y += v.y * dt;
    k.jump(dt);
    k.wallTimer = Math.max(0, k.wallTimer - dt);
    k.boostTimer = Math.max(0, k.boostTimer - dt);
    k.shield = Math.max(0, k.shield - dt);
    k.star = Math.max(0, k.star - dt);
    k.skid = Math.max(0, k.skid - dt);
  }

  private trackContact(k: Kart) {
    const c = this.course, before = k.distance;
    const point = c.project(k, before);
    k.distance = point.distance;
    k.lane = point.lane;
    const side = Math.sign(k.lane), inner = side === c.sign;
    const limit = c.deck(k.distance) ? 169 : halfWidth + 58 +
      (inner ? c.cove(k.distance) * 87 + c.shortcut(k.distance) * 77 : 0);
    if (Math.abs(k.lane) > limit) {
      const nx = -Math.sin(point.angle) * side, ny = Math.cos(point.angle) * side;
      const penetration = Math.abs(k.lane) - limit + 1;
      k.x -= nx * penetration;
      k.y -= ny * penetration;
      k.lane = side * (limit - 1);
      const impact = k.velocity.x * nx + k.velocity.y * ny;
      if (impact > 0) {
        const bounce = k.shield || k.star ? .9 : .38;
        k.velocity.x -= (1 + bounce) * impact * nx;
        k.velocity.y -= (1 + bounce) * impact * ny;
        if (!k.wallTimer) {
          k.collisions++;
          if (k === this.player && !(k.shield || k.star)) this.cue('wall');
        }
        k.wallTimer = .37;
      }
    }
    k.surface = c.surface(k.distance, k.lane);
    const crossed = (at: number) => {
      const ahead = c.local(at - before);
      return ahead > 0 && ahead <= k.distance - before;
    };
    for (const pad of c.pads) {
      if (crossed(pad.at) && Math.abs(k.lane - pad.lane) <= 78) this.boost(k, 1.4);
    }
    if (c.config.ramps.some(crossed) && !k.height && Math.abs(k.lane) < 175) k.vz = 520;
    if (k.distance >= totalLaps * c.length && !k.finishTick) k.finishTick = this.ticks;
    if (k === this.player) {
      if (!this.recording && !this.item) {
        for (const at of c.config.boxes) {
          if (crossed(at) && this.lastBox !== at && Math.abs(k.lane) < 169) {
            this.lastBox = at;
            this.item = this.random.pick(items);
            this.itemTime = 2.5;
            this.cue('box');
            this.burst(12, 150);
          }
        }
      }
      if (this.coins < 10) c.coins.forEach((coin, i) => {
        if (this.coins === 10 || this.taken.has(i) || c.deck(coin.at) !== c.deck(k.distance)) return;
        if (Math.hypot(coin.x - k.x, coin.y - k.y) > (this.magnet ? 267 : 55)) return;
        this.taken.add(i);
        this.cue('coin', ++this.coins);
        this.burst(8, 118, true);
      });
    }
    if (this.ticks % 2 === 0) {
      const rear = offset({ x: k.x, y: k.y, angle: k.heading }, 0, -35);
      const prev = k.trail.at(-1);
      if (prev && !k.height && (k.driftTime || k.skid || Math.abs(k.slipAngle) > .42)) {
        this.marks.push({ a: prev, b: rear, deck: c.deck(k.distance) });
        if (this.marks.length > 1700) this.marks.shift();
      }
      k.trail.push({ ...rear, boosted: k.boostTimer > 0 });
      if (k.trail.length > 18) k.trail.shift();
      if (!k.height && k.speed > 150 && (k.surface !== 'cardboard' || k.driftTime)) {
        const r = this.effects;
        this.particles.push({ ...offset(rear, r.pick([-23, 23])), vx: r.range(-70, 70), vy: r.range(-155, -80),
          life: r.range(.28, .52), size: r.range(3, 9), colour: friction[k.surface].dust, kind: k.surface });
      }
    }
  }

  step(dt: number, control: Controls) {
    if (this.finished) return;
    this.ticks++;
    const p = this.player;
    this.wave = Math.max(0, this.wave - dt);
    this.magnet = Math.max(0, this.magnet - dt);
    this.lapMessage = Math.max(0, this.lapMessage - dt);
    if (this.item) {
      if (this.options.difficulty === 'peque') this.itemTime -= dt;
      if (control.use || this.itemTime <= 0) this.useItem();
    }
    this.drift(dt, control.drift);
    this.karts.forEach((k, i) => { if (!k.finishTick) this.drive(k, i, dt, control); });
    for (const [i, k] of this.karts.entries()) {
      for (const other of this.karts.slice(i + 1)) {
        if (!k.finishTick && !other.finishTick && this.course.deck(k.distance) === this.course.deck(other.distance)) collide(k, other);
      }
    }
    this.karts.forEach(k => { if (!k.finishTick) this.trackContact(k); });
    this.hazards(dt);
    this.recording?.add(p, this.ticks);
    if (this.ghost && this.replay) {
      const { x, y, heading, zHeight } = this.replay.sample(this.ticks);
      Object.assign(this.ghost, { x, y, heading, height: zHeight * 26 });
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const f = this.particles[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 255 * dt;
      if ((f.life -= dt) <= 0) this.particles.splice(i, 1);
    }
    const newLap = 1 + Math.floor(p.distance / this.course.length);
    if (newLap > totalLaps) this.finish();
    else if (newLap > this.lap) {
      this.lap = newLap;
      this.lastBox = -1;
      this.taken.clear();
      this.lapMessage = 1.25;
      this.cue('lap');
    }
    const lead = Math.min(.38, 238 / Math.max(1, p.speed));
    this.camera.x = mix(this.camera.x, p.x + p.velocity.x * lead + 28 * Math.cos(p.heading), dt * 9);
    // Keep room for the name tag when a downhill ramp lifts the standee.
    const verticalLead = p.velocity.y * lead + 28 * Math.sin(p.heading);
    this.camera.y = mix(this.camera.y, p.y + Math.min(verticalLead, 172) - p.zHeight * 39, dt * 9);
    const zoom = 1.08 - p.speed * .00024 - (p.boostTimer ? .085 : 0) - p.zHeight * .05;
    this.camera.zoom = mix(this.camera.zoom, zoom, dt * 5);
  }
}
