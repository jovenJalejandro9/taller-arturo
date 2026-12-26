import Phaser from 'phaser';
import { SeededRng, type AssetManifest } from '@arturo/game-core';
import { W, H, bucketWidth, catchY, launchY, rainbow, type Game, type Cue, currentY, baskets, rimRadius } from './game';

import { worlds, type Kind, type Peg, type Point } from './content';
import { Gallery, scenery, surface } from './scenery';
import type { Progress } from './progress';

type Brush = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const tau = 2 * Math.PI;
function fill(c: Brush, color: Paint, border?: string, width = 2) {
  c.fillStyle = color;
  c.fill();
  if (border) {
    c.strokeStyle = border;
    c.lineWidth = width;
    c.stroke();
  }
}
function oval(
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
function poly(c: Brush, points: number[], color: Paint, border?: string, width?: number) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  fill(c, color, border, width);
}
function shade(c: Brush, top: number, height: number, ...colors: string[]) {
  const gradient = c.createLinearGradient(0, top, 0, top + height);
  colors.forEach((v, i) => gradient.addColorStop(i / (colors.length - 1), v));
  return gradient;
}
function star(c: Brush, x: number, y: number, r: number, color: Paint, border?: string) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const d = i % 2 ? r * 0.52 : r;
    pts.push(x + Math.sin((i * tau) / 10) * d, y - Math.cos((i * tau) / 10) * d);
  }
  poly(c, pts, color, border);
}
function glow(c: Brush, r: number, color: string) {
  const g = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  oval(c, 0, 0, r, r, g);
}
function egg(c: Brush, gold: boolean) {
  c.beginPath();
  c.moveTo(0, -21);
  c.bezierCurveTo(10, -21, 18, -4, 18, 5);
  c.bezierCurveTo(18, 27, -18, 27, -18, 5);
  c.bezierCurveTo(-18, -4, -10, -21, 0, -21);
  const g = c.createRadialGradient(-5, -9, 2, 0, 0, 21);
  const colors = gold
    ? ['#fffdb9', '#ffe338', '#ffaf07', '#f56808']
    : ['#fff', '#fffbfc', '#e4caff', '#b076f8'];
  colors.forEach((v, i) => g.addColorStop(i / 3, v));
  fill(c, g, gold ? '#fff69a' : 'white', 1.8);
  c.save();
  c.rotate(0.48);
  oval(c, -10, -7, 2.4, 5.4, '#fffffc');
  c.restore();
  if (gold) {
    for (const [x, y, r] of [
      [-9, 9, 3],
      [8, -6, 2.7],
      [5, 6, 4.4],
    ])
      oval(c, x, y, r, r, '#ee790985');
  } else {
    star(c, 0, 2, 11, '#ffde20', '#ff8d0b');
    oval(c, 10, -8, 2, 2, '#ac78f9');
    oval(c, -11, 11, 2, 2, '#ac78f9');
  }
}
function gem(c: Brush, green: boolean) {
  if (green) {
    glow(c, 43, '#22ff7980');
    poly(
      c,
      [-22, -5, -12, -17, 12, -17, 22, -5, 0, 21],
      shade(c, -17, 38, '#baff8e', '#12ff76', '#039458'),
      '#b6ffc6',
    );
    poly(c, [-21, -5, -9, -5, 0, 20], '#00956d');
    poly(c, [21, -5, 9, -5, 0, 20], '#05ba53');
    poly(c, [-9, -5, 0, -16, 9, -5], '#fbffbb');
    poly(c, [-7, -3, 7, -3, 0, 12], '#83ff72');
  } else {
    poly(
      c,
      [0, -16, 14, -8, 14, 8, 0, 16, -14, 8, -14, -8],
      shade(c, -16, 32, '#83ffff', '#04acff', '#1534c0'),
      '#99f6ff',
    );
    poly(c, [-14, -8, 0, -16, -7, 0], '#ecffff');
    poly(c, [-7, 0, 0, -13, 8, -1, 0, 9], '#53ecff');
    poly(c, [-14, 8, -7, 0, 0, 16], '#2467ff');
  }
}
function bucket(c: Brush, x: number) {
  c.save();
  c.translate(x, catchY);
  const half = bucketWidth / 2;
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    poly(c, [74, 24, 112, 12, 100, 34, 106, 43, 73, 54], '#ff8124', '#451358', 3);
    c.restore();
  }
  c.beginPath();
  c.roundRect(-half + 13, -1, bucketWidth - 26, 65, [10, 10, 37, 37]);
  fill(c, shade(c, 0, 65, '#17b169', '#9bf844', '#14bd6e'), '#083c52', 4);
  oval(c, 0, 0, half, 13, '#0d4c50', '#a9fb5a', 6);
  for (const sign of [-1, 1]) oval(c, sign * half, 0, rimRadius, rimRadius,
    shade(c, -11, 22, '#fffdda', '#ffcf24', '#fc6c19'), '#fff994');
  oval(c, 0, 42, 49, 21, '#e1fc77');
  for (const sign of [-1, 1]) {
    const x = sign * 54;
    oval(c, x, 27, 11, 15, '#fcfff3');
    oval(c, x, 28, 8, 11, '#133458');
    oval(c, x - 2, 24, 3, 4, 'white');
    oval(c, sign * 67, 43, 10, 5, '#ff9288');
    oval(c, sign * 9, 31, 2, 3, '#427c32');
  }
  c.beginPath();
  c.moveTo(-26, 38);
  c.quadraticCurveTo(0, 47, 26, 38);
  c.quadraticCurveTo(0, 78, -26, 38);
  fill(c, '#3f1549');
  oval(c, 0, 53, 10, 4, '#ff80a8');
  poly(c, [-18, 41, -10, 42, -14, 48], 'white');
  poly(c, [18, 41, 10, 42, 14, 48], 'white');
  c.restore();
}
// Portrait screens spread out the rows. Keep artwork round and the barrel aligned
// with the projected trajectory while physics and touch use the same 800 × 826 grid.
function place(c: Brush, x: number, y: number, stretch: number) {
  c.translate(x, y);
  const scale = 1 + (stretch - 1) * 0.26;
  c.scale(scale, scale / stretch);
}
function launcher(c: Brush, g: Game, stretch: number, recoil: number) {
  c.save();
  place(c, W / 2, launchY, stretch);
  const color = { giant: '#ff9c26', triple: '#6edbff', magnet: '#ff58cd' }[g.power];
  glow(c, 98, color + '76');
  oval(c, 0, -67, 87, 47, shade(c, -100, 84, '#d38ffe', '#673998', '#341958'), '#28134c', 5);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    poly(c, [26,-58,51,-88,68,-79,83,-50,61,-17,40,-23], shade(c,-89,78,'#dd9bff','#7a48ab','#29164c'), '#351754', 4);
    poly(c, [47,-68,60,-75,73,-51,62,-34], color, '#fff7ab');
    c.restore();
  }
  c.rotate(-Math.atan2(Math.sin(g.angle), stretch * Math.cos(g.angle)));
  c.translate(0, -recoil * 26 * Math.sin((1 - recoil) * 7.5));
  poly(
    c,
    [-70, -100, -31, -10, 31, -10, 70, -100],
    shade(c, -80, 70, '#341958', '#9753b6', '#402774'),
    '#201748',
    4,
  );
  poly(
    c,
    [-36, -24, -44, -58, -22, -46, -6, -72, 5, -45, 31, -64, 36, -24],
    shade(c, -63, 38, '#ff396e', '#ff9d26', '#ffeb56'),
  );
  c.beginPath();
  c.roundRect(-46, -33, 92, 27, 14);
  fill(c, shade(c, -33, 27, '#fff78c', '#ffbe22', '#ff7332'), '#6a2859', 3);
  oval(c, 0, -13, 37, 11, '#7b2459');
  for (let i = -2; i <= 2; i++) oval(c, i * 16, -25, 4, 4, color, '#fff6aa', 1.5);
  oval(c, 0, -12, 31, 7, color, '#ffffed', 2);
  if (recoil > 0) {
    const t = 1 - recoil;
    for (let i = 0; i < 10; i++) {
      c.globalAlpha = 0.6 * recoil;
      const r = 6 + 17 * t;
      oval(c, (i % 2 ? 1 : -1) * (15 + (i + 1) * t * 9), -6 + 62 * t * Math.sin(i), r, r, '#fffaff');
      star(c, Math.sin(i) * (31 + t * 75), 8 + Math.cos(i) * t * 52, 9 * recoil, '#ffef82');
    }
  }
  c.restore();
  if (!g.ready) return;
  const guide = g.guide();
  let after = false;
  for (const [i, p] of guide.entries()) {
    if (g.firstBounce && Math.hypot(p.x - g.firstBounce.x, p.y - g.firstBounce.y) < 12) after = true;
    const r = after ? 4 : 5.5;
    oval(c, p.x, p.y, r, r / stretch, g.assisted ? '#ffeb5a' : after ? '#98fcff' : i % 2 ? '#faffc4' : 'white', '#139acb', 2);
  }
  if (g.firstBounce) {
    c.save();
    place(c, g.firstBounce.x, g.firstBounce.y, stretch);
    glow(c, 38, '#69fffab5');
    oval(c, 0, 0, 16, 16, '#6fe9ff52', '#d2ffff', 3);
    star(c, 0, 0, 11, '#fffed1');
    c.restore();
  }
  c.save();
  place(c, W / 2, launchY, stretch);
  c.scale(g.radius / 20, g.radius / 20);
  glow(c, 40, '#ffefffa0');
  egg(c, false);
  c.restore();
}
function trail(c: Brush, points: Point[], radius: number, palette: string[]) {
  if (points.length < 2) return;
  for (const [i, color] of palette.entries()) {
    c.beginPath();
    for (let j = 0; j < points.length - 1; j++) {
      const p = points[j],
        q = points[j + 1];
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      const d = (i - 2.5) * radius * 0.24 * (1 - j / points.length);
      c.lineTo(p.x + Math.sin(a) * d, p.y - Math.cos(a) * d);
    }
    c.lineWidth = radius * 0.26;
    c.strokeStyle = color + 'd9';
    c.stroke();
  }
}
const palette = [
  rainbow,
  ['#00ffff', '#9affcd', '#b0ff4d', '#7bd6fc', '#8095ff', '#e790ff'],
  ['#ff4a42', '#f6841a', '#fff369', '#ffffff', '#ffd334', '#ff694f'],
  ['#fc90ff', '#ffeafb', '#ff77af', '#71f6fa', '#fff5ff', '#eea2ff'],
  ['#0f95ff', '#80bfff', '#c8ffff', '#76ffdb', '#6dd9ef', '#5e91ff'],
  ['#ffaa41', '#ffdf44', '#ffffe9', '#fffcac', '#ffed19', '#f39529'],
];
const stamps = new Map<Kind, HTMLCanvasElement>();
function stamp(kind: Kind) {
  const cached = stamps.get(kind);
  if (cached) return cached;
  const canvas = surface(180);
  const c = canvas.getContext('2d')!;
  c.translate(90, 90);
  c.scale(1.5, 1.5);
  c.lineJoin = c.lineCap = 'round';
  switch (kind) {
    case 'gold':
    case 'ice':
      glow(c, 52, '#ffa516ac');
      if (kind === 'ice') {
        poly(
          c,
          [-26, -15, -9, -28, 20, -24, 29, 6, 16, 27, -22, 23],
          shade(c, -30, 65, '#efffff', '#56dbff', '#446ff6'),
          '#ccffff',
          3,
        );
        poly(c, [-23, -14, -8, -24, 12, -21, -8, -13, -23, 10], 'white');
      }
      c.scale(kind === 'gold' ? 1.16 : 0.82, kind === 'gold' ? 1.16 : 0.82);
      egg(c, true);
      break;
    case 'green':
    case 'blue':
      gem(c, kind === 'green');
      break;
    case 'spring':
      oval(c, 0, 0, 27, 27, shade(c, -28, 56, '#ffa5f2', '#f130b8', '#740aa7'), '#ffe3fd', 3);
      oval(c, 0, 0, 21, 21, '#ae26c7', '#fa84ff');
      star(c, 0, 0, 16, '#fff48d');
      break;
    case 'star':
    case 'comet':
      glow(c, 58, '#ffb122bd');
      if (kind === 'comet') {
        poly(c, [-6, 0, -49, -20, -32, -3, -50, -7, -13, 15], shade(c, -18, 35, '#ffb933', '#ff417b'));
        c.scale(0.8, 0.8);
      }
      star(c, 0, 0, 32, shade(c, -28, 52, '#fff9a6', '#ffe42c', '#ff9212'), '#fffddf');
      for (const x of [-6, 6]) oval(c, x, -1, 2.4, 4.4, '#653441');
      oval(c, -10, -9, 4, 2, 'white');
      break;
    case 'baby':
    case 'bubble': {
      const r = kind === 'baby' ? 35 : 25;
      oval(c, 0, 0, r, r, shade(c, -r, 2 * r, '#66dfff99', '#83c5ff44', '#ed94ffa2'), '#c8fffb', 3);
      c.beginPath();
      c.arc(0, 0, r - 7, 3.8, 4.35);
      c.strokeStyle = 'white';
      c.lineWidth = 5;
      c.stroke();
      oval(c, r * 0.66, 4, 2, 4, 'white');
      if (kind === 'bubble') poly(c, [-15, 8, 0, -12, 15, 8, 0, 1], '#ffffff');
      break;
    }
    case 'light':
      glow(c, 56, '#efff29cd');
      for (const s of [-1, 1]) oval(c, 15 * s, -9, 9, 13, '#c7ffffcc', '#eeffff');
      oval(c, 0, 7, 13, 16, shade(c, 0, 23, '#f9a527', '#fffd40'), '#fffba2');
      oval(c, 0, -7, 11, 10, '#482769');
      for (const x of [-4, 4]) oval(c, x, -8, 2, 3, 'white');
      break;
    case 'note':
      oval(c, 0, 0, 28, 28, shade(c, -28, 56, '#7850f7', '#261764'), '#fffce4', 3);
      oval(c, -5, 10, 11, 8, '#fffcc3');
      poly(c, [1, 10, 1, -18, 19, -11, 19, -3, 8, -8, 8, 10], 'white');
      break;
    case 'feather':
      glow(c, 55, '#ffb029af');
      c.rotate(0.52);
      poly(
        c,
        [0, 30, -3, 15, -18, 5, -11, 5, -18, -4, -12, -20, 1, -32, 13, -21, 17, -4, 8, -2, 16, 1, 3, 17],
        shade(c, -28, 50, '#fffcc0', '#ffb332', '#ff5796'),
        '#fffddd',
        3,
      );
      poly(c, [-2, 21, 0, -18, 2, 16], 'white');
      break;
    case 'portal':
      glow(c, 54, '#ec5dffe8');
      oval(c, 0, 0, 29, 29, '#341264', '#ffbfff', 3);
      for (let i = 0; i < 4; i++) {
        c.rotate(tau / 4);
        c.beginPath();
        c.arc(0, -6, 16, 0, 2.65);
        c.strokeStyle = i % 2 ? '#40fff2' : '#f983ff';
        c.lineWidth = 5;
        c.stroke();
      }
      break;
    case 'flower':
      for (let i = 0; i < 7; i++) {
        c.rotate(tau / 7);
        oval(c, 0, -15, 10, 14, shade(c, -30, 27, '#fff', '#ff5197'), '#ffc5ff');
      }
      oval(c, 0, 0, 14, 14, '#ffbf05', '#fffdae');
      star(c, 0, 0, 10, '#fffde5');
      break;
  }
  stamps.set(kind, canvas);
  return canvas;
}

