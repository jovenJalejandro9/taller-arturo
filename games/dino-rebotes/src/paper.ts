import { W, H, bucketWidth, catchY, launchY, rainbow, type Game } from './game';
import type { Kind, Point, Shield } from './content';
import { type Gallery, grain, surface } from './scenery';

export type Brush = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
export const tau = 2 * Math.PI;
export function fill(c: Brush, color: Paint, border?: string, width = 2) {
  c.fillStyle = color;
  c.fill();
  if (border) {
    c.strokeStyle = border;
    c.lineWidth = width;
    c.stroke();
  }
}
export function oval(
  c: Brush,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Paint,
  border?: string,
  width?: number,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  fill(c, color, border, width);
}
export function poly(c: Brush, points: number[], color: Paint, border?: string, width?: number) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  fill(c, color, border, width);
}
export function shade(c: Brush, top: number, height: number, ...colors: string[]) {
  const gradient = c.createLinearGradient(0, top, 0, top + height);
  colors.forEach((v, i) => gradient.addColorStop(i / (colors.length - 1), v));
  return gradient;
}
export function star(c: Brush, x: number, y: number, r: number, color: Paint, border?: string) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const d = i % 2 ? r * 0.52 : r;
    pts.push(x + Math.sin((i * tau) / 10) * d, y - Math.cos((i * tau) / 10) * d);
  }
  poly(c, pts, color, border);
}
export function glow(c: Brush, r: number, color: string) {
  const g = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  oval(c, 0, 0, r, r, g);
}
// Portrait screens spread out the rows. Keep artwork round and the barrel aligned
// with the projected trajectory while physics and touch use the same 800 × 826 grid.
export function place(c: Brush, x: number, y: number, stretch: number) {
  c.translate(x, y);
  const scale = 1 + (stretch - 1) * 0.26;
  c.scale(scale, scale / stretch);
}
export function shadow(c: Brush, scale = 1) {
  c.shadowColor = '#1f0e08ad';
  c.shadowOffsetX = 4 * scale;
  c.shadowOffsetY = 6 * scale;
  c.shadowBlur = 6 * scale;
}

export function texture(c: Brush, x: number, y: number, w: number, h: number, opacity = 1) {
  c.save();
  c.globalAlpha *= opacity;
  c.fillStyle = c.createPattern(grain, 'repeat')!;
  c.fillRect(x, y, w, h);
  c.restore();
}

export const foil = (c: Brush, y: number, h: number) =>
  shade(c, y, h, '#b47727', '#ffeb99', '#fffaca', '#eaba59', '#b77622', '#ffdb71');

export function confetti(c: Brush, angle: number, color: string) {
  c.rotate(angle);
  c.scale(0.16 + Math.abs(Math.cos(angle * 1.65)), 1);
  poly(c, [-4, -7, 4, -5, 4, 8, -4, 6], color || foil(c, -7, 15));
  poly(c, [-4, -7, 4, -5, 4, 1, -4, -1], '#fff7b760');
}

export function medallion(c: Brush) {
  glow(c, 56, '#ffb338cf');
  c.save();
  shadow(c);
  oval(c, 0, 0, 21, 21, foil(c, -20, 42), '#ffe092');
  c.restore();
  star(c, 0, 0, 21, '#fffbd6', '#da8c26');
  glow(c, 19, '#fffde9');
  star(c, 0, 0, 16, '#fffde3');
}

