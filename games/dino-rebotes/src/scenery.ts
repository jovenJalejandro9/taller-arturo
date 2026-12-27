import { SeededRng } from '@arturo/game-core';
import type { AssetId } from './assets.generated';

export const backgrounds: AssetId[] = [
  'bg_paper_world0',
  'bg_paper_world1',
  'bg_paper_world2',
  'bg_paper_world3',
  'bg_paper_world4',
];

export function surface(w: number, h = w) {
  const view = document.createElement('canvas');
  view.width = w;
  view.height = h;
  return view;
}

// Rows differ slightly across the drawn atlases. Frame boundaries exclude adjacent tails.
const frames = [
  [
    [0, 385, 0, 404, 813],
    [385, 782, 0, 381, 788],
    [782, 1254, 0, 375, 833],
  ],
  [
    [0, 405, 0, 405, 840],
    [405, 804, 0, 398, 836],
    [804, 1254, 0, 428, 840],
  ],
  [
    [0, 414, 0, 429, 832],
    [414, 797, 0, 415, 829],
    [797, 1254, 0, 370, 825],
  ],
  [
    [0, 414, 0, 413, 828],
    [414, 786, 0, 421, 785],
    [786, 1254, 0, 387, 859],
  ],
  [
    [0, 405, 0, 420, 824],
    [405, 815, 0, 401, 831],
    [815, 1254, 0, 445, 823],
  ],
];

// Separate tiny atlas remnants before adding the white border. Otherwise
// even a two-pixel speck becomes a detached piece of the sticker.
function cleanEdges(c: CanvasRenderingContext2D, matte: number) {
  const size = c.canvas.width;
  const pixels = c.getImageData(0, 0, size, size);
  const alpha = pixels.data;
  const visited = new Uint32Array(size * size);
  let largest = 0,
    keep = 0;
  const group = new Int32Array(visited.length);
  for (let i = 3; i < alpha.length; i += 4) alpha[i] = ((alpha[i] - matte) * 255) / (255 - matte);
  const steps = [-1, 1, -size, size];
  for (let i = 0; i < visited.length; i++) {
    if (visited[i] || !alpha[4 * i + 3]) continue;
    visited[i] = i + 1;
    group[0] = i;
    let count = 1;
    for (let j = 0; j < count; j++) {
      for (const step of steps) {
        const k = group[j] + step;
        if (visited[k] || !alpha[k * 4 + 3]) continue;
        visited[k] = i + 1;
        group[count++] = k;
      }
    }
    if (count > largest) {
      largest = count;
      keep = i + 1;
    }
  }
  for (let i = 0; i < visited.length; i++) {
    if (visited[i] !== keep) alpha[4 * i + 3] = 0;
  }
  c.putImageData(pixels, 0, 0);
}

export class Gallery {
  private cache = new Map<number, HTMLCanvasElement>();
  constructor(readonly source: (key: string) => HTMLImageElement) {}

  // The sewn hosts face the playfield. A chosen companion travels as a sticker.
  host(world: number) {
    const id = 41 + world;
    const cached = this.cache.get(id);
    if (cached) return cached;
    const image = this.source('spr_paper_host' + world);
    const host = surface(image.width);
    const ctx = host.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    cleanEdges(ctx, 32);
    this.cache.set(id, host);
    return host;
  }

  dino(id: number) {
    if (!id) return this.host(0);
    const cached = this.cache.get(id);
    if (cached) return cached;
    const world = Math.floor((id - 1) / 8);
    const index = (id - 1) % 8;
    const row = frames[world][Math.floor(index / 3)];
    const col = (index % 3) + 2;
    const sx = row[col],
      sy = row[0];
    const w = (row[col + 1] ?? 1254) - sx,
      h = row[1] - sy;
    const canvas = surface(432);
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const scale = 402 / Math.max(w, h);
    c.drawImage(
      this.source('spr_dinos' + (world + 1)),
      sx,
      sy,
      w,
      h,
      (432 - w * scale) / 2,
      (432 - h * scale) / 2,
      w * scale,
      h * scale,
    );
    cleanEdges(c, 92);
    const sticker = surface(432);
    const ctx = sticker.getContext('2d')!;
    for (let a = 0; a < 6.28; a += 0.52) ctx.drawImage(canvas, 11 * Math.cos(a), 11 * Math.sin(a));
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fffdf1';
    ctx.fillRect(0, 0, 432, 432);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(canvas, 0, 0);
    this.cache.set(id, sticker);
    return sticker;
  }

  portrait(canvas: HTMLCanvasElement, id: number, size = 240) {
    canvas.width = canvas.height = size;
    canvas.getContext('2d')!.drawImage(this.dino(id), 0, 0, size, size);
  }