type Spark = Point & { vx: number; vy: number; life: number; color: string; label: string; shard: boolean };
export class Effects {
  clock = 0;
  world = 0;
  shake = 0;
  catch = 0;
  recoil = 0;
  giftTime = 0;
  rim = 0;
  pulse = 0;
  depth = 0;
  private active = 0;
  private escapes: { x: number; y: number; age: number; skin: number }[] = [];
  private flashes: { a: Point; b: Point; age: number }[] = [];
  private wave?: Point & { age: number };

  rescue(x: number, y: number, skin: number) {
    this.escapes.push({ x, y, skin, age: 0 });
  }

  flash(a: Point, b: Point) {
    this.flashes.push({ a, b, age: 0 });
  }
  private sparks: Spark[] = Array.from({ length: 170 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    color: '',
    label: '',
    shard: false,
  }));
  constructor(private rng: SeededRng) {}

  reset() {
    this.wave = undefined;
    this.escapes.length = this.flashes.length = 0;
    this.active = this.shake = this.pulse = this.depth = this.catch = 0;
    this.recoil = this.rim = this.giftTime = 0;
  }

  burst(cue: Cue, x: number, y: number, hits: number, boss: boolean, points = 0) {
    if (cue === 'wall') return;
    if (cue === 'fire') this.recoil = 1;
    if (cue === 'quake' || cue === 'fever') {
      this.wave = { x, y, age: 0 };
      this.shake = 0.21;
    }
    if (cue === 'catch') this.catch = this.giftTime = 1;
    if (cue === 'rim') this.rim = 1;
    this.pulse = 1;
    const win = cue === 'win',
      big = win || cue === 'phase' || cue === 'flower';
    if (big || hits === 5 || cue === 'feather') this.shake = 0.17;
    if (win) this.active = 0;
    const label = points ? '+' + points : cue === 'refill' ? '+5' : '';
    const n = win ? (boss ? 170 : 132) : big || cue === 'catch' || cue === 'bonus' ? 42 : cue === 'pop' ? 14 : 8;
    for (let i = 0; i < n && this.active < this.sparks.length; i++) {
      const s = this.sparks[this.active++];
      s.label = i === 0 ? label : '';
      s.shard = cue === 'pop';
      s.x = win ? this.rng.range(0, W) : x;
      s.y = win ? this.rng.range(-620, 160) : y;
      s.vx = s.label ? 0 : this.rng.range(-200, 200);
      s.vy = s.label ? -108 : win ? this.rng.range(30, 320) : cue === 'catch' ? this.rng.range(-480,-240) : this.rng.range(-275, 50);
      s.life = win ? 4 : s.label ? 0.62 : this.rng.range(0.34, 0.75);
      if (s.label) {
        s.x = Math.min(W - 44, Math.max(44, x));
        s.y -= 20;
        // Separate simultaneous neighbours hit by a shockwave.
        while (this.sparks.some((other, j) => j < this.active - 1 && other.label &&
          Math.abs(other.x - s.x) < 76 && Math.abs(other.y - s.y) < 29)) s.y -= 31;
      }
      s.color = this.rng.pick(rainbow);
    }
  }

  tick(g: Game) {
    if (g.scene === 'PAUSED') return;
    this.clock += 1 / 60;
    if (this.wave && (this.wave.age += 1 / 60) >= 0.36) this.wave = undefined;
    for (const e of this.escapes) e.age += 1 / 60;
    while (this.escapes.length && this.escapes[0].age >= 0.9) this.escapes.shift();
    for (const e of this.flashes) e.age += 1 / 60;
    while (this.flashes.length && this.flashes[0].age >= 0.48) this.flashes.shift();
    this.depth += (g.phase - this.depth) * 0.05;
    this.shake = Math.max(0, this.shake - 1 / 60);
    this.pulse = Math.max(0, this.pulse - 0.043);
    this.catch = Math.max(0, this.catch - 0.035);
    this.recoil = Math.max(0, this.recoil - 0.045);
    this.rim = Math.max(0, this.rim - 0.054);
    this.giftTime = Math.max(0, this.giftTime - 0.014);
    const dt = g.scene === 'LEVEL_CLEAR' && g.victoryTime < 0.32 ? 0.006 : 1 / 60;
    for (let i = this.active - 1; i >= 0; i--) {
      const e = this.sparks[i];
      e.life -= dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += (e.label ? 80 : 340) * dt;
      if (e.life <= 0 || e.y > H + 40) {
        this.sparks[i] = this.sparks[--this.active];
        this.sparks[this.active] = e;
      }
    }
  }

  paint(c: Brush, art: Gallery, bucketX: number, stretch: number) {
    if (this.wave) {
      const { x, y, age } = this.wave;
      const r = 212 * Math.sqrt(age / 0.36);
      c.save();
      c.globalAlpha = 1 - age / 0.36;
      oval(c, x, y, r, r, '#fff29238', '#fff399', 10);
      c.restore();
    }
    for (const { x, y, skin, age } of this.escapes) {
      const t = age / 0.9;
      const d = 74 + 64 * Math.sin(t * 3.14);
      c.save();
      place(c, x + (bucketX - x) * t * t, y + (catchY - y - 36) * t * t - Math.sin(t * 3.14) * 135, stretch);
      c.rotate(Math.sin(t * 7) * 0.22);
      c.globalAlpha = Math.min(1, (1 - t) * 5);
      glow(c, d * 0.8, '#ffec6eaa');
      c.drawImage(art.dino(skin), -d / 2, -d / 2, d, d);
      c.restore();
    }
    for (const { a, b, age } of this.flashes) {
      c.save();
      c.globalAlpha = 1 - age / 0.48;
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 58, b.x, b.y);
      c.lineWidth = 12;
      c.strokeStyle = '#ffdb305f';
      c.stroke();
      c.lineWidth = 4;
      c.strokeStyle = '#fffda3';
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < this.active; i++) {
      const e = this.sparks[i];
      c.save();
      place(c, e.x, e.y, stretch);
      c.globalAlpha = Math.min(e.life * 3, 1);
      if (e.label) {
        c.font = '1000 25px system-ui';
        c.textAlign = 'center';
        c.lineWidth = 7;
        c.strokeStyle = '#461263';
        c.strokeText(e.label, 0, 0);
        c.fillStyle = '#fffab0';
        c.fillText(e.label, 0, 0);
      } else {
        c.rotate(e.life * 6 + e.vx);
        if (e.life > 1) {
          c.fillStyle = e.color;
          c.fillRect(-6, -4, 12, 8);
        } else if (e.shard) poly(c, [-4,0,0,-10,5,0,0,8], e.color, '#ffffed', 1.4);
        else star(c, 0, 0, 7 * Math.min(1, e.life * 3), e.color);
      }
      c.restore();
    }
    if (this.giftTime > 0) {
      c.save();
      place(c, Math.max(224, Math.min(576, bucketX)), 664 + 25 * this.giftTime, stretch);
      c.globalAlpha = Math.min(1, this.giftTime * 5);
      caption(c, '¡HUEVO GRATIS! +1', 32);
      c.restore();
    }
  }
}

