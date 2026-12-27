import { SeededRng } from '@arturo/game-core';
import { floor, heroes, sling, worlds } from './castles';
import type { Game, Cue, Point } from './game';
import { block, dino, fork, light, oval, path, shadow, slime, star, tau, type Art, type Brush } from './paper';
import { Theatre } from './scenery';

type Scrap = Point & {
  vx: number; vy: number; spin: number; size: number; color: string;
  shape: 'shard' | 'strip' | 'star' | 'ring'; life: number;
};
const foil = ['#ffd046', '#fff9a6', '#fb7857', '#32f0ec', '#ff84b4', '#b1e95c'];

export class Effects {
  private scraps: Scrap[] = [];
  constructor(private rng: SeededRng) {}

  reset() { this.scraps.length = 0; }

  burst(cue: Cue, p: Point, strength: number) {
    if (cue === 'stretch' || cue === 'jump' || cue === 'extra') return;
    if (cue === 'win') this.reset();
    const blast = cue === 'tnt' || cue === 'rex';
    const glitter = blast || cue === 'pop' || cue === 'win';
    const palette = cue === 'ice' || cue === 'raptor' ? ['#aeffff', '#4eccf2', '#efffff'] :
      cue === 'wood' ? ['#ffe2a1', '#ac6136', '#d09051'] :
      cue === 'stone' ? ['#d3cedf', '#838da7'] : glitter ? foil : foil.slice(0, 2);
    const count = cue === 'win' ? 140 : blast ? 90 : strength < 0 ? 6 : glitter ? 48 : 22;
    if (blast) this.scraps.push({ ...p, shape: 'ring', life: .54, size: 12, color: '#ffea86', vx: 0, vy: 0, spin: 0 });
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, tau);
      const speed = this.rng.range(80, cue === 'win' ? 930 : blast ? 640 : 405);
      this.scraps.push({
        ...p, shape: glitter && i % 4 === 0 ? 'star' : cue === 'ice' || cue === 'stone' ? 'shard' : 'strip',
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 140, spin: this.rng.range(-9, 9),
        color: this.rng.pick(palette), size: this.rng.range(4, 13), life: this.rng.range(.55, 1.18),
      });
    }
    if (this.scraps.length > 500) this.scraps.splice(0, this.scraps.length - 500);
  }

  update(game: Game, dt: number) {
    if (game.slow) dt *= .48;
    for (const p of this.scraps) {
      p.life -= dt;
      if (p.shape === 'ring') p.size += dt * 425;
      else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += dt * 830;
      }
    }
    this.scraps = this.scraps.filter(p => p.life > 0);
    if (game.scene !== 'PLAYING') return;
    for (const { body } of game.projectiles) {
      if (body.speed < 3) continue;
      this.scraps.push({
        ...body.position, shape: this.rng.next() > .5 ? 'star' : 'strip',
        vx: this.rng.range(-55, 55), vy: this.rng.range(-70, 70), spin: this.rng.range(3, 9),
        color: game.activeHero === 'raptor' ? '#95fffc' : '#ffe378', size: this.rng.range(4, 10), life: .34,
      });
    }
  }

  draw(c: Brush) {
    for (const s of this.scraps) {
      c.save();
      c.translate(s.x, s.y);
      c.rotate(s.spin * s.life);
      c.globalAlpha = Math.min(1, s.life * 3);
      c.fillStyle = s.color;
      if (s.shape === 'star') star(c, 0, 0, s.size, 5, s.color);
      else if (s.shape === 'ring') {
        shadow(c, 18, 0, '#fff184');
        oval(c, 0, 0, s.size, s.size, '#ffdc611f', s.color, s.life * 20);
      } else if (s.shape === 'shard') {
        c.scale(s.size, s.size);
        path(c, 'M-1 0L.7 -1 0 1Z', s.color + 'bb', '#ffffffe5', .1);
      } else c.fillRect(-s.size, -3, s.size * 1.6, 6);
      c.restore();
    }
  }
}

