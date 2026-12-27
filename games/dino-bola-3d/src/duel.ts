import { Ball, dt } from './rolling';
import type { Item, Zone } from './game';

export function gain(item: Item, size: number) {
  return 0.021 + 0.032 * Math.min(1, item.size / size);
}

export class Rival extends Ball {
  count = 0;
  absorbed = false;
  private target?: Item;
  private think = 0;
  private growth = 0;
  roll = 0;
  heading = 0;

  constructor(readonly side: number) {
    super();
    this.x = side * 2.45;
    this.z = -3.1;
    this.size = 0.94;
  }

  update(zone: Zone, pace: number) {
    const { items, field, center, radius } = zone;
    this.think -= dt;
    if (this.think <= 0 || this.target?.collected) {
      this.think = 0.3;
      this.target = undefined;
      let best = Infinity;
      for (const t of items) {
        if (t.collected || t.size > this.size) continue;
        // Prefer nearby pieces, with a bias towards larger prizes.
        const cost = ((this.x - t.x) ** 2 + (this.z - t.z) ** 2) / (0.5 + t.size);
        if (cost < best) { best = cost; this.target = t; }
      }
    }
    const dx = (this.target?.x ?? 0) - this.x, dz = (this.target?.z ?? center) - this.z;
    const speed = pace * (0.8 + this.size * 0.2) / Math.max(0.1, Math.hypot(dx, dz));
    this.drive(field, dx * speed, dz * speed, 10);
    const d = Math.hypot(this.x, this.z - center);
    if (d > radius) {
      this.x *= radius / d;
      this.z = center + (this.z - center) * radius / d;
    }
    this.settle(field);
    this.heading = Math.atan2(this.vx, this.vz);
    this.roll += Math.hypot(this.vx, this.vz) * dt * 2 / this.size;
    for (const t of items) {
      if (t.collected || t.size > this.size || Math.abs(t.x - this.x) > this.size * 1.1) continue;
      if (Math.hypot(t.x - this.x, t.z - this.z, field.height(t.x, t.z) - this.base) > this.size * 0.65 + t.size * 0.4) continue;
      t.collected = true;
      this.load(t);
      this.growth += gain(t, this.size);
      this.count++;
    }
    this.size += (0.94 + this.growth - this.size) * 0.095;
  }
}
