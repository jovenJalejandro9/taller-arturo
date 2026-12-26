import Phaser from 'phaser';
import { SeededRng, type AssetManifest } from '@arturo/game-core';
import { W, H, bucketWidth, catchY, launchY, rainbow, type Game, type Cue, currentY } from './game';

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
function launcher(c: Brush, g: Game, stretch: number) {
  c.save();
  place(c, W / 2, launchY, stretch);
  c.rotate(-Math.atan2(Math.sin(g.angle), stretch * Math.cos(g.angle)));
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
  c.restore();
  if (!g.ready) return;
  for (const [i, p] of g.guide().entries()) {
    oval(c, p.x, p.y, 6, 6 / stretch, g.assisted ? '#ffeb5a' : i % 2 ? '#faffc4' : 'white', '#13a6efff', 3);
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

type Spark = Point & { vx: number; vy: number; life: number; color: string; label: string };
export class Effects {
  clock = 0;
  world = 0;
  shake = 0;
  catch = 0;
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
  }));
  constructor(private rng: SeededRng) {}

  reset() {
    this.wave = undefined;
    this.escapes.length = this.flashes.length = 0;
    this.active = this.shake = this.pulse = this.depth = this.catch = 0;
  }

  burst(cue: Cue, x: number, y: number, hits: number, boss: boolean) {
    if (cue === 'wall') return;
    if (cue === 'quake') this.wave = { x, y, age: 0 };
    if (cue === 'catch') this.catch = 1;
    this.pulse = 1;
    const win = cue === 'win',
      big = win || cue === 'phase' || cue === 'flower';
    if (big || hits === 5 || cue === 'feather') this.shake = 0.17;
    if (win) this.active = 0;
    const label =
      cue === 'refill'
        ? '+5'
        : cue === 'catch'
          ? '+1'
          : cue === 'feather'
            ? '¡Ji, ji!'
            : hits > 2 && !big && cue !== 'fire' && cue !== 'return'
              ? '×' + hits
              : '';
    const n = win ? (boss ? 170 : 132) : big ? 46 : 10;
    for (let i = 0; i < n && this.active < this.sparks.length; i++) {
      const s = this.sparks[this.active++];
      s.label = i === 0 ? label : '';
      s.x = win ? this.rng.range(0, W) : x;
      s.y = win ? this.rng.range(-620, 160) : y;
      s.vx = s.label ? 0 : this.rng.range(-200, 200);
      s.vy = s.label ? -150 : win ? this.rng.range(30, 320) : this.rng.range(-275, 50);
      s.life = win ? 4 : s.label ? 0.95 : this.rng.range(0.34, 0.75);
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
        c.font = '1000 36px system-ui';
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
        } else star(c, 0, 0, 9 * Math.min(1, e.life * 3), e.color);
      }
      c.restore();
    }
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
  fill(c, shade(c, 0, H, ink + 'bf', ink + '8c', ink + 'b5'), light + 'ab', 4);
  c.clip();
  if (g.info.world === 1) stream(c, t);
  c.translate(fx.shake * 24 * Math.sin(t * 90), fx.shake * 15 * Math.sin(t * 80));
  const squash = fx.catch * Math.sin(fx.catch * 8) * 0.16;
  c.save();
  c.translate(g.bucketX, catchY);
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
    place(c, finale ? 400 : 104, finale ? 406 : 65, stretch);
    const pulse = 0.026 * Math.sin(t * 3) + 0.13 * fx.pulse * Math.sin(fx.pulse * 8);
    c.scale(1 - pulse, 1 + pulse);
    c.rotate(0.05 * Math.sin(t * 2.7));
    c.drawImage(art.dino(g.level), -size / 2, -size / 2, size, size);
    c.font = '900 ' + (finale ? 38 : 25) + 'px system-ui';
    const text = ['Z z', '¡Ji!', '♥ ♥'][g.wake];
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
  c.restore();
  launcher(c, g, stretch);
  for (const b of g.balls) {
    trail(c, [b, ...b.trail], b.r, palette[profile.gift]);
    c.save();
    place(c, b.x, b.y, stretch);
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
    c.rotate(-Math.atan2(b.vx, b.vy));
    const bounce = 0.16 * fx.pulse * Math.sin(fx.pulse * 9);
    c.scale((b.r / 20) * (1 - bounce), (b.r / 20) * (1 + bounce));
    glow(c, 40, '#fff6aca0');
    egg(c, false);
    c.restore();
  }
  c.restore();
  fx.paint(c, art, g.bucketX, stretch);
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
