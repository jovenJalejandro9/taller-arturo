import { MathUtils, Vector3 } from 'three';
import { starter, stats, type Loadout } from '../models/catalog';
import { angle, Circuit, EDGE, ROAD, type Surface } from '../track/Circuit';
import { GRAVITY, HEIGHT, Suspension, WHEEL_RADIUS } from './Suspension';

export const difficulties = {
  peque: { name: 'Peque', cc: 50, top: 24 },
  aventurero: { name: 'Aventurero', cc: 100, top: 31 },
  maestro: { name: 'Maestro', cc: 150, top: 38 },
};
export type Difficulty = keyof typeof difficulties;
export interface Controls { steer: number; gas: number; brake: number; drift: boolean; pitch: number }
export interface RaceInput extends Controls { use: boolean; back: boolean; tapGas?: boolean; rear?: boolean }
const { clamp, damp } = MathUtils;
const mini = [[0, 0], [0.22, 0.75], [0.32, 1.25], [0.42, 1.85]];

export class Kart {
  suspension: Suspension;
  readonly p = new Vector3();
  readonly v = new Vector3();
  readonly rescueFrom = new Vector3();
  difficulty: Difficulty = 'peque';
  surface: Surface = 'road';
  s = 0;
  offset = 0;
  yaw = 0;
  pitch = 0;
  roll = 0;
  steering = 0;
  wheelSpin = 0;
  airborne = false;
  gliding = false;
  wing = 0;
  thermal = false;
  rings = 0;
  ringFlash = 0;
  landing = 0;
  drift = 0;
  driftTicks = 0;
  boost = 0;
  boostTime = 0;
  rescue = 0;
  rescues = 0;
  safe = 0;
  ticks = 0;
  completed = 0;
  gate = 1;
  cpu = false;
  assistedLane = 0;
  starTicks = 0;
  spinTicks = 0;
  shieldTicks = 0;
  draftTicks = 0;
  featherTicks = 0;
  bumps = 0;
  hits = 0;
  rocketStart = false;
  sputter = false;
  rearView = false;
  private backwards = 0;
  private hop = false;
  private driftHeld = false;
  private wingRate = 0;
  private pitchRate = 0;
  private rollRate = 0;
  private reverse = false;

  constructor(public track: Circuit) {
    this.suspension = new Suspension(track);
    this.reset();
  }

  ratings = stats(starter);
  coinsInRace = 0;
  shortcuts = 0;
  cutting = false;

  setTrack(track: Circuit) {
    this.suspension.world.free();
    this.track = track;
    this.suspension = new Suspension(track);
    this.suspension.setWeight(this.ratings.weight);
    this.reset();
  }

  equip(loadout: Loadout) {
    this.ratings = stats(loadout);
    this.suspension.setWeight(this.ratings.weight);
  }

  get speed() { return Math.hypot(this.v.x, this.v.z); }
  get velocityYaw() { return Math.atan2(this.v.x, -this.v.z); }
  get slip() { return this.speed < 0.1 ? 0 : angle(this.yaw - this.velocityYaw); }
  get tier() { return this.driftTicks >= 135 ? 3 : this.driftTicks >= 81 ? 2 : this.driftTicks >= 33 ? 1 : 0; }
  get top() {
    return difficulties[this.difficulty].top * (1 + 0.02 * (this.ratings.speed - 3)) *
      (1 + this.coinsInRace * 0.012) * (this.starTicks ? 1.24 : 1) * (this.drafting ? 1.09 : 1);
  }
  get drafting() { return this.draftTicks >= 34; }
  get wrongWay() { return this.backwards > 72; }
  private get assistedLaunch() {
    return this.difficulty === 'peque' && this.s >= this.track.lip - 36 && this.s < this.track.lip + this.track.spec.gap;
  }
  get distance() {
    const length = this.track.length;
    // Backing across the start line must not grant an extra lap.
    return this.completed * length + (this.finished ? 0 : this.s - (this.gate === 1 && this.s > length / 2 ? length : 0));
  }
  get finished() { return this.completed === 3; }
  get lap() { return Math.min(3, this.completed + 1); }

