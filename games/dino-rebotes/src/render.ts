import Phaser from 'phaser';
import { SeededRng } from '@arturo/game-core';
import { W, H, bucketWidth, catchY, launchY, rainbow, type Game, type Point } from './game';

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
function launcher(c: Brush, g: Game) {
  c.save();
  c.translate(W / 2, launchY);
  c.rotate(-g.angle);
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
    oval(c, p.x, p.y, 5, 5, i % 2 ? '#faffc4' : 'white', '#36ddffa0', 3);
  }
  c.save();
  c.translate(W / 2, launchY);
  c.scale(g.radius / 20, g.radius / 20);
  glow(c, 40, '#ffefffa0');
  egg(c, false);
  c.restore();
}
function trail(c: Brush, points: Point[], radius: number) {
  if (points.length < 2) return;
  for (const [i, color] of rainbow.entries()) {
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
function drawBoard(c: Brush, g: Game) {
  c.lineJoin = c.lineCap = 'round';
  if (g.scene === 'PLAYING' || g.victoryTime < 0.85) {
    const edge = shade(c, 0, H, '#85fff500', '#85fff55c', '#85fff524');
    for (const x of [0, W - 3]) {
      c.fillStyle = edge;
      c.fillRect(x, 0, 3, H);
    }
    bucket(c, g.bucketX);
    for (const p of g.pegs) {
      c.save();
      c.translate(p.x, p.y);
      if (p.kind === 'gold') {
        glow(c, 46 + 6 * Math.cos(g.time * 4 + p.x), '#ffb31796');
        egg(c, true);
      } else if (p.kind === 'bumper') {
        oval(c, 0, 0, 28, 28, shade(c, -28, 56, '#ffa5f2', '#f130b8', '#740aa7'), '#ffe3fd', 3);
        oval(c, 0, 0, 21, 21, '#ae26c7', '#fa84ff');
        star(c, 0, 0, 16, '#fff48d');
      } else gem(c, p.kind === 'green');
      c.restore();
    }
    launcher(c, g);
    for (const b of g.balls) {
      trail(c, [b, ...b.trail], b.r);
      c.save();
      c.translate(b.x, b.y);
      if (g.power === 'magnet' || b.boost > 0) {
        for (let i = 0; i < 6; i++) {
          const a = g.time * 6 + (i * tau) / 6;
          c.beginPath();
          c.arc(0, 0, b.r + 10 + 4 * Math.sin(g.time * 9), a, a + 0.9);
          c.lineWidth = 4;
          c.strokeStyle = rainbow[i];
          c.stroke();
        }
      }
      c.scale(b.r / 20, b.r / 20);
      c.rotate(-Math.atan2(b.vx, b.vy) * 0.38);
      glow(c, 40, '#fff6aca0');
      egg(c, false);
      c.restore();
    }
  }
  for (const e of g.effects) {
    if (e.label && g.victoryTime >= 0.85) continue;
    c.save();
    c.translate(e.x, e.y);
    c.globalAlpha = Math.min(e.life * 3, 1);
    if (e.label) {
      c.font = '900 30px system-ui';
      c.textAlign = 'center';
      c.lineWidth = 5;
      c.strokeStyle = '#461263';
      c.strokeText(e.label, 0, 0);
      c.fillStyle = e.color;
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

export function mountGame(game: Game, background: string | undefined, ready: (paint: () => void) => void) {
  const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
  const rng = new SeededRng(380);
  class Cave extends Phaser.Scene {
    preload() {
      if (background) this.load.image('cave', background);
    }
    create() {
      const bg = this.textures.exists('cave') ? this.add.image(0, 0, 'cave') : null;
      const veil = this.add.rectangle(0, 0, 1, 1, 0x101344, 0.15).setOrigin(0);
      const lights = Array.from({ length: 65 }, () => ({
        x: rng.next(),
        y: rng.next(),
        dot: this.add.circle(0, 0, rng.range(1, 2.5), rng.pick([0xffea88, 0x9bfffc, 0xffffff])),
      }));
      const resolution = 1.5;
      const texture = this.textures.createCanvas('board', W * resolution, H * resolution)!;
      const board = this.add.image(0, 0, 'board');
      const ctx = texture.context;
      ctx.scale(resolution, resolution);
      const resize = () => {
        const { width: w, height: h } = this.scale;
        if (bg) bg.setPosition(w / 2, h / 2).setScale(Math.max(w / bg.width, h / bg.height));
        veil.setSize(w, h);
        lights.forEach(({ x, y, dot }) => dot.setPosition(x * w, y * h));
        const field = document.getElementById('field')!.getBoundingClientRect();
        board
          .setPosition(field.x + field.width / 2, field.y + field.height / 2)
          .setDisplaySize(field.width, field.height);
      };
      this.scale.on('resize', resize);
      new ResizeObserver(resize).observe(document.getElementById('field')!);
      resize();
      ready(() => {
        const inGame = game.scene !== 'MENU';
        veil.setFillStyle(game.level === 3 && inGame ? 0x30004a : 0x091039, inGame ? 0.44 : 0.15);
        board.setVisible(inGame);
        lights.forEach(({ dot }, i) => dot.setAlpha(0.46 + 0.36 * Math.sin(game.time * 2 + i)));
        if (!inGame) return;
        ctx.clearRect(0, 0, W, H);
        drawBoard(ctx, game);
      });
    }
  }
  new Phaser.Game({
    type: Phaser.CANVAS,
    canvas,
    scene: Cave,
    transparent: true,
    banner: false,
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false },
    scale: { mode: Phaser.Scale.RESIZE, parent: 'stage', width: '100%', height: '100%' },
  });
}
