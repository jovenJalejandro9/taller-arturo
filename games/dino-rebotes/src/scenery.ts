import { SeededRng } from '@arturo/game-core';
import { worlds } from './content';
import type { AssetId } from './assets.generated';

export const backgrounds: AssetId[] = ['bg_rebotes_cueva', 'bg_rebotes_cascada', 'bg_vistas', 'bg_vistas', 'bg_rebotes_crater'];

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

export class Gallery {
  private cache = new Map<number, HTMLCanvasElement>();
  private skies: HTMLCanvasElement[] = [];
  private portraits: HTMLCanvasElement[] = [];

  constructor(private source: (key: string) => HTMLImageElement) {
    for (let world = 0; world < 5; world++) {
      const img = source(backgrounds[world]);
      const atlas = backgrounds[world] === 'bg_vistas';
      const w = atlas ? img.width / 2 : img.width,
        h = atlas ? img.height / 2 : img.height;
      const bg = surface(w - 6, h - 6);
      bg.getContext('2d')!.drawImage(
        img,
        3 + (world === 2 ? w : 0),
        3 + (world === 3 ? h : 0),
        w - 6,
        h - 6,
        0,
        0,
        w - 6,
        h - 6,
      );
      this.skies.push(bg);
      // Keep the illustrated corners in portrait. Extend the quiet water/sky
      // between them, leaving both horizons clear of the centre of play.
      const tall = surface(800, 1420);
      const ctx = tall.getContext('2d')!;
      ctx.drawImage(bg, 0, 0, 800, 570);
      ctx.drawImage(bg, 0, 850, 800, 570);
      const mist = ctx.createLinearGradient(0, 0, 0, 1420);
      const tint = ['#172d50', '#11546a', '#143774', '#21164d', '#261c54'][world];
      for (const [offset, alpha] of [[0.12, '00'], [0.39, 'ff'], [0.6, 'ff'], [0.88, '00']] as const)
        mist.addColorStop(offset, tint + alpha);
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, 800, 1420);
      this.portraits.push(tall);
    }
  }

  // 1…40 are album entries, 41…45 are the hosts, 0 is the starter.
  dino(id: number) {
    if (!id) id = 41;
    const cached = this.cache.get(id);
    if (cached) return cached;
    const world = id > 40 ? id - 41 : Math.floor((id - 1) / 8);
    const index = id > 40 ? 8 : (id - 1) % 8;
    const row = frames[world][Math.floor(index / 3)];
    const col = (index % 3) + 2;
    const sx = row[col],
      sy = row[0];
    const w = (row[col + 1] ?? 1254) - sx,
      h = row[1] - sy;
    const canvas = surface(432);
    const c = canvas.getContext('2d', { willReadFrequently: true })!;
    const scale = 418 / Math.max(w, h);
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
    // Suppress translucent matte bleed once when packing the sprite cache.
    const pixels = c.getImageData(0, 0, 432, 432);
    for (let i = 3; i < pixels.data.length; i += 4)
      pixels.data[i] = Math.max(0, Math.min(255, (pixels.data[i] - 92) * 1.95));
    c.putImageData(pixels, 0, 0);
    this.cache.set(id, canvas);
    return canvas;
  }

  portrait(canvas: HTMLCanvasElement, id: number, size = 240) {
    canvas.width = canvas.height = size;
    canvas.getContext('2d')!.drawImage(this.dino(id), 0, 0, size, size);
  }

  landscape(c: CanvasRenderingContext2D, world: number, t = 0, depth = 0) {
    const w = c.canvas.width,
      h = c.canvas.height;
    const portrait = h > w;
    const bg = portrait ? this.portraits[world] : this.skies[world];
    const scale = Math.max(w / bg.width, h / bg.height) * 1.045;
    const dw = portrait ? w * 1.06 : scale * bg.width,
      dh = portrait ? h * 1.10 : scale * bg.height;
    c.drawImage(
      bg,
      (w - dw) * 0.5 + w * 0.018 * Math.sin(t * 0.23),
      (h - dh) * (0.33 + depth * 0.065 - 0.20 * Math.cos(t * 0.17)),
      dw,
      dh,
    );
  }
}

const random = new SeededRng(826);
const motes = Array.from({ length: 60 }, () => ({
  x: random.next(),
  y: random.next(),
  r: random.range(0.6, 2.1),
  v: random.range(0.012, 0.05),
}));

export function scenery(
  c: CanvasRenderingContext2D,
  world: number,
  art: Gallery,
  t: number,
  depth: number,
  playing: boolean,
) {
  const { width: w, height: h } = c.canvas;
  const { ink, light } = worlds[world];
  art.landscape(c, world, t, depth);
  const veil = c.createLinearGradient(0, 0, 0, h);
  veil.addColorStop(0, ink + '35');
  veil.addColorStop(0.4, ink + (playing ? '18' : '10'));
  veil.addColorStop(1, ink + '66');
  c.fillStyle = veil;
  c.fillRect(0, 0, w, h);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    for (let j = 0; j <= 60; j++) {
      const x = j / 60;
      c.lineTo(
        x * w,
        h *
          (0.89 +
            i * 0.018 +
            0.023 * Math.sin(t * (0.8 + i * 0.25) + x * 9 + i) +
            0.012 * Math.sin(22 * x - t)),
      );
    }
    c.strokeStyle = world === 4 ? '#ff783b85' : light + '62';
    c.lineWidth = i + 1;
    c.stroke();
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.closePath();
    c.fillStyle = world === 4 ? '#ff531b21' : light + '0c';
    c.fill();
  }
  for (const m of motes) {
    const y = (((m.y + t * m.v * (world === 1 ? 3 : -1) - depth * 0.04) % 1) + 1) % 1;
    const x = m.x * w + 12 * Math.sin(m.y * 10 + t * m.r);
    const alpha = 0.5 + 0.37 * Math.sin(t * 1.7 + m.x * 42);
    c.globalAlpha = alpha;
    c.beginPath();
    const r = m.r * (world === 2 ? 6 : 1.35);
    c.ellipse(x, y * h, r, world === 1 ? r * 2 : r, 0, 0, Math.PI * 2);
    c.fillStyle = ['#52ffe9', '#b4ffff', light, '#ffdc5e', '#e4b7ff'][world];
    if (world === 2) {
      c.strokeStyle = '#d8fffe90';
      c.lineWidth = 1.6;
      c.stroke();
      c.beginPath();
      c.arc(x - m.r * 2, y * h - m.r * 3, m.r, 0, Math.PI * 2);
    }
    c.fill();
    if (world !== 2) {
      if ((world === 0 || world === 4) && alpha > 0.72) {
        c.fillRect(x - r * 3, y * h - 0.7, r * 6, 1.4);
        c.fillRect(x - 0.7, y * h - r * 4, 1.4, r * 8);
      }
      const radius = r * (world === 1 ? 18 : 6);
      const aura = c.createRadialGradient(x, y * h, 0, x, y * h, radius);
      aura.addColorStop(0, c.fillStyle);
      aura.addColorStop(1, 'transparent');
      c.fillStyle = aura;
      c.globalAlpha = alpha * (world === 1 ? 0.12 : 0.46);
      c.fillRect(x - radius, y * h - radius, radius * 2, radius * 2);
    }
  }
  c.restore();
}