  reset() {
    this.bumps = this.hits = 0;
    this.coinsInRace = this.shortcuts = this.completed = this.ticks = this.rings = this.rescues = this.wheelSpin = 0;
    this.gate = 1;
    this.place(0, 0);
  }

  place(s: number, speed: number, offset = 0) {
    this.rocketStart = this.sputter = this.rearView = false;
    this.backwards = 0;
    this.starTicks = this.spinTicks = this.shieldTicks = this.draftTicks = this.featherTicks = 0;
    const f = this.track.frame(s);
    this.s = s;
    this.safe = s > this.track.lip - 24 && s < this.track.lip + this.track.spec.gap ? this.track.lip - 25 : s;
    this.offset = offset;
    this.surface = this.track.surface(s, offset);
    this.yaw = f.yaw;
    this.p.copy(f.at(offset, HEIGHT));
    const delta = this.track.frame(s + 1).at(offset).sub(this.track.frame(s - 1).at(offset));
    this.pitch = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
    this.roll = -f.bank;
    this.v.set(Math.sin(this.yaw), Math.tan(this.pitch), -Math.cos(this.yaw)).multiplyScalar(speed);
    this.suspension.body.setTranslation(this.p, true);
    this.suspension.body.setLinvel(this.v, true);
    this.suspension.sample(this.p, this.v, this.yaw, this.pitch, this.roll);
    this.pitchRate = this.rollRate = this.steering = this.landing = this.rescue = this.ringFlash = 0;
    this.drift = this.driftTicks = this.boost = this.boostTime = this.wingRate = this.wing = 0;
    this.cutting = this.hop = this.airborne = this.gliding = this.thermal = this.driftHeld = this.reverse = false;
  }

  spin() {
    if (this.starTicks || this.shieldTicks || this.rescue || this.finished) return;
    this.spinTicks = 51;
    this.shieldTicks = 99;
    this.hits++;
    this.boost = this.boostTime = this.drift = this.driftTicks = this.draftTicks = 0;
    this.hop = false;
    // At 50 cc a late hit can otherwise strand a kart inside the canyon.
    // Keep its approach momentum but still spin and lock the controls.
    if (!this.assistedLaunch) {
      this.v.x *= 0.46;
      this.v.z *= 0.46;
    }
  }

  feather() {
    this.airborne = this.gliding = true;
    this.hop = this.reverse = false;
    this.drift = this.driftTicks = 0;
    this.featherTicks = 108;
    this.v.y = Math.max(6.2, this.v.y + 2.4);
    if (this.speed < 1) {
      this.v.x = Math.sin(this.yaw);
      this.v.z = -Math.cos(this.yaw);
    }
  }

  launch(armed: boolean, early: boolean) {
    this.rocketStart = armed;
    this.sputter = !armed && early && this.difficulty === 'maestro';
    if (armed) this.accelerate(0.32, 1.15);
  }

  private accelerate(fraction: number, seconds: number) {
    this.boost = fraction;
    this.boostTime = seconds * (1 + 0.055 * (this.ratings.turbo - 3));
    const direction = this.reverse || this.speed < 0.1 ? this.yaw : this.velocityYaw;
    this.reverse = false;
    const speed = this.top * (1 + fraction);
    this.v.x = Math.sin(direction) * speed;
    this.v.z = -Math.cos(direction) * speed;
  }

