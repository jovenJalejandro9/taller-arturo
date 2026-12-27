import { SeededRng } from '@arturo/game-core';
import { type Course, type Frame, halfWidth, offset } from './track';
import {
  type Art, type Pen, type Shape, bunting, gold, gradient, light, line, oval,
  polygon, rect, shadow, stamp, star, surface, texture
} from './paper';
import { rainbow } from './race';

function ribbon(g: Pen, x: number, y: number, width: number, lava: boolean) {
  g.save();
  g.translate(x, y);
  g.rotate(-.16);
  const c = lava ? ['#ec5339', '#ffad35', '#fff099', '#ff7839'] : ['#178fba', '#36b5ce', '#8ce3df', '#49c2da'];
  shadow(g, 16, 6, 6);
  rect(g, -width / 2 - 13, -720, width + 26, 1440, 20, lava ? '#ffda70' : '#e0fbec');
  shadow(g);
  for (let i = 0; i < 16; i++) {
    const x0 = (i / 16 - .5) * width;
    rect(g, x0, -720, width / 16 + 1, 1440, 0, c[i % 4]);
    line(g, [x0, -720, x0, 720], '#fffffa77', 2);
  }
  for (let i = -18; i <= 18; i++) {
    const x0 = Math.sin(i * 12) * width * .36, y0 = i * 37;
    line(g, [x0 - 18, y0, x0 - 4, y0 + 3, x0 + 6, y0 - 4, x0 + 16, y0], '#fff9cead', 3);
  }
  g.restore();
}

function arrowPad(g: Pen, p: Frame) {
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.angle);
  shadow(g, 7, 3, 5, '#573717aa');
  rect(g, -52, -68, 105, 136, 9, '#774630', '#ffedb5', 4);
  shadow(g);
  for (let j = 0; j < 6; j++) rect(g, -48, -63 + 21 * j, 97, 22, 0, rainbow[j]);
  for (let j = -1; j < 2; j++) {
    const x = j * 29;
    shadow(g, 3, 1, 3, '#673d36a6');
    polygon(g, [x - 17, -49, x - 3, -49, x + 19, 0, x - 3, 49, x - 17, 49, x + 4, 0], '#fffce7');
  }
  g.restore();
}

function ramp(g: Pen, p: Frame) {
  g.save();
  g.translate(p.x, p.y);
  g.rotate(p.angle);
  shadow(g, 10, 9, 10, '#4e240c91');
  rect(g, -65, -171, 87, 342, 3, gradient(g, -165, 160, '#ae653c', '#f0b768', '#ae653c'));
  shadow(g);
  for (let i = 0; i < 10; i++) line(g, [i * 8 - 63, -170, i * 8 - 63, 170], '#81432788', 2);
  for (let i = -2; i <= 2; i++) line(g, [-42, i * 69 - 24, -20, i * 69, -42, i * 69 + 24], '#ffe5a7', 9);
  line(g, [20, -170, 20, 170], '#ffe5af', 5);
  g.restore();
}