function caption(c: Brush, text: string, size: number) {
  c.font = '1000 ' + size + 'px "Arial Black",system-ui';
  c.textAlign = 'center';
  c.lineWidth = size * 0.24;
  c.strokeStyle = '#341456';
  c.strokeText(text, 0, 0);
  c.lineWidth = size * 0.12;
  c.strokeStyle = '#c25813';
  c.strokeText(text, 0, 0);
  c.fillStyle = shade(c, -size, size, '#fff0aa', '#ffffe4', '#ffce30');
  c.fillText(text, 0, 0);
}

// Coordinates in the five 432 px portraits. Move the painted irises inside
// the original eye contours and widen the smile on a near miss.
const faces = [
  { eyes: [[172, 125, 31], [268, 80, 18]], mouth: [252, 180] },
  { eyes: [[169, 105, 22]], mouth: [236, 145] },
  { eyes: [[185, 95, 29]], mouth: [259, 149] },
  { eyes: [[199, 130, 23], [289, 77, 12]], mouth: [260, 172] },
  { eyes: [[164, 121, 30], [249, 70, 18]], mouth: [239, 169] },
];

function mascot(c: Brush, g: Game, art: Gallery) {
  const t = g.time, world = g.info.world, face = faces[world];
  const image = art.dino(41 + world);
  const ball = g.balls[0];
  const dx = ball ? ball.x / W - 0.5 : Math.sin(g.angle) * 0.5;
  const dy = ball ? ball.y / H - 0.5 : -0.15;
  const combo = g.mascotMood === 'combo', fever = g.feverActive, surprise = g.mascotMood === 'surprised';
  const jump = fever || combo ? Math.abs(Math.sin(t * (fever ? 9 : 6))) : 0;
  const squeeze = surprise ? 0.09 + 0.035 * Math.sin(t * 15) : 0.03 * Math.sin(t * 3.5) - 0.08 * jump;
  c.save();
  c.translate(0, 24 - jump * 58);
  glow(c, 263, surprise ? '#ffeb5ee0' : fever ? '#ffc527' : '#f5ffff52');
  c.rotate(0.23 * dx + 0.04 * Math.sin(t * 3) + jump * 0.12);
  c.scale(1 + squeeze, 1 - squeeze);
  c.translate(-216, -216);
  c.drawImage(image, 0, 0);
  for (const [x, y, r] of face.eyes) {
    c.save();
    c.beginPath();
    c.ellipse(x, y, r, r * 1.03, -0.45, 0, tau);
    c.clip();
    c.drawImage(image, dx * 14, dy * 15);
    c.restore();
  }
  if (surprise) {
    const [x, y] = face.mouth;
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.ellipse(0, 0, 54, 43, -0.25, 0, tau);
    c.clip();
    c.scale(1.05, 1.26);
    c.drawImage(image, -x, -y);
    c.restore();
    captionAt(c, '!', 389, 97, 88);
  }
  c.restore();
  if (combo || fever) {
    for (let i = 0; i < 6; i++) {
      const t0 = (i / 6 + t * 1.38) % 1;
      c.save();
      c.translate((i % 2 ? 1 : -1) * (179 + 60 * t0), 85 - t0 * 337);
      c.globalAlpha = Math.sin(t0 * Math.PI);
      if (i % 3) star(c, 0, 0, 29, '#ffdc28', '#fffbd0');
      else {
        c.fillStyle = '#ff589a';
        c.font = 'bold 68px system-ui';
        c.textAlign = 'center';
        c.fillText('♥', 0, 0);
      }
      c.restore();
    }
  }
}

