import Phaser from 'phaser';
import { drawings, svg, uri } from './art';
import { crystal } from './scenery';
import { Battle, type Point } from './battle';

const rainbow = [0xff4b71, 0xff9525, 0xffee32, 0x7aff66, 0x42ebff, 0xb778ff];
const extras = {
  crystal: svg(140,130,`<g transform="translate(68 112)">${crystal}
    <g transform="rotate(-34)scale(.62)">${crystal}</g>
    <g transform="rotate(32)scale(.72)">${crystal}</g></g>`),
  pond: svg(240,110,`<path d="M32 44C28 19 75 4 109 18C154 29 166 4 202 20C255 48 203 93 161 89C121 84 92 116 38 94Q-17 73 32 44Z"
     fill="#3fdadf" stroke="#148f82" stroke-width="8"/>
    <path d="M57 44C81 13 113 58 179 36Q217 34 193 60Q136 61 88 78Q12 86 57 44" fill="#22b6da"/>
    <path d="M61 35L83 32 M115 72L140 69 M125 36L159 32" fill="none" stroke="#bbfaff" stroke-width="6"/>
    <path d="M37 73A31 18 0 1 1 43 90L61 75Z" fill="#9bdd37" stroke="#27994a" stroke-width="4"/>
    <path d="M67 71Q44 72 40 49L56 52L63 37L74 53L91 45Q88 70 67 71" fill="#ff9dd2" stroke="#aa457b" stroke-width="4"/>
    <circle cx="65" cy="61" r="7" fill="#ffed84"/>`),
};

export async function makeTextures(background: string) {
  return Promise.all(Object.entries({ ...drawings, ...extras, meadow: background }).map(async ([name, source]) => {
    const img = new Image();
    img.src = name === 'meadow' ? source : uri(source);
    await img.decode();
    return { name, img };
  }));
}

export class Renderer {
  private floor: Phaser.GameObjects.Image;
  private ground: Phaser.GameObjects.Graphics;
  private fx: Phaser.GameObjects.Graphics;
  private sprites: Phaser.GameObjects.Image[] = [];
  private used = 0;

  constructor(private scene: Phaser.Scene, textures: Awaited<ReturnType<typeof makeTextures>>) {
    for (const { name, img } of textures) scene.textures.addImage(name, img);
    const meadow = scene.textures.get('meadow').getSourceImage() as HTMLImageElement;
    for (const [id, filter] of [['forest','hue-rotate(70deg) saturate(1.35) brightness(.84)'],
      ['summit','hue-rotate(-48deg) saturate(1.5)']]) {
      const texture = scene.textures.createCanvas(id, meadow.width, meadow.height)!;
      const ctx = texture.getContext();
      ctx.filter = filter;
      ctx.drawImage(meadow, 0, 0);
      // Also tint on devices without Canvas filter support.
      ctx.fillStyle = id === 'forest' ? '#00937548' : '#f78b2b65';
      ctx.fillRect(0, 0, meadow.width, meadow.height);
      texture.refresh();
    }
    this.floor = scene.add.image(0, 0, 'meadow').setOrigin(0);
    this.ground = scene.add.graphics();
    this.fx = scene.add.graphics().setDepth(2);
  }

  private image(name: string, p: Point, w: number, h = w, angle = 0, flip = false) {
    if (this.used === this.sprites.length) this.sprites.push(this.scene.add.image(0, 0, name));
    const sprite = this.sprites[this.used++];
    return sprite.setVisible(true).setTexture(name).setPosition(p.x,p.y).setDisplaySize(w,h)
      .setFlipX(flip).setRotation(angle).setAlpha(1);
  }

