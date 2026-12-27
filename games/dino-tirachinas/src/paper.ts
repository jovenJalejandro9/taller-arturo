import { SeededRng } from '@arturo/game-core';
import type { AssetId } from './assets.generated';
import type { Hero } from './castles';
import type { Piece } from './game';

export type Brush = CanvasRenderingContext2D;
export type Art = (id: AssetId) => HTMLImageElement;
type Ink = string | CanvasGradient | CanvasPattern;
export const tau = Math.PI * 2;

export function sheet(w: number, h: number, paint: (c: Brush) => void) {
  const page = document.createElement('canvas');
  page.width = w;
  page.height = h;
  const c = page.getContext('2d')!;
  c.lineJoin = c.lineCap = 'round';
  paint(c);
  return page;
}

export const grain = sheet(160, 160, c => {
  const rng = new SeededRng(9012);
  const texture = c.createImageData(160, 160);
  for (let i = 0; i < texture.data.length; i += 4) {
    const value = rng.next() < .5 ? 255 : 0;
    texture.data.fill(value, i, i + 3);
    texture.data[i + 3] = rng.int(0, 29);
  }
  c.putImageData(texture, 0, 0);
});

export function gradient(c: Brush, top: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}

export function paint(c: Brush, fill: Ink, line?: Ink, width = 1) {
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke();
  }
}

export function path(c: Brush, d: string, fill: Ink, line?: Ink, width = 1) {
  const shape = new Path2D(d);
  c.fillStyle = fill;
  c.fill(shape);
  if (line) {
    c.strokeStyle = line;
    c.lineWidth = width;
    c.stroke(shape);
  }
}

export function rect(c: Brush, x: number, y: number, w: number, h: number, r: number, fill: Ink, line?: Ink, width = 1) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  paint(c, fill, line, width);
}

export function oval(c: Brush, x: number, y: number, rx: number, ry: number, fill: Ink, line?: Ink, width = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  paint(c, fill, line, width);
}

export function stroke(c: Brush, x: number, y: number, endX: number, endY: number, ink: Ink, width: number) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(endX, endY);
  c.stroke();
}

export function shadow(c: Brush, blur = 9, offset = 6, color = '#190d09a6') {
  c.shadowBlur = blur;
  c.shadowOffsetY = offset;
  c.shadowColor = color;
}

export function light(c: Brush, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  oval(c, x, y, r, r, g);
}

export function star(c: Brush, x: number, y: number, r: number, points = 5, ink?: Ink) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = i * Math.PI / points, d = i % 2 ? r * (points === 4 ? .33 : .56) : r;
    c.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  c.closePath();
  paint(c, ink ?? gradient(c, y - r, y + r, '#fffdd9', '#ffdb4f', '#ed8122'), ink ? undefined : '#fff3a2', r * .09);
}

function rivet(c: Brush, x: number, y: number, r: number) {
  oval(c, x, y + 1, r + 1, r + 1, '#5d321d');
  oval(c, x, y, r, r, gradient(c, y - r, y + r, '#fffcd2', '#f7be55', '#a85a1d'));
  oval(c, x - r * .22, y - r * .4, r * .42, r * .22, '#fff9c9');
}

const sprite = { rex: 'spr_paper_host0', raptor: 'spr_paper_host2', estego: 'spr_paper_host4' } as const;

export function dino(c: Brush, art: Art, hero: Hero, x: number, y: number, size: number, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const scale = size / 512;
  c.scale(hero === 'rex' ? scale : -scale, scale);
  shadow(c, size * .032, size * .031);
  const img = art(sprite[hero]);
  c.drawImage(img, -img.width / 2, -img.height / 2);
  if (hero === 'rex') {
    // Folded tails, headband and a star stud on the green stitched Rex.
    shadow(c, size * .009, size * .01);
    c.translate(-256, -266);
    path(c, 'M199 78 Q142 75 91 39 L101 78 73 91 Q134 116 199 92Z', '#d7372d', '#972925', 3);
    path(c, 'M200 86 Q149 102 121 152 L144 146 159 168 202 97Z', '#b82929', '#892224', 3);
    path(c, 'M184 80 Q265 7 367 54 L410 86 Q286 44 189 115Z',
      gradient(c, 35, 115, '#ff7260', '#e3362e', '#97232b'), '#aa3126', 3);
    c.setLineDash([6, 6]);
    path(c, 'M190 84 Q275 18 372 65', 'transparent', '#ffd39a', 2);
    c.setLineDash([]);
    oval(c, 195, 91, 22, 21, '#d02e2a', '#99202a', 3);
    star(c, 195, 91, 16);
  }
  c.restore();
}

