import { SeededRng } from '@arturo/game-core';
import { floor } from './castles';
import { gradient, grain, light, oval, path, rect, shadow, sheet, star, stroke, type Art, type Brush } from './paper';

const palettes = [
  ['#317260', '#689346', '#aac64f', '#385c31', '#b57c40'],
  ['#1b4754', '#316e78', '#67d8db', '#285168', '#7b5641'],
  ['#673955', '#aa4b48', '#ed9654', '#523648', '#6c4745'],
];

function fern(c: Brush, x: number, y: number, rotation: number, scale: number, fill: string) {
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(scale, scale);
  shadow(c, 6, 5);
  c.beginPath();
  c.moveTo(0, 0);
  for (let i = 0; i < 7; i++) {
    const d = 14 + Math.sin(i / 6 * 3.14) * 16;
    c.lineTo(-d, -i * 18 - 31);
    c.quadraticCurveTo(-d * .55, -i * 18 - 31, -3, -i * 18 - 19);
  }
  c.lineTo(1, -162);
  for (let i = 6; i >= 0; i--) {
    const d = 14 + Math.sin(i / 6 * 3.14) * 16;
    c.lineTo(4, -i * 18 - 19);
    c.quadraticCurveTo(d * .55, -i * 18 - 31, d, -i * 18 - 31);
    c.lineTo(2, -i * 18);
  }
  c.fillStyle = fill;
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = c.createPattern(grain, 'repeat')!;
  c.fill();
  stroke(c, 0, 0, 0, -149, '#fff3a33f', 2);
  c.restore();
}

function tree(c: Brush, x: number, y: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  shadow(c);
  path(c, 'M-12 0Q15 -66 0 -162L11 -162Q30 -80 18 0Z', '#784a32', '#b87940', 3);
  for (const angle of [-1.6, 1.65, -.95, .95, -.25, .48]) {
    c.save();
    c.translate(5, -151);
    c.rotate(angle);
    const leaf = 'M0 0Q-48 -72 0 -108Q38 -56 0 0Z';
    path(c, leaf, angle < 0 ? '#3d8859' : '#71a658');
    c.shadowColor = 'transparent';
    path(c, 'M0 0Q-48 -72 0 -108Z', '#b9d97366');
    path(c, leaf, c.createPattern(grain, 'repeat')!);
    c.restore();
  }
  c.restore();
}

function volcano(c: Brush, x: number, y: number, scale: number) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  light(c, 0, -150, 140, '#ff782394');
  shadow(c, 14);
  path(c, 'M-166 0L-74 -89 -28 -145 29 -147 82 -60 160 0Z', '#693f56');
  path(c, 'M-166 0L-28 -145 -77 0Z M-28 -145L20 -148 63 0Z', '#9d5354');
  path(c, 'M-31 -145L27 -148 55 -104 26 -125 5 -86 -5 -126 -65 -100Z',
    gradient(c, -150, -90, '#fff7ab', '#ff912b', '#fc4830'));
  for (let i = 0; i < 3; i++) oval(c, i * 18, -171 - i * 26, 10 + i * 6, 9 + i * 4, '#dfafa485');
  c.restore();
}

function landscape(world: number, art: Art) {
  const [back, middle] = palettes[world];
  return sheet(2200, 510, c => {
    c.translate(200, 454);
    shadow(c, 14, 8);
    for (let i = 0; i < 2; i++) {
      if (i === 1) {
        for (const [x, scale] of [[85, 1], [526, .65], [620, .4], [1240, .9], [1540, .65]]) {

          if (world === 1) {
            for (const sign of [-1, 0, 1]) {
              c.save();
              c.translate(x, -25);
              c.rotate(sign * .44);
              const h = (sign ? 160 : 245) * scale;
              light(c, 0, -h * .52, h * .7, '#4ddcf365');
              c.drawImage(art('spr_paper_crystal'), -h / 2, -h, h, h);
              c.restore();
            }
          }
          if (world === 2 && x !== 620) volcano(c, x, -47, scale * 1.3);
        }
      }
      c.beginPath();
      c.moveTo(-200, 50);
      for (let x = -200; x <= 2010; x += 28)
        c.lineTo(x, -110 + i * 53 + Math.sin(x / 86 + i * 4) * 26 + Math.cos(x / 141) * 27);
      c.lineTo(2010, 50);
      c.closePath();
      c.fillStyle = i ? middle : back;
      c.fill();
      c.strokeStyle = '#ffefae46';
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = c.createPattern(grain, 'repeat')!;
      c.fill();
    }
  });
}

