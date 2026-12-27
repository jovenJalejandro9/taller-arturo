import { type Art, type Pen, gold, gradient, light, line, oval, polygon, rect, shadow, star, tau } from './paper';
import { type Frame, offset } from './track';
import { drivers, type Kart, rainbow, type Race } from './race';
import { Table } from './table';

function smoke(g: Pen, x: number, y: number, r: number) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.beginPath();
  g.moveTo(-.95, .36);
  g.bezierCurveTo(-1.5, -1.23, .73, -1.39, .84, -.23);
  g.bezierCurveTo(1.13, 1.3, -.88, 1.22, -.67, -.05);
  g.bezierCurveTo(-.54, -.74, .35, -.65, .21, .01);
  g.strokeStyle = '#fff9e6';
  g.lineWidth = .39;
  g.stroke();
  g.restore();
}

function trail(g: Pen, k: Kart, ticks: number) {
  const path = k.trail;
  for (let i = 1; i < path.length; i++) {
    const cur = path[i], prev = path[i - 1], age = path.length - 1 - i;
    if (cur.slide) {
      for (const lane of [-23, 23]) {
        const a = offset(prev, lane), b = offset(cur, lane);
        line(g, [a.x, a.y, b.x, b.y], '#482c2045', 7);
      }
    }
    if (cur.boosted && age < 16) {
      g.globalAlpha = .9 - age * .053;
      rainbow.forEach((c, j) => {
        const a = offset(prev, (j - 2.5) * 9), b = offset(cur, (j - 2.5) * 9, 1);
        line(g, [a.x, a.y, b.x, b.y], c, 10);
      });
      if (age % 3 === 0) star(g, cur.x, cur.y + Math.sin(age * 5) * 31, 10, '#fff6b8', 4, .3);
      g.globalAlpha = 1;
    } else if (age < 12 && (Math.floor(ticks / 2) - age) % 3 === 0) {
      g.globalAlpha = .81 - age * .063;
      smoke(g, cur.x, cur.y - 10 - age * 2, 5 + age * 1.35);
      g.globalAlpha = 1;
    }
  }
}

