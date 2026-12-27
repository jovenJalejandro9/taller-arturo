import type Phaser from 'phaser';
import { clamp, distance, type Point } from './adventure';
import type { Battle } from './battle';
import { fern, sheet, stage, type makeTextures } from './paper';
import type { Strike } from './motion';

const floors = ['#53826c', '#347361', '#ac7352', '#537b94', '#5a526d'];
const colors = ['#e86a51', '#f7be51', '#fff4af', '#a8cf71', '#66d5cf', '#eea6a6'];
const tau = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const frac = (n: number) => n - Math.floor(n);
const rand = (i: number) => frac(Math.sin(i * 31.16 + .2) * 1253);
type Ctx = CanvasRenderingContext2D;

function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, color: string, line = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  if (line) { c.strokeStyle = color; c.lineWidth = line; c.stroke(); }
  else { c.fillStyle = color; c.fill(); }
}
function line(c: Ctx, x: number, y: number, xx: number, yy: number, color: string, w: number) {
  c.beginPath(); c.moveTo(x, y); c.lineTo(xx, yy); c.strokeStyle = color; c.lineWidth = w; c.stroke();
}

export function viewport() {
  const unit = Math.min(innerWidth, innerHeight);
  const ratio = Math.min(1.7, Math.max(1, 720 / unit));
  const size = unit < 550 ? 600 : 720;
  return {
    w: Math.round(innerWidth * ratio), h: Math.round(innerHeight * ratio), zoom: unit * ratio / size,
    top: Math.max(98, unit * .127) * ratio
  };
}

export class Renderer {
  private screen: Phaser.Textures.CanvasTexture;
  private image: Phaser.GameObjects.Image;
  private c: Ctx;
  private view = viewport();
  private camera = { x: 0, y: 0 };
  private halfW = 0;
  private halfH = 0;
  private scale = 1;

  private frame?: ReturnType<typeof stage>;
  private foliage: HTMLCanvasElement;
  private halo = sheet(240, 240);
  private grain: CanvasPattern;

  constructor(scene: Phaser.Scene, private paper: Awaited<ReturnType<typeof makeTextures>>) {
    this.screen = scene.textures.createCanvas('adventure', this.view.w, this.view.h)!;
    this.c = this.screen.getContext();
    this.foliage = fern(paper.grain);
    this.grain = this.c.createPattern(paper.grain, 'repeat')!;
    const glow = this.halo.createRadialGradient(120, 120, 0, 120, 120, 120);
    glow.addColorStop(0, '#fffac6'); glow.addColorStop(.31, '#ffcb6399'); glow.addColorStop(1, '#ff992600');
    this.halo.fillStyle = glow;
    this.halo.fillRect(0, 0, 240, 240);
    this.image = scene.add.image(0, 0, 'adventure').setOrigin(0);
  }

  resize() {
    this.frame = undefined;
    this.view = viewport();
    this.screen.setSize(this.view.w, this.view.h);
    this.image.setSizeToFrame();
  }

  worldPoint(x: number, y: number) {
    const { w, h } = this.view;
    const z = this.scale;
    const worldX = this.camera.x + (x / innerWidth - .5) * w / z;
    const worldY = this.camera.y + (y / innerHeight - .5) * h / z;
    return { x: worldX, y: worldY };
  }

  screenPoint(p: Point) {
    return {
      x: (.5 + (p.x - this.camera.x) * this.scale / this.view.w) * innerWidth,
      y: (.5 + (p.y - this.camera.y) * this.scale / this.view.h) * innerHeight,
    };
  }

  private paint(key: string, x: number, y: number, width: number, rotation = 0, flip = false, stretch = 1) {
    const img = this.paper.textures[key];
    const c = this.c, h = width * img.height / img.width * stretch;
    if (rotation || flip) {
      c.save();
      c.translate(x, y);
      c.rotate(rotation);
      if (flip) c.scale(-1, 1);
      c.drawImage(img, -width / 2, -h / 2, width, h);
      c.restore();
    } else c.drawImage(img, x - width / 2, y - h / 2, width, h);
  }