function platform(world: number) {
  return sheet(2200, 392, c => {
    const [, middle, top, dark, card] = palettes[world];
    shadow(c, 15, 11);
    rect(c, 0, 22, 2200, 380, 0, gradient(c, 20, 230, card, '#492f28', '#241e23'));
    c.shadowColor = 'transparent';
    for (let i = 0; i < 2200; i += 22) {
      oval(c, i, 73, 10, 12, '#43261b', '#ce925b', 3);
      stroke(c, i + 10, 93, i + 10, 352, '#1b110d22', 2);
    }
    rect(c, 0, 80, 2200, 9, 0, card, '#edb173', 2);
    rect(c, 0, 50, 2200, 12, 0, card, '#f4c888', 2);
    rect(c, 0, 26, 2200, 25, 0, dark);
    const rng = new SeededRng(346);
    c.beginPath();
    c.moveTo(0, 15);
    c.lineTo(2200, 15);
    for (let i = 2200; i >= 0; i -= 34) c.lineTo(i, rng.int(36, 49));
    c.closePath();
    c.fillStyle = middle;
    c.fill();
    c.strokeStyle = '#ffdc85aa';
    c.lineWidth = 2;
    c.stroke();
    rect(c, 0, 11, 2200, 12, 4, top, '#ffedad', 2);
    c.setLineDash([6, 6]);
    stroke(c, 0, 32, 2200, 32, '#ffefafa6', 2);
    rect(c, 0, 10, 2200, 374, 0, c.createPattern(grain, 'repeat')!);
  });
}

function foliage(world: number) {
  const colors = [['#3a8557', '#92b54d', '#185d52'], ['#579388', '#a8ad5a', '#225658'], ['#b95649', '#f89755', '#482b48']][world];
  return sheet(700, 330, c => {
    c.translate(112, 0);
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 8; i++) {
        const x = 28 + i * 61;
        fern(c, x, 203 + row * 74 + 18 * Math.sin(i * 3.4), (i % 3 - 1) * .54 + .3,
          (1 - i * .093) * 1.23, colors[(i + 2 * row) % 3]);
      }
    }
    c.globalCompositeOperation = 'source-atop';
    rect(c, -112, 0, 700, 330, 0, '#0f142855');
  });
}

const cloud = sheet(202, 106, c => {
  shadow(c);
  const outline = 'M38 83C-15 80 10 20 52 38C60 -7 127 -3 130 34C180 21 203 76 156 82Z';
  path(c, outline, gradient(c, 0, 85, '#fffef3', '#f2ead8', '#cdc6b4'));
  c.shadowColor = 'transparent';
  path(c, outline, c.createPattern(grain, 'repeat')!);
  c.setLineDash([4, 4]);
  path(c, 'M33 76C1 65 21 28 57 47C62 3 121 3 124 44C174 30 190 73 153 76Z', 'transparent', '#b49768', 1.4);
});

export class Theatre {
  private world = -1;
  private hills!: HTMLCanvasElement;
  private base!: HTMLCanvasElement;
  private leaves!: HTMLCanvasElement;
  private palm = sheet(270, 290, c => tree(c, 135, 276, 1));
  constructor(private art: Art) {}

