import { SeededRng } from '@arturo/game-core';
import { type Point, Course, clamp, halfWidth, mix, offset, turn } from './track';

export const drivers = [
  { name: 'Rex', colour: '#579343', dark: '#265438' },
  { name: 'Chispa', colour: '#e38a2c', dark: '#9e4320' },
  { name: 'Ola', colour: '#32b5c5', dark: '#146283' },
  { name: 'Trini', colour: '#ac7dc1', dark: '#663f84' },
];
export const rainbow = ['#fa5f5a', '#ffad3f', '#fff195', '#6ee498', '#4ee0ff', '#af91fc'];
export const totalLaps = 3;
export const cruise = 380;
export type Item = 'star' | 'shield' | 'confetti';
export type Cue = 'hop' | 'spark' | 'boost' | 'wall' | 'box' | 'lap' | Item;
export type Controls = { steer: number; drift: boolean; use: boolean };
type Trail = Point & { angle: number; boosted: boolean; slide: boolean };
type Particle = Point & { vx: number; vy: number; life: number; size: number; colour: string };
const lanes = [0, -117, 118, 0];

export class Kart {
  speed = 0;
  velocity = { x: 0, y: 0 };
  x: number;
  y: number;
  heading: number;
  steer = 0;
  zHeight = 0;
  jump = 0;
  jumpDuration = 0;
  boostTimer = 0;
  driftTime = 0;
  driftCharge = 0;
  wallTimer = 0;
  collisions = 0;
  impulse = 0;
  shield = 0;
  star = 0;
  trail: Trail[] = [];

  constructor(readonly driver: number, public distance: number, public lane: number, course: Course) {
    const p = course.at(distance, lane);
    this.x = p.x;
    this.y = p.y;
    this.heading = p.angle;
  }
}

