import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

export const ROAD = 10.5;
export const EDGE = 16;
// Narrow strips avoid a large diagonal normal discontinuity where banking changes.
export const CROSS_SECTION = [-EDGE, -ROAD, -7, -3.5, 0, 3.5, 7, ROAD, EDGE];
export const GAP = 52;
export const RAMP = 19;
export const THERMAL = [16, 27] as const;
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export type Surface = 'road' | 'grass' | 'ice' | 'boost' | 'ramp' | 'void';

// The straight at z=0 crosses the starting straight one deck above it.
const points = [
  [0, 0, 56], [0, 0, 22], [0, 0, 0], [0, 0, -26], [0, 1, -50],
  [6.4, 2, -74], [24, 4, -91.6], [48, 6, -98], [72, 8, -91.6],
  [89.6, 10, -74], [96, 12, -50], [89.6, 13, -25], [72, 14, -6.4],
  [48, 14, 0], [22, 14, 0], [0, 14, 0], [-32, 14, 0], [-52, 14, 0],
  [-80, 14, 0], [-104, 14, 0], [-134, 14, 0], [-178, 13, 0], [-222, 11, 0],
  [-249, 9, 7], [-269, 7, 27], [-276, 5, 54], [-276, 4, 85],
  [-269, 3, 112], [-249, 2, 132], [-222, 1, 139],
  [-170, 1, 139], [-120, 4, 125], [-61, 2, 139], [-30, 1, 133],
  [-8, 0, 112], [0, 0, 86],
].map(([x, y, z]) => new Vector3(x, y, z));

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
  readonly boosts: number[];
  readonly rings: { index: number; center: Vector3; radius: number }[];
  readonly vertices: Float32Array;
  readonly indices: Uint32Array;

  constructor() {
    const curve = new CatmullRomCurve3(points, true);
    curve.arcLengthDivisions = 4096;
    const count = this.length = Math.round(curve.getLength());
    const path = curve.getSpacedPoints(count).slice(0, count);
    const near = (x: number, z: number) => {
      const d = (p: Vector3) => (p.x - x) ** 2 + (p.z - z) ** 2;
      return path.reduce((best, p, i) => d(p) < d(path[best]) ? i : best, 0);
    };
    this.bank = near(6.4, -74);
    this.lip = near(-52, 0);
    this.ice = near(-276, 65);
    this.boosts = [near(0, -14), near(-12, 0), near(-178, 139)];
    const heading = (i: number, span: number) => {
      const delta = path[this.wrap(i + span)].clone().sub(path[this.wrap(i - span)]);
      return Math.atan2(delta.x, -delta.z);
    };
    this.frames = path.map((p, i) => {
      const bend = angle(heading(i + 15, 9) - heading(i - 15, 9));
      const bank = MathUtils.clamp(bend * 0.39, -0.26, 0.26);
      const s = i - this.lip;
      if (s >= -RAMP && s <= GAP) {
        p.y += 4.5 * (s < 0 ? ((s + RAMP) / RAMP) ** 2 : 1 - s / GAP);
      }
      return new Frame(p, heading(i, 2), bank);
    });
    this.rings = [22, 44].map((distance, i) => ({
      index: this.lip + distance,
      center: this.frame(this.lip + distance).at(0, 4.5 + 2 * i),
      radius: 5.2,
    }));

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

  wrap(s: number) { return MathUtils.euclideanModulo(s, this.length); }
  frame(s: number) { return this.frames[this.wrap(Math.round(s))]; }
  gap(s: number) { return s >= this.lip && s < this.lip + GAP; }
  surface(s: number, offset: number): Surface {
    if (this.gap(s) || Math.abs(offset) > EDGE) return 'void';
    if (Math.abs(offset) > ROAD) return 'grass';
    if (s >= this.lip - RAMP && s < this.lip) return 'ramp';
    if (s >= this.ice && s < this.ice + 30 && Math.abs(offset) < 7) return 'ice';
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