function road(g: Pen, course: Course) {
  const id = course.id;
  const edge = (side: number, inset = 0) => {
    const path = new Path2D();
    course.path.forEach((v, i) => {
      const d = i * course.length / course.path.length;
      const lane = side * (halfWidth - inset) + (side === 1 ? course.cove(d) * 87 : 0);
      const p = offset(v, lane);
      if (i === 0) path.moveTo(p.x, p.y);
      else path.lineTo(p.x, p.y);
    });
    path.closePath();
    return path;
  };
  const path = edge(1);
  path.addPath(edge(-1));
  g.save();
  g.lineJoin = 'round';
  // Several die-cut sheets and an exposed layer of corrugated board.
  g.save();
  g.translate(13, 32);
  shadow(g, 26, 11, 14, '#29140ce0');
  g.fillStyle = '#4d2a20';
  g.fill(path, 'evenodd');
  g.restore();
  g.strokeStyle = '#5d331c';
  g.lineWidth = 3;
  for (let h = 32; h > 0; h--) {
    g.save();
    g.translate(h * .31, h);
    g.strokeStyle = h > 28 ? '#633119' : h < 6 ? '#81452a' : '#a66c42';
    g.stroke(path);
    g.restore();
  }
  for (const side of [-1, 1]) {
    for (let d = 0; d < course.length; d += 11) {
      const p = course.at(d, side * halfWidth + (side > 0 ? course.cove(d) * 87 : 0));
      line(g, [p.x, p.y + 3, p.x + 9, p.y + 29], '#63341f', 5);
      line(g, [p.x + 2, p.y + 3, p.x + 11, p.y + 29], '#e8ae71', 2);
    }
  }
  g.fillStyle = ['#ca925f', '#e9bb7b', '#a86350'][id];
  g.fill(path, 'evenodd');
  g.save();
  g.clip(path, 'evenodd');
  const r = new SeededRng(8520);
  for (let i = 0; i < 19000; i++) {
    const p = course.at(r.range(0, course.length), r.range(-210, 210));
    oval(g, p.x, p.y, r.range(.6, 3), r.range(.5, 1.9), i % 2 ? '#fef1b82e' : '#4d1f1021');
  }
  for (const d of course.config.rivers) {
    for (let i = -7; i <= 7; i++) {
      const a = course.at(d + i * 32), b = course.at(d + (i + 1) * 32);
      const pts = [offset(a, -210), offset(a, 210), offset(b, 210), offset(b, -210)];
      polygon(g, pts.flatMap(p => [p.x, p.y]), i % 2 ? '#9256376e' : '#ffde8a33', '#834725', 2);
      line(g, [pts[0].x + 3, pts[0].y, pts[1].x + 3, pts[1].y], '#ffeabe66', 2);
      for (const side of [-1, 1]) {
        const p = offset(a, side * 158, 12);
        oval(g, p.x, p.y, 5, 5, gold(g, p.y - 5, p.y + 5), '#753313', 1.5);
      }
    }
  }
  g.restore();
  const stroke = (p: Path2D, width: number, colour: string, dash: number[] = []) => {
    g.strokeStyle = colour;
    g.lineWidth = width;
    g.setLineDash(dash);
    g.stroke(p);
  };
  stroke(path, 9, '#7c4227');
  stroke(path, 4, '#ffeeb7');
  for (const side of [-1, 1]) {
    const border = edge(side, 13);
    stroke(border, 22, '#73422a');
    stroke(border, 18, '#fff0c9');
    stroke(border, 18, ['#cb4932', '#2899ac', '#f49e27'][id], [52, 52]);
    stroke(edge(side, 6), 2, '#fff5cd88');
    stroke(edge(side, 29), 2.6, '#fff1c8cc', [9, 7]);
  }
  stroke(edge(0), 5, '#ffecb780', [31, 33]);
  g.setLineDash([]);
  for (let d = 285; d < course.length; d += 510) {
    for (const side of [-1, 1]) {
      const p = course.at(d, side * 146);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angle);
      for (const x of [-10, 5]) line(g, [x - 8, -13, x + 2, 0, x - 8, 13], '#fff3c39c', 6);
      g.restore();
    }
  }
  if (id === 1) {
    for (let d = 0; d < course.length; d += 72) {
      if (course.cove(d) < .15) continue;
      const p = course.at(d, 112 + course.cove(d) * 74);
      star(g, p.x, p.y, 19, '#ea8147');
      if (d % 144) stamp(g, 'shell', p.x, p.y, .55);
    }
  }
  course.pads.forEach(({ at, lane }) => arrowPad(g, course.at(at, lane)));
  course.config.ramps.forEach(d => ramp(g, course.at(d)));
  const start = course.at(0);
  g.translate(start.x, start.y);
  g.rotate(start.angle);
  for (let row = 0; row < 20; row++) for (let col = 0; col < 3; col++) {
    rect(g, col * 17 - 26, (row - 10) * 17, 18, 18, 0, (row + col) % 2 ? '#fff5db' : '#423331');
  }
  g.restore();
}
type Prop = { kind: Shape | 'crystal' | 'flags'; x: number; y: number; scale: number; height: number; variant: number };
const palettes = [
  ['#155751', '#297555', '#539245', '#88ad52', '#bcca70'],
  ['#2186af', '#37bbd1', '#7edbd4', '#fffcdf', '#f3d599'],
  ['#512e48', '#783750', '#db5130', '#ffbd3a', '#723849'],
];

// The static craft table is baked once per course. Only raised cutouts and
// their shadows need to move relative to the camera.
export class Table {
  private readonly props: Prop[] = [];
  private readonly left: number;
  private readonly top: number;
  private readonly sheet: Pen;
  private readonly art: Art;