  sky(c: Brush, world: number, bg: Parameters<Art>[0], w: number, h: number, camera: number, t: number, menu: boolean, reaction: number) {
    if (world !== this.world) {
      this.world = world;
      this.hills = landscape(world, this.art);
      this.base = platform(world);
      this.leaves = foliage(world);
    }
    const width = w + 62;
    const image = this.art(bg);
    const left = (1280 - w) / 2 - 4 - camera * .15, top = (720 - h) * .6;
    if (h <= 980) c.drawImage(image, left, top, width, h);
    else {
      // Preserve the hanging decorations and the feet of the frame on portrait tablets.
      const slice = Math.round(image.height * .28), margin = slice * width / image.width;
      c.drawImage(image, 0, 0, image.width, slice, left, top, width, margin + 1);
      c.drawImage(image, 0, slice, image.width, image.height - slice * 2, left, top + margin, width, h - margin * 2);
      c.drawImage(image, 0, image.height - slice, image.width, slice, left, top + h - margin - 1, width, margin + 1);
    }
    if (!menu) {
      c.fillStyle = ['#ffefcc31', '#b2ebff28', '#ffd6bd28'][world];
      c.fillRect(left, top, width, h);
    }
    c.save();
    c.translate(-camera * .48, 0);
    c.drawImage(this.hills, -200, floor - 454);
    if (world === 0) {
      for (const [x, scale] of [[85, 1], [526, .65], [620, .4], [1240, .9], [1540, .65]]) {
        c.save();
        c.translate(x, floor - 35);
        c.scale(scale, scale);
        c.rotate(reaction ** 3 * .15 * Math.sin(t * 41 + x));
        c.drawImage(this.palm, -135, -276);
        c.restore();
      }
    }
    if (reaction > 0) {
      for (let i = 0; i < 7; i++) {
        const u = 1 - reaction;
        c.save();
        c.translate(958 + (i - 3) * (51 + u * 135), 402 - u * (360 + i * 36) - Math.sin(i * 5) * 55);
        c.scale(i < 3 ? -1 : 1, 1);
        c.globalAlpha = Math.min(1, reaction * 5);
        const flap = Math.sin(t * 20 + i * 2);
        path(c, `M0 0L-14 ${-10 - flap * 12}L9 -4Z`, '#efb361');
        path(c, 'M-20 1L11 -6 22 -6 4 5Z', '#fff4ce', '#a16b4b', 1);
        path(c, `M4 3L-9 ${-3 - flap * 20}L-13 1Z`, '#fffef2');
        c.restore();
      }
    }
    if (!menu) {
      for (const [x, y, scale] of [[367, 140, .86], [778, 112, .63], [1255, 194, .68]]) {
        c.save();
        c.translate(x + Math.sin(t * .5 + x) * 9, y);
        c.scale(scale, scale);
        stroke(c, 0, -3200, 0, 0, '#ffdb78', 1.6);
        c.drawImage(cloud, -97, -48);
        c.restore();
      }
    }
    c.restore();
    for (let i = 0; i < 42; i++) {
      const x = (i * 371 % 1450) - 25 - camera * .22;
      const y = 110 + i * 103 % 485 + Math.cos(t + i) * 9;
      c.globalAlpha = .52 + .38 * Math.sin(i * 7 + t * 1.5);
      light(c, x, y, 14, '#ffc138ac');
      star(c, x, y, i % 4 ? 2 : 5, 4, '#fff5a8');
    }
    c.globalAlpha = 1;
  }

  ground(c: Brush, y = floor) {
    c.drawImage(this.base, -200, y - 18);
    // Continue the folded edge below the playfield in tall viewports.
    c.fillStyle = '#241e23';
    c.fillRect(-200, y + 352, 2200, 1600);
    c.fillStyle = c.createPattern(grain, 'repeat')!;
    c.fillRect(-200, y + 352, 2200, 1600);
  }

  front(c: Brush, w: number, h: number, camera: number) {
    const y = 720 + (h - 720) * .4;
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(640 - sign * w / 2 - camera * 1.3, y);
      c.scale(sign, 1);
      c.drawImage(this.leaves, sign === 1 ? -307 : -227, -147);
      if (sign === -1) c.drawImage(this.leaves, -757, -147);
      c.restore();
    }
  }
}