function cover(c: Brush, art: Art, t: number) {
  light(c, 610, 225, 490, '#ffdd6b44');
  for (const [x, y, r] of [[313, 143, 23], [375, 93, 10], [903, 121, 20], [946, 176, 12], [410, 407, 15], [878, 390, 14]]) {
    c.save();
    c.translate(x, y + Math.sin(x + t * 1.8) * 5);
    c.rotate(Math.cos(x + t) * .32);
    shadow(c, 12, 0, '#ffaf16');
    star(c, 0, 0, r);
    c.restore();
  }
  oval(c, 230, 618, 131, 20, '#241a115c');
  dino(c, art, 'rex', 216, 461 + Math.sin(t * 3) * 4, 351, -.095);
  c.save();
  c.translate(1068, 348);
  c.rotate(.13);
  c.scale(1.5, 1.5);
  fork(c, false, 0, 0, true);
  light(c, 0, -6, 82, '#ffc859ab');
  shadow(c);
  c.drawImage(art('spr_paper_egg'), -52, -62, 104, 104);
  c.shadowColor = 'transparent';
  fork(c, true, 0, 0, true);
  c.restore();
  dino(c, art, 'raptor', 920, 542 + 3 * Math.cos(t * 4), 170, -.15);
  dino(c, art, 'estego', 1120, 545 + 4 * Math.sin(t * 4), 200, .12);
}

// A short, repeating gesture demonstrates the pull without requiring reading.
function gesture(c: Brush, t: number) {
  const phase = (t % 6) - 4.5;
  if (phase <= 0) return;
  const progress = Math.min(1, phase);
  c.save();
  c.globalAlpha = Math.min(1, phase * 4, (1.5 - phase) * 3);
  c.translate(sling.x - 110 * progress, sling.y + 24 + 55 * progress);
  c.rotate(-.43);
  shadow(c, 6, 4);
  path(c, 'M0 25V0 Q6 -10 12 0V15 Q19 10 23 17 Q30 14 34 21 Q44 18 44 31 L40 54 H8 L-10 33 Q-13 22 -6 22Z',
    '#fff8da', '#724428', 3);
  path(c, 'M7 48H42V62H7Z', '#d84c2a', '#724428', 3);
  star(c, 32, 55, 6);
  c.restore();
}

function launcher(c: Brush, game: Game, art: Art) {
  const { x, y } = sling;
  const bob = (n: number) => Math.pow(Math.max(0, Math.sin(game.clock * 4 + n * 2)), 3) * 17;
  const start = game.flying || game.hop ? 0 : 1;
  for (let i = start; i < game.birdsLeft; i++) {
    const hero = heroes[(game.world + game.shots + i) % 3];
    const back = Math.min(1, Math.max(0, ((game.pull?.y ?? 0) - 25) / 40));
    const shift = game.hop && i ? game.hopProgress : 0;
    const px = 157 - (i - start - shift) * 91 - back * (i === 1 ? 49 : 26);
    const py = floor - (hero === 'estego' ? 34 : 43);
    oval(c, px, floor - 1, 39, 6, '#2e160b70');
    if (!i && game.hop) {
      const t = game.hopProgress;
      dino(c, art, hero, px + (x - px) * t, py + (y - py) * t - Math.sin(Math.PI * t) * 90, 94 + t * 20, t - 1);
    } else dino(c, art, hero, px, py + back * 12 - bob(i) * (1 - back), 92 - back * 20);
  }
  c.save();
  c.translate(x, y);
  oval(c, 0, floor - y, 65, 8, '#2e160b80');
  const dx = game.pull?.x ?? 0;
  const dy = game.pull?.y ?? 0;
  fork(c, false, dx, dy, game.ready);
  if (game.ready) {
    light(c, dx, dy, 89, '#ffea785c');
    dino(c, art, game.activeHero, dx, dy - 14, 120, dx / 650);
  }
  fork(c, true, dx, dy, game.ready);
  c.restore();
  if (game.ready && !game.pull) gesture(c, game.clock);
  if (game.pull && Math.hypot(dx, dy) >= 18) {
    const pieces = [...game.pieces.values()];
    for (let i = 4; i <= 76; i += 2) {
      const p = game.arc(i);
      if (p.y > floor - 31 || p.x > 1240) break;
      if (p.x < x + 80 && dx < -50) continue;
      const hit = pieces.some(({ body, w, h }) => {
        const vx = p.x - body.position.x, vy = p.y - body.position.y;
        const cos = Math.cos(body.angle), sin = Math.sin(body.angle);
        const horizontal = Math.max(0, Math.abs(vx * cos + vy * sin) - w / 2);
        const vertical = Math.max(0, Math.abs(vy * cos - vx * sin) - h / 2);
        return Math.hypot(horizontal, vertical) <= 35;
      });
      light(c, p.x, p.y, hit ? 30 : 14, '#ffce39a6');
      if (hit) {
        star(c, p.x, p.y, 13);
        break;
      }
      const r = 5.5 - i * .04;
      oval(c, p.x, p.y, r, r, '#ffcf51', '#fff7b1', 1.6);
    }
  }
}

