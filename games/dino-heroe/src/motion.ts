import { clamp, type Point } from './adventure';

// A strike owns its own clock. Moving other actors or advancing the world never
// consumes the target's frozen pose. Boss recoil returns to the centre of its arena.
export class Strike {
  frame = 0;
  travel = 0;
  speed: number;
  readonly angle: number;
  readonly stop: number;
  constructor(at: Point, from: Point, readonly heavy: boolean, private anchored = false) {
    this.angle = Math.atan2(at.y - from.y, at.x - from.x);
    this.stop = heavy ? 7 : 3;
    this.speed = anchored ? 370 : heavy ? 680 : 475;
  }
  get flash() { return this.frame < 2; }
  get frozen() { return this.frame < this.stop; }
  get age() { return Math.max(0, this.frame - this.stop + 1) / 60; }
  get scale() { return 1 + .12 * Math.exp(-14 * this.age); }
  get stretch() { return Math.sin(this.age * 33) * .32 * Math.exp(-9 * this.age); }
  step(dt: number) {
    this.frame++;
    if (this.frozen) return;
    if (this.anchored) this.speed -= this.travel * 140 * dt;
    this.travel += this.speed * dt;
    this.speed *= Math.exp(-(this.anchored ? 11 : 6) * dt);
  }
  offset() {
    return { x: Math.cos(this.angle) * this.travel, y: Math.sin(this.angle) * this.travel };
  }
}

export class Motion {
  stride = 0;
  lift = 0;
  lean = 0;
  cape = 0;
  private swing = 0;
  lead = { x: 0, y: 0 };
  step(dt: number, v: Point, facing: number) {
    const speed = clamp(Math.hypot(v.x, v.y) / 242, 0, 1.35);
    this.stride += dt * (5 + speed * 7);
    this.lift = Math.abs(Math.sin(this.stride)) * 14 * speed;
    this.lean += (v.x / 1690 - this.lean) * .26;
    const target = .6 - .68 * speed + .27 * Math.sin(this.stride + .6) * speed
      + v.y / 530 + Math.max(0, -v.x * facing / 320);
    this.swing += ((target - this.cape) * 157 - this.swing * 12) * dt;
    this.cape += this.swing * dt;
    this.lead.x += (v.x * .34 - this.lead.x) * .085;
    this.lead.y += (v.y * .24 - this.lead.y) * .085;
  }
}