  private guide(steer: number) {
    const { cut } = this.track;
    if (this.cutting) {
      // Let the wing start banking into the exit while still over the
      // shoulder, so the tyres do not have to absorb the entire turn.
      const heading = this.s < cut.end - 22
        ? Math.atan2(cut.landing.x - this.p.x, this.p.z - cut.landing.z)
        : this.track.frame(cut.end).yaw;
      const error = angle(heading - this.yaw);
      return clamp(steer * 0.22 + 2.45 * error, -1, 1);
    }
    const aiming = this.s > cut.start - 44 && this.s < cut.start &&
      (steer * cut.side > 0.6 || this.offset * cut.side > 3.7);
    const lane = aiming ? cut.side * 6.7 : this.assistedLane;
    const target = this.track.frame(this.s + Math.max(9, this.speed * 0.64)).at(lane);
    const error = angle(Math.atan2(target.x - this.p.x, this.p.z - target.z) - this.yaw);
    const correction = clamp(error * 2.45, -1, 1);
    // Begin steering back before the tyre reaches the edge, allowing for
    // the time the sliding kart (or the wing) takes to respond.
    if (aiming) return correction;
    const relative = this.velocityYaw - this.track.frame(this.s).yaw;
    const projected = this.offset + Math.sin(relative) * this.speed * (this.gliding ? 0.81 : 0.48);
    const danger = MathUtils.smoothstep(Math.max(Math.abs(projected), Math.abs(this.offset)), 1.5, 6.5);
    return MathUtils.lerp(steer, correction, danger + (1 - danger) * (steer ? 0.24 : 1));
  }

  private drive(dt: number, input: Controls, grounded: boolean) {
    const auto = this.difficulty === 'peque' && !this.cpu;
    if (this.spinTicks) {
      this.steering = 0;
      if (this.gliding) this.fly(dt, { ...input, pitch: 0 });
      else if (grounded && !this.assistedLaunch) {
        this.v.x *= 0.988;
        this.v.z *= 0.988;
      }
      return;
    }
    const steer = auto ? this.guide(input.steer) : input.steer;
    this.steering = damp(this.steering, steer, 13, dt);
    if (this.drift && (this.speed < 4 || this.reverse)) this.drift = this.driftTicks = 0;
    if (this.drift && !input.drift) {
      if (this.tier) this.accelerate(mini[this.tier][0], mini[this.tier][1]);
      this.drift = this.driftTicks = 0;
    }
    if (grounded && input.drift && !this.driftHeld && !this.reverse) {
      this.hop = this.airborne = true;
      this.v.y = 5.2;
      grounded = false;
    }
    this.driftHeld = input.drift;
    if (this.gliding) {
      this.fly(dt, input);
      return;
    }
    if (!grounded) {
      if (this.hop) this.yaw += dt * this.steering * 0.75;
      return;
    }

    const rough = this.surface === 'grass' && !this.boost && !this.starTicks;
    const grip = this.surface === 'ice' ? 0.28 : 1;
    const drag = rough ? 0.16 : 0.02;
    const gas = auto && !input.brake ? 1 : input.gas;
    let speed = this.speed * (this.reverse ? -1 : 1);
    const target = this.top * (1 + this.boost);
    const engine = 16 + (this.top - 24) * 0.63;
    const motor = input.brake ? (speed > 0 ? -34 : -10) * input.brake
      : gas * (speed < 0 ? 28 : engine) + (this.boost ? drag * target ** 2 * 0.5 : 0);
    const resistance = Math.sign(speed) * (drag * speed ** 2 * 0.5 + (motor ? 0 : 4));
    let next = speed + dt * (motor - resistance) / this.suspension.massRatio;
    if (!motor && next * speed <= 0) next = 0;
    if (next > target) next = Math.max(target, speed - 16 * dt);
    speed = clamp(next, -8, Math.max(target, speed));
    const reversing = speed < 0;
    const rate = this.drift
      ? this.drift * (0.72 + this.steering * this.drift * 0.32)
      : this.steering * (1.7 - Math.abs(speed) * 0.009);
    const handling = 1 + (this.ratings.turn - 3) * 0.04;
    this.yaw = angle(this.yaw + rate * handling * dt * clamp(speed / 8, -1, 1));
    // Relax the actual velocity vector towards the front axle instead of
    // rotating it with the chassis. Low grip keeps lateral momentum longer.
    const traction = (this.drift ? 1.74 : 10) * grip;
    const lateral = this.reverse === reversing && this.speed > 0.1
      ? angle(this.slip + (reversing ? Math.PI : 0)) * Math.exp(-traction * dt) : 0;
    this.v.x = Math.sin(this.yaw - lateral) * speed;
    this.v.z = -Math.cos(this.yaw - lateral) * speed;
    this.reverse = reversing;
    if (this.drift) this.driftTicks++;
  }