  private shadow(x: number, y: number, width: number, height = 0) {
    const c = this.c, blur = clamp(height / 60, 0, 1);
    c.save();
    c.translate(x + 3 + height * .18, y + height * .09);
    c.scale(width * (.52 - blur * .18), width * (.15 - blur * .04));
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#100b0ac4'); shade.addColorStop(.42 - blur * .34, '#100b0a92'); shade.addColorStop(1, '#120c0900');
    c.globalAlpha *= 1 - blur * .59; c.fillStyle = shade; c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  private glow(x: number, y: number, r: number, strength = .55) {
    const c = this.c;
    c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha *= strength;
    c.drawImage(this.halo.canvas, x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  private pond(x: number, y: number, t: number, g: Battle) {
    const c = this.c;
    c.save();
    c.translate(x, y); c.rotate(.23 * Math.cos(x));
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = i / 40 * tau, k = 1 + .09 * Math.sin(3 * a + t) + .05 * Math.cos(5 * a - t);
      c.lineTo(Math.cos(a) * 141 * k, Math.sin(a) * 74 * k);
    }
    c.closePath();
    c.lineWidth = 15; c.strokeStyle = g.theme.shade + '72'; c.stroke();
    c.lineWidth = 7; c.strokeStyle = '#fff9'; c.stroke();
    const water = c.createLinearGradient(0, -84, 0, 88);
    water.addColorStop(0, g.theme.shade); water.addColorStop(.55, g.theme.water); water.addColorStop(1, g.theme.glint);
    c.fillStyle = water; c.fill();
    c.clip();
    for (let j = 0; j < 6; j++) {
      c.beginPath();
      for (let i = -16; i <= 16; i++) c.lineTo(i * 10, j * 26 - 62 + 7 * Math.sin(i * .32 + t * 1.6 + j) + 3 * Math.cos(.58 * i - t));
      c.lineWidth = 3 + j % 3 * 3;
      c.strokeStyle = j % 2 ? g.theme.glint + '88' : '#ffffff65'; c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const r = frac(i * .13 + t * .26);
      ellipse(c, Math.sin(i * 13) * 122, 52 - 102 * r, 8 * r, 4 * r, '#ffffffaa', 2);
    }
    c.restore();
  }

  private ground(g: Battle) {
    const c = this.c, { x, y } = this.camera, w = this.halfW, h = this.halfH, { time } = g;
    const evening = g.level % 3 === 2, festival = g.level % 3 === 0;
    const floor = floors[g.world];
    const startX = Math.floor((x - w - 140) / 235), endX = Math.ceil((x + w + 140) / 235);
    const startY = Math.floor((y - h - 140) / 208), endY = Math.ceil((y + h + 140) / 208);
    if (!g.boss) {
      c.fillStyle = floor;
      c.globalAlpha = evening ? .25 : .45;
      c.fillRect(x - w - 8, y - h - 8, 2 * w + 16, 2 * h + 16);
      c.globalAlpha = 1;
    }
    for (let i = startX; i < endX; i++) for (let j = startY; j < endY; j++) {
      const seed = i * 932 + j * 47 + g.level * 131;
      const px = i * 235 + rand(seed) * 157, py = j * 208 + rand(seed + 1) * 113;
      if (g.boss && distance(g.boss, { x: px, y: py }) < 625) continue;
      const big = rand(seed + 1) < .28;
      const size = big ? 113 : 65;
      c.globalAlpha = .6 * clamp((Math.hypot(px - g.player.x, py - g.player.y) - 92) / 134, .13, 1);
      this.shadow(px, py, size);
      this.paint('prop' + g.world + Number(big), px, py - size * .41, size, Math.sin(seed + time) * .037 + g.trauma * .08 * Math.sin(seed + time * 35));
      if (evening && big) {
        this.glow(px, py - 52, 63);
        this.paint('fly', px, py - 52, 34, Math.sin(seed + time) * .3);
      }
      for (let k = 0; k < 4; k++) {
        const a = px + rand(seed + 4 + k) * 158 - 63, b = py + rand(seed - 4 - k) * 152 - 61;
        line(c, a, b, a - 5, b - 8, '#d4e5ac70', 3);
        line(c, a, b, a + 5, b - 11, '#d4e5ac88', 3);
        if (k === 1) this.paint('star', a + 19, b - 5, 14, seed);
      }
      c.globalAlpha = 1;
    }
    if (g.survival) {
      // Printed rosettes repeat across an open mat, with no campaign path.
      c.save();
      c.fillStyle = '#16443db3';
      c.fillRect(x - w - 8, y - h - 8, w * 2 + 16, h * 2 + 16);
      c.fillStyle = this.grain;
      c.fillRect(x - w - 8, y - h - 8, w * 2 + 16, h * 2 + 16);
      for (let i = Math.floor((x - w) / 860); i <= Math.ceil((x + w) / 860); i++) {
        for (let j = Math.floor((y - h) / 860); j <= Math.ceil((y + h) / 860); j++) {
          const cx = i * 860, cy = j * 860;
          ellipse(c, cx, cy, 404, 404, '#fff3ae20', 15);
          c.setLineDash([12, 12]);
          ellipse(c, cx, cy, 405, 405, '#fff4bdab', 3);
          c.setLineDash([]);
          for (let n = 0; n < 12; n++) {
            const a = n * tau / 12;
            const px = cx + Math.cos(a) * 405, py = cy + Math.sin(a) * 405;
            ellipse(c, px, py + 3, 10, 10, '#473624'); ellipse(c, px, py, 9, 9, '#d6a652');
            ellipse(c, px - 2, py - 3, 4, 4, '#fff2ad');
          }
          c.globalAlpha = .17;
          this.paint('crown', cx, cy, 208);
          c.globalAlpha = 1;
        }
      }
      c.restore();
      return;
    }
    // Follow the curve through neighbouring landmarks, including across chapter boundaries.
    const start = Math.max(0, g.mark - 6), end = Math.min(g.route.length, g.mark + 5);
    c.beginPath();
    c.moveTo(start ? g.route[start - 1].x : -1200, start ? g.route[start - 1].y : -95);
    for (let i = start; i < end; i++) {
      const a = g.route[i - 1] ?? { x: -1200, y: -95 }, b = g.route[i], mid = (a.x + b.x) * .5;
      c.bezierCurveTo(mid, a.y, mid, b.y, b.x, b.y);
    }
    if (!g.boss) {
      c.lineCap = 'butt';
      c.lineWidth = 161; c.strokeStyle = '#160e0b4d'; c.stroke();
      c.lineWidth = 151; c.strokeStyle = '#ffefbf91'; c.stroke();
      c.lineWidth = 147; c.strokeStyle = evening ? '#78624e' : '#9d7955'; c.stroke();
      c.setLineDash([9, 8]);
      c.lineWidth = 133; c.strokeStyle = '#ffedbc'; c.stroke();
      c.setLineDash([]);
      c.lineWidth = 127; c.strokeStyle = evening ? '#887056' : '#ae8b63'; c.stroke();
      c.lineWidth = 151; c.strokeStyle = this.grain; c.stroke();
      c.lineCap = 'round';
    }
    if (festival && !g.boss) {
      // The trail to the party is lined with strings of triangular pennants.
      for (let i = start; i < end; i++) {
        const m = g.route[i], y0 = m.y + (i % 2 ? 252 : -252);
        if (Math.abs(m.x - x) > w + 230 || Math.abs(y0 - y) > h + 100) continue;
        c.globalAlpha = .68;
        for (const dir of [-1, 1]) {
          line(c, m.x + dir * 180, y0 - 70, m.x + dir * 180, y0 + 65, '#673a23', 8);
          ellipse(c, m.x + dir * 180, y0 - 75, 12, 12, '#ffe54a');
        }
        for (let j = 0; j < 8; j++) {
          const x0 = m.x - 180 + j * 45, a = y0 - 70 + 39 * Math.sin(j * Math.PI / 8);
          const b = y0 - 70 + 39 * Math.sin((j + 1) * Math.PI / 8);
          line(c, x0, a, x0 + 45, b, '#673a23', 5);
          c.fillStyle = colors[(j + i) % colors.length];
          c.beginPath(); c.moveTo(x0, a); c.lineTo(x0 + 45, b);
          c.lineTo(x0 + 22 + Math.sin(j + time * 4) * 9, a + 45); c.fill();
        }
        c.globalAlpha = 1;
      }
    }
    for (const d of g.decorations) if (Math.abs(x - d.x) < w + 160) {
      if (d.kind === 'sprig') this.paint('bloom', d.x, d.y, 54, Math.sin(d.x + time) * .18);
      else if (d.kind === 'ember') this.paint('flame', d.x, d.y, 34 + 6 * Math.sin(time * 6 + d.x));
      else this.paint(d.kind, d.x, d.y - 16, 110, Math.sin(time) * .05);
    }
    if (g.world === 1 || g.world === 4 || g.light) {
      const aura = g.light ? 455 : 254;
      const halo = c.createRadialGradient(g.player.x, g.player.y, 45, g.player.x, g.player.y, aura);
      halo.addColorStop(0, g.light ? '#fff7999c' : '#fff3b512');
      halo.addColorStop(.58, '#67faff12');
      halo.addColorStop(1, g.mission === 'glow' ? '#1928688a' : '#2113473b');
      c.fillStyle = halo; c.fillRect(x - w - 8, y - h - 8, 2 * w + 16, 2 * h + 16);
    }
  }

  private arena(g: Battle) {
    const c = this.c, b = g.boss!;
    const floor = floors[g.world];
    ellipse(c, b.x, b.y, 552, 552, '#20130977');
    ellipse(c, b.x, b.y, 540, 540, '#d8a654');
    ellipse(c, b.x, b.y, 530, 530, '#f8ddb1');
    ellipse(c, b.x, b.y, 514, 514, '#573b2b');
    const mat = c.createRadialGradient(b.x, b.y, 40, b.x, b.y, 511);
    mat.addColorStop(0, floor); mat.addColorStop(1, '#203e42');
    c.beginPath(); c.arc(b.x, b.y, 509, 0, tau); c.fillStyle = mat; c.fill();
    c.fillStyle = this.grain; c.fill();
    this.emblem(g);
    c.setLineDash([15, 11]); ellipse(c, b.x, b.y, 488, 488, '#fff1cb', 5); c.setLineDash([]);
    for (let j = 0; j < 24; j++) {
      const a = j * tau / 24;
      this.paint(j % 3 ? 'star' : 'heart', b.x + Math.cos(a) * 529, b.y + Math.sin(a) * 529, 42, a + Math.PI / 2);
    }
  }

  private emblem(g: Battle) {
    const c = this.c, b = g.boss!;
    c.save();
    c.translate(b.x, b.y);
    c.globalAlpha = .13;
    const spokes = [10, 4, 12, 6, 8][g.world];
    for (let i = 0; i < spokes; i++) {
      c.rotate(tau / spokes);
      switch (g.world) {
        case 0: // Sunflower
          ellipse(c, 0, -277, 79, 181, i % 2 ? '#ff8b18' : '#fff');
          ellipse(c, 0, -277, 58, 158, '#fffdee', 10);
          break;
        case 1: // Ripples and fireflies
          ellipse(c, 0, 0, 150 + i * 95, 150 + i * 95, '#eaffff', 13);
          for (let j = 0; j < 9; j++) {
            const a = j * tau / 36 + g.time * .18;
            const r = 394 + Math.sin(g.time * 2 + j * 7) * 45;
            ellipse(c, Math.sin(a) * r, Math.cos(a) * r, 13, 13, '#fffa69');
          }
          break;
        case 2: // Inlaid diamonds
          c.fillStyle = i % 2 ? '#bd5738' : '#fff';
          c.beginPath(); c.moveTo(0, -456); c.lineTo(72, -296);
          c.lineTo(0, -163); c.lineTo(-72, -296); c.fill();
          break;
        case 3: // Snowflake
          line(c, 0, 0, 0, -450, '#fff', 36);
          for (const dir of [-1, 1]) for (const y of [-183, -300]) line(c, 0, y, 103 * dir, y - 100, '#fff', 30);
          break;
        case 4: // Royal fan
          c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 473, 0, Math.PI / 8);
          c.fillStyle = '#7138c0'; c.fill();
          this.paint('crown', 0, -415, 81);
          break;
      }
    }
    c.restore();
  }

  private atmosphere(g: Battle) {
    const c = this.c, { x, y } = this.camera, w = this.halfW, h = this.halfH, t = g.time;
    const count = g.world === 3 ? 58 : 32;
    for (let i = 0; i < count; i++) {
      const px = x + (frac(rand(i) + t * .017 - x / (3 * w)) - .5) * w * 2;
      const py = y + (frac(rand(-42 - i) + t * (g.world === 3 ? .092 : -.021) - y / (3 * h)) - .5) * h * 2;
      c.globalAlpha = .43 + .32 * Math.sin(i + t * 2);
      if (g.world === 1) ellipse(c, px, py, 10, 10, '#fdff8a75');
      if (g.world === 4 && i % 3 === 0) this.paint('star', px, py, 15, t + i);
      else ellipse(c, px, py, 2 + i % 4, 2 + i % 4, g.world === 1 ? '#ffff75' : 'white');
    }
    c.globalAlpha = .05;
    this.paint('cloud', x + frac(-x / 2050 + t * .033) * 2100 - 1050, y + h * .68 + Math.sin(y * .002) * 80, 410);
    this.paint('cloud', x + frac(-x / 1760 + t * .028 + .5) * 1900 - 900, y - h * .7, 335);
    c.globalAlpha = 1;
  }

  private drawBoss(g: Battle) {
    const b = g.boss!, c = this.c, t = g.time;
    for (const h of b.hazards) {
      const warn = h.age < 0;
      const color = warn ? g.gentle ? '#ff8b23' : '#fd3936' : '#ed4e92';
      if (warn && g.world === 1) {
        c.setLineDash([14, 14]);
        ellipse(c, h.x, h.y, 161, 161, color, 9);
        c.setLineDash([]);
      }
      if (warn && (h.vx || h.vy)) {
        c.setLineDash([9, 19]);
        line(c, h.x, h.y, h.x + h.vx * h.duration, h.y + h.vy * h.duration, color, 7);
        c.setLineDash([]);
      }
      if (g.world !== 1) ellipse(c, h.x, h.y, h.radius, h.radius, color + '44');
      ellipse(c, h.x, h.y, h.radius, h.radius, color, 12);
      ellipse(c, h.x, h.y, h.radius, h.radius, '#fffbd1', 4);
      if (warn) ellipse(c, h.x, h.y, h.radius * (1 + h.age), h.radius * (1 + h.age), '#fff9', 4);
      if (g.world !== 1) this.paint(['sun', 'fly', 'visitor-roller', 'snow', 'music'][g.world], h.x, h.y, 59, warn ? Math.sin(t * 23) * .2 : t * 2);
    }
    const strike = b.strike;
    const age = strike?.age ?? 1;
    const clock = strike?.frozen ? t - strike.frame / 60 : t;
    const lift = 7 + Math.sin(clock * 3) * 7 + Math.max(0, 1 - age * 2) * Math.sin(age * 6) * 110;
    const offset = strike?.offset() ?? { x: 0, y: 0 };
    const x = b.x + offset.x, y = b.y + offset.y;
    const flip = (x > g.player.x) !== (g.world === 1 || g.world >= 3);
    const key = 'hero' + g.world;
    this.shadow(x, y + 97, 276, lift);
    this.glow(x, y, 223, .37);
    this.reaction(key, x, y - 10 - lift, 296, Math.sin(clock * 3) * .047, flip, 1 + .032 * Math.sin(clock * 4),
      g.scene === 'LEVEL_CLEAR' ? undefined : strike);
    if (!strike?.flash || g.scene === 'LEVEL_CLEAR') {
      this.paint(['flower', 'fly', 'bone', 'snow', 'crown'][g.world],
        x + (x > g.player.x ? -1 : 1) * 58, y - (g.world === 4 ? 106 : 132) - lift,
        g.world === 4 ? 96 : 72, Math.sin(clock * 3) * .1);
    }
  }

  private reaction(key: string, x: number, y: number, width: number, rotation: number,
    flip: boolean, stretch: number, strike?: Strike) {
    if (!strike) return this.paint(key, x, y, width, rotation, flip, stretch);
    const c = this.c;
    c.save(); c.translate(x, y); c.rotate(strike.angle);
    c.scale(1 + strike.stretch, 1 - strike.stretch);
    c.rotate(-strike.angle);
    this.paint(strike.flash ? 'white-' + key : key, 0, 0, width * strike.scale, rotation, flip, stretch);
    c.restore();
    if (strike.age > 0 && strike.age < .6) {
      const k = strike.age / .6, spring = 1 - Math.cos(k * 13) * Math.exp(-5 * k);
      this.paint('star', x + 17, y - width * .4 - 55 * spring, 38 * spring, k * .65);
    }
  }

  private inView(point: Point) {
    const safeTop = this.view.top / this.scale;
    return Math.abs(point.x - this.camera.x) < this.halfW - 57
      && point.y > this.camera.y - this.halfH + safeTop + 72
      && point.y < this.camera.y + this.halfH - 45;
  }

  private targets(g: Battle) {
    const c = this.c, p = g.player, t = g.time, to = g.target;
    const goal = g.goal;
    if ((goal === 'gem' || goal === 'star') && g.targets.length > 1) {
      c.beginPath();
      for (const q of g.targets) c.lineTo(q.x, q.y - 15);
      c.closePath(); c.strokeStyle = '#fffed4b3'; c.lineWidth = 7; c.stroke();
    }
    const d = distance(to, p), angle = Math.atan2(to.y - p.y, to.x - p.x);
    for (let i = 0; i < 16; i++) {
      const a = (i + frac(t * 1.2)) * 43 + 92;
      if (a > d - 72) break;
      const x = p.x + Math.cos(angle) * a, y = p.y + Math.sin(angle) * a;
      if (y < this.camera.y - this.halfH + this.view.top / this.scale + 5) break;
      ellipse(c, x, y, 9, 9, '#a9622580');
      ellipse(c, x, y - 2, 7, 7, '#fffccc');
    }
    for (const q of g.targets) {
      const { x, y } = q;
      if (!g.boss && !this.inView(q)) continue;
      if (goal === 'hug') {
        this.paint('heart', x, y + 80, 90 + 12 * Math.sin(t * 8));
        continue;
      }
      if (g.buried && !g.revealed) {
        this.paint('pit', x, y, 125);
        ellipse(c, x, y, 84 + Math.sin(t * 5) * 22, 39, '#fff7b5', 6);
        this.paint('bone', x, y - 8, 58, Math.sin(t * 4) * .3);
        continue;
      }
      const glow = c.createRadialGradient(x, y, 25, x, y, 112);
      glow.addColorStop(0, '#ffffd8'); glow.addColorStop(1, '#fff35b00');
      const pulse = Math.sin(t * 4 + x) * 5;
      this.shadow(x, y + 34, 123, 13 - pulse);
      ellipse(c, x, y, 110, 110, '#fff60000');
      c.fillStyle = glow; c.fill();
      ellipse(c, x, y + 34, 61 + pulse, 22, '#fffdea', 5);
      ellipse(c, x, y + 34, 68 + pulse, 26, '#ffb229', 4);
      if (g.goal === 'bubble') {
        this.paint('bubble', x, y + pulse - 14, 126);
        this.paint('baby' + g.sticker, x, y + pulse - 14, 94, .1 * Math.cos(t * 3));
      } else {
        if (g.goal === 'chest' && g.mission === 'dig') this.paint('pit', x, y + 31, 143);
        if (g.goal === 'door') {
          this.pond(x, y, t, g);
          this.paint('portal', x, y + pulse - 19, 135);
          this.paint(g.targets[0] === q ? 'gem' : 'baby' + g.sticker, x, y + pulse - 11, 64);
        } else {
          const key = goal === 'gem' ? 'gem' + (g.targets.indexOf(q) + g.chapterDone) % 3 : goal;
          this.paint(key, x, y + pulse - 19, goal === 'gate' ? 146 : g.boss ? 116 : 94, pulse * .014);
        }
      }
      if (q === to && y > this.camera.y - this.halfH + this.view.top / this.scale + 128) {
        c.save(); c.translate(x, y - 107 + Math.sin(t * 6) * 8);
        for (const [color, size] of [['#944433', 21], ['#ffbb19', 14], ['#fffadd', 5]] as const) {
          line(c, -21, -8, 0, 9, color, size); line(c, 0, 9, 21, -8, color, size);
        }
        c.restore();
      }
    }
  }

  private balloonVisible(y: number) {
    return y >= this.camera.y - this.halfH + this.view.top / this.scale + 45;
  }

  private arrow(g: Battle) {
    const c = this.c, p = g.player, to = g.target;
    const dx = to.x - p.x, dy = to.y - p.y;
    const safeTop = this.view.top / this.scale;
    const cx = this.camera.x, cy = this.camera.y + safeTop / 2;
    const w = this.halfW, h = this.halfH - safeTop / 2;
    if (this.inView(to)) return;
    const edgeX = w - 65 + Math.sign(dx) * (cx - p.x);
    const edgeY = h - 76 + Math.sign(dy) * (cy - p.y);
    const k = Math.min(edgeX / Math.abs(dx), edgeY / Math.abs(dy));
    if (k >= 1 || !Number.isFinite(k)) return;
    let x = p.x + k * dx, y = p.y + k * dy;
    const balloons = g.drops.filter(drop => drop.kind === 'balloon' && this.balloonVisible(drop.y));
    // Keep the visual hint on the same edge without masking a tappable balloon.
    const clear = (a: number, b: number) => balloons.every(d => Math.hypot(d.x - a, d.y - 20 - b) > 102);
    if (!clear(x, y)) {
      const alongTop = k === edgeY / Math.abs(dy);
      for (const shift of [-112, 112, -224, 224, -336, 336]) {
        const a = x + (alongTop ? shift : 0), b = y + (alongTop ? 0 : shift);
        if (Math.abs(a - cx) < w - 61 && Math.abs(b - cy) < h - 61 && clear(a, b)) {
          x = a; y = b; break;
        }
      }
    }
    const angle = Math.atan2(to.y - y, to.x - x);
    c.save(); c.translate(x, y); c.rotate(angle);
    c.lineWidth = 6; c.strokeStyle = '#653d2a'; c.fillStyle = '#ffcb23';
    c.beginPath(); c.moveTo(20, -32); c.lineTo(59, 0); c.lineTo(20, 32); c.closePath(); c.fill(); c.stroke();
    c.restore();
    ellipse(c, x, y, 41, 41, '#653d2a'); ellipse(c, x, y, 36, 36, '#ffbf2f'); ellipse(c, x, y, 31, 31, '#fff5b4');
    this.paint(g.goal === 'bubble' ? 'baby' + g.sticker : g.goal, x, y, 51 + 3 * Math.sin(g.time * 7));
  }

  private danger(g: Battle) {
    const c = this.c;
    for (const v of g.visitors) for (const z of v.zones) {
      const k = 1 - z.left / z.duration;
      const { x, y, radius: r } = z;
      c.save();
      ellipse(c, x, y, r, r, '#a7082890');
      ellipse(c, x, y, r * k, r * k, '#ff342caa');
      ellipse(c, x, y, r, r, '#651528', 11);
      ellipse(c, x, y, r, r, '#ff4539', 7);
      c.setLineDash([9, 9]); ellipse(c, x, y, r - 9, r - 9, '#ffddd2', 3); c.setLineDash([]);
      c.beginPath(); c.arc(x, y, r, -Math.PI / 2, tau * k - Math.PI / 2);
      c.strokeStyle = '#fff093'; c.lineWidth = 5; c.stroke();
      const cy = y - r + 4;
      ellipse(c, x, cy, 22, 22, '#fff0bd');
      ellipse(c, x, cy, 19, 19, '#cc1429');
      line(c, x, cy - 10, x, cy + 2, '#fff6db', 6);
      ellipse(c, x, cy + 10, 3.3, 3.3, '#fff6db');
      c.restore();
    }
  }

  private weapons(g: Battle) {
    const c = this.c;
    for (const s of g.shots) {
      const arc = s.kind === 'boomerang';
      for (const [i, p] of s.trail.entries()) {
        const to = s.trail[i + 1] ?? s;
        c.globalAlpha = (i + 1) / 9;
        line(c, p.x, p.y, to.x, to.y, arc ? '#59fff8' : '#c899ff', i * 2 + 2);
        line(c, p.x, p.y, to.x, to.y, '#fff9c1', i + 1);
      }
      c.globalAlpha = 1;
      this.glow(s.x, s.y, s.evolved ? 91 : 56);
      this.paint(arc ? 'boomerang' : s.evolved ? 'snow' : 'gem1', s.x, s.y, s.evolved ? 77 : 54, s.age * 17);
    }
  }

  private visitors(g: Battle) {
    const c = this.c, t = g.time, p = g.player;
    for (const d of g.drops) {
      if (d.kind === 'balloon') {
        if (!this.balloonVisible(d.y)) continue;
        this.paint('balloon', d.x, d.y + Math.sin(d.age * 4) * 10, 106, Math.sin(t * 3 + d.x) * .13);
        continue;
      }
      const lift = 9 + Math.sin(d.age * 6) * 6, width = d.kind === 'evolution' ? 117 : d.kind === 'bonus' ? 85 : 46;
      this.shadow(d.x, d.y + width * .31, width, lift);
      this.glow(d.x, d.y, width);
      this.paint(d.kind === 'bonus' || d.kind === 'evolution' ? 'chest' : d.kind, d.x, d.y - lift, width, Math.sin(d.age * 5) * .18);
    }
    for (const v of g.visitors) {
      if (v.y < this.camera.y - this.halfH + this.view.top / this.scale + 26) continue;
      const s = v.strike, clock = s?.frozen ? t - s.frame / 60 : t;
      const beat = Math.sin(clock * 4 + v.phase), hop = v.kind === 'hopper' || v.kind === 'sprout';
      const roll = v.kind === 'beetle' || v.kind === 'roller' || v.kind === 'skater';
      const w = v.boss ? 195 : 88 + beat * 3;
      const key = 'visitor-' + (s && !s.flash ? 'surprise-' : '') + v.kind;
      if (v.hidden) {
        this.paint('pit', v.x, v.y + 15, 76);
        this.paint(key, v.x, v.y + 5, 57, 0, false, .46);
        continue;
      }
      const lift = (hop ? 26 : 9) * Math.max(beat, 0) + (s ? 48 * Math.max(0, Math.sin(s.age * 6)) : 0);
      const x = v.x, base = v.y, y = base - lift;
      if (v.joy) c.globalAlpha = Math.min(1, v.joy * 2);
      this.shadow(x, base + w * .35, w, lift);
      const windup = v.zones.length ? .13 : 0;
      if (v.boss) this.glow(x, y, 147, .39);
      this.reaction(key, x, y + windup * 21, w, roll && !windup ? clock * 4 : beat * .13, v.x > p.x, 1 - beat * .07 - windup, s);
      if (v.boss && !v.joy) this.paint('crown', x, y - 86, 90, beat * .1);
      if (v.joy && s && !s.flash) this.paint('heart', x - 14, y - 89 + v.joy * 55, 33);
      if (v.chill && !s) this.paint('snow', x, y, 54, t);
      c.globalAlpha = 1;
    }
  }

  private cape(g: Battle, x: number, y: number) {
    const c = this.c;
    c.save(); c.translate(x, y); c.scale(g.facing, 1); c.rotate(-g.motion.cape);
    const panel = new Path2D('M0 -12 L-53 -18 L-72 -12 L-106 -22 L-90 4 L-105 27 L-53 16 L-39 24 L0 15Z');
    c.fillStyle = '#c4382b'; c.shadowColor = '#1c100888'; c.shadowBlur = 7; c.shadowOffsetY = 7;
    c.fill(panel); c.shadowColor = 'transparent'; c.strokeStyle = '#f6bc61'; c.lineWidth = 2; c.stroke(panel);
    c.clip(panel);
    c.fillStyle = '#f56744'; c.fill(new Path2D('M0 -7L-105 -23L-72 -12L-48 5Z'));
    c.fillStyle = '#892e28'; c.fill(new Path2D('M0 5L-105 27L-53 14L-41 22Z'));
    c.fillStyle = this.grain; c.fill(panel);
    c.setLineDash([4, 5]); line(c, -102, 21, -32, 7, '#ffe4a0', 2);
    c.restore();
  }

  private actors(g: Battle) {
    const c = this.c, t = g.time, p = g.player;
    if (g.mom) {
      this.shadow(g.mom.x, g.mom.y + 40, 128);
      this.paint('hero1', g.mom.x, g.mom.y, 132, .08 * Math.sin(t * 9), g.mom.x < p.x);
    }
    for (let i = g.companions.length - 1; i >= 0; i--) {
      const a = g.companions[i];
      this.shadow(a.x, a.y + 20, 62, 7 * Math.abs(Math.sin(t * 7 + i)));
      this.paint('baby' + a.id, a.x, a.y - 7 * Math.abs(Math.sin(t * 7 + i)), 71, Math.sin(t * 8 + i) * .15, a.x > p.x);
    }
    for (const ghost of g.dash.trail) {
      c.globalAlpha = ghost.life * 1.75;
      const flip = (g.facing < 0) !== (g.hero === 1 || g.hero === 3);
      this.paint('white-hero' + g.hero, ghost.x, ghost.y - ghost.lift, 111 + ghost.life * 122, 0, flip);
      c.globalAlpha = ghost.life * 1.25;
      this.paint('hero' + g.hero, ghost.x, ghost.y - ghost.lift, 100 + ghost.life * 122, 0, flip);
      for (let n = -1; n <= 1; n++) {
        this.paint(n ? 'star' : 'bolt', ghost.x - g.facing * (34 + n * 25),
          ghost.y + n * 49 - ghost.lift, 28, t * 9 + n);
      }
    }
    c.globalAlpha = 1;
    if (g.evolutions.length) {
      const r = 104 + 6 * Math.sin(t * 5);
      this.glow(p.x, p.y, r * 1.65, .6);
      for (let j = 0; j < 8; j++) {
        const a = j * tau / 8 + t;
        const recipe = g.evolutions[j % g.evolutions.length];
        c.beginPath(); c.arc(p.x, p.y, r, a, a + .6);
        c.strokeStyle = recipe.color; c.lineWidth = 6; c.stroke();
        c.strokeStyle = '#fff9e6'; c.lineWidth = 2; c.stroke();
        const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r;
        this.paint(j % 2 ? 'star' : recipe.pair[j % 4 ? 1 : 0], x, y, j % 2 ? 19 : 32, Math.sin(a) * .28);
      }
    }
    if (g.shield > 0 || g.dash.immune) {
      c.globalAlpha = .68;
      this.paint('bubble', p.x, p.y, 175);
      c.globalAlpha = 1;
    }
    if (g.ice) {
      for (const side of [-1, 1]) {
        const x = p.x + side * 22;
        line(c, x, p.y + 42, x - g.velocity.x * .52, p.y + 42 - g.velocity.y * .52, '#e5ffffce', 9);
        line(c, x, p.y + 42, x - g.velocity.x * .52, p.y + 42 - g.velocity.y * .52, '#50b0fe', 3);
      }
    }
    if (g.boost > 0) {
      for (let j = 0; j < 6; j++) line(c, p.x, p.y + j * 7 - 20, p.x - g.velocity.x * .52, p.y - g.velocity.y * .52 + j * 7 - 20, colors[j], 8);
    }
    const { stride, lean } = g.motion, lift = g.lift;
    const a = Math.sin(stride), squash = Math.cos(2 * stride) * (g.moving ? .062 : .016);
    const width = g.boss ? 195 : 158, foot = p.y + width * .39;
    const y = foot - width * .39 * (1 - squash) - lift;
    this.shadow(p.x, foot, width * .91, lift);
    this.cape(g, p.x - g.facing * 19, y + 6);
    const flashing = g.hurt > 1.38 && Math.floor(g.hurt * 23) % 2;
    this.paint((flashing ? 'white-hero' : 'hero') + g.hero, p.x, y, width * (1 + squash * .54),
      lean + g.facing * (g.moving ? .085 : .024) * a, (g.facing < 0) !== (g.hero === 1 || g.hero === 3),
      (1 - squash) / (1 + squash * .54));
    if (g.xpLevel > 1) {
      const badge = g.xpLevel >= 6 ? 'crown' : 'star';
      this.paint(badge, p.x - g.facing * 52, y + 9, 27 + g.xpLevel * 2, -.24 * g.facing);
    }
    if (g.carrying) this.paint(g.carrying, p.x, y - 88, 51, a * .15);
    if (g.powers.eggs || g.eggsFound) {
      c.setLineDash([6, 9]);
      ellipse(c, p.x, p.y, 95, 95, '#ffdc87cc', 3);
      c.setLineDash([]);
      for (const q of g.eggs) {
        this.shadow(q.x, q.y + 25, 45, 14);
        this.glow(q.x, q.y, 55, .81);
        this.paint('egg', q.x, q.y, 43 + g.powers.eggs * 6, a * .25);
      }
    }
  }

  private lighting(g: Battle) {
    if (g.shield > 0) this.glow(g.player.x, g.player.y + 22, 138);
    for (const e of g.effects) {
      if (e.kind === 'dust') continue;
      const fade = 1 - e.age / .65;
      if (e.to) {
        const d = e.kind === 'sun' ? 525 / Math.max(1, distance(e, e.to)) : 1;
        for (let i = 0; i <= 6; i++) this.glow(mix(e.x, e.to.x, i * d / 6), mix(e.y, e.to.y, i * d / 6), 91, fade * .4);
      } else this.glow(e.x, e.y, Math.max(76, e.radius * 1.24), fade * .74);
    }
  }

  private effects(g: Battle) {
    const c = this.c;
    for (const e of g.effects) {
      const { x, y, to, rank, kind } = e, k = e.age / .65, r = e.radius * Math.sqrt(k);
      c.globalAlpha = 1 - k * k;
      if (kind === 'blast') {
        ellipse(c, x, y, r, r, '#ff3131', 17);
        ellipse(c, x, y, r, r, '#fff3ac', 6);
        for (let i = 0; i < 10; i++) this.paint('flame', x + Math.cos(i * tau / 10) * r,
          y + Math.sin(i * tau / 10) * r - k * 71, 37, k * i);
      } else if (kind === 'dust') {
        for (let i = 0; i < 10; i++) {
          const a = rank + (i % 5 - 2) * .55;
          c.save(); c.translate(x + r * Math.cos(a), y + r * Math.sin(a) - i * k * 5); c.rotate(i + 6 * k);
          c.fillStyle = i % 2 ? '#f5dfb1' : '#c89762'; c.fillRect(-3, -5, 6, 11); c.restore();
        }
      } else if (kind === 'meteor') {
        const f = e.age / .4, height = (1 - f * f) * 412;
        this.shadow(x, y, 52 + 133 * f, 55 * (1 - f));
        ellipse(c, x, y, 27 + f * 42, 12 + f * 17, '#ffdc70', 3);
        for (let i = 0; i < 6; i++) line(c, x + height * .38 + i * 6, y - height, x + height * .38 + i * 6 + 65, y - height - 177, colors[i], 7);
        this.glow(x + height * .38, y - height, 111);
        this.paint('meteor', x + height * .38, y - height, 115 + rank * 12, -.3);
      } else if (kind === 'confetti') {
        ellipse(c, x, y + 2, r * .75, r * .75, '#9f5d2f', 6);
        ellipse(c, x, y, r * .75, r * .75, '#fff1aa', 5);
        for (let i = 0; i < (e.radius > 100 ? 33 : 12); i++) {
          const a = i * 2.39, d = (i % 4 + 3) * r / 6;
          c.save(); c.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + 45 * k * k - 24 * Math.sin(k * Math.PI));
          c.rotate(a + k * 6);
          if (!(i % 5)) this.paint('star', 0, 0, 27 - k * 11);
          else {
            const w = 3 + Math.abs(Math.sin(i + k * 9)) * 6;
            c.fillStyle = colors[i % 6]; c.fillRect(-w / 2, -7, w, 14);
            c.fillStyle = '#fff59caa'; c.fillRect(-w / 2, -7, w, 6);
          }
          c.restore();
        }
      } else if (to) {
        const sun = kind === 'sun';
        const scale = sun ? 525 / Math.max(1, distance(e, to)) : 1;
        const nx = x + (to.x - x) * scale, ny = y + (to.y - y) * scale;
        c.beginPath(); c.moveTo(x, y);
        for (let j = 1; j < 10; j++) c.lineTo(mix(x, nx, j / 10), mix(y, ny, j / 10) + (sun ? 0 : Math.sin(j * 13 + k * 6) * 15));
        c.lineTo(nx, ny);
        c.strokeStyle = sun ? '#ff8b29aa' : rank === 3 ? '#ff9340' : '#f6c04e';
        c.lineWidth = (sun ? 38 : 9) * rank; c.stroke();
        c.strokeStyle = sun ? '#ffffa6' : '#fff'; c.lineWidth = (sun ? 17 : 4) * rank; c.stroke();
        this.paint(kind, to.x, to.y, 34 + rank * 12);
      } else if (kind === 'heart') this.paint('heart', x, y - r, 45);
      else {
        const icon = kind === 'boost' ? 'star' : kind;
        ellipse(c, x, y, r, r, kind === 'snow' ? '#d9ffff' : '#fffab7', rank * 4);
        for (let j = 0; j < rank + 3; j++) {
          const a = j * tau / (rank + 3) + k * 3;
          this.paint(icon, x + Math.cos(a) * r, y + Math.sin(a) * r, 35 + rank * 11, a * .17);
        }
      }
      c.globalAlpha = 1;
    }
  }

