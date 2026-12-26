import type Phaser from 'phaser';
import { distance } from './adventure';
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

  tappedTarget(game: Battle, x: number, y: number) {
    const { w, h } = this.view;
    const z = this.scale;
    const worldX = this.camera.x + (x / innerWidth - .5) * w / z;
    const worldY = this.camera.y + (y / innerHeight - .5) * h / z;
    return game.targets.find(p => Math.hypot(p.x - worldX, p.y - 17 - worldY) < 110) ?? game.target;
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
    grad.addColorStop(0, theme.land[1]); grad.addColorStop(.46, theme.land[0]); grad.addColorStop(1, theme.land[1]);
    c.fillStyle = grad; c.fillRect(x - w - 10, y - h - 10, 2 * w + 20, 2 * h + 20);
    const startX = Math.floor((x - w - 160) / 233), endX = Math.ceil((x + w + 160) / 233);
    const startY = Math.floor((y - h - 140) / 198), endY = Math.ceil((y + h + 180) / 198);
    for (let i = startX; i < endX; i++) for (let j = startY; j < endY; j++) {
      const seed = i * 932 + j * 47, px = i * 233 + rand(seed) * 155, py = j * 198 + rand(seed + 1) * 121;
      if (g.world === 4) {
        const a = i * 233, b = j * 198;
        c.fillStyle = rand(seed) > .5 ? '#fffffe22' : '#572d9a13';
        c.beginPath(); c.roundRect(a, b, 230, 195, 17); c.fill();
        this.paint('star', a, b, 21, .14);
      } else {
        ellipse(c, px, py, 90 + 65 * rand(seed), 40, theme.shade + '11');
        ellipse(c, px + 77, py + 20, 88, 31, '#ffffff1d');
      }
      if (rand(seed + 22) > .91) this.pond(px + 35, py - 75, time + seed, g);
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
    c.lineWidth = 170; c.strokeStyle = theme.path + 'ce'; c.stroke();
    c.setLineDash([14, 57, 9, 92]); c.lineWidth = 11; c.strokeStyle = '#fff6'; c.stroke(); c.setLineDash([]);
    for (let i = startX; i < endX; i++) for (let j = startY; j < endY; j++) {
      const seed = i * 932 + j * 47, px = i * 233 + rand(seed) * 155, py = j * 198 + rand(seed + 1) * 121;
      if (rand(seed + 6) < .36) continue;
      const big = rand(seed + 8) > .66;
      const size = (big ? 201 : 146) * (.7 + rand(seed + 2) * .6);
      // Fade scenery under the characters instead of making whole plants pop in and out.
      c.globalAlpha = Math.max(.16, Math.min(.88, (Math.hypot(px - g.player.x, py - size * .35 - g.player.y) - 55) / 127));
      this.shadow(px, py, size * .86);
      this.paint('prop' + g.world + Number(big), px, py - size * .45, size, Math.sin(seed + time) * .025);
      c.globalAlpha = 1;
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
      ellipse(c, b.x, b.y, 495, 495, '#fffae52b');
      c.setLineDash([11, 23]); ellipse(c, b.x, b.y, 477, 477, '#fff8', 8); c.setLineDash([]);
    }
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
    this.paint('baby' + (g.world * 9 + 8), b.x, b.y - 14 + Math.sin(t * 3) * 6 - bounce * 60, 230,
      Math.sin(t * 3) * .06 + bounce * .29, b.x > g.player.x, 1 + Math.sin(t * 4) * .05 + bounce * .13);
    for (let j = 0; j < 3; j++) {
      c.globalAlpha = b.hugs > j ? 1 : .42;
      this.paint('heart', b.x + 39 * (j - 1), b.y - 130, 37);
    }
    c.globalAlpha = 1;
  }

  private targets(g: Battle) {
    const c = this.c, p = g.player, t = g.time, to = g.target;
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
        } else this.paint(g.goal, x, y + pulse - 19, g.goal === 'gate' ? 146 : 94, pulse * .014);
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
    if (Math.abs(to.x - cx) < w - 44 && Math.abs(to.y - cy) < h - 40) return;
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
    this.paint('hero' + g.hero, p.x - 8 * g.facing, y, 139 + 3 * a, g.facing * (g.moving ? .1 : .035) * a, g.facing < 0, 1 - a * .047);
    if (g.carrying) this.paint(g.carrying, p.x, y - 83, 51, a * .15);
    if (g.powers.eggs) {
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
    const near = g.boss ? Math.max(0, Math.min(1, (1090 - distance(g.boss, g.player)) / 550)) : 0;
    const z = this.scale = zoom * (1 - near * (w < h ? .31 : .25));
    this.halfW = w / (2 * z); this.halfH = h / (2 * z);
    this.camera.x = mix(g.player.x, g.boss?.x ?? g.player.x, near * .5);
    this.camera.y = mix(g.player.y, g.boss?.y ?? g.player.y, near * .5) - Math.min(top * .5, h * .16) / z;
    const shake = Math.sin(g.time * 86) * g.shake * 14;
    c.setTransform(z, 0, 0, z, w * .5 - this.camera.x * z + shake, h * .5 - this.camera.y * z);
    c.lineCap = c.lineJoin = 'round';
    this.ground(g);
    this.visitors(g);
    if (g.boss) this.drawBoss(g);
    this.targets(g);
    this.actors(g);
    this.effects(g);
    this.atmosphere(g);
    this.arrow(g);
  }
}