function curl(c: Brush, width: number, color: Paint) {
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(10, -20, 15, 23, 28, 1);
  c.bezierCurveTo(51, -38, 63, 24, 38, 13);
  c.bezierCurveTo(31, 10, 35, -4, 43, 2);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function launcher(c: Brush, g: Game, art: Gallery, stretch: number, recoil: number) {
  const angle = Math.atan2(Math.sin(g.angle), stretch * Math.cos(g.angle));
  // The brass axle slides in an arc so the muzzle stays at the simulated origin.
  c.save();
  place(c, 400, launchY, stretch);
  c.translate(-34 * Math.sin(angle), -34 * Math.cos(angle));
  c.rotate(-angle);
  const age = 1 - recoil;
  c.save();
  // Upper rivets are 184 px down on the 384 px source.
  c.scale(1, 1 - 0.27 * recoil * Math.sin(age * 10));
  shadow(c, 1.6);
  c.drawImage(art.source('spr_paper_cannon'), -54, -46, 108, 96);
  c.restore();
  if (recoil > 0) {
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 9, 43 + 34 * age);
      c.scale(side * (0.6 + age), 0.72 + age);
      c.rotate(0.74 - age * 1.3);
      c.globalAlpha = Math.min(1, recoil * 2);
      shadow(c, 0.6);
      curl(c, 13, shade(c, -17, 36, '#fffdf1', '#e6ded2', '#b7aa98'));
      c.translate(17, 16);
      c.scale(0.68, 0.68);
      curl(c, 9, '#fffdf6');
      c.restore();
    }
  }
  c.restore();
  if (!g.ready) return;
  const guide = g.guide();
  let after = false;
  for (const [i, p] of guide.entries()) {
    if (g.firstBounce && Math.hypot(p.x - g.firstBounce.x, p.y - g.firstBounce.y) < 12) after = true;
    const r = after ? 4 : 5.5;
    oval(
      c,
      p.x,
      p.y,
      r,
      r / stretch,
      g.assisted ? '#ffda67' : after ? '#acf2d7' : i % 2 ? '#ffe59a' : '#fffeeb',
      '#624122',
      1.6,
    );
  }
  if (g.firstBounce) {
    c.save();
    place(c, g.firstBounce.x, g.firstBounce.y, stretch);
    glow(c, 36, '#ffcc709a');
    oval(c, 0, 0, 15, 15, '#52321e99', '#ffeba9', 2);
    star(c, 0, 0, 11, '#fff6cc');
    c.restore();
  }
  c.save();
  place(c, W / 2, launchY, stretch);
  c.scale(g.radius / 20, g.radius / 20);
  medallion(c);
  c.restore();
}

// The track bends below the horizontal collision line. The brass stops
// mark the two physical bumpers even as the folded face tilts and squashes.
function bridge() {
  const rail = surface(W * 2, 200);
  const c = rail.getContext('2d')!;
  c.scale(2, 2);
  const sag = (x: number) => 57 - 45 * ((x - 400) / 400) ** 2;
  for (const [dy, color] of [
    [6, '#67432d'],
    [0, '#c09465'],
  ] as const) {
    c.beginPath();
    c.moveTo(0, 12 + dy);
    c.quadraticCurveTo(400, 102 + dy, W, 12 + dy);
    c.lineTo(W, 46 + dy);
    c.quadraticCurveTo(400, 136 + dy, 0, 46 + dy);
    fill(c, color, dy ? '#392216' : '#ecc99c', 1.5);
  }
  c.save();
  c.clip();
  texture(c, 0, 0, W, 100, 1.6);
  c.restore();
  for (let x = 10; x < W; x += 58) {
    c.save();
    c.translate(x, sag(x));
    c.rotate((400 - x) * 0.00056);
    for (const dy of [4, 18]) {
      c.beginPath();
      c.roundRect(-24, dy, 48, dy === 4 ? 9 : 12, 1.5);
      fill(c, dy === 4 ? '#523322' : shade(c, 18, 12, '#7f5435', '#d2ab81'), '#e5c4a0', 1);
    }
    c.restore();
  }
  return rail;
}
let track: HTMLCanvasElement;
export function bucket(
  c: Brush,
  g: Game,
  art: Gallery,
  skin: number,
  stretch: number,
  caught: number,
  rim: number,
) {
  c.save();
  shadow(c);
  c.drawImage((track ??= bridge()), 0, H - 100, W, 100);
  c.restore();
  const squash = caught * Math.sin(caught * 8) * 0.17;
  const slope = (400 - g.bucketX) * 0.00018 - 0.039 * Math.cos(g.motionTime * 1.07);
  c.save();
  c.translate(g.bucketX + rim * 7 * Math.sin(rim * 18), catchY);
  c.rotate(slope + rim * 0.055 * Math.sin(rim * 15));
  c.scale(1 - squash * 0.45, (1 + squash) / Math.sqrt(stretch));
  const image = art.source('spr_paper_bucket');
  const half = bucketWidth / 2;
  c.save();
  shadow(c);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    poly(c, [61, 8, 105, -17, 93, 26, 69, 39], '#c98e52', '#7a452a');
    poly(c, [61, 8, 105, -17, 68, 24], '#f0d7b2');
    poly(c, [68, 24, 101, 2, 70, 32], '#a66f42');
    c.restore();
  }
  c.drawImage(image, -94, -54, 188, 140);
  c.restore();
  if (skin) {
    c.save();
    shadow(c, 0.7);
    c.drawImage(art.dino(skin), -42, -72, 84, 84);
    c.restore();
    c.drawImage(image, 0, 151, 384, 233, -94, -54 + (140 * 151) / 384, 188, (140 * 233) / 384);
  }
  for (const side of [-1, 1]) oval(c, side * half, 0, 10, 10, foil(c, -10, 20), '#805226');
  c.restore();
}