  follow(g: Battle) {
    const { w, h, top, zoom } = this.view;
    // Frame both sides of the hug, including the warning ring on a narrow phone.
    const near = g.boss ? clamp((1160 - distance(g.boss, g.player)) / 620, 0, 1) : 0;
    const z = this.scale = g.survival ? Math.min(w, h - top) / (Math.min(w, h) < 720 ? 826 : 945) : mix(zoom, Math.min(w, h - top) / 1180, near);
    this.halfW = w / (2 * z); this.halfH = h / (2 * z);
    const aim = (p: number, center: number, half: number) => p + clamp((center - p) * near, 124 - half, half - 124);
    const lead = g.motion.lead;
    this.camera.x = aim(g.player.x, g.boss?.x ?? g.player.x, this.halfW) + lead.x * (1 - near);
    const room = (h - top) / (2 * z);
    // Keep room for the first balloon after a sharp turn on short screens.
    const vertical = clamp(lead.y, Math.min(0, 243 - room), Math.max(0, room - 243));
    this.camera.y = aim(g.player.y, g.boss?.y ?? g.player.y, room) - top * .5 / z + vertical * (1 - near);
  }

  draw(g: Battle) {
    const c = this.c, { w, h } = this.view, z = this.scale;
    const shake = g.trauma ** 2 * 4;
    const image = this.paper.backgrounds[g.world];
    if (this.frame?.image !== image) this.frame = stage(image, w, h, this.paper.grain);
    c.resetTransform();
    c.drawImage(this.frame.back, 0, 0);
    c.setTransform(z, 0, 0, z, w * .5 - this.camera.x * z + shake * Math.sin(g.time * 86),
      h * .5 - this.camera.y * z + shake * Math.cos(g.time * 71) * .64);
    c.lineCap = c.lineJoin = 'round';
    this.ground(g);
    c.save(); c.resetTransform(); c.drawImage(this.frame.front, 0, 0); c.restore();
    if (g.boss) this.arena(g);
    this.atmosphere(g);
    this.lighting(g);
    this.danger(g);
    this.visitors(g);
    this.weapons(g);
    this.effects(g);
    if (g.boss) this.drawBoss(g);
    if (!g.survival) this.targets(g);
    this.actors(g);
    c.save(); c.resetTransform();
    // Repeat the paper wings at 1.3 times the ground speed. The vertical
    // wrap is clipped to the foot of the stage so the centre stays clear.
    const size = Math.min(w * .39, h * .41);
    const pitch = size * 1.15;
    const dx = frac(this.camera.x * z * 1.3 / pitch) * pitch;
    const dy = frac(this.camera.y * z * 1.3 / size) * size;
    for (let x = -dx - pitch; x < w + size; x += pitch) {
      const k = Math.round((x + this.camera.x * z * 1.3) / pitch);
      const side = k % 2 ? 1 : -1;
      const edge = Math.abs(x - w / 2) / w;
      c.save();
      c.translate(x, h); c.scale(side, 1);
      const rise = .32 + clamp((edge - .24) * 1.45, 0, .36);
      c.drawImage(this.foliage, -size * .14, -size * rise, size, size * .75);
      c.globalAlpha = .82 * Math.sin(dy / size * Math.PI);
      c.drawImage(this.foliage, -size * .24, size * (.48 - rise * .57) - dy, size * .76, size * .6);
      c.restore();
    }
    c.restore();
    if (!g.survival) this.arrow(g);
  }
}