// Front and back prongs are drawn in two passes around the loaded hero.
export function fork(c: Brush, front: boolean, dx: number, dy: number, loaded: boolean) {
  c.save();
  const sign = front ? -1 : 1;
  const end = sign * 54;
  const band = () => {
    const targetX = loaded ? dx - (dx < -45 ? 2 : 26) : 0;
    stroke(c, end, -5, targetX, dy + 17, '#581e22', 15);
    stroke(c, end, -7, targetX, dy + 15, front ? '#da442a' : '#98302a', 10);
    stroke(c, end, -10, targetX, dy + 12, '#ff9561', 2);
    if (loaded && front) {
      rect(c, targetX - 11, dy + 2, 23, 28, 8, '#803c22', '#582819', 2);
      rivet(c, targetX, dy + 16, 5);
    }
  };
  if (front) band();
  c.scale(sign, 1);
  const outline = 'M-19 187 L-19 93 Q-19 76 1 57 L21 36 30 -18 Q30 -28 43 -28 L67 -25 Q83 -23 77 -5 L63 50 Q60 63 47 76 L20 100 19 187Z';
  shadow(c, 8, 7);
  path(c, outline, '#6d341e', '#492618', 6);
  c.shadowColor = 'transparent';
  for (let i = 0; i < 3; i++) {
    c.translate(-1, -2);
    path(c, outline, i < 2 ? '#91532a' : gradient(c, -25, 185, '#ffcd80', '#c17a3e', '#854119'), '#f4bc75', 2);
  }
  path(c, outline, c.createPattern(grain, 'repeat')!);
  path(c, 'M12 82L42 52 64 -19 53 53Z', '#7e401f66');
  c.setLineDash([4, 5]);
  path(c, 'M9 180L10 93 47 50 66 -10', 'transparent', '#ffdf9a', 2);
  c.setLineDash([]);
  if (front) {
    for (let i = 0; i < 5; i++) rect(c, -20, 118 + 10 * i, 45, 10, 4, '#a74528', '#69271a', 2);
    rivet(c, 2, 91, 11);
    star(c, 2, 90, 8, 5, '#fff1aa');
  }
  c.translate(56, -1);
  c.rotate(.23);
  rect(c, -25, -18, 50, 37, 5, '#8a3120', '#72251c', 3);
  for (let i = 0; i < 3; i++)
    rect(c, -26, -17 + 12 * i, 52, 10, 4, gradient(c, -17 + 12 * i, -7 + 12 * i, '#ff8552', '#be2c26'));
  rivet(c, 0, 0, 7);
  c.restore();
  if (!front) band();
}

export function slime(c: Brush, t: number, alt: boolean) {
  c.save();
  const green = alt ? '#32c9a0' : '#b0dd50';
  const dark = alt ? '#117e74' : '#5c922d';
  const pale = alt ? '#a8fff0' : '#efffa0';
  c.scale(1, .98 + .03 * Math.cos(t * 3));
  shadow(c, 5, 4);
  path(c, 'M-31 13L-44 4 -39 20 -24 25 25 25 40 16 42 4 28 11Z', dark, pale, 1);
  path(c, 'M-32 19L-30 -9 -19 -23 0 -29 20 -23 31 -8 33 18 18 27 -18 27Z',
    gradient(c, -29, 26, pale, green, dark), '#f3ffb8', 2);
  c.shadowColor = 'transparent';
  path(c, 'M-32 18 L-19 6 -19 -22 -29 -9Z M32 18L19 6 19 -22 30 -9Z', dark + '88');
  path(c, 'M-26 20L0 10 26 20 16 26 -18 26Z', pale);
  path(c, 'M-19 -21L-24 -43 -9 -34 0 -49 9 -34 24 -43 19 -21Z',
    gradient(c, -47, -17, '#ffffcb', '#ffce30', '#cd6e1d'), '#ffe993', 2);
  rect(c, -20, -25, 40, 6, 2, '#ffdd6b', '#a8652a');
  oval(c, 0, -30, 4, 5, '#ff5652', '#fff1ae', 1);
  for (const x of [-13, 13]) {
    oval(c, x * 1.53, 6, 5, 3.5, '#ff9778');
    if (Math.cos(t * 1.8) > .3) {
      oval(c, x, -4, 5.3, 7.4, '#332533', '#fffbd8', 2);
      oval(c, x + 1, -6.5, 2.2, 2.2, '#fff');
    } else {
      c.beginPath();
      c.arc(x, -5, 5, 0, Math.PI);
      c.strokeStyle = '#402830';
      c.lineWidth = 3;
      c.stroke();
    }
  }
  path(c, 'M-7 4 Q0 7 7 4 Q0 19 -7 4Z', '#582943', '#452128', 1.5);
  oval(c, 0, 9.5, 3, 1.6, '#ff8b80');
  c.restore();
}