const palettes = [
  rainbow,
  ['#8adda2', '#8ad3bb', '#aeeaa4', '#78ccba', '#6a97ae', '#e3b2b9'],
  ['#d34734', '#e2832f', '#fff3a4', '#fffcde', '#f7be50', '#df7048'],
  ['#d67684', '#ffe4d6', '#e995a9', '#9ad9d0', '#fff5cb', '#eaa496'],
  ['#428eaf', '#93bedb', '#c8ffff', '#83d7c2', '#76c0ce', '#508da8'],
  ['#ed9441', '#ffdf74', '#ffffe9', '#fffcac', '#f9d55f', '#db902f'],
];

export function trail(c: Brush, points: Point[], r: number, gift: number, prism: number, t: number) {
  if (points.length < 2) return;
  const palette = palettes[gift];
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    for (let j = 0; j < points.length - 1; j++) {
      const p = points[j],
        q = points[j + 1];
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      const d = (i - 2.5) * r * 0.24 * (1 - j / points.length);
      c.lineTo(p.x + Math.sin(a) * d, p.y - Math.cos(a) * d);
    }
    c.lineWidth = r * 0.25;
    c.strokeStyle =
      i === 0 || i === 5 || (!gift && prism < 0)
        ? foil(c, points[0].y - 82, 164)
        : palette[(i + Math.max(0, prism)) % 6] + 'c0';
    c.stroke();
  }
  for (let i = 2; i < points.length; i += 3) {
    const p = points[i];
    c.save();
    c.translate(p.x + Math.sin(i * 3.8 + t * 9) * (r + 9), p.y + Math.cos(i * 9) * r);
    c.scale(0.62, 0.62);
    c.rotate(t * 4 + i);
    if (i % 2) curl(c, 6, foil(c, -14, 30));
    else confetti(c, i * t, '');
    c.restore();
  }
}

type Hue = 'blue' | 'green' | 'ruby' | 'amber';
const vellum = {
  blue: ['#145b91', '#69d6fc', '#e7fcff'],
  green: ['#106332', '#4ee982', '#e0ffbc'],
  ruby: ['#9e3024', '#fa7456', '#fff3a7'],
  amber: ['#a05313', '#ffbc49', '#fffacd'],
};

function crystal(c: Brush, art: Gallery, hue: Hue, size: number) {
  // Tint just the vellum by its luminance. The triangular kraft foot is warm
  // (red > blue), so it retains the original fibres and shadow.
  const img = art.source('spr_paper_crystal');
  const sheet = surface(img.width);
  const ctx = sheet.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, sheet.width, sheet.height);
  const stops = vellum[hue].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  for (let i = 0; i < px.data.length; i += 4) {
    if (!px.data[i + 3] || px.data[i] > px.data[i + 2]) continue;
    const value = Math.max(0, Math.min(2, (px.data[i + 1] - 95) / 78));
    const j = value > 1 ? 1 : 0;
    for (let k = 0; k < 3; k++) px.data[i + k] = stops[j][k] + (stops[j + 1][k] - stops[j][k]) * (value - j);
  }
  ctx.putImageData(px, 0, 0);
  c.drawImage(sheet, -size * 0.55, -size / 2, size * 1.1, size);
}

