import { SeededRng } from '@arturo/game-core';
import type { AssetId } from './assets.generated';

export type Pen = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient | CanvasPattern;
export type Art = Record<AssetId, HTMLImageElement>;
export const tau = 2 * Math.PI;
export function surface(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

export function paint(g: Pen, fill: Fill, stroke?: Fill, width = 1) {
  g.fillStyle = fill;
  g.fill();
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke();
  }
}

export function polygon(g: Pen, xy: number[], fill: Fill, stroke?: Fill, width = 1) {
  g.beginPath();
  for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
  g.closePath();
  paint(g, fill, stroke, width);
}

export function line(g: Pen, xy: number[], colour: Fill, width = 1) {
  g.beginPath();
  for (let i = 0; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.stroke();
}

export function oval(g: Pen, x: number, y: number, w: number, h: number, fill: Fill, edge?: Fill, size?: number) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  paint(g, fill, edge, size);
}

export function rect(g: Pen, x: number, y: number, w: number, h: number, r: number, fill: Fill, edge?: Fill, size?: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  paint(g, fill, edge, size);
}

export function gradient(g: Pen, y: number, end: number, ...colours: string[]) {
  const grad = g.createLinearGradient(0, y, 0, end);
  colours.forEach((v, i) => grad.addColorStop(i / (colours.length - 1), v));
  return grad;
}

export function light(g: Pen, x: number, y: number, r: number, colour: string) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, colour);
  grad.addColorStop(1, colour.slice(0, 7) + '00');
  oval(g, x, y, r, r, grad);
}

export function shadow(g: Pen, blur = 0, dx = 0, dy = 0, colour = '#230f0ad0') {
  g.shadowColor = blur || dy ? colour : 'transparent';
  g.shadowBlur = blur;
  g.shadowOffsetX = dx;
  g.shadowOffsetY = dy;
}

export function star(g: Pen, x: number, y: number, size: number, fill: Fill, n = 5, depth = .51) {
  const pts: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = i * Math.PI / n;
    const r = i % 2 ? size * depth : size;
    pts.push(x + Math.sin(a) * r, y - Math.cos(a) * r);
  }
  polygon(g, pts, fill);
}

export const gold = (g: Pen, y: number, end: number) =>
  gradient(g, y, end, '#fff6b8', '#f4be44', '#fff4a8', '#dc8a22', '#f7ce65');

// A tile of pressed fibres. Keep it anchored to each sheet, even as the
// projection moves. Source-atop also works on transparent cutouts.
export const fibres = surface(384, 384);
const rng = new SeededRng(2130);
const grain = fibres.createImageData(384, 384);
for (let i = 0; i < grain.data.length; i += 4) {
  const c = rng.next() < .5 ? 255 : 0;
  grain.data.set([c, c, c, rng.int(0, 47)], i);
}
fibres.putImageData(grain, 0, 0);
for (let i = 0; i < 2950; i++) {
  const x = rng.range(0, 384), y = rng.range(0, 384);
  line(fibres, [x, y, x + rng.range(-6, 6), y + rng.range(-4, 4)],
    i % 2 ? '#451e0026' : '#fffbdd35', rng.range(.3, 1.3));
}
export const paper = fibres.createPattern(fibres.canvas, 'repeat')!;
export function texture(g: Pen, alpha = .56) {
  g.save();
  g.resetTransform();
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = alpha;
  g.fillStyle = paper;
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.restore();
}

function palm(g: Pen, variant: number) {
  shadow(g, 6, 6, 9, '#48201985');
  polygon(g, [-10, 7, 5, -58, 30, -112, 39, -110, 23, -49, 14, 7], '#834627');
  polygon(g, [-9, 6, 5, -58, 30, -112, 31, -88, 15, -52, 3, 7], '#cc864b');
  for (let i = 0; i < 6; i++) line(g, [-5 + i * 4, -i * 14, 13 + i * 4, 5 - i * 14], '#63341c', 2);
  g.translate(28, -95);
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i + variant * .2) * tau / 8);
    g.scale(1 - (i % 3) * .07, 1);
    shadow(g, 5, 3, 6, '#13312488');
    polygon(g, [0, 0, 20, -21, 49, -29, 72, -25, 64, -15, 83, -21, 99, -13, 89, -8,
      108, -8, 122, 10, 106, 9, 92, 16, 85, 11, 86, 20, 61, 23, 51, 13, 51, 23, 24, 17],
      ['#257966', '#487f3a', '#76a744'][i % 3], '#b3c97d', 1.2);
    shadow(g);
    polygon(g, [0, 0, 20, -21, 49, -29, 72, -25, 64, -15, 83, -21, 99, -13, 89, -8,
      108, -8, 122, 10, 72, -5, 40, -5], ['#61a358', '#9aba45', '#b9ce63'][i % 3]);
    line(g, [0, 0, 40, -5, 72, -5, 122, 10], '#eff1a477', 1.6);
    g.restore();
  }
  for (const [x, y] of [[-11, 6], [9, -7], [6, 14]]) {
    oval(g, x, y, 10, 11, gradient(g, y - 11, y + 9, '#fbc55b', '#994525'));
  }
}