function captionAt(c: Brush, label: string, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  caption(c, label, size);
  c.restore();
}

function fireworks(c: Brush, time: number, stretch: number) {
  for (let n = 0; n < 6; n++) {
    const f = time * 0.83 + n / 6, age = f % 1;
    const k = n + Math.floor(f) * 7;
    const x = [145,632,360,107,673,454][n], y = [152,245,98,399,123,338][n];
    c.save();
    place(c, x, y, stretch);
    c.globalCompositeOperation = 'lighter';
    glow(c, 136 * (1 - age) + 1, rainbow[k % 6] + '96');
    c.globalAlpha = Math.min(1, (1 - age) * 2);
    for (let i = 0; i < 38; i++) {
      const a = i * 2.4 + k;
      const r = (1 - (1 - age) ** 3) * (86 + 56 * Math.sin(i * 21));
      const u = Math.cos(a) * r, v = Math.sin(a) * r;
      const fall = age * age * 110;
      const color = rainbow[(k + i % 2) % 6];
      c.beginPath();
      c.moveTo(u * 0.67, v * 0.67 + fall * 0.76);
      c.lineTo(u, v + fall);
      c.lineWidth = i % 2 ? 2 : 3.4;
      c.strokeStyle = color + 'b8';
      c.stroke();
      if (i % 4) oval(c, u, v + fall, 2.5, 2.5, '#fffcef');
      else star(c, u, v + fall, 7, color);
    }
    c.restore();
  }
}