function cutout(c: Brush, kind: Kind, art: Gallery) {
  switch (kind) {
    case 'gold':
    case 'ice': {
      if (kind === 'ice') {
        poly(
          c,
          [-26, -15, -9, -28, 20, -24, 29, 6, 16, 27, -22, 23],
          shade(c, -30, 65, '#efffff', '#89cfda', '#407698'),
          '#ccffff',
        );
        poly(c, [-23, -14, -8, -24, 12, -21, -8, -13, -23, 10], '#ffffffac');
        c.scale(0.79, 0.79);
      }
      c.drawImage(art.source('spr_paper_egg'), -27, -27, 54, 54);
      break;
    }
    case 'green':
    case 'blue':
      crystal(c, art, kind, kind === 'green' ? 56 : 43);
      break;
    case 'spring':
      oval(c, 0, 0, 27, 27, foil(c, -27, 54), '#7e401e');
      oval(c, 0, 0, 22, 22, '#8e3924', '#ffe4a3');
      crystal(c, art, 'ruby', 48);
      break;
    case 'star':
    case 'comet':
      if (kind === 'comet') {
        poly(c, [-6, 0, -49, -20, -32, -3, -50, -7, -13, 15], foil(c, -18, 35));
        c.scale(0.8, 0.8);
      }
      star(c, 0, 0, 32, foil(c, -31, 62), '#fff4c2');
      star(c, 0, 0, 19, '#fff0ad');
      break;
    case 'baby':
    case 'bubble': {
      const r = kind === 'baby' ? 35 : 25;
      oval(c, 0, 0, r, r, shade(c, -r, 2 * r, '#fff7dd88', '#a3e6ee18', '#76d3c497'), '#c8fffb', 2);
      c.beginPath();
      c.arc(0, 0, r - 6, 3.8, 4.35);
      c.strokeStyle = '#fffefa';
      c.lineWidth = 4;
      c.stroke();
      if (kind === 'bubble') poly(c, [-15, 8, 0, -12, 15, 8, 0, 1], '#fff4cb', '#f6ca7a');
      break;
    }
    case 'light':
      for (const s of [-1, 1]) oval(c, 15 * s, -9, 9, 13, '#fffbd1ac', '#fff9da');
      crystal(c, art, 'amber', 42);
      oval(c, 0, -10, 11, 10, '#573621');
      for (const x of [-4, 4]) oval(c, x, -11, 2, 3, 'white');
      break;
    case 'note':
      oval(c, 0, 0, 27, 27, '#913e33', '#ffe2a0', 3);
      oval(c, -5, 10, 11, 8, '#fff2c0');
      poly(c, [1, 10, 1, -18, 19, -11, 19, -3, 8, -8, 8, 10], '#fffae2');
      break;
    case 'feather':
      c.rotate(0.52);
      poly(
        c,
        [0, 30, -3, 15, -18, 5, -11, 5, -18, -4, -12, -20, 1, -32, 13, -21, 17, -4, 8, -2, 16, 1, 3, 17],
        shade(c, -28, 50, '#fffcc0', '#ffb332', '#d45447'),
        '#fffddd',
        3,
      );
      poly(c, [-2, 21, 0, -18, 2, 16], 'white');
      break;
    case 'portal':
      oval(c, 0, 0, 29, 29, '#253538', '#ffe099', 3);
      for (let i = 0; i < 4; i++) {
        c.rotate(tau / 4);
        c.beginPath();
        c.arc(0, -6, 16, 0, 2.65);
        c.strokeStyle = i % 2 ? '#7dd9c7' : '#f6bc60';
        c.lineWidth = 5;
        c.stroke();
      }
      break;
    case 'flower':
      for (let i = 0; i < 7; i++) {
        c.rotate(tau / 7);
        oval(c, 0, -15, 10, 14, shade(c, -30, 27, '#ffecb6', '#dc5b51'), '#ffc596');
      }
      crystal(c, art, 'amber', 38);
      break;
  }
}