  draw(game: Battle) {
    const { level, area, time, player, facing } = game;
    const { width, height } = area;
    const floor = this.floor.setTexture(['meadow','forest','summit'][level-1]);
    floor.setDisplaySize(Math.max(width,height),Math.min(width,height));
    floor.setAngle(width < height ? 90 : 0).setPosition(width < height ? width : 0,0);
    const g = this.ground.clear(), fx = this.fx.clear();
    this.used = 0;
    if (level > 1) {
      for (const [u,v] of [[.11,.28],[.86,.75],[.79,.21],[.23,.87],[.04,.67],[.96,.38]]) {
        const p = { x: u*width, y: v*height };
        if (level === 2 && u > .9) continue;
        if (level === 2) this.image('pond', p, 173, 79, (u - .5) * .5);
        else this.image('crystal', p, 94, 88);
      }
    }
    if (game.wave) {
      const {x,y,age} = game.wave;
      const r = game.waveRadius;
      g.lineStyle(20,0xff347d,.5).strokeCircle(x,y,r);
      g.lineStyle(6,0xfff1a2,.95).strokeCircle(x,y,r);
      if (age < 1) g.fillStyle(0xff6a69,.3).fillCircle(x,y,r);
    }
    const meteor = game.meteor;
    if (meteor) {
      const r = game.blastRadius;
      g.fillStyle(0xff8d1c,.29).fillCircle(meteor.x,meteor.y,r);
      g.lineStyle(10,0xff9234,.85).strokeCircle(meteor.x,meteor.y,r);
      g.lineStyle(4,0xfffaac).strokeCircle(meteor.x,meteor.y,r);
      g.lineStyle(3,0xffffff,.8).strokeCircle(meteor.x,meteor.y,r * meteor.time / .85);
      if (meteor.time < .56) {
        const x = meteor.x + meteor.time * 290, y = meteor.y - meteor.time * 490;
        rainbow.forEach((c,i) => fx.lineStyle(7,c).lineBetween(x+i*5-15,y,x+i*5+62,y-125));
        this.image('meteor',{x,y},72);
      }
    }
    for (const d of game.drops) {
      const y = d.y + Math.sin(d.age * 6) * 4;
      g.fillStyle(0xffffb3,.42).fillCircle(d.x,y,25);
      this.image(d.kind === 'apple' ? 'apple' : 'gem'+d.color, { x:d.x,y }, 43);
    }
    for (const e of game.enemies) {
      const boss = e.kind === 'spino', compy = e.kind === 'compy';
      const w = boss ? 239 : compy ? 84 : 68;
      const bounce = Math.sin(time * 6 + e.phase);
      const y = e.y - Math.abs(bounce) * (compy || e.kind === 'bubble' ? 16 : 5);
      g.fillStyle(0x274521,.27).fillEllipse(e.x,e.y+w*.34,w*.78,w*.22);
      this.image(e.kind, {x:e.x,y}, w, w*(boss || compy ? .82 : 1),
        e.kind === 'roller' ? time*4 : bounce*.09, e.x > player.x).setAlpha(e.flash > 0 ? .6 : 1);
    }
    const {x,y} = player;
    g.fillStyle(0x16483c,.37).fillEllipse(x,y+33,81,22);
    g.lineStyle(3,0xfffeae,.62).strokeEllipse(x,y,184,174);
    if (game.invulnerable) {
      const duration = game.superTime ? 3 : 1.5;
      const elapsed = duration - game.invulnerable;
      g.lineStyle(10,0xffffff,Math.max(0,1-elapsed*2)).strokeCircle(x,y,60 + elapsed*300);
      g.fillStyle(0xbaffff,.45).fillCircle(x,y,67);
      rainbow.forEach((color,i) => g.lineStyle(6,color,.85).beginPath()
        .arc(x,y,67,time*3+i*Math.PI/3,time*3+(i+1)*Math.PI/3).strokePath());
    }
    this.image('rex',{x:x-facing*8,y:y+Math.sin(time*10)*(game.moving?5:2)},118,97,game.moving?facing*0.1:0,facing<0);
    for (const egg of game.eggs) {
      g.fillStyle(0xfffb84,.45).fillCircle(egg.x,egg.y,27);
      g.lineStyle(3,0xfffcde).strokeCircle(egg.x,egg.y,23);
      this.image('eggs',egg,43,43,Math.sin(time*6)*.3);
    }
    if (game.bolt.time > 0) {
      const points = game.bolt.points;
      for (let i=1;i<points.length;i++) {
        const a = points[i-1], b = points[i];
        const dx = b.x-a.x, dy = b.y-a.y;
        const length = Math.hypot(dx,dy) || 1;
        const count = Math.max(3, Math.round(length / 24));
        const path = Array.from({length:count+1},(_,j) => {
          const offset = j === 0 || j === count ? 0 : (j%2 ? -1 : 1) * (8+5*Math.sin(j*9));
          return new Phaser.Math.Vector2(a.x+dx*j/count-dy*offset/length,a.y+dy*j/count+dx*offset/length);
        });
        fx.lineStyle(20,0x307bfa,.32).strokePoints(path);
        fx.lineStyle(11,0x00dfff).strokePoints(path);
        fx.lineStyle(5,0xffffff).strokePoints(path);
      }
    }
    for (const b of game.bursts) {
      const t = b.age/.65, r = (b.big?150:73)*Math.sqrt(t);
      fx.lineStyle(6,0xfffbc3,1-t).strokeCircle(b.x,b.y,r*.75);
      for (let i=0;i<(b.big?42:19);i++) {
        const a = i*2.4, d = (i%4+3)*r/6;
        fx.fillStyle(rainbow[i%6],1-t*t).fillRect(b.x+Math.cos(a)*d,b.y+Math.sin(a)*d+32*t*t,6,9);
      }
    }
    for (let i=this.used;i<this.sprites.length;i++) this.sprites[i].setVisible(false);
  }
}