  private fly(dt: number, input: Controls) {
    const distance = this.s - this.track.lip;
    this.thermal = this.track.spec.thermals.some(([start, end]) => distance >= start && distance < end) &&
      (Math.abs(this.offset) < 6 || Math.abs(this.offset - this.track.shortcutLane) < 4.5);
    this.pitch = damp(this.pitch, input.pitch * 0.29, 5, dt);
    this.roll = damp(this.roll, -this.steering * 0.6, 6, dt);
    this.yaw = angle(this.yaw - this.roll * 1.42 * dt);
    const direction = this.velocityYaw + this.slip * (1 - Math.exp(-4.2 * dt));
    const speed = damp(this.speed, this.top * (1 + this.boost - this.pitch * 0.42), 1.5, dt);
    this.v.x = Math.sin(direction) * speed;
    this.v.z = -Math.cos(direction) * speed;
    const lift = (0.8 + this.pitch * 9) * Math.min(1.3, (speed / this.top) ** 2) * Math.cos(this.roll);
    this.v.y += (GRAVITY - 6.8 + lift + (this.thermal ? 11 : 0)) * dt;
  }

  private attitude(dt: number, acceleration: number) {
    const n = this.suspension.normal, c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    const pitch = Math.atan2(n.z * c - n.x * s, n.y) + clamp(acceleration * 0.003, -0.095, 0.075);
    const roll = Math.atan2(-n.x * c - n.z * s, n.y) + this.steering * Math.min(0.1, this.speed * 0.003);
    this.pitchRate += ((pitch - this.pitch) * 220 - this.pitchRate * 22) * dt;
    this.rollRate += ((roll - this.roll) * 220 - this.rollRate * 22) * dt;
    this.pitch += this.pitchRate * dt;
    this.roll += this.rollRate * dt;
  }

  private launchCut() {
    // The angled springboard supplies one impulse along the chord. Solve
    // the vertical launch speed for neutral pitch, then leave the wing free.
    const delta = this.track.cut.landing.clone().sub(this.p);
    const speed = this.top, duration = Math.hypot(delta.x, delta.z) / speed;
    this.yaw = Math.atan2(delta.x, -delta.z);
    this.v.set(Math.sin(this.yaw) * speed, (delta.y + HEIGHT) / duration + 3 * duration, -Math.cos(this.yaw) * speed);
    this.gliding = this.airborne = this.cutting = true;
    this.hop = false;
    this.boost = this.boostTime = this.drift = this.driftTicks = 0;
    this.pitch = 0.1;
    this.roll = this.steering = this.rollRate = this.pitchRate = 0;
  }

  private progress(before: number) {
    const { track, s, offset } = this;
    const forward = s > before && s - before < 6;
    if (forward && before < track.cut.start && s >= track.cut.start && track.onPad(before, offset) &&
        !this.airborne && this.speed > 14) this.launchCut();
    if (forward && before < track.lip && s >= track.lip && Math.abs(offset) < ROAD && this.speed > 14) {
      this.gliding = this.airborne = true;
      this.hop = false;
      this.drift = this.driftTicks = 0;
      this.v.y = 3.5;
      this.pitch = 0.1;
      this.rollRate = this.pitchRate = 0;
    }
    for (const ring of track.rings) {
      if (this.gliding && forward && before < ring.index && s >= ring.index &&
          Math.hypot(this.p.y - ring.center.y, offset - ring.offset) < ring.radius) {
        if (ring.shortcut) this.shortcuts++;
        this.accelerate(0.35, ring.shortcut ? 2.45 : 0.92);
        this.rings++;
        this.ringFlash = 0.55;
      }
    }
    if (this.surface === 'boost' && !this.spinTicks && !this.airborne && !this.reverse && this.boost < 0.38) {
      this.accelerate(0.38, 1.15);
    }
    const checkpoint = this.gate * track.length / 8;
    if (forward && before < checkpoint && s >= checkpoint) this.gate++;
    if (before > track.length - 5 && s < 5 && this.gate === 8) {
      this.completed++;
      this.gate = 1;
    }
    if (Math.abs(offset) < ROAD - 1 && !this.airborne && !track.gap(s) &&
        (s < track.lip - 24 || s > track.lip + track.spec.gap + 3)) this.safe = Math.round(s);
    const crossing = (this.cutting || this.featherTicks > 0) && track.insideCut(s, Math.sign(offset)) && Math.abs(offset) < 30;
    if ((!crossing && Math.abs(offset) > EDGE) || (track.gap(s) && !this.gliding) || this.p.y < track.frame(s).center.y - 7) {
      this.rescueFrom.copy(this.p);
      this.rescue = 1;
      this.rescues++;
    }
  }

