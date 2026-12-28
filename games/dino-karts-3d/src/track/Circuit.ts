import { tracks, type TrackId } from './tracks';
import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

export const ROAD = 10.5;
export const EDGE = 16;
// Narrow strips avoid a large diagonal normal discontinuity where banking changes.
export const CROSS_SECTION = [-EDGE, -ROAD, -7, -3.5, 0, 3.5, 7, ROAD, EDGE];
export const RAMP = 19;
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export type Surface = 'road' | 'grass' | 'ice' | 'boost' | 'ramp' | 'void';

export class Frame {
  readonly right: Vector3;
  constructor(readonly center: Vector3, readonly yaw: number, readonly bank: number) {
    this.right = new Vector3(Math.cos(yaw), -Math.tan(bank), Math.sin(yaw));
  }
  at(lateral = 0, up = 0) {
    const p = this.center.clone().addScaledVector(this.right, lateral);
    p.y += up;
    return p;
  }
}

export class Circuit {
  readonly frames: Frame[];
  readonly length: number;
  readonly lip: number;
  readonly bank: number;
  readonly ice: number;
  readonly iceZones: [number, number][];
  readonly bridge?: number;
  readonly spec: (typeof tracks)[TrackId];
  readonly boosts: number[];
  readonly cut: { start: number; end: number; side: number; launch: Vector3; landing: Vector3 };
  readonly rings: { index: number; center: Vector3; radius: number; offset: number; shortcut: boolean }[];
  readonly vertices: Float32Array;
  readonly indices: Uint32Array;

  constructor(readonly id: TrackId = 'valle', readonly mirror = false) {
    const spec = this.spec = tracks[id];
    const points = spec.points.map(([x, y, z]) => new Vector3(x, y, z));
    const curve = new CatmullRomCurve3(points, true);
    curve.arcLengthDivisions = 4096;
    const count = this.length = Math.round(curve.getLength());
    const path = curve.getSpacedPoints(count).slice(0, count);
    const near = (x: number, z: number) => {
      const d = (p: Vector3) => (p.x - x) ** 2 + (p.z - z) ** 2;
      return path.reduce((best, p, i) => d(p) < d(path[best]) ? i : best, 0);
    };
    this.bank = near(...spec.bank);
    this.lip = near(...spec.lip);
    this.iceZones = spec.ice.map(([x, z, length]) => [near(x, z), length]);
    this.ice = this.iceZones[0]?.[0] ?? -1;
    this.boosts = spec.boosts.map(p => near(...p));
    if (spec.bridge) {
      // At a crossing pick the upper deck on the approach to the ramp.
      const [x, z] = spec.bridge;
      this.bridge = id === 'playa' ? near(x, z) :
        this.lip - Math.round(Math.hypot(path[this.lip].x - x, path[this.lip].z - z));
    }
    const heading = (i: number, span: number) => {
      const delta = path[this.wrap(i + span)].clone().sub(path[this.wrap(i - span)]);
      return Math.atan2(delta.x, -delta.z);
    };
    this.frames = path.map((p, i) => {
      const bend = angle(heading(i + 15, 9) - heading(i - 15, 9));
      const bank = MathUtils.clamp(bend * spec.banking, -0.29, 0.29);
      const s = i - this.lip;
      if (s >= -RAMP && s <= spec.gap) {
        p.y += 4.5 * (s < 0 ? ((s + RAMP) / RAMP) ** 2 : 1 - s / spec.gap);
      }
      const yaw = heading(i, 2);
      return mirror ? new Frame(p.clone().setX(-p.x), -yaw, -bank) : new Frame(p, yaw, bank);
    });
    // A diagonal line over the inside of a bend. It is projected onto
    // the same stations as the road, so gates still have to be crossed.
    const [x, z, half] = spec.cut, middle = near(x, z);
    const start = middle - half, end = middle + half;
    const side = Math.sign(this.frame(middle).bank);
    this.cut = { start, end, side, launch: this.frame(start).at(6.7 * side), landing: this.frame(end).at(3 * side) };
    this.rings = spec.hoops.map((distance, i) => ({
      index: this.lip + distance,
      center: this.frame(this.lip + distance).at(0, 4.5 + 2 * i),
      radius: 5.2, offset: 0, shortcut: false,
    }));
    const offset = this.shortcutLane;
    const index = this.lip + spec.gap - 9;
    this.rings.push({ index, center: this.frame(index).at(offset, spec.gap > 80 ? 10.6 : 7.7),
      radius: 3.8, offset, shortcut: true });

    // Both Rapier and the renderer use these same strip triangles, including shoulders.
    const vertices: number[] = [], indices: number[] = [];
    const stride = CROSS_SECTION.length;
    for (let i = 0; i < count; ++i) {
      for (const x of CROSS_SECTION) vertices.push(...this.frame(i).at(x).toArray());
      if (this.gap(i)) continue;
      for (let j = 0; j < stride - 1; j++) {
        const a = i * stride + j, b = this.wrap(i + 1) * stride + j;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.vertices = new Float32Array(vertices);
    this.indices = new Uint32Array(indices);
  }

  get shortcutLane() { return this.spec.shortcutSide * (this.mirror ? -1 : 1) * 9.8; }
  wrap(s: number) { return MathUtils.euclideanModulo(s, this.length); }
  frame(s: number) { return this.frames[this.wrap(Math.round(s))]; }
  gap(s: number) { return s >= this.lip && s < this.lip + this.spec.gap; }
  insideCut(s: number, side: number) {
    return side === this.cut.side && s >= this.cut.start - 4 && s <= this.cut.end + 6;
  }
  onPad(s: number, offset: number) {
    const x = offset * this.cut.side;
    return s >= this.cut.start - 8 && s <= this.cut.start && x >= 4.7 && x <= 9.2;
  }
  surface(s: number, offset: number): Surface {
    if (this.gap(s) || Math.abs(offset) > EDGE) return 'void';
    if (Math.abs(offset) > ROAD) return 'grass';
    if (this.onPad(s, offset) || s >= this.lip - RAMP && s < this.lip) return 'ramp';
    if (Math.abs(offset) < 7 && this.iceZones.some(([i, n]) => s >= i && s < i + n)) return 'ice';
    if (this.boosts.some(i => s >= i && s < i + 7) && Math.abs(offset) < 5) return 'boost';
    return 'road';
  }

  // Local projection disambiguates the two levels at the bridge. Only used for
  // race triggers and guidance. The rigid body is free in world coordinates.
  locate(p: Vector3, last: number) {
    let best = Infinity, s = last;
    for (let i = Math.floor(last) - 5; i <= last + 5; ++i) {
      const a = this.frame(i).center, b = this.frame(i + 1).center;
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = MathUtils.clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
      const d = (p.x - a.x - t * dx) ** 2 + (p.z - a.z - t * dz) ** 2;
      if (d < best) { best = d; s = this.wrap(i + t); }
    }
    const f = this.frame(s);
    const offset = (p.x - f.center.x) * f.right.x + (p.z - f.center.z) * f.right.z;
    return { s, offset };
  }
}