function kart(g: Pen, k: Kart, art: Art, isPlayer: boolean, t: number) {
  const { colour, dark } = drivers[k.driver];
  const z = k.zHeight;
  const scale = (isPlayer ? 1.06 : .93) * (1 + z * .18);
  const c = Math.cos(k.heading), s = Math.sin(k.heading);
  g.save();
  g.translate(k.x, k.y);
  g.translate(0, -8 - z * 53);
  g.scale(scale, scale);
  if (k.shield || k.star) {
    light(g, 0, -12, 91, k.shield ? '#ffec8cb0' : '#faffc894');
    oval(g, 0, -12, 68, 76, '#fff48919', gold(g, -76, 76), 4);
    for (let i = 0; i < 7; i++) {
      const a = i * tau / 7 + t * 3;
      star(g, 68 * Math.sin(a), 76 * Math.cos(a) - 12, 10, k.star ? rainbow[i % 6] : '#fffbb0');
    }
  }
  g.save();
  g.rotate(k.heading);
  if (k.driftCharge) {
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const phase = (j / 7 + t * 2.85) % 1;
        const col = k.driftCharge === 1 ? '#75ffff' : k.driftCharge === 2 ? '#ffdf40' : rainbow[j % 6];
        const x = -29 - 54 * phase, y = sign * (26 + phase * 30 + Math.sin(j * 12) * 9);
        light(g, x, y, 18, col + 'cd');
        star(g, x, y, 12 - phase * 7, col, 4, .28);
        star(g, x, y, 6 - phase * 3, '#ffffea', 4, .34);
      }
    }
  }
  // Exhaust, axles and tread are attached to the floor, below the tilting shell.
  rect(g, -49, -7, 24, 14, 4, '#352623', '#a57855', 3);
  for (const x of [-27, 26]) {
    for (const sign of [-1, 1]) {
      g.save();
      g.translate(x, sign * 27);
      if (x > 0) g.rotate(k.steer * .64);
      rect(g, -14, -9, 28, 19, 6, gradient(g, -9, 10, '#543e36', '#291e23', '#161521'), '#201a20', 2);
      for (let j = 0; j < 3; j++) {
        const tx = -11 + (j * 7 + k.distance * .26) % 21;
        line(g, [tx, -6, tx + 2, 6], '#786055', 2.4);
      }
      rect(g, -8, sign * 8 - 2, 16, 5, 2, '#241822', '#f3c477', 1.5);
      g.restore();
    }
  }
  const pts = [-39, -23, -17, -30, 20, -28, 43, -17, 48, 0, 43, 17, 20, 28, -17, 30, -39, 23];
  polygon(g, pts, dark, '#44251d', 4);
  g.translate(-s * k.steer * 4, -c * k.steer * 5);
  polygon(g, pts, gradient(g, -29, 29, colour, colour, dark), '#ffe3a2', 2);
  polygon(g, [-37, -21, -17, -28, 27, -25, 43, -15, 21, -13, -13, -18], '#ffffbf83');
  polygon(g, [-36, 22, -18, 28, 25, 26, 41, 16, 17, 19, -18, 16], dark);
  oval(g, -5, 0, 26, 21, '#4e2a24', '#d59a53', 3);
  polygon(g, [13, -19, 39, -14, 49, 0, 39, 14, 13, 19, 21, 0], colour, '#fff1c8', 2);
  polygon(g, [13, -19, 39, -14, 49, 0, 21, 0], '#fff4bf54');
  star(g, 33, 0, 11, gold(g, -10, 10));
  for (const sign of [-1, 1]) oval(g, 42, sign * 14, 4, 6, '#fff8c4', '#d19944', 1);
  line(g, [-35, -26, -35, 26], dark, 9);
  line(g, [-37, -25, -37, 25], '#ffda78', 3);
  g.restore();

  // Upright paper standee. Its pivot stays inside the seat in every direction.
  g.scale(1, 1.25);
  const tailX = -34 * c, tailY = -26 * s;
  const wave = Math.sin(t * 12 + k.driver) * 4;
  const sign = c > 0 ? -1 : 1;
  line(g, [tailX, tailY, tailX + sign * 7, tailY - 55], '#774224', 3);
  polygon(g, [tailX + sign * 7, tailY - 54, tailX + sign * 34, tailY - 47 + wave, tailX + sign * 5, tailY - 34], isPlayer ? '#ef5037' : colour, '#fff3c9', 1.5);
  oval(g, tailX + sign * 7, tailY - 56, 3, 3, '#ffd978');
  g.save();
  g.translate(-c * 5, -s * 4);
  g.rotate(-k.steer * .16);
  g.scale((k.driver < 2) === (c > 0) ? 1 : -1, 1);
  const pilot = art[`spr_paper_host${k.driver}` as keyof Art];
  const w = k.driver === 3 ? 71 : 90;
  const h = k.driver === 3 ? 77 : 91;
  g.beginPath();
  g.roundRect(-42, -79, 84, 86, 17);
  g.clip();
  shadow(g, 4, 2, 4, '#261412c9');
  g.imageSmoothingQuality = 'high';
  g.drawImage(pilot, -w * (k.driver < 2 ? .59 : .38), -62, w, h);
  g.restore();
  if (isPlayer) {
    const y = -92 + Math.sin(t * 5) * 3;
    shadow(g, 4, 1, 4, '#321914aa');
    polygon(g, [-22, y - 12, 22, y - 12, 22, y + 10, 7, y + 10, 0, y + 19, -7, y + 10, -22, y + 10], '#d9402a', '#fff6d0', 2);
    shadow(g);
    g.font = '900 16px "Arial Rounded MT Bold", sans-serif';
    g.textAlign = 'center';
    g.fillStyle = '#fff7da';
    g.fillText('TÚ', 0, y + 5);
  }
  g.restore();
}

function box(g: Pen, p: Frame, time: number) {
  g.save();
  g.translate(p.x, p.y);
  oval(g, 2, 6, 28, 13, '#5b332763');
  g.translate(0, -22 + Math.sin(time * 4) * 6);
  g.scale(1, 1.22);
  light(g, 0, 0, 57, '#fff7a4be');
  const spin = Math.sin(time * 2.6);
  g.transform(.9 + .12 * Math.cos(time * 2.6), -.16 * spin, 0, 1, 0, 0);
  shadow(g, 7, 3, 5, '#723129ad');
  polygon(g, [-23, -21, -13, -30, 28, -30, 31, 15, 22, 25, -23, 22], '#ad4d23', '#fff4ad', 2);
  shadow(g);
  polygon(g, [-22, -21, -13, -30, 28, -30, 21, -21], '#fff5b4');
  polygon(g, [22, -21, 28, -30, 31, 15, 22, 24], '#cd6827');
  rect(g, -23, -22, 45, 46, 3, gradient(g, -22, 22, '#ffb441', '#ee5a32'), '#fff5be', 2);
  polygon(g, [-22, -21, 22, -21, -22, 22], '#fff09d49');
  polygon(g, [21, -21, 21, 23, 0, 0], '#ae302429');
  g.font = '1000 39px "Arial Rounded MT Bold", sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#8c3f1f';
  g.fillText('?', 1, 16);
  g.fillStyle = '#fffee4';
  g.fillText('?', 0, 14);
  star(g, -26, -23, 8, '#ffffbf', 4, .24);
  g.restore();
}