const tiles = new Map<string, HTMLCanvasElement>();
export function block(c: Brush, piece: Piece) {
  const { w, h, kind, life } = piece;
  const cracked = kind === 'wood' && life < 9;
  const key = [w, h, kind, cracked].join('.');
  let tile = tiles.get(key);
  if (!tile) {
    tile = sheet(w + 36, h + 36, b => {
      b.translate(18, 18);
      shadow(b, 7, 5);
      if (kind === 'ice') {
        shadow(b, 14, 0, '#68faffbb');
        rect(b, 1, 1, w - 2, h - 2, 4, gradient(b, 0, h, '#ddffff', '#4ab3d2c9', '#a8fffed9'), '#cfffff', 2);
        b.shadowColor = 'transparent';
        path(b, `M0 0 L${w} 0 ${w * .3} ${h * .65}Z M${w} ${h} L0 ${h} ${w * .7} ${h * .35}Z`, '#ffffff60');
        rect(b, 5, 5, w - 10, h - 10, 2, '#57ccea42', '#f4ffffbf');
        star(b, w - 8, 8, 7, 4, 'white');
        star(b, 9, h - 10, 4, 4, 'white');
      } else if (kind === 'stone') {
        rect(b, 1, 1, w - 2, h - 2, 4, '#494960', '#292639', 2);
        path(b, `M1 1L${w - 1} 1 ${w - 8} 7 7 ${h - 7} 1 ${h - 1}Z`, '#d9d4db');
        rect(b, 6, 5, w - 12, h - 11, 3, gradient(b, 0, h, '#bdbaca', '#767b98'));
        path(b, `M6 5L${w - 6} 5 6 ${h - 6}Z`, '#bab8ce89');
        stroke(b, 7, 6, w - 7, h - 7, '#84788f', 1);
      } else if (kind === 'tnt') {
        rect(b, 1, 1, 62, 62, 5, '#ed4536', '#852427', 2);
        rect(b, 4, 4, 56, 56, 2, '#a93220', '#ffe585', 5);
        for (const d of [9, 55]) {
          stroke(b, d, 9, 64 - d, 55, '#f4aa31', 7);
          rivet(b, 9, d, 3);
          rivet(b, 55, d, 3);
        }
        rect(b, 0, 17, 64, 30, 4, gradient(b, 17, 47, '#fff3a8', '#ffbe3e'), '#84301c');
        b.fillStyle = '#ae2823';
        b.font = '900 23px "Arial Black", sans-serif';
        b.textAlign = 'center';
        b.fillText('TNT', 32, 41);
      } else {
        rect(b, 1, 1, w - 2, h - 2, 4, '#824321', '#522516', 2);
        b.shadowColor = 'transparent';
        for (let i = 4; i < w - 4; i += 5) oval(b, i, h - 4, 2, 2.5, '#502918', '#dfa55b', .9);
        rect(b, 1, 1, w - 3, h - 8, 3, gradient(b, 0, h, '#ffe0a2', '#dfa261', '#b46532'), '#fde1a4', 1.5);
        b.setLineDash([3, 4]);
        rect(b, 5, 5, w - 11, h - 16, 2, 'transparent', '#9850299e', 1);
        b.setLineDash([]);
        for (const s of [-1, 1]) rivet(b, w / 2 + (w > h ? s * (w / 2 - 12) : 0),
          h / 2 - 3 + (h > w ? s * (h / 2 - 16) : 0), 4);
        if (cracked) {
          b.translate(w / 2, h / 2);
          if (h > w) b.rotate(Math.PI / 2);
          path(b, 'M-7 -16 L7 -6 -2 0 11 13 -9 3 -2 -5Z', '#53241b', '#ffcc84');
          b.setTransform(1, 0, 0, 1, 18, 18);
        }
      }
      b.shadowColor = 'transparent';
      rect(b, 1, 1, w - 2, h - 2, 4, b.createPattern(grain, 'repeat')!);
    });
    tiles.set(key, tile);
  }
  c.drawImage(tile, -tile.width / 2, -tile.height / 2);
}
