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
      const lane = side * (halfWidth - inset) + (side === course.sign ? side * course.cove(d) * 87 : 0);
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
  // The unsealed verge extends to the outside wall.
  for (const side of [-1, 1]) {
    const verge = edge(side, -39);
    g.strokeStyle = '#533628';
    g.lineWidth = 91;
    g.stroke(verge);
    g.strokeStyle = ['#81a540', '#f4cd83', '#dc9450', '#588e94', '#5dab81', '#47695b'][id];
    g.lineWidth = 82;
    g.stroke(verge);
    g.setLineDash([6, 21]);
    g.strokeStyle = '#fff9b85c';
    g.lineWidth = 42;
    g.stroke(verge);
    g.setLineDash([]);
  }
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
      const p = course.at(d, side * halfWidth + (side === course.sign ? side * course.cove(d) * 87 : 0));
      line(g, [p.x, p.y + 3, p.x + 9, p.y + 29], '#63341f', 5);
      line(g, [p.x + 2, p.y + 3, p.x + 11, p.y + 29], '#e8ae71', 2);
    }
  }
  g.fillStyle = ['#ca925f', '#e9bb7b', '#a86350', '#7775a6', '#d2a170', '#65537e'][id];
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
    stroke(border, 18, ['#cb4932', '#2899ac', '#f49e27', '#339acc', '#107a83', '#e69949'][id], [52, 52]);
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
      const p = course.at(d, course.sign * (112 + course.cove(d) * 74));
      star(g, p.x, p.y, 19, '#ea8147');
      if (d % 144) stamp(g, 'shell', p.x, p.y, .55);
    }
  }
  if (id === 4) {
    // Restore the uninterrupted road under the overpass in the figure eight.
    const under = course.path.findIndex((p, i) => i > 300 && Math.abs(p.x * course.sign - 900) < 8 && Math.abs(p.y) < 8);
    const mid = under * course.length / course.path.length;
    for (const [width, colour] of [[404, '#fff0cc'], [389, '#128a87'], [358, '#d2a170']] as const) {
      const points: number[] = [];
      for (let d = -317; d <= 317; d += 8) {
        const p = course.at(mid + d);
        points.push(p.x, p.y);
      }
      line(g, points, colour, width);
    }
  }
  if (id === 5) {
    for (const [width, colour] of [[189, '#294b48'], [104, '#f4cf839c'], [93, '#635077']] as const) {
      const points: number[] = [];
      for (let d = 1160; d <= 2460; d += 8) {
        const p = course.at(d, course.sign * (113 + course.shortcut(d) * 150));
        points.push(p.x, p.y);
      }
      line(g, points, colour, width);
    }
    for (let d = 1240; d < 2400; d += 88) {
      const p = course.at(d, course.sign * (113 + course.shortcut(d) * 150));
      light(g, p.x, p.y, 37, '#ffec9b92');
      star(g, p.x, p.y, 11, '#fff2a1', 4, .4);
    }
  }
  for (const patch of course.patches) {
    const center = course.at(patch.at, patch.lane);
    g.save();
    g.translate(center.x, center.y);
    g.rotate(center.angle);
    const w = patch.length / 2, h = patch.width, ice = patch.kind === 'ice';
    g.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const p = course.at(patch.at + Math.cos(a) * w, patch.lane + Math.sin(a) * h);
      const dx = p.x - center.x, dy = p.y - center.y;
      g.lineTo(dx * Math.cos(center.angle) + dy * Math.sin(center.angle),
        dy * Math.cos(center.angle) - dx * Math.sin(center.angle));
    }
    g.closePath();
    g.fillStyle = gradient(g, -h, h, ...(ice ? ['#66c7df', '#c4f6ff', '#69aee0'] : ['#2181a8', '#49d4df', '#9cdedf']));
    g.fill();
    g.strokeStyle = '#e9fcff';
    g.lineWidth = 4;
    g.stroke();
    g.clip();
    if (ice) {
      for (let j = -4; j < 5; j++) {
        const x = j * 78;
        polygon(g, [x, -h, x + 51, -h, x - 115, h, x - 156, h], '#ffffff44');
        line(g, [x - 26, -h, x - 177, h], '#ffffff9c', 3);
        star(g, x * .6, Math.sin(j * 13) * h * .71, 20, '#ffffffcc', 4, .22);
      }
    } else for (let j = -2; j < 3; j++) {
      oval(g, j * 38, Math.cos(j * 5 + 2) * 38, j % 2 ? 18 : 29, 8, '#21619244', '#e7ffffcc', 3);
    }
    g.restore();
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
type Prop = { kind: Shape | 'crystal' | 'flags' | 'bubble' | 'pine'; x: number; y: number; scale: number; height: number; variant: number };
const palettes = [
  ['#155751', '#297555', '#539245', '#88ad52', '#bcca70'],
  ['#2186af', '#37bbd1', '#7edbd4', '#fffcdf', '#f3d599'],
  ['#512e48', '#783750', '#db5130', '#ffbd3a', '#723849'],
  ['#242554', '#413f79', '#486bb0', '#62bfd1', '#bee6fd'],
  ['#136689', '#1797bc', '#42cee2', '#91e5da', '#9ac465'],
  ['#131439', '#25254e', '#343268', '#3c5269', '#1d4947'],
];

