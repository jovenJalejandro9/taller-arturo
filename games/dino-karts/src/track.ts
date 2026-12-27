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
    name: 'Playa Plegada', bg: 'bg_paper_world0', colour: '#22738b',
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
  {
    name: 'Cueva de Cristales', bg: 'bg_paper_world4', colour: '#48599c',
    knots: [[0, 0], [770, 0], [1410, 310], [1520, 990], [990, 1510],
      [270, 1410], [-290, 890], [-950, 930], [-1440, 400], [-1190, -240], [-600, -330]],
    boosts: [1450, 3620, 5790], rivers: [2840], ramps: [2250, 5540],
    boxes: [370, 1810, 3260, 4980, 6640],
  },
  {
    // Two visits to the crossing. The eastbound deck runs over the southbound road.
    name: 'Lago de las Burbujas', bg: 'bg_paper_world0', colour: '#14687c',
    knots: [[0, 0], [900, 0], [1590, 0], [2070, -490], [1790, -1060], [1180, -1040],
      [900, -580], [900, 0], [900, 650], [390, 1120], [-370, 990], [-680, 440], [-420, 50]],
    boosts: [1540, 3440, 5920], rivers: [2780, 6350], ramps: [1350, 3250, 6560],
    boxes: [360, 2210, 3750, 5520, 7240],
  },
  {
    name: 'Bosque Nocturno', bg: 'bg_paper_world1', colour: '#443970',
    knots: [[0, 0], [730, -250], [1450, 60], [1640, 830], [1260, 1490],
      [480, 1590], [-140, 1130], [-930, 1430], [-1510, 980], [-1300, 210], [-690, -280]],
    boosts: [640, 3100, 5090, 6950], rivers: [4040], ramps: [3900, 5900],
    boxes: [410, 1120, 2530, 4480, 6200, 7530],
  },
];

export type Surface = 'cardboard' | 'grass' | 'sand' | 'ice' | 'water';
export type Patch = { at: number; lane: number; width: number; length: number; kind: 'ice' | 'water' };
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

  readonly patches: Patch[] = [];
  readonly coins: (Frame & { at: number })[] = [];
  readonly sign: number;

  constructor(readonly id: number, mirror = false) {
    this.sign = mirror ? -1 : 1;
    this.config = tracks[id];
    const { knots, boosts } = this.config;
    const points = [{ x: 0, y: 0, dist: 0 }];
    for (let i = 0; i < knots.length; i++) {
      const [a, b, c, d] = [-1, 0, 1, 2].map(j => knots[(i + j + knots.length) % knots.length]);
      for (let j = 1; j <= 100; j++) {
        const x = this.sign * cubic(a[0], b[0], c[0], d[0], j / 100);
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
      } else this.pads.push({ at, lane: this.sign * [0, -93, 86, 0][i] });
    });
    if (id === 5) this.pads.push({ at: 1810, lane: this.sign * 263 });
    if (id === 3) {
      for (const [at, lane] of [[880, 0], [2620, 78], [4210, -56], [6060, 46]]) {
        this.patches.push({ at, lane: lane * this.sign, width: 184 - Math.abs(lane), length: 420, kind: 'ice' });
      }
    }
    const pools = [[1630, 4910], [1390, 4520], [2950], [4730], [1860, 3980, 5580, 6950], [1560, 2080, 5540]];
    pools[id].forEach((at, i) => this.patches.push({
      at, lane: this.sign * (id === 5 ? 146 : i % 2 ? -64 : 55),
      width: id === 5 ? 57 : 90, length: 245, kind: 'water'
    }));
    for (let group = 0; group < 6; group++) {
      const lane = this.sign * [0, 102, -107, 0, 92, -80][group];
      for (let j = 0; j < 4; j++) {
        const at = 590 + group * this.length / 6 + j * 102;
        if ([...this.config.boxes, ...this.config.ramps, ...boosts].some(d => Math.abs(at - d) < 95)) continue;
        this.coins.push({ ...this.at(at, lane), at });
      }
    }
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

  local(distance: number) {
    return (distance % this.length + this.length) % this.length;
  }

  // Project world position onto nearby segments only. Unwrapped indices keep
  // signed lap progress continuous, including reversing and the lake crossing.
  project(p: Point, previous: number) {
    const n = this.path.length, step = this.length / n;
    const index = Math.floor(previous / step);
    let best = Infinity, distance = previous;
    for (let j = index - 13; j <= index + 13; j++) {
      const i = (j % n + n) % n, a = this.path[i], b = this.path[(i + 1) % n];
      const dx = b.x - a.x, dy = b.y - a.y;
      const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
      const error = (p.x - a.x - dx * t) ** 2 + (p.y - a.y - dy * t) ** 2;
      if (error < best) {
        best = error;
        distance = (j + t) * step;
      }
    }
    const base = this.at(distance);
    const lane = (p.y - base.y) * Math.cos(base.angle) - (p.x - base.x) * Math.sin(base.angle);
    return { distance, lane, angle: base.angle };
  }

  deck(distance: number) {
    return this.id === 4 && Math.abs(this.local(distance) - 900) < 425;
  }

  shortcut(dist: number) {
    if (this.id !== 5) return 0;
    return .5 + .5 * Math.cos(Math.PI * clamp((this.local(dist) - 1810) / 650, -1, 1));
  }

  surface(dist: number, lane: number): Surface {
    const d = this.local(dist);
    for (const p of this.patches) {
      if (((d - p.at) * 2 / p.length) ** 2 + ((lane - p.lane) / p.width) ** 2 < 1) return p.kind;
    }
    const cut = this.shortcut(d);
    if (cut && Math.abs(lane * this.sign - (113 + 150 * cut)) < 46) return 'cardboard';
    if (Math.abs(lane) > halfWidth + (lane * this.sign > 0 ? this.cove(d) * 87 : 0)) {
      return this.id === 1 || this.id === 2 ? 'sand' : 'grass';
    }
    return 'cardboard';
  }

  // The inside of two sandy coves opens into a shorter, shell-marked line.
  cove(dist: number) {
    if (this.id !== 1) return 0;
    const d = dist % this.length;
    return Math.max(0, ...[2220, 5100].map(center =>
      .5 + .5 * Math.cos(Math.PI * clamp((d - center) / 470, -1, 1))));
  }
}