export function paint(c: Brush, game: Game, fx: Effects, art: Art, stage: Theatre) {
  const menu = game.scene === 'MENU' || game.scene === 'MAP';
  const world = menu ? 0 : game.world;
  const t = game.clock;
  const scale = Math.min(c.canvas.width / 1280, c.canvas.height / 720);
  const w = c.canvas.width / scale, h = c.canvas.height / scale;
  c.save();
  c.scale(scale, scale);
  c.translate((w - 1280) / 2, (h - 720) * .6);
  c.lineCap = c.lineJoin = 'round';
  stage.sky(c, world, game.scene === 'MAP' ? 'bg_paper_world3' : worlds[world].bg, w, h, game.cameraX, t, menu);
  c.save();
  if (menu) {
    stage.ground(c, 620);
    if (game.scene === 'MENU') cover(c, art, t);
  } else {
    c.translate(640 + Math.sin(t * 124) * game.shake, 360 + Math.cos(t * 177) * game.shake);
    c.scale(game.zoom, game.zoom);
    c.translate(-640 - game.cameraX, -360 - game.cameraY);
    stage.ground(c);
    launcher(c, game, art);
    let i = 0;
    for (const piece of game.pieces.values()) {
      const { body, kind, w, h } = piece;
      if (kind === 'hero' && game.scene === 'LEVEL_CLEAR') continue;
      const { x, y } = body.position;
      if (y + h / 2 > floor - 9) oval(c, x, floor - 1, w * .59, 5, '#2514077a');
      c.save();
      c.translate(x, y);
      if (kind === 'hero') {
        if (game.activeHero === 'estego' && game.abilityUsed) {
          light(c, 0, 0, 103, '#ffe742');
          oval(c, 0, 0, 48, 48, '#ffce4d56', '#fff3a0', 5);
        }
      } else {
        c.rotate(body.angle);
        if (kind === 'target') {
          if (game.level === 7 && piece.origin.y === floor - 27) {
            c.translate(0, 5);
            c.scale(.83, .8);
          }
          slime(c, t + i, !!(i % 2));
          i++;
        } else block(c, piece);
      }
      c.restore();
    }
    if (game.scene !== 'LEVEL_CLEAR') {
      fx.draw(c);
      for (const { body, w } of game.projectiles) {
        const { x, y } = body.position;
        const tilt = Math.atan2(body.velocity.y, Math.abs(body.velocity.x) + 2) * .45;
        dino(c, art, game.activeHero, x, y, w * 1.39, body.angle + tilt);
      }
    }
  }
  c.restore();
  stage.front(c, w, h, game.cameraX);
  if (game.scene === 'LEVEL_CLEAR') fx.draw(c);
  c.restore();
}
