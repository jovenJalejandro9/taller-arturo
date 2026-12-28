import { MathUtils } from 'three';
import { angle } from '../track/Circuit';
import type { Kart, RaceInput } from '../physics/Kart';
import type { Coins } from './coins';
import type { Items, Slot } from './items';
import type { Entrant } from './Race';

const { clamp } = MathUtils;

// AI supplies the same pedals, steering, hop, wing and item inputs as a
// human. No velocity correction, lap handicap or progress interpolation.
export class Pilot {
  private driftUntil = 0;
  private recoverUntil = 0;
  private turn = 0;
  turbos = 0;
  flights = 0;

  constructor(private line: number, private style: number) {}

  private aim(k: Kart, pack: Entrant[], coins: Coins, items: Items, slot: Slot) {
    const { track: t, s, speed } = k;
    const expert = k.difficulty === 'maestro', junior = k.difficulty === 'peque';
    const look = Math.max(12, speed * (k.gliding ? 0.87 : 0.64));
    const future = t.frame(s + look);
    const bend = angle(future.yaw - t.frame(s).yaw);
    let lane = this.line;
    if (k.cutting) {
      const exit = t.cut.landing;
      const yaw = s < t.cut.end - 22 ? Math.atan2(exit.x - k.p.x, k.p.z - exit.z) : t.frame(t.cut.end).yaw;
      return clamp(2.45 * angle(yaw - k.yaw), -1, 1);
    }
    const ramp = s > t.lip - 87 && s < t.lip + t.spec.gap + 40;
    const shortcut = expert && s > t.cut.start - 128 && s < t.cut.start && s > t.lip + t.spec.gap;
    if (shortcut) lane = t.cut.side * (this.style === 2 ? 6.2 : 7.6);
    else if (ramp) lane *= 0.44;
    else {
      if (s > 75) lane = lane * 0.65 + clamp(bend * 5, -3, 3);
      if (!junior && s > 74) {
        const pickup = coins.nextLane(k);
        if (pickup !== undefined && Math.abs(pickup) < 7) lane = pickup;
      }
      if (!slot.item) {
        const preferred = lane;
        let best = Infinity;
        for (const b of items.boxes) {
          if (b.cooldown || b.s < s || b.s > s + 36) continue;
          const cost = Math.abs(b.lane - preferred);
          if (cost < best) { best = cost; lane = b.lane; }
        }
      }
      for (const { k: other } of pack) {
        if (k === other || other.finished || other.rescue || Math.abs(other.s - s) > 11) continue;
        if (Math.abs(lane - other.offset) < 3.2) {
          lane = other.offset + 3.6 * (Math.sign(k.offset - other.offset) || Math.sign(this.line));
        }
      }
      if (expert) {
        for (const o of items.shots) {
          if (o.kind === 'huevo' && o.s > s && o.s < s + 33 && Math.abs(o.lane - lane) < 3)
            lane += o.lane > 0 ? -4 : 4;
        }
      }
    }
    const target = future.at(clamp(lane, -7, 7));
    const error = angle(Math.atan2(target.x - k.p.x, k.p.z - target.z) - k.yaw);
    const bank = shortcut && k.gliding ? bend * 0.65 : 0;
    return clamp(error * 2.45 + bank, -1, 1);
  }

  read(driver: Entrant, pack: Entrant[], coins: Coins, items: Items): RaceInput {
    const { k, slot } = driver;
    const { track: t, s, ticks } = k;
    const expert = k.difficulty === 'maestro', junior = k.difficulty === 'peque';
    const pace = junior ? [19.9, 18.9, 18] : expert ? [43, 40, 38] : [33, 30, 26];
    const target = pace[this.style];
    const gas = k.speed < target || k.boost || k.starTicks || k.drafting ? 1 : 0;
    let steer = this.aim(k, pack, coins, items, slot);
    const curve = angle(t.frame(s + 37).yaw - t.frame(s).yaw);
    const safe = Math.abs(k.offset) < 6 && !k.gliding && !k.spinTicks && !k.rescue &&
      Math.abs(s - t.cut.start) > (expert ? 120 : 63) && Math.abs(s - t.lip) > 65 &&
      !t.iceZones.some(([i, n]) => s >= i - 48 && s < i + n);
    if (!junior && safe && !k.airborne && ticks > this.recoverUntil && k.speed > 19 &&
        Math.abs(curve) > 0.52 && steer * curve > 0.08 && !k.boost) {
      this.turn = Math.sign(curve);
      this.driftUntil = ticks + (expert ? 65 : 59);
      this.recoverUntil = ticks + (expert ? 174 : 285);
    }
    if (!safe || k.tier && Math.abs(steer) > 0.84) this.driftUntil = 0;
    const drift = ticks < this.driftUntil;
    if (drift && !k.drift) steer = this.turn * Math.max(0.35, steer * this.turn);
    if (drift && k.drift) steer = clamp(steer - this.turn * 0.21, -1, 1);
    if (!drift && k.tier) this.turbos++;

    let use = false, back = false;
    if (slot.item && slot.held > (junior ? 190 : expert ? 18 : 48)) {
      const rival = pack.find(e => e.position === driver.position - 1)?.k;
      const near = pack.some(e => e.k !== k && !e.k.finished && e.k.p.distanceToSquared(k.p) < 11 ** 2);
      switch (slot.item) {
        case 'conchaRoja': use = !!rival && (!junior || near); break;
        case 'conchaVerde':
          back = !rival || rival.distance - k.distance > 48;
          use = !junior && near;
          break;
        case 'confeti': use = near || items.shots.some(o => o.p.distanceToSquared(k.p) < 18 ** 2); break;
        case 'estrella': use = !k.gliding; break;
        case 'huevo': use = !k.airborne && (near || !!k.boost); break;
        case 'pluma': use = safe && !k.airborne && Math.abs(curve) < 0.26; break;
      }
      if (slot.held > 270 && slot.item !== 'pluma' && !k.airborne) use = true;
    }
    // At 150 cc dive after the last hoop to get all four tyres onto
    // the springboard instead of sailing straight over the launch pad.
    const dive = expert && k.gliding && !k.cutting && s > t.lip + t.spec.gap && s < t.cut.start;
    return { steer, gas, brake: 0, pitch: dive ? -0.85 : 0, drift, use, back };
  }
}
