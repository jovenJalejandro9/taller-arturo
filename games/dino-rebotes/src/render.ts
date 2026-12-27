import Phaser from 'phaser';
import { SeededRng, type AssetManifest } from '@arturo/game-core';
import { W, H, catchY, rainbow, type Game, type Cue, currentY, baskets, rimRadius } from './game';

import { worlds, type Peg, type Point } from './content';
import { Gallery, scenery, foreground, backgrounds, grain } from './scenery';
import type { Progress } from './progress';

import {
  type Brush,
  fill,
  oval,
  poly,
  star,
  glow,
  tau,
  place,
  shadow,
  texture,
  foil,
  confetti,
  medallion,
  launcher,
  bucket,
  trail,
  stamp,
  shield,
} from './paper';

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
  energy = 0;
  breeze = 0;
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
    this.energy = this.breeze = 0;
  }

  burst(cue: Cue, x: number, y: number, hits: number, boss: boolean, points = 0) {
    if (cue === 'wall') return;
    if (points && hits > 1) this.energy = Math.min(1, this.energy + hits * 0.1);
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
      s.vy = s.label
        ? -108
        : win
          ? this.rng.range(30, 320)
          : cue === 'catch'
            ? this.rng.range(-480, -240)
            : this.rng.range(-275, 50);
      s.life = win ? 4 : s.label ? 0.62 : this.rng.range(0.34, 0.75);
      if (s.label) {
        s.x = Math.min(W - 44, Math.max(44, x));
        s.y -= 20;
        // Separate simultaneous neighbours hit by a shockwave.
        while (
          this.sparks.some(
            (other, j) =>
              j < this.active - 1 && other.label && Math.abs(other.x - s.x) < 76 && Math.abs(other.y - s.y) < 29,
          )
        )
          s.y -= 31;
      }
      s.color = cue === 'fire' || i % 2 ? '' : this.rng.pick(rainbow);
    }
  }

  tick(g: Game) {
    if (g.scene === 'PAUSED') return;
    this.clock += 1 / 60;
    this.breeze += this.energy / 60;
    this.energy *= 0.982;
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

  paint(c: Brush, art: Gallery, game: Game, stretch: number) {
    const bucketX = game.bucketX;
    if (this.wave) {
      const { x, y, age } = this.wave;
      const r = 212 * Math.sqrt(age / 0.36);
      c.save();
      c.globalAlpha = 1 - age / 0.36;
      oval(c, x, y, r, r, '#ffdc7830', '#ffe6a1', 10);
      c.translate(x, y);
      c.setLineDash([12, 5]);
      oval(c, 0, 0, r * 0.93, r * 0.93, 'transparent', '#ffc253', 4);
      c.setLineDash([]);
      for (let i = 0; i < 24; i++) {
        c.rotate(tau / 24);
        star(c, 0, -r, 8, foil(c, -r - 8, 16));
      }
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
      shadow(c);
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
        c.strokeStyle = '#492815';
        c.strokeText(e.label, 0, 0);
        c.fillStyle = '#fffab0';
        c.fillText(e.label, 0, 0);
      } else {
        const angle = e.life * 6 + e.vx;
        if (e.life > 1 || e.shard) confetti(c, angle, e.color);
        else {
          c.rotate(angle);
          star(c, 0, 0, 7 * Math.min(1, e.life * 3), e.color || foil(c, -7, 14));
        }
      }
      c.restore();
    }
    if (this.giftTime > 0) {
      c.save();
      place(c, Math.max(224, Math.min(576, bucketX)), 664 + 25 * this.giftTime, stretch);
      c.globalAlpha = Math.min(1, this.giftTime * 5);
      caption(c, game.friendly ? '¡HUEVO GRATIS! +1' : '¡CAPTURA! +250', 32);
      c.restore();
    }
  }
}