  // Preserve all four corners. In portrait only the quiet middle of the
  // theatre stretches vertically, leaving the handmade canopy and floor intact.
  landscape(c: CanvasRenderingContext2D, world: number) {
    const { width: w, height: h } = c.canvas;
    const bg = this.source(backgrounds[world]);
    const edge = Math.round(Math.min(w * 0.29, h * 0.32));
    const cut = Math.round(bg.height * 0.32);
    const sx = [0, cut, bg.width - cut, bg.width];
    const sy = [0, cut, bg.height - cut, bg.height];
    const margin = Math.round(w * (h > w ? 0.105 : 0.18));
    const dx = [0, margin, w - margin, w];
    const dy = [0, edge, h - edge, h];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        c.drawImage(
          bg,
          sx[i],
          sy[j],
          sx[i + 1] - sx[i],
          sy[j + 1] - sy[j],
          dx[i],
          dy[j],
          dx[i + 1] - dx[i],
          dy[j + 1] - dy[j],
        );
      }
    }
    return edge;
  }
}

// A small reusable sheet of fibres shared by board, folded objects and DOM.
const random = new SeededRng(826);
export const grain = surface(160);
const paper = grain.getContext('2d')!;
const noise = paper.createImageData(160, 160);
for (let i = 0; i < noise.data.length; i += 4) {
  const shade = random.next() < 0.5 ? 255 : 0;
  noise.data.set([shade, shade, shade, random.next() * 17], i);
}
paper.putImageData(noise, 0, 0);
for (let i = 0; i < 650; i++) {
  const x = random.next() * 160,
    y = random.next() * 160;
  paper.strokeStyle = i % 2 ? '#fffde824' : '#2d100d16';
  paper.beginPath();
  paper.moveTo(x, y);
  paper.lineTo(x + random.range(-3, 3), y + random.range(-2, 2));
  paper.stroke();
}

const motes = Array.from({ length: 48 }, () => ({
  x: random.next(),
  y: random.next(),
  r: random.range(0.65, 2.2),
  v: random.range(0.012, 0.05),
}));

// Anchors on the painted bulbs, crystals, moon, mushroom caps and aurora.
const lights = [
  [
    [0.16, 0.08],
    [0.26, 0.05],
    [0.6, 0.05],
    [0.79, 0.09],
    [0.86, 0.28],
    [0.13, 0.3],
    [0.87, 0.63],
    [0.14, 0.65],
  ],
  [
    [0.27, 0.09],
    [0.72, 0.09],
    [0.06, 0.22],
    [0.96, 0.28],
  ],
  [
    [0.12, 0.12],
    [0.9, 0.12],
    [0.09, 0.2],
    [0.92, 0.2],
  ],
  [
    [0.28, 0.2],
    [0.13, 0.3],
    [0.72, 0.21],
    [0.95, 0.41],
    [0.14, 0.74],
    [0.85, 0.73],
    [0.22, 0.81],
  ],
  [
    [0.25, 0.1],
    [0.48, 0.06],
    [0.77, 0.13],
    [0.93, 0.32],
    [0.07, 0.32],
    [0.94, 0.61],
    [0.06, 0.61],
  ],
];

function gleam(c: CanvasRenderingContext2D, x: number, y: number, r: number, star: boolean) {
  const radius = r * 9;
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, '#ffdc89b5');
  g.addColorStop(0.32, '#ffb65344');
  g.addColorStop(1, '#ff901200');
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  c.fillStyle = '#fff5c3';
  c.beginPath();
  if (star) {
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? r * 0.64 : r * 3;
      c.lineTo(x + d * Math.cos((i * Math.PI) / 4), y + d * Math.sin((i * Math.PI) / 4) * 1.36);
    }
  } else c.arc(x, y, r, 0, 2 * Math.PI);
  c.fill();
}