  constructor(course: Course, art: Art) {
    this.art = art;
    const id = course.id;
    const colours = palettes[id];
    const xs = course.path.map(p => p.x), ys = course.path.map(p => p.y);
    this.left = Math.floor(Math.min(...xs)) - 750;
    this.top = Math.floor(Math.min(...ys)) - 700;
    const g = this.sheet = surface(Math.max(...xs) - this.left + 750, Math.max(...ys) - this.top + 700);
    g.fillStyle = colours[0];
    g.fillRect(0, 0, g.canvas.width, g.canvas.height);
    g.translate(-this.left, -this.top);
    const r = new SeededRng(735 + id);
    for (let i = 0; i < 320; i++) {
      const x = r.range(this.left, this.left + g.canvas.width), y = r.range(this.top, this.top + g.canvas.height);
      if (id === 1) {
        line(g, [x - 24, y - 3, x - 12, y + 1, x, y - 4, x + 14, y + 1, x + 26, y - 3], '#b0e8ed77', 3);
      } else {
        star(g, x, y, r.range(3, 10), '#ffc96972', 4, .3);
      }
    }
    for (let layer = 1; layer <= 4; layer++) {
      const path = new Path2D();
      for (const side of [-1, 1]) {
        for (let i = 0; i < course.path.length; i += 5) {
          const d = course.length * i / course.path.length;
          const jitter = 23 * Math.sin(d / 71 + layer) + 32 * Math.cos(d / 125 - layer) + r.range(-9, 9);
          const p = course.at(d, side * (565 - layer * 57 + jitter));
          if (i) path.lineTo(p.x, p.y);
          else path.moveTo(p.x, p.y);
        }
        path.closePath();
      }
      shadow(g, 15, 4, 12, id === 2 ? '#ff8b23df' : '#1f231aa6');
      g.fillStyle = colours[layer];
      g.fill(path, 'evenodd');
      shadow(g);
      g.strokeStyle = '#ffffb43e';
      g.lineWidth = 3;
      g.stroke(path);
    }
    for (const d of course.config.rivers) {
      const p = course.at(d);
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.angle);
      ribbon(g, 0, 0, 278, id === 2);
      g.restore();
    }
    for (let i = 0; i < 620; i++) {
      const sign = r.pick([-1, 1]), d = r.range(0, course.length);
      const p = course.at(d, sign * r.range(245, 535));
      if (course.config.rivers.some(at => Math.abs(d - at) < 173)) continue;
      const w = r.range(3, 13);
      if (i % 10 === 1 && id === 1) {
        shadow(g, 3, 2, 4, '#853b2362');
        star(g, p.x, p.y, w * 2, '#ee7952');
        shadow(g);
        star(g, p.x, p.y, w * 1.1, '#ffb85d');
      } else {
        oval(g, p.x + 2, p.y + 4, w, w * .69, '#331a184a');
        oval(g, p.x, p.y, w, w * .72, gradient(g, p.y - w, p.y + w, '#fff5ba', colours[3], colours[2]));
      }
    }
    for (const side of [-1, 1]) {
      for (let d = 0; d < course.length; d += r.range(80, 143)) {
        const river = course.config.rivers.some(at => Math.abs(d - at) < 170);
        if (river) continue;
        const p = course.at(d, side * r.range(315, 532));
        if (id === 0) stamp(g, 'fern', p.x, p.y, r.range(.65, 1.42), r.int(0, 3), r.range(-.9, .9));
        if (id === 1 && d % 3 < 1) stamp(g, 'shell', p.x, p.y, r.range(.42, .95), 0, r.range(-.6, .6));
        if (id === 2) {
          light(g, p.x, p.y, 142, '#ff83147f');
          polygon(g, [p.x - 95, p.y + 19, p.x - 8, p.y - 78, p.x + 88, p.y - 5, p.x + 55, p.y + 25], '#502b42');
          polygon(g, [p.x - 95, p.y + 19, p.x - 8, p.y - 78, p.x - 31, p.y + 22], '#ab5353');
        }
      }
      let index = 0;
      for (let d = 60; d < course.length; d += r.range(137, 214)) {
        if (course.config.rivers.some(at => Math.abs(d - at) < 165)) continue;
        const lane = side * (r.range(281, 375) + (side === 1 ? course.cove(d) * 85 : 0));
        const p = course.at(d, lane);
        const kinds: Prop['kind'][][] = [
          ['palm', 'fern', 'log', 'fern', 'palm', 'crystal'],
          ['palm', 'flags', 'shell', 'palm', 'fern', 'shell'],
          ['volcano', 'crystal', 'crystal', 'flags', 'volcano', 'crystal'],
        ];
        const kind = kinds[id][index++ % 6];
        if (kind === 'volcano' && p.y > course.at(d).y) p.y += 129;
        if (kind === 'palm' && p.y > course.at(d).y) p.y += 100;
        this.props.push({ kind, ...p, scale: r.range(.82, 1.15), height: r.range(.04, .1), variant: r.int(0, 2) });
        if (index % 6 === 1) {
          const cloud = course.at(d, side * 512);
          this.props.push({ kind: 'cloud', ...cloud, scale: r.range(.55, 1.1), height: .18, variant: 0 });
        }
      }
    }
    this.props.sort((a, b) => a.y - b.y);
    road(g, course);
    texture(g, .62);
  }

  draw(g: Pen, camera: { x: number; y: number }, time: number) {
    g.drawImage(this.sheet.canvas, this.left, this.top);
    for (const obj of this.props) {
      const dx = obj.x - camera.x, dy = obj.y - camera.y;
      if (Math.abs(dx) > 1150 || Math.abs(dy) > 940) continue;
      const x = obj.x + dx * obj.height, y = obj.y + dy * obj.height;
      const scale = obj.scale;
      if (obj.kind === 'cloud') {
        stamp(g, 'cloud', x + Math.sin(time * .6 + obj.y) * 22, y - 45, scale);
        continue;
      }
      oval(g, x + 9, y + 3, 47 * scale, 12 * scale, '#2b100d33');
      if (obj.kind === 'flags') {
        g.save();
        g.translate(x - 69, y);
        for (const x0 of [0, 138]) {
          line(g, [x0, 0, x0, -92], '#693b25', 7);
          oval(g, x0, -92, 7, 7, gold(g, -99, -85));
        }
        g.translate(0, -89);
        bunting(g, 138, 6, 18 + 3 * Math.sin(time * 4));
        g.restore();
      } else if (obj.kind === 'crystal') {
        light(g, x, y - 48, 96, '#ffda83bf');
        for (const mult of [-1, 1, 0]) {
          g.save();
          g.translate(x + mult * 19, y);
          g.rotate(mult * .42);
          const h = mult === 0 ? 123 * scale : 76 * scale;
          g.drawImage(this.art.spr_paper_crystal, -h * .5, -h, h, h);
          g.restore();
        }
      } else {
        stamp(g, obj.kind, x, y, scale, obj.variant, obj.kind === 'log' ? -.25 : 0);
      }
    }
  }

  dispose() {
    this.sheet.canvas.width = this.sheet.canvas.height = 0;
  }
}