function fiesta(c: Brush, g: Game, stretch: number) {
  const t = g.feverTime;
  const colors = ['#25bbff', '#fc53b7', '#ffb614', '#ac6dff', '#00ceaf'];
  c.save();
  c.fillStyle = shade(c, 0, H, '#291066e3', '#872bafe6', '#1d219cef');
  c.fillRect(0, 0, W, H);
  c.save();
  c.translate(W / 2, 481);
  c.rotate(t * 0.68);
  for (let i = 0; i < 36; i++) {
    c.rotate(tau / 36);
    const color = rainbow[i % 6];
    poly(c, [0,0,-52,-790,52,-790], shade(c, -790, 790, color + '00', color + 'a8', color, '#fff3a3'));
  }
  glow(c, 320, '#fffaaa');
  c.restore();
  fireworks(c, t, stretch);
  c.save();
  place(c, 400, 460, stretch);
  const pop = 1 + 0.044 * Math.sin(8 * t);
  c.scale(pop, pop);
  for (let i = -1; i <= 1; i++) {
    c.save();
    c.translate(i * 84, -89 + Math.abs(i) * 19);
    c.rotate(i * 0.21 + 0.09 * Math.sin(5 * t));
    const r = i ? 39 : 52;
    glow(c, 90, '#fff186');
    star(c, 0, 4, r + 4, '#a54613', '#8e321a');
    star(c, 0, 0, r, shade(c, -r, 2*r, '#fffeda', '#ffdf12', '#ff851b'), '#fff7b1');
    c.restore();
  }
  caption(c, '¡FIESTA DINO!', 64);
  if (g.bonusScore) captionAt(c, '+' + g.bonusScore, 0, 91, 74);
  c.restore();
  for (const [i, points] of baskets.entries()) {
    const x = i * W / 5, mid = x + W / 10;
    const highlight = g.bonusScore && Math.floor(g.balls[0].x / 160) === i;
    const top = catchY - 26;
    c.beginPath();
    c.roundRect(x + 2, top, 156, H - top + 18, [26,26,0,0]);
    fill(c, shade(c, top, 106, '#fff8c4', colors[i], '#40147a'), '#fffdcf', 4);
    oval(c, mid, catchY, 73, 16, '#350769', colors[i], 6);
    c.save();
    c.translate(mid, catchY);
    glow(c, highlight ? 143 : 88, highlight ? '#fff69c' : colors[i] + 'b0');
    c.restore();
    captionAt(c, String(points), mid, catchY + 53, i === 2 ? 40 : 34);
    if (i) {
      oval(c, x, catchY, rimRadius + 2, rimRadius + 2, '#fff8ae', '#ffae15');
      star(c, x, catchY - 26, 17, '#ffcf21', '#ffffdb');
    }
  }
  c.restore();
}