function caption(c: Brush, text: string, size: number) {
  c.font = '1000 ' + size + 'px "Arial Black",system-ui';
  c.textAlign = 'center';
  c.lineWidth = size * 0.24;
  c.strokeStyle = '#341e12';
  c.strokeText(text, 0, 0);
  c.lineWidth = size * 0.12;
  c.strokeStyle = '#95501b';
  c.strokeText(text, 0, 0);
  c.fillStyle = foil(c, -size, size);
  c.fillText(text, 0, 0);
  c.save();
  c.globalAlpha *= 0.7;
  c.fillStyle = c.createPattern(grain, 'repeat')!;
  c.fillText(text, 0, 0);
  c.restore();
}

// Inner iris masks in the five 512 px sewn cutouts, before mirroring.
const eyes = [
  [[267, 96, 17, 23]],
  [[299, 106, 16, 21]],
  [
    [110, 81, 9, 13],
    [191, 99, 15, 21],
  ],
  [
    [120, 233, 12, 17],
    [231, 246, 15, 21],
  ],
  [
    [61, 232, 9, 14],
    [147, 248, 15, 21],
  ],
];

// The sewn characters look into the scene from a two-layer cardboard shelf.
function mascot(c: Brush, g: Game, art: Gallery) {
  const t = g.time,
    world = g.info.world,
    ball = g.balls[0];
  const dx = ball ? ball.x / W - 0.5 : Math.sin(g.angle) * 0.5;
  const combo = g.mascotMood === 'combo',
    fever = g.feverActive,
    surprise = g.mascotMood === 'surprised';
  const age = Math.min(1, g.powerAge / 0.94);
  const windup = Math.sin(Math.min(1, age * 7) * Math.PI);
  const beat = Math.max(0, (age - 1 / 7) * 7 / 6);
  const hop = Math.sin(beat * Math.PI);
  const triple = g.power === 'triple' ? Math.abs(Math.sin(beat * Math.PI * 3)) : 0;
  const pull = g.power === 'magnet' ? hop * Math.cos(beat * 6) : 0;
  const swell = g.power === 'giant' ? Math.sin(beat * 7) * (1 - beat) : 0;
  const jump = Math.max(triple, fever || combo ? Math.abs(Math.sin(t * (fever ? 9 : 6))) : 0);
  const squeeze = 0.14 * windup - 0.08 * swell +
    (surprise ? 0.09 + 0.035 * Math.sin(t * 15) : 0.028 * Math.sin(t * 3.5) - 0.08 * jump);
  c.save();
  shadow(c, 2);
  poly(c, [-221, 143, -155, 113, 143, 110, 220, 147, 193, 201, -135, 214, -216, 188], '#8d5f3d', '#52311d', 4);
  poly(c, [-221, 143, -155, 113, 143, 110, 220, 147, 155, 177, -129, 188], '#dfb987', '#f7d8a4');
  poly(c, [-132, 189, -47, 186, -77, 212, -135, 214], '#684023');
  poly(c, [155, 177, 220, 147, 193, 201, 158, 203], '#b0824c');
  c.restore();
  c.save();
  c.translate(-43 * pull, 152 - jump * 51);
  c.scale(1 + 0.18 * swell, 1 + 0.13 * swell);
  c.rotate(-0.3 * pull + 0.12 * triple * Math.cos(beat * 9));
  c.rotate(0.19 * dx + 0.025 * Math.sin(t * 3) + jump * (fever ? 0.22 * Math.sin(t * 9) : 0.1));
  c.scale((world > 1 ? -1 : 1) * (1 + squeeze), 1 - squeeze);
  c.translate(-188, world === 4 ? -314 : -357);
  c.scale(376 / 512, 376 / 512);
  const host = art.host(world);
  c.save();
  shadow(c, 2);
  c.drawImage(host, 0, 0);
  c.restore();
  if (ball) {
    for (const [x, y, rx, ry] of eyes[world]) {
      c.save();
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, tau);
      c.clip();
      const gaze = (world > 1 ? -1 : 1) * dx * rx * 0.6;
      c.drawImage(host, gaze, (ball.y / H - 0.5) * ry * 0.55);
      c.restore();
    }
  }
  c.restore();
  if (surprise) {
    c.save();
    c.translate(169, -147);
    c.rotate(0.22);
    shadow(c, 1.5);
    poly(c, [-47, -55, 44, -55, 44, 37, -12, 37, -37, 62, -33, 37, -47, 37], '#fff0bd', '#bd8038', 4);
    c.fillStyle = '#b83c26';
    c.font = '1000 91px system-ui';
    c.textAlign = 'center';
    c.fillText('!', 0, 25);
    c.restore();
  }
  if (combo || fever) {
    for (let i = 0; i < 6; i++) {
      const t0 = (i / 6 + t * 1.38) % 1;
      c.save();
      c.translate((i % 2 ? 1 : -1) * (171 + 54 * t0), 85 - t0 * 306);
      c.globalAlpha = Math.sin(t0 * Math.PI);
      shadow(c);
      if (i % 3) star(c, 0, 0, 29, foil(c, -29, 58), '#fffbd0');
      else {
        c.fillStyle = '#ed6555';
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

// Adjacent valley/mountain folds meet at the same vertex. The outer gold
// binding follows the zigzag edge as the fan opens from the middle.
function fan(c: Brush, r: number, span: number, folds: number, offset: number) {
  const step = span / folds;
  const point = (i: number, d = 1) => {
    const a = i * step - span / 2;
    const length = r * (i % 2 ? 0.93 : 1) * d;
    return [Math.sin(a) * length, -Math.cos(a) * length];
  };
  c.save();
  c.lineJoin = 'miter';
  c.beginPath();
  c.moveTo(0, 0);
  for (let i = 0; i <= folds; i++) {
    const [x, y] = point(i);
    c.lineTo(x, y);
  }
  c.closePath();
  c.save();
  shadow(c, 1.6);
  fill(c, '#7b4630', '#ebbc6d', 2);
  c.restore();
  c.clip();
  for (let i = 0; i < folds; i++) {
    const left = point(i),
      right = point(i + 1);
    const color = rainbow[(Math.floor(i / (folds / 6)) + offset) % 6];
    const face = [0, 0, ...left, ...right];
    poly(c, face, color, color, 1);
    const ridge = i % 2 ? right : left,
      valley = i % 2 ? left : right;
    const light = c.createLinearGradient(ridge[0], ridge[1], valley[0], valley[1]);
    light.addColorStop(0, i % 2 ? '#fffbc186' : '#ffebae38');
    light.addColorStop(1, i % 2 ? '#53261324' : '#46211098');
    poly(c, face, light);
    poly(c, [...left, ...right, ...point(i + 1, 0.97), ...point(i, 0.97)], i % 2 ? '#ffeb98' : '#af752c');
    poly(c, [...point(i, 0.93), ...point(i + 1, 0.93), ...point(i + 1, 0.925), ...point(i, 0.925)], '#ffe5a0');
  }
  texture(c, -r, -r, r * 2, r * 2, 1.3);
  c.restore();
}

function fireworks(c: Brush, time: number, stretch: number) {
  for (let n = 0; n < 6; n++) {
    const f = time * 0.83 + n / 6,
      age = f % 1;
    const k = n + Math.floor(f) * 7;
    const x = [121, 660, 346, 90, 694, 489][n],
      y = [159, 246, 85, 462, 123, 562][n];
    c.save();
    place(c, x, y, stretch);
    c.globalAlpha = Math.min(1, (1 - age) * 2);
    c.save();
    c.rotate(k + age);
    fan(c, 16 + 62 * Math.sin(Math.PI * age), tau * Math.min(1, age * 6), 24, k);
    star(c, 0, 0, 14, foil(c, -14, 28));
    c.restore();
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4 + k;
      const r = (1 - (1 - age) ** 3) * (118 + 48 * Math.sin(i * 21));
      c.save();
      c.translate(Math.cos(a) * r, Math.sin(a) * r + age ** 2 * 103);
      if (i % 5) confetti(c, age * 9 + i, i % 2 ? '' : rainbow[(k + i) % 6]);
      else star(c, 0, 0, 9, '#ffec9f');
      c.restore();
    }
    c.restore();
  }
}

function fiesta(c: Brush, g: Game, stretch: number) {
  const t = g.feverTime;
  const open = 1 - (1 - Math.min(1, t / 0.52)) ** 3;
  c.save();
  c.translate(W / 2, 568);
  c.scale(1, 1.24);
  fan(c, 381, Math.PI * 1.08 * open, 36, 0);
  c.restore();
  fireworks(c, t, stretch);
  c.save();
  place(c, 400, 453, stretch);
  const pop = Math.max(0.02, open) * (1 + 0.035 * Math.sin(8 * t));
  c.scale(pop, pop);
  c.save();
  shadow(c, 2);
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(sign, 1);
    poly(c, [211, -52, 347, -65, 314, -9, 351, 25, 222, 48], '#994633', '#f2bf75');
    poly(c, [221, 25, 286, 23, 222, 48], '#552f1e');
    c.restore();
  }
  c.beginPath();
  c.moveTo(-288, -79);
  c.quadraticCurveTo(0, -115, 288, -79);
  c.lineTo(282, 25);
  c.quadraticCurveTo(0, -2, -282, 25);
  c.closePath();
  fill(c, '#196052', '#f7d186', 5);
  c.clip();
  texture(c, -300, -110, 600, 160, 1.4);
  c.restore();
  for (let i = -1; i <= 1; i++) {
    c.save();
    c.translate(i * 94, -148 + Math.abs(i) * 22);
    c.rotate(i * 0.21 + 0.09 * Math.sin(5 * t));
    const r = i ? 44 : 60;
    glow(c, 90, '#ffd56d');
    shadow(c);
    star(c, 0, 5, r + 3, '#9b5426', '#713c1b');
    star(c, 0, 0, r, foil(c, -r, r * 2), '#fff0ac');
    c.restore();
  }
  captionAt(c, '¡FIESTA DINO!', 0, -16, 64);
  if (g.bonusScore) captionAt(c, '+' + g.bonusScore, 0, 103, 70);
  c.restore();
  for (const [i, points] of baskets.entries()) {
    const highlight = g.bonusScore && Math.floor(g.balls[0].x / 160) === i;
    const color = ['#b74636', '#26756e', '#dfa33d', '#26756e', '#b74636'][i];
    c.save();
    c.translate((i * W) / 5 + 80, catchY);
    if (highlight) glow(c, 140, '#ffec97');
    poly(c, [-78, 0, -49, -32, 49, -32, 78, 0, 71, 72, -71, 72], '#613a25', '#f1c48c', 3);
    poly(c, [-78, 0, 78, 0, 72, 72, -72, 72], color, '#ffd376');
    poly(c, [-78, 0, 0, 46, -72, 72], '#3f170e66');
    poly(c, [78, 0, 0, 46, 72, 72], '#ffefb43f');
    poly(c, [-72, 72, 0, 19, 72, 72], color, '#ffe8988c');
    c.beginPath();
    c.rect(-71, 1, 142, 71);
    c.save();
    c.clip();
    texture(c, -71, 0, 142, 72);
    c.restore();
    captionAt(c, String(points), 0, 52, i === 2 ? 40 : 33);
    if (i) {
      oval(c, -80, 0, rimRadius, rimRadius, foil(c, -11, 22), '#975928');
      star(c, -80, -19, 20, foil(c, -39, 40), '#fff3c2');
    }
    c.restore();
  }
}

function aurora(c: Brush, g: Game, b: Game['balls'][number]) {
  const targets = g.pegs.filter((p) => p.target);
  const distance = (p: Point) => Math.hypot(p.x - b.x, p.y - b.y);
  const target = targets.find((q) => q.id === b.lock) ?? targets.sort((p, q) => distance(p) - distance(q))[0];
  if (!target || (b.lock < 0 && distance(target) > (b.boost > 0 ? 310 : 165))) return;
  const dx = target.x - b.x,
    dy = target.y - b.y;
  for (let i = 0; i < 6; i++) {
    const bend = 0.19 * (i - 2.5) + 0.15 * Math.sin(g.time * 17);
    c.beginPath();
    c.moveTo(b.x, b.y);
    c.quadraticCurveTo(b.x + dx / 2 - dy * bend, b.y + dy / 2 + dx * bend, target.x, target.y);
    c.strokeStyle = rainbow[i] + '55';
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = foil(c, Math.min(b.y, target.y) - 10, Math.abs(dy) + 20);
    c.lineWidth = 2.5;
    c.lineDashOffset = -g.time * 118;
    c.setLineDash([17, 5]);
    c.stroke();
    c.setLineDash([]);
    c.lineWidth = 0.65;
    c.stroke();
  }
}

function stream(c: Brush, t: number) {
  c.beginPath();
  for (let x = 0; x <= W; x += 8) c.lineTo(x, currentY(x, t));
  c.strokeStyle = '#ade7dd2b';
  c.lineWidth = 92;
  c.stroke();
  c.strokeStyle = '#87c8be61';
  c.lineWidth = 43;
  c.stroke();
  c.strokeStyle = '#fff4cf92';
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = '#b8ffff';
  const d = Math.sign(Math.cos(t * 0.62));
  for (let i = 0; i < 8; i++) {
    const x = (i * 100 + 220 * Math.sin(t * 0.62) + 300) % W;
    const y = currentY(x, t);
    poly(c, [x - 9 * d, y - 12, x + 11 * d, y, x - 9 * d, y + 12, x - 2 * d, y], '#fff5d5');
  }
}

const pan = (size: number, x: number) => Math.min(size, Math.max(0, (1.42 * x - size / 2) / 0.42));

// Cast the spotlight over the full theatre, including the illustrated wings.
function spotlight(c: Brush, game: Game, field: DOMRect, ratio: number) {
  const z = game.cameraZoom;
  const project = (v: number, size: number) => ((1 - z) * pan(size, v) + z * v) / size;
  const x = (field.x + field.width * project(game.focus.x, W)) * ratio;
  const y = (field.y + field.height * project(game.focus.y, H)) * ratio;
  const radius = (z * field.width * ratio) / W;
  const light = c.createRadialGradient(x, y, 65 * radius, x, y, (310 + 35 * Math.cos(game.time * 18)) * radius);
  light.addColorStop(0, '#ffef6729');
  light.addColorStop(0.35, '#261e105c');
  light.addColorStop(1, '#170f09c5');
  c.fillStyle = light;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
}

function drawBoard(c: Brush, g: Game, art: Gallery, fx: Effects, profile: Progress, stretch: number) {
  c.lineJoin = c.lineCap = 'round';
  const t = g.time;
  if (g.scene === 'LEVEL_CLEAR') {
    fx.paint(c, art, g, stretch);
    return;
  }
  c.save();
  c.beginPath();
  c.roundRect(0, 0, W, H, 25);
  c.clip();
  // Only a narrow cut edge shows where the ball can rebound.
  c.save();
  c.shadowColor = '#20120680';
  c.shadowBlur = 17;
  c.shadowOffsetY = 4;
  c.strokeStyle = '#24150824';
  c.lineWidth = 3;
  c.stroke();
  c.restore();
  const z = g.cameraZoom;
  c.save();
  c.translate((1 - z) * pan(W, g.focus.x), (1 - z) * pan(H, g.focus.y));
  c.scale(z, z);
  if (g.feverActive) fiesta(c, g, stretch);
  else {
    stage(c, g, art, fx, profile, stretch);
    c.save();
    c.globalAlpha = Math.max(0, 1 - (z - 1) * 4);
    if (c.globalAlpha) launcher(c, g, art, stretch, fx.recoil);
    c.restore();
  }
  fx.paint(c, art, g, stretch);
  for (const [i, b] of g.balls.entries()) {
    c.save();
    c.globalAlpha = g.fade;
    const prism = g.power === 'triple' ? (i * 2) % 6 : -1;
    trail(c, [b, ...b.trail], b.r, profile.gift, prism, t);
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
        poly(c, [0, 0, 45 + j * 7, -4, 60 + j * 7, 0, 45 + j * 7, 4], '#fffab7');
      }
      c.restore();
    }
    place(c, b.x, b.y, stretch);
    if (g.power === 'giant') {
      glow(c, 84, '#ec9c42bf');
      glow(c, 56, '#fff365');
      for (let k = 0; k < 10; k++) {
        const a = (k * tau) / 10 + t * 5;
        const r = 43 + 6 * Math.sin(k * 3 + t * 16);
        star(c, Math.sin(a) * r, Math.cos(a) * r, 5 + (k % 3), k % 2 ? '#ff8b38' : '#fff370');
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
    medallion(c);
    c.restore();
  }
  c.restore();
  if (g.feverActive && g.feverTime < 0.3) {
    c.globalAlpha = 0.88 * (1 - g.feverTime / 0.3);
    c.fillStyle = '#ffe576';
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

function stage(c: Brush, g: Game, art: Gallery, fx: Effects, profile: Progress, stretch: number) {
  const { ink, light } = worlds[fx.world],
    t = g.time;
  if (g.info.world === 1) stream(c, g.motionTime);
  c.translate(fx.shake * 24 * Math.sin(t * 90), fx.shake * 15 * Math.sin(t * 80));
  bucket(c, g, art, profile.skin, stretch, fx.catch, fx.rim);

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
    c.save();
    shadow(c);
    c.drawImage(art.dino(g.level), -size / 2, -size / 2, size, size);
    c.restore();
    c.font = '900 ' + (finale ? 38 : 25) + 'px system-ui';
    const text = ['Z z', '¡Ji!', '♥ ♥', '★'][g.wake];
    c.fillStyle = g.wake === 2 ? '#ff83aa' : '#fffbd2';
    const x = finale ? -35 : 40,
      y = finale ? -129 : -17;
    c.lineWidth = 6;
    c.strokeStyle = ink;
    c.strokeText(text, x, y);
    c.fillText(text, x, y);
    c.restore();
  }
  for (const path of g.board.paths) {
    c.beginPath();
    for (const p of path) c.lineTo(p.x, p.y);
    c.strokeStyle = '#f1d29278';
    c.lineWidth = 2;
    c.setLineDash([5, 6]);
    c.stroke();
    c.setLineDash([]);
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
    if (
      p.orbit > 50 &&
      g.board.mission !== 'tickle' &&
      (lastRing?.cx !== p.cx || lastRing.cy !== p.cy || lastRing.orbit !== p.orbit)
    ) {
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
  for (const s of g.board.shields) shield(c, s);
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
    if (p.kind === 'baby') {
      c.save();
      shadow(c);
      c.drawImage(art.dino(p.skin!), -29, -30 + bob * 2, 58, 58);
      c.restore();
    }
    if (p.target) c.scale(1 + bob * 0.03, 1 - bob * 0.03);
    c.drawImage(stamp(p.kind, art, fx.world), -60, -60, 120, 120);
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
    c.rotate(0.28 * Math.sin(age * 24) * Math.exp(-age * 5));
    glow(c, 70 + 6 * Math.sin(t * 8 + p.id), blue ? '#a2f5ffdb' : '#ffba3ff0');
    glow(c, 44, '#fff5a9');
    c.drawImage(stamp(p.kind, art, fx.world), -60, -60, 120, 120);
    c.globalAlpha = 0.22 + flash * 0.78;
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
        if (entry.kind === 'sprite' || backgrounds.some((id) => id === entry.id))
          this.load.image(entry.id, entry.path);
    }
    create() {
      const art = new Gallery((id) => {
        if (!this.textures.exists(id)) throw new Error('Falta la textura ' + id);
        return this.textures.get(id).getSourceImage() as HTMLImageElement;
      });
      const sky = this.textures.createCanvas('landscape', 1, 1)!;
      const bg = this.add.image(0, 0, 'landscape').setOrigin(0);
      const resolution = 1.25;
      // Bleed past the paper frame so leaves can wrap around both bridge ends.
      const bleed = 40;
      const width = W + bleed * 2, height = H + bleed * 2;
      const texture = this.textures.createCanvas('board', width * resolution, Math.ceil(height * resolution))!;
      const board = this.add.image(0, 0, 'board');
      const ctx = texture.context;
      ctx.scale(resolution, resolution);
      ctx.translate(bleed, bleed);
      let dirty = true,
        stretch = 1,
        last = -Infinity,
        lastWorld = -1;
      const field = document.getElementById('field')!;
      const portrait = document.querySelector<HTMLCanvasElement>('#companion')!;
      portrait.width = portrait.height = 432;
      const pip = portrait.getContext('2d')!;
      pip.translate(216, 216);
      pip.scale(0.82, 0.82);
      pip.lineJoin = 'round';
      let box: DOMRect,
        ratio: number,
        lit = false;
      const resize = () => {
        const { width: w, height: h } = this.scale;
        ratio = Math.min(1, 1440 / Math.max(w, h));
        sky.setSize(Math.max(1, Math.round(w * ratio)), Math.max(1, Math.round(h * ratio)));
        bg.setDisplaySize(w, h);
        box = field.getBoundingClientRect();
        stretch = (box.height * W) / (box.width * H);
        board.setPosition(box.x + box.width / 2, box.y + box.height / 2)
          .setDisplaySize(box.width * width / W, box.height * height / H);
        last = -Infinity;
        dirty = true;
      };
      // A drag or a batch of deterministic debug actions can update the game
      // many times in one frame. Only rasterise the final state Phaser displays.
      this.events.on(Phaser.Scenes.Events.PRE_RENDER, () => {
        if (!dirty) return;
        dirty = false;
        const play = game.scene !== 'MENU';
        if (
          fx.clock - last >= 0.032 ||
          lastWorld !== fx.world ||
          board.visible !== play ||
          lit !== game.bulletTimeActive
        ) {
          scenery(sky.context, fx.world, art, fx.clock, fx.depth, fx.energy, fx.breeze);
          lit = game.bulletTimeActive;
          if (lit) spotlight(sky.context, game, box, ratio);
          last = fx.clock;
          lastWorld = fx.world;
        }
        board.setVisible(play);
        if (!play) return;
        pip.clearRect(-280, -280, 560, 560);
        mascot(pip, game, art);
        ctx.clearRect(-bleed, -bleed, width, height);
        drawBoard(ctx, game, art, fx, profile, stretch);
        if (!game.feverActive && game.scene !== 'LEVEL_CLEAR')
          foreground(ctx, fx.world, fx.clock, game.angle, game.cameraZoom, fx.energy);
      });
      this.scale.on('resize', resize);
      const observer = new ResizeObserver(resize);
      observer.observe(field);
      this.events.once('shutdown', () => {
        observer.disconnect();
        this.scale.off('resize', resize);
      });
      resize();
      ready(() => {
        dirty = true;
      }, art);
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
