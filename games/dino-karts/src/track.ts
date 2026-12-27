export type Point = { x: number; y: number };
export type Frame = Point & { angle: number };

export const tracks = [
  {
    name: 'Selva de Cartón', bg: 'bg_paper_world1', colour: '#246653',
    knots: [[0, 0], [670, -85], [1250, 60], [1520, 570], [1150, 980],
    [490, 1010], [30, 1440], [-600, 1470], [-1010, 960], [-900, 300], [-520, 20]],
    boosts: [1080, 3270, 5510], rivers: [640, 3960], ramps: [840, 4110],
    boxes: [420, 2190, 4620, 6050],
  },
  {
    name: 'Playa de Papel Plegado', bg: 'bg_paper_world0', colour: '#22738b',
    knots: [[0, 0], [680, 130], [1240, 0], [1760, 350], [1600, 1050],
    [860, 1590], [100, 1460], [-590, 1090], [-920, 480], [-650, -30]],
    boosts: [780, 2980, 5180], rivers: [], ramps: [1870, 4790],
    boxes: [410, 2470, 3940, 6210],
  },
  {
    name: 'Volcán de Pan de Oro', bg: 'bg_paper_world4', colour: '#873e54',
    knots: [[0, 0], [530, 190], [1140, -180], [1640, -40], [1780, 500],
    [1320, 1030], [1080, 1590], [470, 1690], [-110, 1250], [-830, 1220],
    [-1200, 770], [-1040, 100], [-570, -190]],
    boosts: [450, 2540, 4540, 6560], rivers: [940, 3640, 5990], ramps: [1090, 3800, 6150],
    boxes: [840, 1840, 3320, 5020, 7010],
  },
];

export const halfWidth = 201;
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function offset(p: Frame, side: number, ahead = 0): Frame {
  const c = Math.cos(p.angle), s = Math.sin(p.angle);
  return { x: p.x + c * ahead - s * side, y: p.y + s * ahead + c * side, angle: p.angle };
}

function cubic(a: number, b: number, c: number, d: number, t: number) {
  return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

// Closed Catmull-Rom, resampled by arclength so speed and lap timing are
// independent of the spacing of the artist's knots.
export class Course {
  readonly config;
  readonly length: number;
  readonly path: Frame[] = [];
  readonly pads: { at: number; lane: number }[] = [];

  constructor(readonly id: number) {
    this.config = tracks[id];
    const { knots, boosts } = this.config;
    const points = [{ x: 0, y: 0, dist: 0 }];
    for (let i = 0; i < knots.length; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(j => knots[(i + j + knots.length) % knots.length]);
      for (let j = 1; j <= 100; j++) {
        const x = cubic(a[0], b[0], c[0], d[0], j / 100);
        const y = cubic(a[1], b[1], c[1], d[1], j / 100);
        const prev = points[points.length - 1];
        points.push({ x, y, dist: prev.dist + Math.hypot(x - prev.x, y - prev.y) });
      }
    }
    this.length = points[points.length - 1].dist;
    const count = Math.ceil(this.length / 7);
    let index = 1;
    for (let i = 0; i < count; i++) {
      const dist = i * this.length / count;
      while (points[index].dist < dist) index++;
      const a = points[index - 1], b = points[index];
      const f = (dist - a.dist) / (b.dist - a.dist);
      this.path.push({ x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), angle: 0 });
    }
    this.path.forEach((p, i) => {
      const a = this.path[(i + count - 2) % count], b = this.path[(i + 2) % count];
      p.angle = Math.atan2(b.y - a.y, b.x - a.x);
    });
    boosts.forEach((at, i) => {
      if (id === 2) {
        for (const lane of [-74, 74]) this.pads.push({ at, lane }, { at: at + 134, lane });
      } else this.pads.push({ at, lane: [0, -93, 86][i] });
    });
  }

  at(dist: number, lane = 0): Frame {
    const n = this.path.length;
    const sample = ((dist % this.length + this.length) % this.length) * n / this.length;
    const i = Math.floor(sample), f = sample - i;
    const a = this.path[i % n], b = this.path[(i + 1) % n];
    return offset({
      x: mix(a.x, b.x, f), y: mix(a.y, b.y, f),
      angle: a.angle + turn(b.angle - a.angle) * f
    }, lane);
  }

  // The inside of two sandy coves opens into a shorter, shell-marked line.
  cove(dist: number) {
    if (this.id !== 1) return 0;
    const d = dist % this.length;
    return Math.max(0, ...[2220, 5100].map(center =>
      .5 + .5 * Math.cos(Math.PI * clamp((d - center) / 470, -1, 1))));
  }
}
