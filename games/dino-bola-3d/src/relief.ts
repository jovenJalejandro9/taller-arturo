// The mesh and the rolling bodies use the same samples and the same diagonal
// across each quad. Coordinates u,v are in island radii, with +v towards us.
export const ramps = [
  { u: 0.075, v: 0.665, width: 0.066, run: 0.115 },
  { u: -0.35, v: 0.07, width: 0.087, run: 0.155 },
  { u: 0.39, v: -0.36, width: 0.08, run: 0.14 },
];
const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

function elevation(u: number, v: number) {
  const edge = smooth((0.948 - Math.hypot(u, v)) / 0.18);
  if (!edge) return 0;
  // Flat bridge mouths and the first few metres of the tutorial.
  const blend = smooth((Math.hypot(u, v - 0.72) - 0.077) / 0.13);
  const hill = (x: number, z: number, spread: number) =>
    Math.exp(-((u - x) ** 2 + (v - z) ** 2) / spread);
  let y = blend * (
    0.094 * hill(-0.15, 0.51, 0.021) + 0.082 * hill(0.39, 0.48, 0.034)
    + 0.09 * hill(-0.58, -0.24, 0.056) + 0.097 * hill(0.1, -0.56, 0.058)
    - 0.05 * hill(0, 0.18, 0.048) - 0.04 * hill(0.59, -0.09, 0.028)
    + 0.022 * Math.sin(u * 11) * Math.cos(v * 12));
  for (const ramp of ramps) {
    const t = (ramp.v - v) / ramp.run;
    if (t <= 0 || t >= 1.48) continue;
    const lip = t < 1 ? t ** 1.65 : smooth((1.48 - t) / 0.48);
    y += ramp.run * 0.47 * lip * smooth((1 - Math.abs(u - ramp.u) / ramp.width) * 2.4);
  }
  return y * edge;
}

export class Relief {
  readonly divisions: number;
  readonly samples: Float32Array;
  readonly step: number;
  constructor(readonly center: number, readonly radius: number, index: number) {
    this.divisions = [200, 144, 120][index];
    const n = this.divisions;
    this.step = 2 * radius / n;
    this.samples = new Float32Array((n + 1) ** 2);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      this.samples[j * (n + 1) + i] = elevation(2 * i / n - 1, 2 * j / n - 1) * radius;
    }
  }

  height(x: number, z: number) {
    const n = this.divisions, h = this.samples;
    const a = x / this.step + n / 2, b = (z - this.center) / this.step + n / 2;
    if (a < 0 || b < 0 || a >= n || b >= n) return 0;
    const i = Math.floor(a), j = Math.floor(b), k = i + j * (n + 1);
    const u = a - i, v = b - j;
    return u + v <= 1
      ? h[k] * (1 - u - v) + h[k + 1] * u + h[k + n + 1] * v
      : h[k + n + 2] * (u + v - 1) + h[k + 1] * (1 - v) + h[k + n + 1] * (1 - u);
  }

  slope(x: number, z: number) {
    const d = this.step * 0.5;
    return {
      x: (this.height(x + d, z) - this.height(x - d, z)) / this.step,
      z: (this.height(x, z + d) - this.height(x, z - d)) / this.step,
    };
  }
}