function aurora(c: Brush, g: Game, b: Game['balls'][number]) {
  const targets = g.pegs.filter((p) => p.target);
  const distance = (p: Point) => Math.hypot(p.x - b.x, p.y - b.y);
  const target = targets.find((q) => q.id === b.lock) ?? targets.sort((p,q) => distance(p) - distance(q))[0];
  if (!target || (b.lock < 0 && distance(target) > (b.boost > 0 ? 310 : 165))) return;
  const dx = target.x - b.x, dy = target.y - b.y;
  for (let i = 0; i < 6; i++) {
    const bend = 0.19 * (i - 2.5) + 0.15 * Math.sin(g.time * 17);
    c.beginPath();
    c.moveTo(b.x, b.y);
    c.quadraticCurveTo(b.x + dx / 2 - dy * bend, b.y + dy / 2 + dx * bend, target.x, target.y);
    c.strokeStyle = rainbow[i] + '66';
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = rainbow[i];
    c.lineWidth = 3;
    c.stroke();
  }
}

function stream(c: Brush, t: number) {
  c.beginPath();
  for (let x = 0; x <= W; x += 8) c.lineTo(x, currentY(x, t));
  c.strokeStyle = '#19e6fa40';
  c.lineWidth = 92;
  c.stroke();
  c.strokeStyle = '#4bfaff8f';
  c.lineWidth = 43;
  c.stroke();
  c.strokeStyle = '#ccffff9f';
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#b8ffff';
  const d = Math.sign(Math.cos(t * 0.62));
  for (let i = 0; i < 8; i++) {
    const x = (i * 100 + 220 * Math.sin(t * 0.62) + 300) % W;
    const y = currentY(x, t);
    poly(c, [x - 9 * d, y - 12, x + 11 * d, y, x - 9 * d, y + 12, x - 2 * d, y], '#dfffff');
  }
}