export class Race {
  readonly course: Course;
  readonly karts: Kart[];
  readonly player: Kart;
  readonly camera = { x: 0, y: 0, zoom: 1 };
  readonly particles: Particle[] = [];
  private readonly random: SeededRng;
  private readonly effects: SeededRng;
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
    private readonly cue: (sound: Cue, level?: number) => void) {
    this.course = new Course(track);
    this.random = new SeededRng(seed);
    this.effects = new SeededRng(seed + 317);
    this.karts = lanes.map((lane, i) =>
      new Kart((driver + i) % drivers.length, [0, 102, 157, 256][i], lane, this.course));
    this.player = this.karts[0];
    this.camera.x = 115;
  }

  get time() { return this.ticks / 60; }
  get position() {
    return 1 + this.karts.filter(k => k.distance > this.player.distance).length;
  }

  finish() {
    this.lap = totalLaps;
    this.finished = true;
  }

  private burst(count: number, radius: number, gold = false) {
    const r = this.effects;
    for (let i = 0; i < count; i++) {
      const angle = r.range(0, 2 * Math.PI), speed = r.range(65, radius);
      this.particles.push({
        x: this.player.x, y: this.player.y - 20,
        vx: this.player.velocity.x * .6 + Math.cos(angle) * speed,
        vy: this.player.velocity.y * .6 + Math.sin(angle) * speed - 60,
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
    if (this.item === 'star') {
      p.star = 2.8;
      this.boost(p, p.star);
    } else if (this.item === 'shield') {
      p.shield = 5;
    } else {
      this.wave = .8;
      for (const k of this.karts.slice(1)) {
        const d = Math.hypot(p.x - k.x, p.y - k.y);
        if (d < 430) k.impulse += (k.lane >= p.lane ? 1 : -1) * (410 - d * .6);
      }
    }
    this.burst(58, 380, this.item !== 'confetti');
    this.item = null;
    this.itemTime = 0;
  }

  private boost(k: Kart, duration: number) {
    k.boostTimer = Math.max(duration, k.boostTimer);
    k.speed = cruise * 1.38;
    k.velocity.x = Math.cos(k.heading) * k.speed;
    k.velocity.y = Math.sin(k.heading) * k.speed;
    if (k === this.player) {
      this.cue('boost');
      this.burst(25, 205, true);
    }
  }

  private drift(dt: number, held: boolean) {
    const p = this.player;
    if (held) {
      if (!p.driftTime) {
        p.jump = p.jumpDuration = .34;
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

  private drive(k: Kart, index: number, dt: number, control: Controls) {
    const ai = index !== 0;
    const c = this.course, p = this.player;
    const base = c.at(k.distance);
    const tangent = base.angle;
    const curve = turn(c.at(k.distance + 38).angle - tangent) / 38;
    const lead = k.distance - p.distance;
    const targetLane = lanes[index] * .9 + 35 * Math.sin(this.time * 1.35 + index * 2);
    let steering = ai ? clamp((targetLane - k.lane) / 115, -1, 1) : control.steer;
    const slide = k.driftTime > 0;
    if (k.wallTimer > 0) steering = -Math.sign(k.lane) * .78;
    else if (!steering) steering = -k.lane / 285;
    k.steer = mix(k.steer, steering, dt * 9);

    // Gently point into the bend. While sliding the front wheels lead the
    // direction of travel and lateral grip drops, especially on landing.
    const yaw = k.steer * (slide ? .86 : .59) + clamp(curve * 64, -.21, .21);
    k.heading = turn(k.heading + turn(tangent + yaw - k.heading) * dt * 11);
    // Let outside rivals keep up without giving the inside lane a permanent lead.
    const pace = ai ? clamp(.969 + .014 * index - lead / 1060 - clamp(curve * k.lane * .62, -.13, .13) +
      .047 * Math.sin(this.time * 1.8 + index * 4) - (this.lap === totalLaps ? .042 : 0), .76, 1.22) : 1;
    const targetSpeed = cruise * (k.boostTimer > 0 ? 1.38 : pace);
    k.speed = mix(k.speed, targetSpeed, dt * (k.speed > targetSpeed ? 3 : 1.75));
    const grip = dt * (slide ? 3.4 : 9.5);
    const oldVelocity = Math.atan2(k.velocity.y, k.velocity.x);
    const slip = turn((k.speed < 15 ? tangent : oldVelocity) - tangent);
    const direction = tangent + mix(clamp(slip, -.78, .78), yaw * (slide ? .54 : 1), grip);
    const side = Math.sin(direction - tangent) * k.speed + k.impulse;
    k.impulse *= .91;
    const before = k.distance;
    // Integrate in the moving frame of the spline. Inside lines are shorter.
    const radiusFactor = clamp(1 - curve * k.lane, .74, 1.23);
    k.distance += dt * Math.cos(direction - tangent) * k.speed / radiusFactor;
    k.lane += side * dt;
    const bound = halfWidth - 41;
    const limit = bound + c.cove(k.distance) * 87;
    const edge = clamp(k.lane, -bound, limit);
    let nextDirection = direction;
    if (edge !== k.lane) {
      k.lane = edge - Math.sign(edge) * 2;
      k.wallTimer = .32;
      k.collisions++;
      nextDirection = tangent - Math.sign(edge) * .36;
      k.heading = nextDirection;
      k.steer = -Math.sign(edge) * .6;
      if (!k.shield && !k.star) {
        k.speed *= .87;
        if (!ai) this.cue('wall');
      }
    }
    k.velocity.x = Math.cos(nextDirection) * k.speed;
    k.velocity.y = Math.sin(nextDirection) * k.speed;
    const pos = c.at(k.distance, k.lane);
    k.x = pos.x;
    k.y = pos.y;
    k.jump = Math.max(0, k.jump - dt);
    k.wallTimer = Math.max(0, k.wallTimer - dt);
    k.boostTimer = Math.max(0, k.boostTimer - dt);
    k.shield = Math.max(0, k.shield - dt);
    k.star = Math.max(0, k.star - dt);

    const crossed = (at: number) => {
      const next = Math.floor(before / c.length) * c.length + at;
      return before < next && next <= k.distance;
    };
    for (const pad of c.pads) {
      if (crossed(pad.at) && Math.abs(k.lane - pad.lane) <= 78) this.boost(k, 1.4);
    }
    if (c.config.ramps.some(crossed)) k.jump = k.jumpDuration = .56;
    k.zHeight = k.jump ? Math.sin(Math.PI * k.jump / k.jumpDuration) : 0;
    if (!ai && !this.item) {
      for (const at of c.config.boxes) {
        if (crossed(at) && Math.abs(k.lane) < 169) {
          this.lastBox = at;
          this.item = this.random.pick<Item>(['star', 'shield', 'confetti']);
          this.itemTime = 2.5;
          this.cue('box');
          this.burst(12, 150);
        }
      }
    }
    if (this.ticks % 2 === 0) {
      const rear = offset({ ...pos, angle: k.heading }, 0, -35);
      k.trail.push({ ...rear, boosted: k.boostTimer > 0, slide: slide && !k.jump });
      if (k.trail.length > 33) k.trail.shift();
    }
  }

  step(dt: number, control: Controls) {
    if (this.finished) return;
    this.ticks++;
    const p = this.player;
    this.wave = Math.max(0, this.wave - dt);
    this.lapMessage = Math.max(0, this.lapMessage - dt);
    if (this.item) {
      this.itemTime -= dt;
      if (control.use || this.itemTime <= 0) this.useItem();
    }
    this.drift(dt, control.drift);
    this.karts.forEach((k, i) => this.drive(k, i, dt, control));
    for (const [i, k] of this.karts.entries()) {
      for (const other of this.karts.slice(i + 1)) {
        const gap = Math.hypot(k.x - other.x, k.y - other.y);
        if (gap < 89 && k.zHeight + other.zHeight < .45) {
          const push = (89 - gap) * (k.lane >= other.lane ? 1 : -1);
          if (!k.shield && !k.star) k.impulse += push * .8;
          other.impulse -= push * 1.6;
        }
      }
    }
    this.particles.forEach(f => {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 255 * dt;
      f.life -= dt;
    });
    this.particles.splice(0, this.particles.length, ...this.particles.filter(f => f.life > 0));
    const newLap = 1 + Math.floor(p.distance / this.course.length);
    if (newLap > totalLaps) this.finish();
    else if (newLap > this.lap) {
      this.lap = newLap;
      this.lastBox = -1;
      this.lapMessage = 1.25;
      this.cue('lap');
    }
    const ahead = this.course.at(p.distance + (.25 * p.speed) + 52, p.lane * .62);
    this.camera.x = mix(this.camera.x, ahead.x + p.velocity.x * .15, dt * 10);
    this.camera.y = mix(this.camera.y, ahead.y + p.velocity.y * .15, dt * 10);
    const zoom = 1.08 - p.speed * .00024 - (p.boostTimer ? .085 : 0) - p.zHeight * .08;
    this.camera.zoom = mix(this.camera.zoom, zoom, dt * 5);
  }
}