// A different little landscape for each circuit selector, using the same
// silhouettes as the full-size table.
export function postcard(id: number) {
  const g = surface(390, 146);
  rect(g, 0, 0, 390, 146, 0, gradient(g, 0, 146, ...[
    ['#268885', '#b2d982', '#eff3ad'], ['#4bb7d6', '#bdf3f2', '#fff7cc'], ['#40294b', '#cf5e54', '#ffbb61'],
  ][id]));
  light(g, 247, 60, 98, '#ffef9da6');
  oval(g, 247, 60, 34, 34, '#fff1ae');
  stamp(g, 'cloud', 135, 49, .38);
  stamp(g, 'cloud', 295, 33, .29);
  for (let i = 0; i < 4; i++) {
    shadow(g, 6, 0, -1, '#321f214d');
    oval(g, i * 124, 141, 131, 45 + 27 * (i % 2), palettes[id][(i % 3) + 1]);
  }
  shadow(g);
  if (id === 0) {
    polygon(g, [175, 91, 224, 91, 270, 146, 123, 146], '#86e8ea');
    stamp(g, 'palm', 328, 146, .88, 2);
    stamp(g, 'palm', 46, 141, .75, 0, .24);
    stamp(g, 'fern', 101, 148, .65);
    stamp(g, 'fern', 284, 154, .55, 2);
    for (let j = 0; j < 2; j++) {
      line(g, [100, 86 + j * 20, 182, 100 + j * 20, 270, 86 + j * 20], '#75391f', 6);
      if (!j) for (let i = 0; i < 12; i++) rect(g, 102 + i * 14, 94 + 12 * Math.sin(i * .27), 12, 20, 1, '#dfac67');
    }
  } else if (id === 1) {
    rect(g, 0, 83, 390, 64, 0, '#31b5ca');
    oval(g, 284, 156, 190, 52, '#fff8cd');
    oval(g, 109, 155, 190, 53, '#fadb8d');
    stamp(g, 'palm', 57, 134, .8, 0, .25);
    stamp(g, 'shell', 275, 140, .67);
    star(g, 235, 125, 17, '#e97046');
    g.translate(263, -8);
    bunting(g, 130, 6, 40);
  } else {
    stamp(g, 'volcano', 168, 134, .78);
    stamp(g, 'volcano', 307, 153, .61);
    stamp(g, 'volcano', 25, 150, .49);
    for (let i = 0; i < 18; i++) star(g, (i * 87) % 390, (i * 31) % 81, 4, '#ffffe1', 4, .26);
  }
  texture(g);
  return g.canvas;
}