function drawBoard(c: Brush, g: Game, art: Gallery, fx: Effects, profile: Progress, stretch: number) {
  c.lineJoin = c.lineCap = 'round';
  const { ink, light } = worlds[fx.world],
    t = g.time;
  if (g.scene === 'LEVEL_CLEAR') {
    fx.paint(c, art, g.bucketX, stretch);
    return;
  }
  c.save();
  c.beginPath();
  c.roundRect(2, 2, W - 4, H - 4, 38);
  fill(c, shade(c, 0, H, ink + '91', ink + '63', ink + 'a4'), light + 'ab', 4);
  c.clip();
  const z = g.cameraZoom;
  const pan = (size: number, x: number) => Math.min(size, Math.max(0, (1.42 * x - size / 2) / 0.42));
  c.save();
  c.translate((1 - z) * pan(W, g.focus.x), (1 - z) * pan(H, g.focus.y));
  c.scale(z, z);
  if (g.feverActive) fiesta(c, g, stretch);
  else {
    stage(c, g, art, fx, profile, stretch);
    launcher(c, g, stretch, fx.recoil);
    if (g.bulletTimeActive) {
      const {x, y} = g.focus;
      const spot = c.createRadialGradient(x, y, 65, x, y, 310 + 35 * Math.cos(t * 18));
      spot.addColorStop(0, '#ffef6729');
      spot.addColorStop(0.35, '#210f485c');
      spot.addColorStop(1, '#130a39de');
      c.fillStyle = spot;
      c.fillRect(0, 0, W, H);
    }
  }
  fx.paint(c, art, g.bucketX, stretch);
  for (const [i, b] of g.balls.entries()) {
    c.save();
    c.globalAlpha = g.fade;
    const colors = palette[profile.gift];
    const shift = g.power === 'triple' ? (i * 2) % 6 : 0;
    trail(c, [b, ...b.trail], b.r, colors.slice(shift).concat(colors.slice(0, shift)));
    if (g.power === 'magnet' && !g.feverActive) aurora(c, g, b);
    const contact = b.contact;
    const bounce = contact && contact.age < 0.11 ? 1 - contact.age / 0.11 : 0;
    if (contact && bounce > 0) {
      c.save();
      place(c, contact.x, contact.y, stretch);
      c.rotate(contact.angle);
      c.globalAlpha *= bounce;
      glow(c, 56, '#fff499');
      for (let j = -2; j <= 2; j++) {
        c.rotate(j === -2 ? -1 : 0.5);
        poly(c, [0,0,45 + j * 7,-4,60 + j * 7,0,45 + j * 7,4], '#fffab7');
      }
      c.restore();
    }
    place(c, b.x, b.y, stretch);
    if (g.power === 'giant') {
      glow(c, 84, '#ff632ccf');
      glow(c, 56, '#fff365');
      for (let k = 0; k < 10; k++) {
        const a = k * tau / 10 + t * 5;
        const r = 43 + 6 * Math.sin(k * 3 + t * 16);
        star(c, Math.sin(a) * r, Math.cos(a) * r, 5 + k % 3, k % 2 ? '#ff8b38' : '#fff370');
      }
    }
    if (g.power === 'magnet' || b.boost > 0 || b.lock >= 0) {
      for (let i = 0; i < 6; i++) {
        const a = t * 6 + (i * tau) / 6;
        c.beginPath();
        c.arc(0, 0, b.r + 10 + 4 * Math.sin(t * 9), a, a + 0.9);
        c.lineWidth = 4;
        c.strokeStyle = rainbow[i];
        c.stroke();
      }
    }
    const axis = contact?.angle ?? 0;
    const squash = 0.3 * bounce * Math.cos((1 - bounce) * 5);
    c.rotate(axis);
    c.scale((b.r / 20) * (1 - squash), (b.r / 20) * (1 + squash));
    c.rotate(b.rotation - axis);
    glow(c, 40, '#fff6aca0');
    egg(c, false);
    c.restore();
  }
  c.restore();
  if (g.feverActive && g.feverTime < 0.3) {
    c.globalAlpha = 0.88 * (1 - g.feverTime / 0.3);
    c.fillStyle = '#ffe576';
    c.fillRect(0,0,W,H);
  }
  c.restore();
}

function stage(c: Brush, g: Game, art: Gallery, fx: Effects, profile: Progress, stretch: number) {
  const { ink, light } = worlds[fx.world], t = g.time;
  if (g.info.world === 1) stream(c, g.motionTime);
  c.translate(fx.shake * 24 * Math.sin(t * 90), fx.shake * 15 * Math.sin(t * 80));
  const squash = fx.catch * Math.sin(fx.catch * 8) * 0.16;
  c.save();
  c.translate(g.bucketX + fx.rim * 10 * Math.sin(fx.rim * 18), catchY);
  c.rotate(fx.rim * 0.06 * Math.sin(fx.rim * 15));
  c.scale(1 - squash, (1 + squash) / Math.sqrt(stretch));
  c.drawImage(art.dino(profile.skin), -47, -78, 94, 94);
  c.translate(0, -catchY);
  bucket(c, 0);
  c.restore();

  c.save();
  // Reveal the next chamber from below without blocking input.
  c.translate(0, g.scrollOffset);
  if (g.info.boss) {
    const finale = g.board.mission === 'tickle';
    const size = finale ? 325 : 104;
    if (finale) {
      // Each quartet of feathers lights a new arc around the guardian.
      const progress = 12 - g.remaining;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12 - 0.25) * tau;
        c.beginPath();
        c.arc(400, 409, 172, a + 0.035, a + tau / 12 - 0.035);
        c.lineWidth = i < progress ? 10 : 5;
        c.strokeStyle = i < progress ? rainbow[Math.floor(i / 4) * 2 + 1] : light + '58';
        c.stroke();
      }
    }
    c.save();
    place(c, finale ? 400 : 675, finale ? 406 : 65, stretch);
    const pulse = 0.026 * Math.sin(t * 3) + 0.13 * fx.pulse * Math.sin(fx.pulse * 8);
    c.scale(1 - pulse, 1 + pulse);
    c.rotate(0.05 * Math.sin(t * 2.7));
    c.drawImage(art.dino(g.level), -size / 2, -size / 2, size, size);
    c.font = '900 ' + (finale ? 38 : 25) + 'px system-ui';
    const text = ['Z z', '¡Ji!', '♥ ♥', '★'][g.wake];
    c.fillStyle = g.wake === 2 ? '#ff83aa' : '#fffbd2';
    const x = finale ? -35 : 40, y = finale ? -129 : -17;
    c.lineWidth = 6;
    c.strokeStyle = ink;
    c.strokeText(text, x, y);
    c.fillText(text, x, y);
    c.restore();
  }
  for (const path of g.board.paths) {
    c.beginPath();
    for (const p of path) c.lineTo(p.x, p.y);
    c.strokeStyle = light + '50';
    c.lineWidth = 6;
    c.stroke();
    if (path.length > 5) {
      c.fillStyle = light + '10';
      c.fill();
    }
  }
  let lastRing: Peg | undefined;
  for (const p of g.pegs) {
    if (p.kind === 'note' && !(p.id % 2)) {
      const q = g.pegs.find((q) => q.id === p.id + 1)!;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2 + 47, q.x, q.y);
      c.lineWidth = 7;
      c.strokeStyle = rainbow[(p.id / 2) % 6];
      c.stroke();
    }
    if (p.orbit > 50 && g.board.mission !== 'tickle' &&
        (lastRing?.cx !== p.cx || lastRing.cy !== p.cy || lastRing.orbit !== p.orbit)) {
      lastRing = p;
      c.beginPath();
      c.arc(p.cx, p.cy, p.orbit, 0, tau);
      c.lineWidth = 4;
      c.strokeStyle = light + '60';
      c.stroke();
    }
  }
  if (g.board.mission === 'sky') {
    c.beginPath();
    for (const p of g.lit) c.lineTo(p.x, p.y);
    c.strokeStyle = '#fff5a8';
    c.lineWidth = 4;
    c.stroke();
  }
  for (const p of g.lit) star(c, p.x, p.y, 14 + 3 * Math.sin(t * 4 + p.x), '#fff587', '#fffde3');
  for (const p of g.pegs) {
    c.save();
    place(c, p.x, p.y, stretch);
    const bob = Math.sin(t * 3 + p.id * 0.68);
    if (p.kind === 'star' && !p.target) c.globalAlpha = 0.22;
    if (p.kind === 'star' && p.target) {
      c.beginPath();
      c.arc(0, 0, 39 + 5 * bob, 0, tau);
      c.strokeStyle = '#fffa92';
      c.lineWidth = 3;
      c.stroke();
    }
    if (p.kind === 'portal' || p.kind === 'flower') c.rotate(t * (p.kind === 'flower' ? 0.5 : 2.4));
    if (p.kind === 'note') {
      glow(c, 52, rainbow[Math.floor(p.id / 2) % 6]);
      c.rotate(0.18 * bob);
    }
    if (p.kind === 'feather' || p.kind === 'gold' || p.kind === 'light') c.rotate(bob * 0.09);
    if (p.kind === 'baby') c.drawImage(art.dino(p.skin!), -29, -30 + bob * 2, 58, 58);
    if (p.target) c.scale(1 + bob * 0.03, 1 - bob * 0.03);
    c.drawImage(stamp(p.kind), -60, -60, 120, 120);
    c.restore();
  }
  for (const p of g.litPegs) {
    const age = t - p.since;
    const flash = Math.max(0, 1 - age / 0.16);
    const size = 1 + Math.exp(-age * 9) * 0.48 * Math.sin(32 * age);
    c.save();
    place(c, p.x, p.y, stretch);
    c.scale(size, size);
    const blue = p.kind === 'blue';
    glow(c, 72 + 6 * Math.sin(t * 8 + p.id), blue ? '#55ebffdb' : '#ff8245f0');
    oval(c, 0, 0, p.r + 4, p.r + 4, blue ? '#5bffff' : '#ff8038', '#fffbd2', 2);
    c.drawImage(stamp(p.kind), -60, -60, 120, 120);
    c.globalAlpha = 0.35 + flash * 0.65;
    oval(c, 0, 0, p.r, p.r, '#ffffed');
    c.globalAlpha = 1;
    star(c, 0, 0, p.r * 0.69, 'white', blue ? '#009cab' : '#ff8d11');
    c.restore();
  }
  c.restore();
}