  step(dt: number, input: Controls) {
    this.ticks++;
    if (this.rescue) {
      this.rescue = Math.max(0, this.rescue - dt / 0.95);
      const t = 1 - this.rescue;
      this.p.lerpVectors(this.rescueFrom, this.track.frame(this.safe).at(0, HEIGHT), MathUtils.smoothstep(t, 0, 1));
      this.p.y += Math.sin(t * Math.PI) * 3.6;
      this.yaw += angle(this.track.frame(this.safe).yaw - this.yaw) * 0.14;
      this.roll *= 0.9;
      this.pitch *= 0.9;
      this.v.set(0, 0, 0);
      if (!this.rescue) this.place(this.safe, 12);
      return;
    }
    this.boostTime = Math.max(0, this.boostTime - dt);
    if (!this.boostTime) this.boost = 0;
    this.ringFlash = Math.max(0, this.ringFlash - dt);
    this.landing = Math.max(0, this.landing - dt);
    const speed = this.speed;
    const force = this.suspension.sample(this.p, this.v, this.yaw, this.pitch, this.roll);
    const grounded = this.suspension.contacts > 0 && !this.track.gap(this.s) && (!this.airborne || this.v.y <= 0);
    if (grounded && this.airborne) {
      this.featherTicks = 0;
      if (this.hop && input.drift && Math.abs(input.steer) > 0.1 && speed > 6) this.drift = Math.sign(input.steer);
      this.landing = 0.4;
      if (this.cutting && this.s > this.track.cut.end - 16) this.shortcuts++;
      this.cutting = this.hop = this.gliding = this.thermal = false;
    }
    this.airborne = !grounded;
    this.drive(dt, input, grounded);
    if (!this.gliding) this.attitude(dt, (this.speed - speed) / dt);
    // Under-damped hinge with a hard stop when the wing is stowed.
    this.wingRate += ((Number(this.gliding) - this.wing) * 256 - 18.72 * this.wingRate) * dt;
    this.wing += this.wingRate * dt;
    if (this.wing < 0) this.wingRate = this.wing = 0;
    this.wheelSpin -= this.speed * dt / WHEEL_RADIUS * (this.reverse ? -1 : 1);
    this.suspension.integrate(dt, this.p, this.v, this.airborne ? 0 : force);
    const before = this.s;
    const { s, offset } = this.track.locate(this.p, before);
    this.s = s;
    this.offset = offset;
    this.surface = this.track.surface(s, offset);
    this.progress(before);
    // Measure travel, not the nose of a drifting or spinning kart.
    const yaw = this.track.frame(s).yaw;
    const forwardSpeed = this.v.x * Math.sin(yaw) - this.v.z * Math.cos(yaw);
    this.backwards = !this.rescue && !this.spinTicks && !this.finished && forwardSpeed < -0.5
      ? this.backwards + 1 : 0;
    if (this.ticks >= 42) this.sputter = false;
    if (!this.boost || this.ticks >= 68) this.rocketStart = false;
    if (this.starTicks) this.starTicks--;
    if (this.shieldTicks) this.shieldTicks--;
    if (this.spinTicks) this.spinTicks--;
    if (this.featherTicks) this.featherTicks--;
  }
}