function fern(g: Pen, variant: number) {
  for (let i = 0; i < 7; i++) {
    g.save();
    g.rotate(i * .49 - 1.42);
    g.scale(.65 + (i % 3) * .21, .66 + (i % 3) * .22);
    const green = ['#498541', '#9cb341', '#318060', '#6a9c46'][(i + variant) % 4];
    shadow(g, 5, 2, 6, '#0e271989');
    polygon(g, [0, 4, -17, -35, -5, -26, -20, -52, -6, -45, -16, -69, -4, -57, -10, -78, 0, -103,
      9, -80, 5, -68, 17, -73, 6, -50, 21, -55, 7, -34, 19, -37, 13, -16], green, '#bdd171', .9);
    shadow(g);
    polygon(g, [0, 4, 0, -103, 9, -80, 5, -68, 17, -73, 6, -50, 21, -55, 7, -34, 19, -37, 13, -16], '#102d2644');
    line(g, [0, 2, 0, -88], '#f4f0a488', 1.5);
    g.restore();
  }
  for (let i = 0; i < 3; i++) {
    g.translate(i ? -27 : 26, i === 1 ? -11 : 9);
    shadow(g, 3, 2, 3);
    for (let j = 0; j < 5; j++) {
      g.rotate(tau / 5);
      oval(g, 0, -9, 6, 9, variant % 2 ? '#fff1be' : '#f68750');
    }
    oval(g, 0, 0, 7, 7, '#ffc237');
  }
}

function volcano(g: Pen) {
  light(g, 0, -94, 165, '#ffb21adb');
  shadow(g, 8, 7, 14);
  polygon(g, [-142, 4, -82, -36, -34, -116, 28, -116, 90, -34, 142, 8, 91, 24, -83, 21],
    gradient(g, -118, 23, '#d46a4b', '#823d52', '#432c45'));
  shadow(g);
  polygon(g, [-34, -116, -45, -35, -83, 21, -142, 4, -82, -36], '#a65242');
  polygon(g, [16, -112, 29, -117, 90, -34, 142, 8, 76, 15, 51, -8], '#572d46');
  polygon(g, [-34, -116, 27, -116, 63, -65, 30, -84, 38, -42, 7, -90, -24, -27, -14, -89, -72, -56], gold(g, -114, -30));
  oval(g, -2, -115, 34, 8, '#fff4bf', '#ffac49', 3);
  light(g, 0, -116, 70, '#ffe770c5');
  for (let i = 0; i < 7; i++) {
    const x = -32 + i * 12, y = -135 - (i * 13) % 47;
    star(g, x, y, 7, '#ffe69a', 4, .3);
  }
}

function shell(g: Pen) {
  shadow(g, 4, 3, 6, '#814220aa');
  for (let i = -4; i <= 4; i++) {
    g.save();
    g.rotate(i * .28);
    oval(g, 0, -25, 11, 29, gradient(g, -56, -8, '#fffcdd', '#ffb686', '#e27c58'), '#fff5cf', 1.6);
    g.restore();
  }
  polygon(g, [-13, 3, 0, -10, 14, 4], '#ffeece');
}

function log(g: Pen) {
  shadow(g, 6, 4, 10);
  rect(g, -59, -38, 119, 42, 12, gradient(g, -38, 5, '#c18247', '#91512f', '#592c21'));
  shadow(g);
  for (let i = 0; i < 4; i++) line(g, [-45, i * 7 - 33, 13, i * 7 - 30, 55, i * 7 - 32], '#60331f', 1.3);
  for (let i = 0; i < 4; i++) oval(g, -49, -17, 16 - i * 4, 21 - i * 5, '#d39b66', '#8f542d', 2);
}

function cloud(g: Pen) {
  shadow(g, 8, 5, 9, '#472e4380');
  g.beginPath();
  g.moveTo(-92, 0);
  g.bezierCurveTo(-118, -16, -95, -47, -68, -37);
  g.bezierCurveTo(-63, -64, -43, -69, -24, -60);
  g.bezierCurveTo(8, -117, 64, -81, 59, -45);
  g.bezierCurveTo(107, -57, 124, -9, 91, 0);
  g.closePath();
  paint(g, gradient(g, -80, 0, '#fffeef', '#ffe9b9'), '#fffdf4', 3);
  line(g, [-89, -7, 84, -7], '#c39b6988', 1.5);
}

export const shapes = { palm, fern, volcano, shell, log, cloud };
export type Shape = keyof typeof shapes;
const stamps = new Map<string, HTMLCanvasElement>();
export function stamp(g: Pen, kind: Shape, x: number, y: number, scale = 1, variant = 0, angle = 0) {
  const key = kind + variant;
  if (!stamps.has(key)) {
    const cut = surface(360, 300);
    cut.translate(180, 240);
    shapes[kind](cut, variant);
    texture(cut, .68);
    stamps.set(key, cut.canvas);
  }
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(scale, scale);
  g.drawImage(stamps.get(key)!, -180, -240);
  g.restore();
}

export function bunting(g: Pen, length: number, count: number, drop: number) {
  const y = (t: number) => 4 * t * (1 - t) * drop;
  const cord: number[] = [];
  const colours = ['#dd5141', '#ffd35a', '#249f9b', '#faebbd'];
  for (let i = 0; i <= count; i++) cord.push(i * length / count, y(i / count));
  line(g, cord, '#613c2c', 4);
  line(g, cord, '#ffe49e', 2);
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * length / count, h = y((i + .5) / count);
    const w = .41 * length / count;
    shadow(g, 3, 2, 4, '#44211377');
    polygon(g, [x - w, h, x + w, h, x, h + w * 2.7], colours[i % 4]);
    shadow(g);
    polygon(g, [x - w, h, x, h, x, h + w * 2.7], '#fff9ce48');
  }
}