const lanterns: Partial<Record<Kind, string>> = {
  blue: '#5bdafa',
  green: '#68ff88',
  spring: '#ff7954',
  light: '#ffdd65',
  flower: '#fbae49',
  comet: '#ffd36e',
  star: '#ffdf76',
};

// The same gold egg sits in a different folded socket in each theatre.
const hues = ['#7adcef', '#88d989', '#6ee5ef', '#e7a4ff', '#ff7637'];
function socket(c: Brush, world: number) {
  const edge = '#fff2cd';
  const hue = hues[world];
  if (world === 2) {
    oval(c, 0, 0, 25, 26, shade(c, -26, 52, '#cefbff80', '#29869d55', hue), edge, 2.5);
    oval(c, -16, -16, 5, 3, 'white');
    oval(c, 18, -19, 5, 5, hue, edge);
    return;
  }
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    if (world === 0) {
      poly(c, [5, 15, 15, -3, 25, -10, 25, 7, 13, 21], hue, edge);
      poly(c, [8, 17, 24, -8, 17, 13], '#307a96');
    } else if (world === 1) {
      c.beginPath();
      c.moveTo(2, 20);
      c.quadraticCurveTo(6, -6, 28, -10);
      c.quadraticCurveTo(29, 19, 2, 20);
      fill(c, hue, edge, 2.5);
      poly(c, [4, 19, 26, -6, 17, 14], '#2b8156');
    } else if (world === 3) {
      poly(c, [8, 13, 13, -17, 25, -24, 24, -7, 18, 8], hue, edge);
      oval(c, 17, 7, 8, 9, '#b786cf', edge);
      oval(c, 19, -10, 2, 5, '#fff3ce');
    } else {
      poly(c, [0, 21, 8, -23, 18, -7, 25, -15, 24, 6, 15, 20], hue, edge);
      poly(c, [8, 18, 23, -8, 17, 13], '#ffcd55');
    }
    c.restore();
  }
}

export function shield(c: Brush, s: Shield) {
  const { half, r } = s;
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.angle);
  c.save();
  shadow(c);
  c.beginPath();
  c.roundRect(-half - r, -r, (half + r) * 2, 2 * r, r);
  fill(c, shade(c, -r, 2 * r, '#ffb364', '#c85734', '#8e3924'), '#ffefc0', 3);
  c.restore();
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI);
    poly(c, [16, -7, 33, -7, 41, 0, 33, 7, 16, 7, 24, 0], foil(c, -7, 14));
    oval(c, half + 4, 0, 3, 3, '#fff4bd');
  }
  oval(c, 0, 0, 15, 15, foil(c, -15, 30), '#6f3a20');
  oval(c, 0, 0, 9, 9, '#20454a', '#fff2ba');
  star(c, 0, 0, 7, '#fff6b8');
  c.restore();
}

// Bake the fine grain and shadows once per kind, separately from animated light.
const stamps = new Map<string, HTMLCanvasElement>();
export function stamp(kind: Kind, art: Gallery, world: number) {
  const themed = kind === 'gold' || kind === 'ice';
  const key = themed ? kind + world : kind;
  const cached = stamps.get(key);
  if (cached) return cached;
  const shape = surface(240);
  const ctx = shape.getContext('2d')!;
  ctx.translate(120, 120);
  ctx.scale(2, 2);
  ctx.lineJoin = ctx.lineCap = 'round';
  if (themed) socket(ctx, world);
  cutout(ctx, kind, art);
  ctx.globalCompositeOperation = 'source-atop';
  texture(ctx, -60, -60, 120, 120);
  const canvas = surface(240);
  const c = canvas.getContext('2d')!;
  c.translate(120, 120);
  c.scale(2, 2);
  const color = themed ? hues[world] : lanterns[kind];
  if (color) glow(c, kind === 'blue' ? 39 : 52, color + '72');
  shadow(c, 2);
  c.drawImage(shape, -60, -60, 120, 120);
  stamps.set(key, canvas);
  return canvas;
}