function gate(g: Pen, race: Race) {
  const f = race.course.at(0);
  const top = offset(f, -205), bottom = offset(f, 205);
  const dx = -race.camera.x * .08;
  for (const p of [top, bottom]) {
    oval(g, p.x, p.y, 31, 13, '#30100977');
    line(g, [p.x, p.y, p.x + dx, p.y - 91], '#6b392a', 14);
    line(g, [p.x - 3, p.y, p.x + dx - 3, p.y - 91], '#e9b568', 6);
    oval(g, p.x + dx, p.y - 91, 11, 11, gold(g, p.y - 105, p.y - 77));
  }
  g.save();
  g.translate(dx, -72);
  g.rotate(f.angle);
  shadow(g, 7, 3, 9, '#230d0d80');
  rect(g, -12, -208, 24, 416, 3, '#ffde87', '#7d4930', 2);
  shadow(g);
  for (let i = 0; i < 41; i++) for (let j = 0; j < 2; j++) {
    rect(g, -10 + 10 * j, -205 + i * 10, 10, 10, 0, (i + j) % 2 ? '#4b3830' : '#fff0d4');
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = sign * (177 - i * 32);
      polygon(g, [-10, y - 13, -40, y, -10, y + 13], ['#ec5d38', '#ffd05a', '#2e9f96'][i % 3]);
    }
  }
  g.restore();
}

export class RaceView {
  private readonly table: Table;
  constructor(private race: Race, private art: Art) {
    this.table = new Table(race.course, art);
  }

  dispose() { this.table.dispose(); }

  draw(g: Pen) {
    const r = this.race, p = r.player, t = r.time, cam = r.camera;
    const { width: w, height: h } = g.canvas;
    const zoom = Math.min(Math.max(w / 1280, h / 1280), h / 700) * cam.zoom;
    g.save();
    g.fillStyle = ['#155751', '#2186af', '#512e48'][r.course.id];
    g.fillRect(0, 0, w, h);
    g.translate(w / 2, h * .53);
    g.scale(zoom, .8 * zoom);
    g.translate(-cam.x, -cam.y);
    this.table.draw(g, cam, t);
    if (Math.hypot(cam.x, cam.y) < 1170) gate(g, r);
    for (const k of r.karts) trail(g, k, r.ticks);
    for (const at of r.course.config.boxes) {
      if (r.lastBox === at) continue;
      for (const side of [-111, 0, 111]) {
        const b = r.course.at(at, side);
        if (Math.hypot(b.x - cam.x, b.y - cam.y) < 1170) box(g, b, t + side * .01);
      }
    }
    if (r.wave > 0) {
      g.globalAlpha = r.wave;
      oval(g, p.x, p.y, 510 * (.8 - r.wave), 510 * (.8 - r.wave), '#ffee7c35', '#fffad1', 12);
      g.globalAlpha = 1;
    }
    // Shadows land on the board, never across another driver's face.
    for (const k of r.karts) {
      const z = k.zHeight;
      shadow(g, 7 + z * 16, 3 + z * 8, 6 + z * 9, '#30160cc5');
      oval(g, k.x + 4 + z * 10, k.y + 8 + z * 11, 47, 38, z > .2 ? '#321a153d' : '#321a1577');
    }
    shadow(g);
    for (const k of [...r.karts.slice(1).sort((a, b) => a.y - b.y), p]) kart(g, k, this.art, k === p, t);
    for (const f of r.particles) {
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.life * 9);
      g.globalAlpha = Math.min(1, f.life * 4);
      rect(g, -f.size / 2, -f.size, f.size, f.size * 1.6, 1, f.colour);
      g.restore();
    }
    g.restore();
    const shade = g.createRadialGradient(w / 2, h / 2, .27 * h, w / 2, h / 2, Math.hypot(w, h) / 2);
    shade.addColorStop(0, '#2d110900');
    shade.addColorStop(1, '#2b132c4c');
    rect(g, 0, 0, w, h, 0, shade);
  }
}
