import type Phaser from 'phaser';
import { clamp, distance, type Point } from './adventure';
import type { Battle } from './battle';
import { icons, source } from './icons';

const colors = ['#ff4485', '#ff8c39', '#ffea4f', '#73ff64', '#48eaff', '#aa68ff'];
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

export async function makeTextures() {
  const textures: Record<string, HTMLCanvasElement> = {};
  await Promise.all(Object.keys(icons).map(async key => {
    const img = new Image();
    img.src = source(key);
    await img.decode();
    // Decode vectors once. Drawing SVGs directly at constantly changing sizes is expensive on tablet.
    const texture = document.createElement('canvas');
    const scale = key.startsWith('baby') && Number(key.slice(4)) % 9 === 8 ? 2 : 1;
    texture.width = img.width * scale;
    texture.height = img.height * scale;
    texture.getContext('2d')!.drawImage(img, 0, 0, texture.width, texture.height);
    textures[key] = texture;
  }));
  return textures;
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

  constructor(scene: Phaser.Scene, private textures: Awaited<ReturnType<typeof makeTextures>>) {
    this.screen = scene.textures.createCanvas('adventure', this.view.w, this.view.h)!;
    this.c = this.screen.getContext();
    this.image = scene.add.image(0, 0, 'adventure').setOrigin(0);
  }

  resize() {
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
    const img = this.textures[key];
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

  private shadow(x: number, y: number, w: number) {
    ellipse(this.c, x, y, w * .4, w * .117, '#21376133');
    ellipse(this.c, x, y, w * .29, w * .074, '#16374925');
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
    const c = this.c, { x, y } = this.camera, w = this.halfW, h = this.halfH, { theme, time } = g;
    const grad = c.createLinearGradient(x, y - h, x + .26 * w, y + h);
    const evening = g.level % 3 === 2, festival = g.level % 3 === 0;
    grad.addColorStop(0, evening ? theme.shade : theme.land[1]);
    grad.addColorStop(.46, evening ? theme.land[1] : theme.land[0]);
    grad.addColorStop(1, evening ? theme.water : theme.land[1]);
    c.fillStyle = grad; c.fillRect(x - w - 10, y - h - 10, 2 * w + 20, 2 * h + 20);
    const startX = Math.floor((x - w - 160) / 233), endX = Math.ceil((x + w + 160) / 233);
    const startY = Math.floor((y - h - 140) / 198), endY = Math.ceil((y + h + 180) / 198);
    for (let i = startX; i < endX; i++) for (let j = startY; j < endY; j++) {
      const seed = i * 932 + j * 47 + g.level * 131, px = i * 233 + rand(seed) * 155, py = j * 198 + rand(seed + 1) * 121;
      if (g.boss && (Math.hypot(g.boss.x - px, g.boss.y - py) < 633 || rand(seed + 5) < .57)) continue;
      if (g.world === 4) {
        const a = i * 233, b = j * 198;
        c.fillStyle = rand(seed) > .5 ? '#fffffe22' : '#572d9a13';
        c.beginPath(); c.roundRect(a, b, 230, 195, 17); c.fill();
        this.paint('star', a, b, 21, .14);
      } else {
        ellipse(c, px, py, 90 + 65 * rand(seed), 40, theme.shade + '11');
        ellipse(c, px + 77, py + 20, 88, 31, '#ffffff1d');
      }
      if (!g.boss && rand(seed + 22) > .94) this.pond(px + 35, py - 75, time + seed, g);
      for (let k = 0; k < 4; k++) {
        const a = px + rand(seed + 4 + k) * 165 - 59, b = py + rand(seed - 4 - k) * 142 - 44;
        if (g.world === 2 || g.world === 3) {
          line(c, a, b, a + 14, b - 4, '#ffffff72', 6);
          line(c, a + 8, b + 8, a + 30, b + 5, theme.shade + '35', 4);
        } else {
          if (g.world === 4) {
            line(c, a - 3, b, a + 5, b, '#fff6', 3);
            line(c, a + 1, b - 4, a + 1, b + 4, '#fff6', 3);
          } else if (rand(seed + k) > .68) {
            const hue = rand(seed + 2) > .5 ? '#ff8b76' : '#fffad3';
            for (let j = 0; j < 5; j++) ellipse(c, a + 6 * Math.cos(j * tau / 5), b + 5 * Math.sin(j * tau / 5), 4, 4, hue);
            ellipse(c, a, b, 4, 4, '#ffc635');
          } else {
            line(c, a, b, a - 7, b - 9, theme.shade + '50', 5);
            line(c, a, b, a + 6, b - 13, theme.shade + '57', 5);
            ellipse(c, a + 14, b - 5, 4, 3, '#ffffefa9');
          }
        }
      }
    }
    // Follow the curve through neighbouring landmarks, including across chapter boundaries.
    const start = Math.max(0, g.mark - 6), end = Math.min(g.route.length, g.mark + 5);
    c.beginPath();
    c.moveTo(start ? g.route[start - 1].x : -1200, start ? g.route[start - 1].y : -95);
    for (let i = start; i < end; i++) {
      const a = g.route[i - 1] ?? { x: -1200, y: -95 }, b = g.route[i], mid = (a.x + b.x) * .5;
      c.bezierCurveTo(mid, a.y, mid, b.y, b.x, b.y);
    }
    c.lineWidth = 183; c.strokeStyle = theme.shade + '27'; c.stroke();
    c.lineWidth = 170; c.strokeStyle = evening ? '#45376b80' : theme.path + 'ce'; c.stroke();
    if (evening || festival) {
      c.lineWidth = 144; c.strokeStyle = evening ? '#bceeff38' : '#ffae6c66'; c.stroke();
    }
    c.setLineDash([14, 57, 9, 92]); c.lineWidth = 11; c.strokeStyle = '#fff6'; c.stroke(); c.setLineDash([]);
    for (let i = startX; i < endX; i++) for (let j = startY; j < endY; j++) {
      const seed = i * 932 + j * 47 + g.level * 131, px = i * 233 + rand(seed) * 155, py = j * 198 + rand(seed + 1) * 121;
      if (rand(seed + 6) < .44 || (g.boss && Math.hypot(g.boss.x - px, g.boss.y - py) < 646)) continue;
      const big = rand(seed + 8) > .66;
      const size = (big ? 201 : 146) * (.7 + rand(seed + 2) * .6);
      // Fade scenery under the characters instead of making whole plants pop in and out.
      c.globalAlpha = Math.max(.16, Math.min(.88, (Math.hypot(px - g.player.x, py - size * .35 - g.player.y) - 55) / 127));
      this.shadow(px, py, size * .86);
      this.paint('prop' + g.world + Number(big), px, py - size * .45, size, Math.sin(seed + time) * .025);
      if (evening && big) {
        ellipse(c, px, py - 53, 38 + 4 * Math.sin(seed + time), 38, '#ffef7866');
        this.paint('fly', px, py - 53, 41, Math.sin(seed + time) * .3);
      }
      c.globalAlpha = 1;
    }
    if (festival && !g.boss) {
      // The trail to the party is lined with strings of triangular pennants.
      for (let i = start; i < end; i++) {
        const m = g.route[i], y0 = m.y + (i % 2 ? 252 : -252);
        if (Math.abs(m.x - x) > w + 230 || Math.abs(y0 - y) > h + 100) continue;
        c.globalAlpha = .68;
        for (const dir of [-1, 1]) {
          line(c, m.x + dir * 180, y0 - 70, m.x + dir * 180, y0 + 65, '#593861', 8);
          ellipse(c, m.x + dir * 180, y0 - 75, 12, 12, '#ffe54a');
        }
        for (let j = 0; j < 8; j++) {
          const x0 = m.x - 180 + j * 45, a = y0 - 70 + 39 * Math.sin(j * Math.PI / 8);
          const b = y0 - 70 + 39 * Math.sin((j + 1) * Math.PI / 8);
          line(c, x0, a, x0 + 45, b, '#593861', 5);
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
    if (g.boss) {
      const b = g.boss;
      ellipse(c, b.x, b.y, 547, 547, theme.shade + 'ac');
      ellipse(c, b.x, b.y, 530, 530, theme.land[0]);
      ellipse(c, b.x, b.y, 520, 520, '#fffcea', 9);
      const floor = c.createRadialGradient(b.x, b.y, 70, b.x, b.y, 511);
      floor.addColorStop(0, '#fffde4'); floor.addColorStop(1, theme.land[1]);
      c.beginPath(); c.arc(b.x, b.y, 509, 0, tau); c.fillStyle = floor; c.fill();
      this.emblem(g);
      c.setLineDash([11, 23]); ellipse(c, b.x, b.y, 477, 477, '#fff9', 8); c.setLineDash([]);
      for (let j = 0; j < 24; j++) {
        const a = j * tau / 24 + time * .04;
        this.paint(j % 3 ? 'star' : 'heart', b.x + Math.cos(a) * 529, b.y + Math.sin(a) * 529, 42, a + Math.PI / 2);
      }
    }
  }

  private emblem(g: Battle) {
    const c = this.c, b = g.boss!;
    c.save();
    c.translate(b.x, b.y);
    c.globalAlpha = .21;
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
    c.globalAlpha = .16;
    this.paint('cloud', x + frac(-x / 2050 + t * .033) * 2100 - 1050, y + h * .68 + Math.sin(y * .002) * 80, 410);
    this.paint('cloud', x + frac(-x / 1760 + t * .028 + .5) * 1900 - 900, y - h * .7, 335);
    c.globalAlpha = 1;
  }

  private drawBoss(g: Battle) {
    const b = g.boss!, c = this.c, t = g.time;
    for (const h of b.hazards) {
      const warn = h.age < 0;
      const color = warn ? '#ff8b23' : '#ed4e92';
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
      if (g.world !== 1) this.paint(['sun', 'fly', 'roller', 'snow', 'music'][g.world], h.x, h.y, 59, warn ? Math.sin(t * 23) * .2 : t * 2);
    }
    this.shadow(b.x, b.y + 73, 226);
    const bounce = Math.max(0, 1 - (g.time - g.lastHug)) * Math.sin((g.time - g.lastHug) * 9);
    this.paint('baby' + (g.world * 9 + 8), b.x, b.y - 14 + Math.sin(t * 3) * 6 - bounce * 60, 255,
      Math.sin(t * 3) * .06 + bounce * .29, b.x > g.player.x, 1 + Math.sin(t * 4) * .05 + bounce * .13);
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
      ellipse(c, x, y, 9, 9, '#a9622580');
      ellipse(c, x, y - 2, 7, 7, '#fffccc');
    }
    for (const q of g.targets) {
      const { x, y } = q;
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
      if (q === to) {
        c.save(); c.translate(x, y - 107 + Math.sin(t * 6) * 8);
        for (const [color, size] of [['#944433', 21], ['#ffbb19', 14], ['#fffadd', 5]] as const) {
          line(c, -21, -8, 0, 9, color, size); line(c, 0, 9, 21, -8, color, size);
        }
        c.restore();
      }
    }
  }

  private arrow(g: Battle) {
    const c = this.c, p = g.player, to = g.target;
    const dx = to.x - p.x, dy = to.y - p.y;
    const safeTop = this.view.top / this.scale;
    const cx = this.camera.x, cy = this.camera.y + safeTop / 2;
    const w = this.halfW, h = this.halfH - safeTop / 2;
    if (Math.abs(to.x - cx) < w - 28 && Math.abs(to.y - cy) < h - 24) return;
    const edgeX = w - 65 + Math.sign(dx) * (cx - p.x);
    const edgeY = h - 65 + Math.sign(dy) * (cy - p.y);
    const k = Math.min(edgeX / Math.abs(dx), edgeY / Math.abs(dy));
    if (k >= 1 || !Number.isFinite(k)) return;
    const x = p.x + k * dx, y = p.y + k * dy;
    const angle = Math.atan2(dy, dx);
    c.save(); c.translate(x, y); c.rotate(angle);
    c.lineWidth = 6; c.strokeStyle = '#63376b'; c.fillStyle = '#ffcb23';
    c.beginPath(); c.moveTo(20, -32); c.lineTo(59, 0); c.lineTo(20, 32); c.closePath(); c.fill(); c.stroke();
    c.restore();
    ellipse(c, x, y, 41, 41, '#63376b'); ellipse(c, x, y, 36, 36, '#ffbf2f'); ellipse(c, x, y, 31, 31, '#fff5b4');
    this.paint(g.goal === 'bubble' ? 'baby' + g.sticker : g.goal, x, y, 51 + 3 * Math.sin(g.time * 7));
  }

  private visitors(g: Battle) {
    const c = this.c, t = g.time, p = g.player;
    for (const d of g.drops) {
      if (d.kind === 'balloon') {
        this.paint('balloon', d.x, d.y + Math.sin(d.age * 4) * 10, 106, Math.sin(t * 3 + d.x) * .13);
        continue;
      }
      this.paint(d.kind === 'bonus' ? 'chest' : d.kind, d.x, d.y + Math.sin(d.age * 6) * 5, d.kind === 'bonus' ? 72 : 38, d.age * .2);
    }
    for (const v of g.visitors) {
      const beat = Math.sin(t * 4 + v.phase), hop = v.kind === 'hopper' || v.kind === 'sprout';
      const roll = v.kind === 'beetle' || v.kind === 'roller' || v.kind === 'skater';
      const w = 74 + beat * 4;
      this.shadow(v.x, v.y + 23, w);
      if (v.hidden) {
        this.paint('pit', v.x, v.y + 15, 76);
        this.paint(v.kind, v.x, v.y + 5, 57, 0, false, .46);
        continue;
      }
      const y = v.y - (hop ? 26 : 9) * Math.max(beat, 0);
      if (v.joy) c.globalAlpha = Math.min(1, v.joy * 2);
      this.paint(v.kind, v.x, y, w, roll && !v.joy ? t * 4 : beat * .13, v.x > p.x, 1 - beat * .07);
      if (v.joy) this.paint('heart', v.x, y - 90 + v.joy * 55, 38);
      if (v.chill) this.paint('snow', v.x, y, 54, t);
      c.globalAlpha = 1;
    }
  }

  private actors(g: Battle) {
    const c = this.c, t = g.time, p = g.player;
    if (g.mom) {
      this.shadow(g.mom.x, g.mom.y + 40, 128);
      this.paint('hero1', g.mom.x, g.mom.y, 132, .08 * Math.sin(t * 9), g.mom.x > p.x);
    }
    for (let i = g.companions.length - 1; i >= 0; i--) {
      const a = g.companions[i];
      this.shadow(a.x, a.y + 20, 62);
      this.paint('baby' + a.id, a.x, a.y - 7 * Math.abs(Math.sin(t * 7 + i)), 71, Math.sin(t * 8 + i) * .15, a.x > p.x);
    }
    if (g.shield > 0) {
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
    const a = Math.sin(t * (g.moving ? 13 : 4));
    this.shadow(p.x, p.y + 46, 115);
    const y = p.y - (g.moving ? Math.abs(a) * 11 : a * 3);
    this.paint('hero' + g.hero, p.x - 8 * g.facing, y, (g.boss ? 165 : 139) + 3 * a, g.facing * (g.moving ? .1 : .035) * a, g.facing < 0, 1 - a * .047);
    if (g.carrying) this.paint(g.carrying, p.x, y - 83, 51, a * .15);
    if (g.powers.eggs || g.eggsFound) {
      ellipse(c, p.x, p.y, 95, 95, '#fffadaad', 3);
      for (const q of g.eggs) this.paint('egg', q.x, q.y, 36 + g.powers.eggs * 6, a * .25);
    }
  }

  private effects(g: Battle) {
    const c = this.c;
    for (const e of g.effects) {
      const { x, y, to, rank, kind } = e, k = e.age / .65, r = e.radius * Math.sqrt(k);
      c.globalAlpha = 1 - k * k;
      if (kind === 'confetti') {
        ellipse(c, x, y, r * .75, r * .75, '#fffae5', 4);
        for (let i = 0; i < (e.radius > 100 ? 29 : 11); i++) {
          const a = i * 2.39, d = (i % 4 + 3) * r / 6;
          c.fillStyle = colors[i % 6];
          c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d + 32 * k * k, 7, 10);
        }
      } else if (to) {
        const sun = kind === 'sun';
        const scale = sun ? 525 / Math.max(1, distance(e, to)) : 1;
        const nx = x + (to.x - x) * scale, ny = y + (to.y - y) * scale;
        c.beginPath(); c.moveTo(x, y);
        for (let j = 1; j < 10; j++) c.lineTo(mix(x, nx, j / 10), mix(y, ny, j / 10) + (sun ? 0 : Math.sin(j * 13 + k * 6) * 15));
        c.lineTo(nx, ny);
        c.strokeStyle = sun ? '#ff8b29aa' : rank === 3 ? '#ac59ff' : '#16c5ff';
        c.lineWidth = (sun ? 38 : 9) * rank; c.stroke();
        c.strokeStyle = sun ? '#ffffa6' : '#fff'; c.lineWidth = (sun ? 17 : 4) * rank; c.stroke();
        this.paint(kind, to.x, to.y, 34 + rank * 12);
      } else if (kind === 'heart') this.paint('heart', x, y - r, 45);
      else {
        const icon = kind === 'boost' ? 'star' : kind;
        ellipse(c, x, y, r, r, kind === 'snow' ? '#d9ffff' : '#fffab7', rank * 4);
        for (let j = 0; j < rank + 3; j++) {
          const a = j * tau / (rank + 3) + k * 3;
          this.paint(icon, x + Math.cos(a) * r, y + Math.sin(a) * r - (kind === 'meteor' ? 130 * (1 - k) : 0), 35 + rank * 11, a * .17);
        }
      }
      c.globalAlpha = 1;
    }
  }

  draw(g: Battle) {
    const c = this.c, { w, h, top, zoom } = this.view;
    // Frame both sides of the hug, including the warning ring on a narrow phone.
    const near = g.boss ? clamp((1160 - distance(g.boss, g.player)) / 620, 0, 1) : 0;
    const z = this.scale = mix(zoom, Math.min(w, h - top) / 1180, near);
    this.halfW = w / (2 * z); this.halfH = h / (2 * z);
    const aim = (p: number, center: number, half: number) => p + clamp((center - p) * near, 124 - half, half - 124);
    this.camera.x = aim(g.player.x, g.boss?.x ?? g.player.x, this.halfW);
    this.camera.y = aim(g.player.y, g.boss?.y ?? g.player.y, (h - top) / (2 * z)) - top * .5 / z;
    const shake = Math.sin(g.time * 86) * g.shake * 14;
    c.setTransform(z, 0, 0, z, w * .5 - this.camera.x * z + shake, h * .5 - this.camera.y * z);
    c.lineCap = c.lineJoin = 'round';
    this.ground(g);
    this.atmosphere(g);
    this.visitors(g);
    this.effects(g);
    if (g.boss) this.drawBoss(g);
    this.targets(g);
    this.actors(g);
    this.arrow(g);
  }
}