export function mountGame(
  game: Game,
  fx: Effects,
  profile: Progress,
  manifest: AssetManifest,
  ready: (paint: () => void, art: Gallery) => void,
) {
  const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
  class Adventure extends Phaser.Scene {
    preload() {
      for (const entry of manifest.assets)
        if (entry.kind === 'background' || entry.kind === 'sprite') this.load.image(entry.id, entry.path);
    }
    create() {
      const art = new Gallery((id) => this.textures.get(id).getSourceImage() as HTMLImageElement);
      const sky = this.textures.createCanvas('landscape', 1, 1)!;
      const bg = this.add.image(0, 0, 'landscape').setOrigin(0);
      const resolution = 1.25;
      const texture = this.textures.createCanvas('board', W * resolution, Math.ceil(H * resolution))!;
      const board = this.add.image(0, 0, 'board');
      const ctx = texture.context;
      ctx.scale(resolution, resolution);
      let stretch = 1, last = -Infinity,
        lastWorld = -1;
      const field = document.getElementById('field')!;
      const portrait = document.querySelector<HTMLCanvasElement>('#companion')!;
      portrait.width = portrait.height = 432;
      const pip = portrait.getContext('2d')!;
      pip.translate(216, 216);
      pip.scale(0.78, 0.78);
      pip.lineJoin = 'round';
      const resize = () => {
        const { width: w, height: h } = this.scale;
        const ratio = Math.min(1, 1440 / Math.max(w, h));
        sky.setSize(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
        bg.setDisplaySize(w, h);
        const box = field.getBoundingClientRect();
        stretch = (box.height * W) / (box.width * H);
        board
          .setPosition(box.x + box.width / 2, box.y + box.height / 2)
          .setDisplaySize(box.width, box.height);
        last = -Infinity;
        paint();
      };
      const paint = () => {
        const play = game.scene !== 'MENU';
        if (fx.clock - last >= 0.032 || lastWorld !== fx.world || board.visible !== play) {
          scenery(sky.context, fx.world, art, fx.clock, fx.depth, play);
          last = fx.clock;
          lastWorld = fx.world;
        }
        board.setVisible(play);
        if (!play) return;
        pip.clearRect(-280, -280, 560, 560);
        mascot(pip, game, art);
        ctx.clearRect(0, 0, W, H);
        drawBoard(ctx, game, art, fx, profile, stretch);
      };
      this.scale.on('resize', resize);
      const observer = new ResizeObserver(resize);
      observer.observe(field);
      this.events.once('shutdown', () => {
        observer.disconnect();
        this.scale.off('resize', resize);
      });
      resize();
      ready(paint, art);
    }
  }
  new Phaser.Game({
    type: Phaser.CANVAS,
    canvas,
    scene: Adventure,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.RESIZE, parent: 'stage', width: '100%', height: '100%' },
  });
}