// The static craft table is baked once per course. Only raised cutouts and
// their shadows need to move relative to the camera.
export class Table {
  private readonly props: Prop[] = [];
  private readonly left: number;
  private readonly top: number;
  private readonly sheet: Pen;
  private readonly art: Art;

  constructor(private course: Course, art: Art) {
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
        if (id === 3) {
          const h = r.range(55, 169);
          polygon(g, [p.x - 52, p.y, p.x, p.y - h, p.x + 42, p.y], '#5777ad', '#bbecff', 2);
          polygon(g, [p.x - 52, p.y, p.x, p.y - h, p.x - 6, p.y], '#a3f2fd');
        }
        if (id === 5) light(g, p.x, p.y, 72, '#c2eb8b46');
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
        const lane = side * (r.range(281, 375) + (side === course.sign ? side * course.cove(d) * 85 : 0));
        const p = course.at(d, lane);
        if (id === 4 && Math.abs(p.x * course.sign - 900) < 550 && Math.abs(p.y) < 480) continue;
        if (id === 5 && side === course.sign && course.shortcut(d)) continue;
        if (d < 335 && side === -course.sign) continue;
        const kinds: Prop['kind'][][] = [
          ['palm', 'fern', 'log', 'fern', 'palm', 'crystal'],
          ['palm', 'flags', 'shell', 'palm', 'fern', 'shell'],
          ['volcano', 'crystal', 'crystal', 'flags', 'volcano', 'crystal'],
          ['crystal', 'crystal', 'flags', 'crystal', 'crystal', 'crystal'],
          ['bubble', 'fern', 'bubble', 'bubble', 'flags', 'bubble'],
          ['pine', 'fern', 'pine', 'log', 'pine', 'pine'],
        ];
        const kind = kinds[id][index++ % 6];
        if (kind === 'volcano' && p.y > course.at(d).y) p.y += 129;
        if (kind === 'palm' && p.y > course.at(d).y) p.y += 100;
        this.props.push({ kind, ...p, scale: r.range(.82, 1.15), height: r.range(.04, .1), variant: r.int(0, 2) });
        if (index % 6 === 1 && id !== 3 && id !== 5) {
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
    // Diffuse lights slide more slowly than the paper landscape.
    for (let i = 0; i < 8; i++) {
      const x = (i * 716 % 3563) - 1440 + camera.x * .27;
      const y = (i * 417 % 2300) - 550 + camera.y * .27;
      if (Math.abs(x - camera.x) < 1300 && Math.abs(y - camera.y) < 1150) {
        light(g, x, y, 394, this.course.id === 5 ? '#919dff1a' : '#fffbb621');
      }
    }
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
      if (obj.kind === 'bubble') {
        bubble(g, x, y - 64 + Math.sin(time * 2 + x) * 21, 54 * scale);
        bubble(g, x - 48, y - 109 + Math.cos(time + y) * 13, 23 * scale);
      } else if (obj.kind === 'pine') {
        pine(g, x, y, scale);
        const firefly = x + 52 * Math.cos(time * 1.4 + y);
        light(g, firefly, y - 78, 49, '#fcfa6ca6');
        star(g, firefly, y - 78, 8, '#fff5a0', 4);
      } else if (obj.kind === 'flags') {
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
        light(g, x, y - 48, 96, this.course.id === 3 ? '#73fbffcf' : '#ffda83bf');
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

  stand(g: Pen, time: number) {
    const c = this.course, p = c.at(115, -c.sign * 317);
    g.save();
    g.translate(p.x, p.y);
    shadow(g, 14, 8, 16, '#361a1bab');
    polygon(g, [-166, -83, 163, -83, 181, 7, -182, 7], '#9f5331', '#f8d098', 5);
    shadow(g);
    for (let row = 0; row < 2; row++) {
      const y = row * 49 - 53;
      for (let i = 0; i < 7; i++) {
        const img = this.art[('spr_paper_host' + (i + row * 3) % 5) as keyof Art];
        const rise = 24 * Math.max(0, Math.sin(time * 7 - i * .65 + row));
        g.drawImage(img, -168 + i * 47 + row * 6, y - 54 - rise, 57, 64);
      }
      rect(g, -178, y - 11, 356, 24, 4, '#af5f3d', '#fbcb81', 3);
      for (let i = 0; i < 10; i++) star(g, -157 + i * 35, y, 9, '#ffe599');
    }
    g.restore();
  }

  bridge(g: Pen, under: boolean) {
    const c = this.course;
    if (c.id !== 4) return;
    g.save();
    if (under) g.globalAlpha = .32;
    const edge = (side: number) => {
      const xy: number[] = [];
      for (let d = 475; d <= 1325; d += 10) {
        const p = c.at(d, side);
        xy.push(p.x, p.y);
      }
      return xy;
    };
    shadow(g, 22, 24, 52, '#1e1422ec');
    line(g, edge(0), '#63341d', 413);
    shadow(g);
    for (let i = 0; i < 25; i++) {
      const a = c.at(475 + 34 * i), b = c.at(509 + 34 * i);
      polygon(g, [offset(a, -201), offset(a, 201), offset(b, 201), offset(b, -201)].flatMap(p => [p.x, p.y]),
        i % 2 ? '#c5814b' : '#d69457', '#7a452a', 2);
      const shine = offset(a, 0, 3);
      const left = offset(shine, -181), right = offset(shine, 181);
      line(g, [left.x, left.y, right.x, right.y], '#ffdda989', 3);
      for (const sign of [-1, 1]) {
        const bolt = offset(a, sign * 155, 16);
        oval(g, bolt.x, bolt.y, 5, 5, '#ffe399', '#713b19', 2);
      }
    }
    for (const sign of [-1, 1]) {
      const rail = edge(sign * 192);
      line(g, rail, '#723721', 26);
      line(g, rail, '#fbd583', 16);
      g.setLineDash([36, 36]);
      line(g, rail, '#168681', 16);
      g.setLineDash([]);
      for (let d = 486; d < 1326; d += 104) {
        const p = c.at(d, sign * 192);
        line(g, [p.x, p.y, p.x, p.y - 31], '#804124', 14);
        oval(g, p.x, p.y - 31, 10, 10, gold(g, p.y - 41, p.y - 21));
      }
    }
    g.restore();
  }

  dispose() {
    this.sheet.canvas.width = this.sheet.canvas.height = 0;
  }
}

// A different little landscape for each circuit selector, using the same
// silhouettes as the full-size table.
function bubble(g: Pen, x: number, y: number, r: number) {
  oval(g, x, y, r, r, gradient(g, y - r, y + r, '#aaffffad', '#67d5f744', '#afbcff96'), '#dafffa', 3);
  oval(g, x - .35 * r, y - .45 * r, r * .19, r * .12, '#ffffffda');
  star(g, x + r * .72, y + r * .5, r * .25, '#fffbea', 4, .36);
}

function pine(g: Pen, x: number, y: number, scale: number) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  rect(g, -9, -50, 18, 53, 1, '#a35f48');
  for (let i = 0; i < 3; i++) {
    const w = 76 - i * 13, y0 = -15 - i * 39;
    polygon(g, [-w, y0, 0, y0 - 92, w, y0], '#16354c', '#6398a1', 1.8);
    polygon(g, [-w, y0, 0, y0 - 92, -7, y0 - 9], '#337474');
    line(g, [-w, y0, 0, y0 - 92], '#98cbc3', 2);
  }
  g.restore();
}

export function postcard(id: number) {
  const g = surface(390, 146);
  rect(g, 0, 0, 390, 146, 0, gradient(g, 0, 146, ...[
    ['#268885', '#b2d982', '#eff3ad'], ['#4bb7d6', '#bdf3f2', '#fff7cc'], ['#40294b', '#cf5e54', '#ffbb61'],
    ['#212d66', '#597ecd', '#abedff'], ['#1a97b6', '#6edde5', '#ffffb9'], ['#101345', '#464680', '#bf87a4'],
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
  } else if (id === 3) {
    for (let i = 0; i < 9; i++) {
      const x = 26 + i * 44, y = 22 + Math.sin(i * 12) * 24 + i * 11;
      polygon(g, [x - 26, 146, x, y, x + 32, 146], '#6174ca', '#c5ffff', 2);
      polygon(g, [x - 26, 146, x, y, x - 6, 146], '#90edff');
      star(g, x, y, 16, '#fffdef', 4, .28);
    }
  } else if (id === 4) {
    rect(g, 0, 102, 390, 44, 0, '#29baca');
    for (let i = 0; i < 7; i++) bubble(g, 18 + i * 57, 46 + i * 11, 19 + i % 3 * 12);
    stamp(g, 'fern', 338, 144, .68);
  } else if (id === 5) {
    for (let i = 0; i < 9; i++) pine(g, i * 53, 162, .86 - (i % 5) * .126);
    for (let i = 0; i < 26; i++) star(g, i * 83 % 390, 16 + i * 71 % 112, 6, '#fff3a5', 4, .34);
  } else {
    stamp(g, 'volcano', 168, 134, .78);
    stamp(g, 'volcano', 307, 153, .61);
    stamp(g, 'volcano', 25, 150, .49);
    for (let i = 0; i < 18; i++) star(g, (i * 87) % 390, (i * 31) % 81, 4, '#ffffe1', 4, .26);
  }
  texture(g);
  return g.canvas;
}