export function scenery(c: CanvasRenderingContext2D, world: number, art: Gallery, t: number,
  depth: number, energy: number, breeze: number) {
  const { width: w, height: h } = c.canvas;
  const edge = art.landscape(c, world);
  c.save();
  const haze = c.createLinearGradient(w * 0.32, 0, w * 0.55, h);
  haze.addColorStop(0, '#ffefc51c');
  haze.addColorStop(0.55, '#ffefa802');
  haze.addColorStop(1, '#16132938');
  c.fillStyle = haze;
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 0.67;
  c.fillStyle = c.createPattern(grain, 'repeat')!;
  c.fillRect(0, 0, w, h);
  const posX = (x: number) => {
    const margin = h > w ? 0.105 : 0.18;
    return (
      w *
      (x < 0.18
        ? (margin * x) / 0.18
        : x > 0.82
          ? 1 - (margin * (1 - x)) / 0.18
          : margin + ((1 - 2 * margin) * (x - 0.18)) / 0.64)
    );
  };
  const posY = (y: number) =>
    y < 0.32
      ? (edge * y) / 0.32
      : y > 0.68
        ? h - (edge * (1 - y)) / 0.32
        : edge + ((h - 2 * edge) * (y - 0.32)) / 0.36;
  for (const [i, [x, y]] of lights[world].entries()) {
    c.globalAlpha = 0.5 + 0.4 * Math.sin(t * 2.3 + i * 7);
    gleam(c, posX(x), posY(y), 3 + c.globalAlpha * 2 + energy * 5, i >= 4 || world === 4 || (world === 3 && !i));
  }
  // Integrate the extra speed over the combo so the stream, rising pearls
  // and fireflies keep their phase when the light fades.
  for (const [i, m] of motes.entries()) {
    const drop = world === 1 && i % 2 === 0;
    const spores = world === 3;
    const y = (((m.y + (t + breeze * 5) * m.v * (drop ? 4 : -1) - depth * 0.04) % 1) + 1) % 1;
    const x =
      w * (drop || spores ? (i % 4 < 2 ? 0.06 : 0.78) + m.x * 0.16 : m.x) + 10 * Math.sin(m.y * 10 + t * m.r);
    const py = y * h * (spores ? 0.88 : 1);
    c.globalAlpha = Math.min(1, 0.46 + energy * 0.37 + 0.4 * Math.sin(t * 1.7 + m.x * 42))
      * Math.min(1, y * 12, (1 - y) * 12);
    if (world === 2) {
      const r = m.r * (5 + energy * 4);
      const pearl = c.createRadialGradient(x, py, 1, x, py, r);
      pearl.addColorStop(0, '#defefa06');
      pearl.addColorStop(0.8, '#b7eee833');
      pearl.addColorStop(1, '#ffedca88');
      c.fillStyle = pearl;
      c.beginPath();
      c.arc(x, py, r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#fffce6';
      c.beginPath();
      c.arc(x, py, r * 0.7, 3.56, 4.65);
      c.stroke();
    } else if (drop) {
      c.beginPath();
      c.moveTo(x, py - m.r * (4 + energy * 15));
      c.quadraticCurveTo(x + 4 * m.r, py + m.r * 2, x, py + m.r * 2);
      c.quadraticCurveTo(x - 4 * m.r, py + m.r * 2, x, py - m.r * (4 + energy * 15));
      c.fillStyle = '#fffce7';
      c.fill();
    } else if (world === 4 && i % 3 && energy > 0.01) {
      c.fillStyle = i % 2 ? '#ffb137' : '#ffe286';
      c.beginPath();
      c.moveTo(x - 2, py);
      c.lineTo(x + 4 * Math.sin(i), py + m.r * 18 * energy);
      c.lineTo(x + 2, py);
      c.lineTo(x, py - 4);
      c.fill();
    } else {
      const drift = spores ? 45 * energy * Math.sin(t * 4 + i) : 0;
      gleam(c, x + drift, py, m.r * (1 + energy * (spores ? 1.8 : 0.9)), (world === 4 || world === 0) && i % 4 === 0);
    }
  }
  c.restore();
}

// Two dark, folded wings in front of the stage. Even at full zoom they
// occupy only the corners beyond the bucket's travel and the launch arc.
export function foreground(c: CanvasRenderingContext2D, world: number, t: number,
  angle: number, zoom: number, energy: number) {
  const tone = ['#143c40', '#193f30', '#123644', '#30213e', '#482433'][world];
  for (const side of [-1, 1]) {
    c.save();
    c.translate(400 + side * (410 + (zoom - 1) * 20) - Math.sin(angle) * 7 * 1.3, 837);
    c.scale(-side, -1);
    c.shadowBlur = 7;
    c.shadowColor = '#1c0d0ab0';
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate(0.06 - i * 0.31 + (0.04 + energy * 0.06) * Math.sin(t * 1.3 + i + side));
      const h = 75 + Math.sin(i * 5 + side) * 17 + 27 * (i / 5);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-22, h * 0.66, 6, h);
      c.quadraticCurveTo(22, h * 0.68, 0, 0);
      c.fillStyle = tone;
      c.fill();
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-22, h * 0.66, 6, h);
      c.fillStyle = '#fff6a926';
      c.fill();
      c.beginPath();
      c.moveTo(0, 2);
      c.lineTo(5, h * 0.85);
      c.strokeStyle = '#fff6a938';
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    }
    c.restore();
  }
}
