import {
  Dash, Shot, nextRecipe, rules, separate, unlockedRecipes,
  type Difficulty, type Recipe, type Visitor, type Zone,
} from './combat';
import { Motion, Strike } from './motion';
import { SeededRng } from '@arturo/game-core';
import {
  heroes, worlds, stages, trail, distance, position, powers, clamp,
  type Goal, type Point, type Power,
} from './adventure';

type Scene = 'MENU' | 'MAP' | 'CAMP' | 'ALBUM' | 'PLAYING' | 'PAUSED' | 'UPGRADE' | 'LEVEL_CLEAR' | 'GAME_OVER';
export type Checkpoint = {
  difficulty?: Difficulty; hp?: number;
  level: number; chapter: number; hero: number; powers: Record<Power, number>;
  score: number; friends: number; rescues: number; stars: number; xp: number; xpLevel: number; companions: number[];
  // Absent on the original V2 chapter saves.
  progress?: {
    mark: number; player: Point; age: number; remaining: number[]; hugs: number;
    carrying?: Goal; eggsFound: number; choices: Power[]; boost: number;
    pops: number; extras: Drop[];
  };
};
export type Event = 'hit' | 'heavy' | 'friend' | 'pick' | 'chapter' | 'chest' | 'combo' | 'boss' | 'hug' | 'warn' | 'super' | 'boost' | 'cast' | 'hint' | 'pop';
type Drop = Point & { age: number; kind: 'star' | 'gem' | 'berry' | 'bonus' | 'balloon' | 'evolution' };
type Friend = Point & { id: number; next: number };
type Effect = Point & { kind: Power | 'dust' | 'confetti' | 'heart' | 'boost' | 'blast'; age: number; radius: number; to?: Point; rank: number };
type Hazard = Point & { age: number; radius: number; speed: number; vx: number; vy: number; hit: boolean; duration: number };
type Boss = Point & { hugs: number; next: number; turn: number; hazards: Hazard[]; strike?: Strike };
type Decoration = Point & { kind: string };

export const stickRadius = 48;
export const dragThreshold = 9;
export const choiceSeconds = 10;
export function joystick(x: number, y: number) {
  const size = Math.max(stickRadius, Math.hypot(x, y));
  return { x: x / size, y: y / size };
}
const tau = Math.PI * 2;
const cooldown = { bolt: 1.55, eggs: 0, meteor: 3.3, wind: 3, snow: 4, love: 4.2, music: 3.6, sun: 2.7 };
const offset = (p: Point, a: number, d: number) => ({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d });
function approach(p: Point, to: Point, step: number) {
  const scale = Math.min(1, step / (distance(p, to) || 1));
  p.x += (to.x - p.x) * scale;
  p.y += (to.y - p.y) * scale;
}
function nearest<T extends Point>(points: T[], from: Point) {
  let best = points[0], min = Infinity;
  for (const p of points) {
    const d = distance(from, p);
    if (d < min) { best = p; min = d; }
  }
  return best;
}

export class Battle {
  scene: Scene = 'MENU';
  time = 0;
  hp: number;
  hurt = 0;
  dash = new Dash();
  shots: Shot[] = [];
  chains = 0;
  evolutions: Recipe[] = [];
  announcement?: { name: string; until: number };
  private shotAt = 2.25;
  private ricochet = false;
  private ticks = 0;
  miniBosses = 0;
  chests = 0;
  private pulseAt = 0;
  get maxHp() { return rules[this.difficulty].hearts; }
  get gentle() { return this.difficulty === 'peque'; }
  get survival() { return this.mode === 'survival'; }
  get wave() { return this.survival ? 1 + Math.floor(this.ticks / 900) : this.chapter + 1; }
  get survivalTime() { return this.survival ? this.ticks / 60 : 0; }
  get lift() { return this.motion.lift + this.dash.lift; }
  get miniBoss() { return this.visitors.find(v => v.boss && !v.joy); }
  idle = 0;
  stuck = 0;
  choiceTime = 0;
  autoChoices = 0;
  assistance = 0;
  private drift = 0;
  private guided = false;
  private steering = false;
  score = 0;
  combo = 0;
  friends = 0;
  rescues = 0;
  stars = 0;
  pops = 0;
  private lastTap = -1;
  private selected?: Point;
  eggsFound = 0;
  revealed = false;
  lastHug = -10;
  private trailAt = 0;
  private targetOrigins = new Map<Point, Point>();
  private appeared = 0;
  xp = 0;
  xpLevel = 1;
  facing = 1;
  moving = false;
  boost = 0;
  shield = 0;
  trauma = 0;
  motion = new Motion();
  private brakeAt = 0;
  player = { x: 0, y: 0 };
  velocity = { x: 0, y: 0 };
  powers: Record<Power, number> = { bolt: 1, eggs: 0, meteor: 0, wind: 0, snow: 0, love: 0, music: 0, sun: 0 };
  choices: Power[] = [];
  visitors: Visitor[] = [];
  drops: Drop[] = [];
  effects: Effect[] = [];
  companions: Friend[] = [];
  mom?: Point;
  boss?: Boss;
  targets: Point[] = [];
  decorations: Decoration[] = [];
  carrying?: Goal;
  mark = 0;
  chapterDone = 0;
  chapterGoal = 0;
  bestDistance = Infinity;
  private spawnAt = 0;
  private lastFriend = -10;
  private next = { ...cooldown };
  private rng: SeededRng;
  readonly world: number;
  readonly route: ReturnType<typeof trail>;
  readonly stage: typeof stages[number];

  constructor(public level: number, public hero: number, seed: number, private emit: (event: Event) => void = () => { },
    readonly difficulty: Difficulty = 'peque', readonly mode: 'campaign' | 'survival' = 'campaign') {
    this.hp = this.maxHp;
    this.rng = new SeededRng(seed + level * 997);
    this.stage = stages[level - 1];
    this.route = trail(level);
    this.world = Math.floor((level - 1) / 3);
    this.powers[heroes[hero].power]++;
  }

  get landmark() { return this.route[this.mark]; }
  get chapter() { return this.landmark.chapter; }
  get mission() { return this.stage.chapters[this.chapter].kind; }
  get theme() { return worlds[this.world]; }
  get goal(): Goal {
    if (this.boss) return this.targets[0] === this.boss ? 'hug' : this.theme.gift;
    return this.landmark.goal;
  }
  get target() { return this.selected ?? nearest(this.targets, this.player) ?? this.player; }
  get xpGoal() { return 19 + this.xpLevel * (7 + this.world); }
  get sticker() { return (this.level - 1) * 3 + this.rescues % 3; }
  get buried() { return (this.mission === 'dig' && this.goal === 'chest') || (this.boss && this.goal === 'bone'); }
  get ice() { return this.mission === 'slide' || (this.world === 3 && !!this.boss); }
  get handVisible() { return this.gentle && !this.survival && this.idle >= 8 && this.idle < 12; }
  get light() { return this.carrying === 'fly' || this.carrying === 'flame'; }
  get eggs() {
    const rank = this.powers.eggs + this.eggsFound;
    return Array.from({ length: rank ? rank + 1 : 0 }, (_, i) => offset(this.player, this.time * (2 + rank * .5) + i * tau / (rank + 1), 95));
  }

  checkpoint(): Checkpoint {
    const { level, chapter, hero, score, friends, rescues, stars, xp, xpLevel } = this;
    const origins = [...this.targetOrigins.keys()];
    return {
      level, chapter, hero, score, friends, rescues, stars, xp, xpLevel, difficulty: this.difficulty, hp: this.hp,
      powers: { ...this.powers }, companions: this.companions.map(f => f.id),
      progress: {
        mark: this.mark, player: position(this.player), age: this.time - this.appeared,
        remaining: this.goal === 'hug' ? [] : this.targets.map(t => origins.indexOf(t)),
        hugs: this.boss?.hugs ?? 0, ...(this.carrying && { carrying: this.carrying }), eggsFound: this.eggsFound,
        choices: [...this.choices], boost: this.boost, pops: this.pops,
        extras: this.drops.filter(d => d.kind === 'balloon' || d.kind === 'bonus').map(d => ({ ...d })),
      },
    };
  }

  start(saved?: Checkpoint) {
    if (this.survival) {
      this.scene = 'PLAYING';
      for (let i = 0; i < 12; i++) this.spawn(i * tau / 12, 277 + i % 3 * 48);
      return;
    }
    if (saved && saved.level === this.level) {
      if (saved.difficulty === this.difficulty) this.hp = saved.hp ?? this.maxHp;
      this.mark = saved.progress?.mark ?? this.route.findIndex(m => m.chapter === saved.chapter);
      this.player = position(saved.progress?.player ?? this.route[this.mark - 1]);
      this.powers = { ...saved.powers };
      const old = heroes[saved.hero].power, current = heroes[this.hero].power;
      if (old !== current && this.powers[current] < 3) {
        this.powers[old]--;
        this.powers[current]++;
      }
      this.evolutions = unlockedRecipes(this.powers);
      this.score = saved.score;
      this.friends = saved.friends;
      this.rescues = saved.rescues;
      this.stars = saved.stars;
      this.xp = saved.xp;
      this.xpLevel = saved.xpLevel;
      this.companions = saved.companions.map((id, i) => ({ id, next: 1, ...offset(this.player, Math.PI, 75 * (i + 1)) }));
    }
    this.scene = 'PLAYING';
    this.enterChapter(!!saved?.progress);
    const progress = saved?.level === this.level && saved.progress;
    if (progress) {
      const { hugs, remaining, choices } = progress;
      if (this.boss) {
        this.boss.hugs = hugs;
        this.chapterDone = hugs * 4 + 3 - remaining.length;
        if (remaining.length) this.bossGifts();
        else this.setTargets([this.boss]);
      } else {
        this.chapterDone = this.chapterGoal - this.route.slice(this.mark)
          .reduce((n, m) => n + (m.chapter === this.chapter ? m.group.length : 0), 0);
        if (this.goal !== 'door') this.chapterDone += this.targets.length - remaining.length;
      }
      if (remaining.length) this.targets = remaining.map(i => this.targets[i]);
      this.appeared = -progress.age;
      this.eggsFound = progress.eggsFound;
      this.carrying = progress.carrying;
      this.boost = progress.boost;
      this.pops = progress.pops;
      this.drops = progress.extras.map(d => ({ ...d }));
      this.animateTargets();
      if (choices.length) {
        this.choices = choices.filter(p => this.powers[p] < 3);
        for (const p of powers) {
          if (this.choices.length === 3) break;
          if (!this.choices.includes(p) && this.powers[p] < 3) this.choices.push(p);
        }
        this.scene = 'UPGRADE';
      }
    }
    for (let i = 0; i < 7; i++) this.spawn(i * tau / 7, 245 + i % 3 * 46);
  }

  private enterChapter(resuming = false) {
    this.chapterDone = 0;
    this.chapterGoal = this.route.reduce((n, m) => n + (m.chapter === this.chapter ? m.group.length : 0), 0);
    this.carrying = undefined;
    this.mom = this.mission === 'escort' ? offset(this.player, Math.PI, 95) : undefined;
    if (this.mission === 'boss') {
      this.boss = { ...position(this.landmark), next: this.time + 1.6, hugs: 0, hazards: [], turn: 0 };
      this.chapterGoal = this.stage.chapters[this.chapter].count * 4;
      this.bossGifts();
      this.emit('boss');
    } else {
      this.enterMark(resuming);
      this.emit('chapter');
    }
  }

  private enterMark(resuming = false) {
    const group = this.landmark.group.map(position);
    // The castle has two valid exits. The higher one showers gems, the lower one calls friends.
    if (this.landmark.goal === 'door') {
      group[0].y -= 180;
      group.push({ ...position(this.landmark), y: this.landmark.y + 180 });
    }
    this.setTargets(group);
    // A surprise carried down the trail is optional, never a gate.
    if (!resuming && this.mark % 7 === 3) {
      const prize = position(this.player);
      approach(prize, this.target, 270);
      this.drops.push({ ...prize, kind: 'bonus', age: 0 });
    }
    // On the second outing of each island, run through musical balloons or pop them by hand.
    if (!resuming && this.level % 3 === 2 && this.mark % 4 === 1) {
      const a = Math.atan2(this.target.y - this.player.y, this.target.x - this.player.x);
      for (let i = 0; i < 3; i++) {
        const pos = offset(this.player, a, 213 + i * 137);
        this.drops.push({ ...offset(pos, a + Math.PI / 2, (i - 1) * 112), kind: 'balloon', age: 0 });
      }
    }
  }

  private bossGifts() {
    const boss = this.boss!;
    this.setTargets(Array.from({ length: 3 }, (_, i) => {
      const a = Math.PI + i * tau / 3 + boss.hugs * .84;
      const r = [295, 350, 380, 345, 405][this.world] + boss.hugs * 25;
      if (boss.hugs === 1) return offset(boss, this.world * 1.23 + (i - 1) * 1.37, r);
      return offset(boss, a, boss.hugs === 2 && i === 1 ? 236 : r);
    }));
  }

  private setTargets(points: Point[]) {
    this.selected = undefined;
    this.targets = points;
    this.appeared = this.time;
    this.targetOrigins.clear();
    for (const point of points) this.targetOrigins.set(point, position(point));
    this.revealed = false;
  }

  private animateTargets() {
    const age = this.time - this.appeared;
    const goal = this.goal;
    for (const target of this.targets) {
      const base = this.targetOrigins.get(target);
      if (!base) continue;
      if (goal === 'fly' || goal === 'bubble' && this.mark !== 0) {
        const sway = goal === 'fly' ? 86 : 34;
        target.x = base.x + sway * Math.sin(1.27 * age);
        target.y = base.y + sway * Math.sin(1.76 * age + base.x);
      } else if (goal === 'star' || goal === 'crown' || goal === 'gem') {
        const center = this.boss ?? this.landmark;
        const dx = base.x - center.x, dy = base.y - center.y;
        const angle = age * (goal === 'gem' ? .21 : goal === 'star' ? .42 : .235)
          * ((this.world + this.mark) % 2 ? 1 : -1);
        target.x = center.x + dx * Math.cos(angle) - dy * Math.sin(angle);
        target.y = center.y + dx * Math.sin(angle) + dy * Math.cos(angle);
      }
    }
    if (this.buried && !this.revealed && distance(this.target, this.player) < 310) {
      this.revealed = true;
      this.fx('confetti', this.target, 112);
      this.emit('boost');
    }
    // Water leaves a living trail. Sparks light the ice on the way to a brazier.
    if (this.moving && this.time > this.trailAt && (this.carrying === 'dew' || this.carrying === 'flame')) {
      this.trailAt = this.time + .52;
      this.decorations.push({ ...position(this.player), kind: this.carrying === 'dew' ? 'sprig' : 'ember' });
      if (this.decorations.length > 80) this.decorations.shift();
    }
  }

  private addFriend(id: number) {
    this.companions.unshift({ ...position(this.player), id, next: this.time + 1 });
    if (this.companions.length > 3) this.companions.pop();
  }

  private fx(kind: Effect['kind'], p: Point, radius: number, rank = 1, to?: Point) {
    if (this.effects.length >= 36) this.effects.shift();
    this.effects.push({ ...position(p), kind, radius, age: 0, rank, to: to && position(to) });
  }

  private party(p: Point) {
    this.trauma = Math.max(.6, this.trauma);
    this.fx('confetti', p, 151);
    for (const v of this.visitors) if (distance(v, p) < 375) this.befriend(v, p, true);
  }

  private collect(target: Point) {
    const goal = this.goal;
    this.selected = undefined;
    const index = this.targets.indexOf(target);
    this.targets.splice(index, 1);
    this.chapterDone++;
    this.score += 75;
    this.xp += 2;
    this.stuck = 0;
    this.bestDistance = Infinity;
    this.fx('confetti', target, 93);
    this.emit('pick');
    if (this.boss) {
      if (goal === 'hug') {
        this.party(target);
        this.boss.strike = this.strike(this.boss, this.player, true, true);
        this.boss.hugs++;
        this.lastHug = this.time;
        this.boss.hazards.length = 0;
        this.emit('hug');
        if (this.boss.hugs === 3) return this.win();
        this.bossGifts();
      } else if (!this.targets.length) this.setTargets([this.boss]);
      else if (this.world === 2) this.revealed = false;
      return;
    }
    const leave = (kind: string) => this.decorations.push({ ...position(target), kind });
    switch (goal) {
      case 'bubble':
        this.addFriend(this.sticker);
        this.rescues++;
        this.fx('heart', target, 100);
        break;
      case 'dew': case 'fly': case 'key': case 'flame': case 'egg': case 'bone':
        this.carrying = goal;
        if (goal === 'fly') this.shield = 4;
        if (goal === 'egg') this.eggsFound++;
        if (goal === 'bone') leave('pit');
        break;
      case 'nest':
        leave('nest');
        this.addFriend((this.level - 1) * 3 + this.chapter % 3);
        this.eggsFound = 0;
        this.party(target);
        this.carrying = undefined;
        break;
      case 'flower': case 'fire': case 'bud': case 'door':
        leave(goal === 'bud' ? 'mushroom' : goal === 'fire' ? 'bonfire' : goal === 'door' ? 'portal' : 'bloom');
        this.carrying = undefined;
        if (goal === 'door') {
          this.targets = [];
          this.boost = 2.6;
          if (index === 0) {
            for (let j = 0; j < 7; j++) this.drops.push({ ...offset(target, j * tau / 7, 203), age: 0, kind: 'gem' });
          } else {
            this.addFriend(this.sticker);
            this.shield = 4;
          }
        }
        if (goal === 'fire') this.shield = 5;
        this.party(target);
        break;
      case 'chest':
        this.carrying = undefined;
        this.surprise();
        break;
      case 'flag': leave('flag'); break;
      case 'gate': this.boost = 2.4; leave('gate'); break;
      case 'fruit': this.shield = 2; break;
      case 'gem':
        if (!this.targets.length) { this.fx('boost', target, 155, 2); this.stars++; }
        break;
      case 'star': this.stars++; break;
    }
    if (this.targets.length) return;
    const previous = this.chapter;
    if (this.mark === this.route.length - 1) return this.win();
    this.mark++;
    if (this.chapter !== previous) {
      if (this.chapter === 2 || this.chapter === 4) this.emit('chest');
      this.party(this.player);
      this.enterChapter();
    } else this.enterMark();
  }

  private surprise() {
    this.party(this.player);
    this.stars += 3;
    this.xp += 4;
    this.boost = 3.5;
    this.emit('boost');
  }

  private pop(drop: Drop) {
    this.drops.splice(this.drops.indexOf(drop), 1);
    this.pops++;
    this.stars++;
    this.score += 40;
    this.fx('music', drop, 118, 1 + this.pops % 3);
    this.fx('confetti', drop, 86);
    this.emit('pop');
    if (this.pops % 3 === 0) {
      this.addFriend(this.sticker);
      this.party(drop);
      this.shield = 4;
    }
  }

  // Taps never complete a mission remotely. Dragging releases the chosen target.
  tap(p: Point) {
    this.idle = 0;
    this.selected = this.targets.find(q => Math.hypot(q.x - p.x, q.y - 17 - p.y) < 110);
    if (this.time - this.lastTap >= .25) {
      this.lastTap = this.time;
      const balloon = this.drops.find(d => d.kind === 'balloon' && distance(p, d) < 95);
      if (balloon) this.pop(balloon);
      else {
        this.fx('love', p, 118);
        for (const v of this.visitors) if (distance(p, v) < 127) this.befriend(v, p);
        const hazards = this.boss?.hazards;
        if (hazards) {
          const index = hazards.findIndex(h => this.world === 1
            ? Math.abs(distance(h, p) - h.radius) < 90 : distance(h, p) < h.radius + 56);
          if (index >= 0) {
            hazards.splice(index, 1);
            this.fx('confetti', p, 128);
            this.shield = 3;
            this.stars++;
            this.emit('super');
          }
        }
      }
    }
    return this.target;
  }

  releaseTarget() { this.selected = undefined; }

  private spawn(angle: number, r: number, boss = false) {
    const pos = offset(this.player, angle, r);
    if (!this.survival && distance(pos, this.target) < 118) pos.y -= 162;
    const world = this.survival ? (this.wave - 1) % worlds.length : this.world;
    const kind = boss ? ['knight', 'moth', 'beetle', 'snow', 'sprout'][(this.miniBosses - 1) % 5] : this.rng.pick(worlds[world].creatures);
    const tier = this.survival ? Math.floor((this.wave - 1) / 8) : 0;
    const hp = boss ? 17 + this.miniBosses * 4 + (this.difficulty === 'maestro' ? 8 : 0)
      : 1 + tier + Number(this.difficulty === 'maestro' && this.rng.next() < .45);
    const speed = rules[this.difficulty].speed * (this.survival ? Math.min(1.95, 1 + this.wave * .042) : 1);
    this.visitors.push({
      ...pos, kind, phase: this.rng.range(0, tau), speed: boss ? 105 : this.rng.range(84, 142) * speed,
      hp, maxHp: hp, boss, radius: boss ? 87 : 35, zones: [], ready: 0,
      hidden: kind === 'dune' || kind === 'bud', chill: 0, joy: 0
    });
  }

  private strike(target: Point, from: Point, heavy: boolean, anchored = false) {
    this.trauma = Math.min(1, this.trauma + (heavy ? .74 : .37));
    this.emit(heavy ? 'heavy' : 'hit');
    return new Strike(target, from, heavy, anchored);
  }

  private befriend(v: Visitor, from: Point = this.player, heavy = false) {
    if (v.joy > 0 || v.strike?.frozen) return;
    v.hp = Math.max(0, v.hp - (heavy ? 3 : 1));
    v.strike = this.strike(v, from, heavy, v.boss);
    if (v.hp > 0) return;
    v.zones = [];
    v.hidden = false;
    if (v.boss) {
      this.drops.push({ ...position(v), kind: 'evolution', age: 0 });
      this.score += 500;
      this.emit('super');
    }
    v.joy = .78;
    this.friends++;
    this.score += 10;
    this.combo = this.time - this.lastFriend < 2.1 ? this.combo + 1 : 1;
    this.lastFriend = this.time;
    this.fx('confetti', v, 58);
    this.drops.push({ ...position(v), kind: this.friends % 14 === 0 ? 'berry' : this.friends % 4 === 0 ? 'star' : 'gem', age: 0 });
    if (this.combo % 15 === 0) this.emit('combo');
  }

  triggerDash(direction: Point) {
    if (this.scene !== 'PLAYING') return;
    if (!direction.x && !direction.y) direction = this.moving ? this.velocity : { x: this.facing, y: 0 };
    if (this.dash.start(direction)) {
      if (direction.x) this.facing = Math.sign(direction.x);
      this.emit('cast');
      this.fx('dust', this.player, 94, Math.atan2(-direction.y, -direction.x));
    }
  }

  private damage() {
    if (this.gentle || this.shield || this.hurt || this.dash.immune || !this.hp) return;
    this.hp--;
    this.hurt = 1.55;
    this.trauma = .9;
    this.emit('heavy');
    if (!this.hp) this.scene = 'GAME_OVER';
  }

  // Warnings lock onto the ground. Both movement and the immune dash can evade them.
  private attack(v: Visitor, dt: number, d: number) {
    if (!v.zones.length && this.time >= v.ready && (v.boss || (!this.gentle && d < 145))) {
      const duration = rules[this.difficulty].windup + (v.boss ? .48 : 0);
      const zone = (at: Point, radius: number): Zone => ({ ...position(at), radius, left: duration, duration });
      v.zones.push(zone(this.player, v.boss ? 116 : 82));
      if (v.boss) {
        const a = this.time * .4;
        const count = Math.min(6, this.miniBosses + 1);
        for (let i = 0; i < count; i++) v.zones.push(zone(offset(this.player, a + i * tau / count, 233), 94));
        this.emit('warn');
      }
    }
    if (!v.zones.length) return false;
    for (const z of v.zones) z.left -= dt;
    if (v.zones[0].left <= 0) {
      for (const z of v.zones) {
        this.fx('blast', z, z.radius);
        if (distance(z, this.player) <= z.radius) this.damage();
      }
      v.zones = [];
      v.ready = this.time + (v.boss ? 2.3 : 1.1);
    }
    return true;
  }

  private visitorsStep(dt: number) {
    const rule = rules[this.difficulty];
    if (this.survival && this.ticks % 3600 === 0) {
      this.miniBosses++;
      this.spawn(this.miniBosses % 2 ? -.16 : Math.PI, 315, true);
      this.emit('boss');
    }
    const limit = this.survival ? Math.min(56, 22 + this.wave * 2) : 20;
    if (this.time >= this.spawnAt && this.visitors.length < limit) {
      const angle = Math.atan2(this.target.y - this.player.y, this.target.x - this.player.x);
      if (this.survival) {
        this.spawn(this.rng.range(0, tau), this.rng.range(380, 510));
        this.spawnAt = this.time + rule.cadence * Math.max(.095, .43 / (1 + this.wave * .13));
      } else {
        this.spawn(angle + this.rng.range(-1.6, 1.6), this.rng.range(405, 540));
        this.spawnAt = this.time + rule.cadence * (this.boss ? .8 : .59 - this.world * .04);
      }
    }
    if (this.time - this.lastFriend >= 2.1) this.combo = 0;
    const eggs = this.eggs;
    for (const helper of this.companions) {
      if (helper.next > this.time) continue;
      const v = this.visitors.find(v => !v.joy && distance(helper, v) < 152);
      if (!v) continue;
      helper.next = this.time + 3;
      v.hidden = false;
      this.fx('love', helper, 86);
      this.befriend(v, helper);
    }
    for (let i = this.visitors.length - 1; i >= 0; i--) {
      const v = this.visitors[i], d = distance(v, this.player);
      if (v.joy > 0 || (!v.boss && d > 900)) {
        if (!v.strike?.frozen) v.joy -= dt;
        if (v.joy <= 0 || d > 900) this.visitors.splice(i, 1);
        continue;
      }
      const beat = Math.sin(this.time * 4 + v.phase);
      if (this.dash.active && d < v.radius + 53) this.befriend(v, this.player, true);
      if (v.joy) continue;
      if (v.boss && d > 485) approach(v, this.player, dt * 365);
      if (!this.gentle && eggs.some(egg => distance(egg, v) < 45 + this.powers.eggs * 6)) {
        this.befriend(v);
        if (v.joy) continue;
      }
      if (this.attack(v, dt, d)) { v.hidden = false; continue; }
      if (v.strike?.frozen || (v.boss && d < 250)) continue;
      v.hidden = (v.kind === 'bud' || v.kind === 'dune') && !this.light && d > 145 && beat < .45;
      if (v.hidden) continue;
      v.chill = Math.max(0, v.chill - dt);
      const hop = v.kind === 'hopper' || v.kind === 'sprout';
      const roll = v.kind === 'roller' || v.kind === 'beetle' || v.kind === 'skater';
      const fly = v.kind === 'moth' || v.kind === 'wisp' || v.kind === 'puff';
      const speed = v.chill ? .12 : roll ? 1.65 : hop ? 1 + beat : 1;
      if (fly) v.y += beat * dt * 112;
      approach(v, this.player, v.speed * speed * dt);
      if ((this.gentle && !v.boss && d < (this.shield ? 120 : 60)) || eggs.some(egg => distance(egg, v) < 45 + this.powers.eggs * 6)) {
        this.befriend(v);
        if (this.gentle && d < 60 && !this.shield) { this.shield = 1; this.fx('heart', v, 66); }
      }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];
      drop.age += dt;
      const d = distance(this.player, drop);
      if (drop.kind === 'evolution') {
        if (drop.age > 1.6) approach(drop, this.player, dt * 620);
        if (d < 86) {
          this.drops.splice(i, 1);
          this.chests++;
          const recipe = nextRecipe(this.powers);
          if (recipe) {
            for (const power of recipe.pair) this.powers[power] = Math.max(2, this.powers[power]);
            this.evolve();
          } else {
            this.shield = 6;
            this.score += 1000;
            this.announce('¡Escudo de oro!');
          }
          this.emit('chest');
        }
        continue;
      }
      if (drop.kind === 'balloon') {
        if (d < 122) this.pop(drop);
        else if (drop.age > 8) this.drops.splice(i, 1);
        continue;
      }
      if (drop.kind !== 'bonus') {
        // Back away on a short curved arc, then accelerate into the moving hand.
        if (drop.age < .2) {
          const a = Math.atan2(drop.y - this.player.y, drop.x - this.player.x) + .43;
          const kick = 345 * (1 - drop.age / .2) * dt;
          drop.x += Math.cos(a) * kick;
          drop.y += Math.sin(a) * kick;
          continue;
        }
        const u = Math.min(1, (drop.age - .2) / .46);
        approach(drop, this.player, dt * (60 + 1030 * u * u * (3 - 2 * u)));
      }
      if (distance(this.player, drop) < (drop.kind === 'bonus' ? 85 : 38)) {
        this.drops.splice(i, 1);
        if (drop.kind === 'bonus') this.surprise();
        else {
          if (drop.kind === 'berry') this.shield = this.gentle ? 4 : 1.25;
          if (this.xpLevel < 10) this.xp++;
          this.score += 5;
          this.emit('friend');
        }
      } else if (drop.age > 9) this.drops.splice(i, 1);
    }
  }

  private announce(name: string) {
    this.announcement = { name, until: this.time + 2.7 };
    this.fx('boost', this.player, 230, 3);
    this.emit('super');
  }

  private evolve() {
    const active = unlockedRecipes(this.powers);
    for (const recipe of active) if (!this.evolutions.includes(recipe)) this.announce(recipe.name);
    this.evolutions = active;
  }

  private projectiles(dt: number) {
    const p = this.player;
    if (this.time >= this.shotAt) {
      const first = this.miniBoss ?? nearest(this.visitors.filter(v => !v.hidden && !v.joy), p);
      if (first) {
        const angle = Math.atan2(first.y - p.y, first.x - p.x);
        const kind = this.ricochet ? 'ricochet' : 'boomerang';
        const evolved = this.evolutions.some(r => r.id === (this.ricochet ? 'glacier' : 'cyclone'));
        for (const a of evolved ? [-.52, 0, .52] : [0]) this.shots.push(new Shot(p, angle + a, kind, evolved));
        this.shotAt = this.time + (evolved ? .78 : 1.65);
        this.ricochet = !this.ricochet;
        this.emit('cast');
      }
    }
    this.shots = this.shots.filter(shot => shot.step(dt, p, this.visitors, v => {
      this.befriend(v, shot, shot.evolved || shot.kind === 'ricochet');
      if (shot.evolved) this.fx(shot.kind === 'ricochet' ? 'snow' : 'wind', v, 93);
    }));
    if (this.pulseAt <= this.time && this.evolutions.some(r => r.id === 'chorus')) {
      this.pulseAt = this.time + 3.6;
      this.fx('love', p, 345, 4);
      this.fx('music', p, 240, 3);
      for (const v of this.visitors) if (distance(v, p) < 345) this.befriend(v, p, true);
      this.shield = 1.2;
    }
  }

  private cast() {
    const p = this.player;
    const candidates = this.visitors.filter(v => !v.hidden && !v.joy && distance(p, v) < 430);
    for (const power of powers) {
      const rank = this.powers[power];
      if (!rank || power === 'eggs' || this.next[power] > this.time || !candidates.length) continue;
      this.next[power] = this.time + cooldown[power] * (1.1 - .12 * rank);
      const first = candidates.find(v => v.boss) ?? nearest(candidates, p);
      const radius = 128 + rank * 53;
      if (power === 'bolt') {
        let from = p;
        for (let i = 0; i < rank && candidates.length; i++) {
          const v = i ? nearest(candidates, from) : first;
          this.fx(power, from, 0, rank, v);
          this.befriend(v, from);
          candidates.splice(candidates.indexOf(v), 1);
          from = v;
        }
      } else {
        if (power === 'meteor') {
          this.fx(power, first, radius, rank);
          if (this.evolutions.some(r => r.id === 'nova')) {
            for (const a of [0, tau / 3, 2 * tau / 3]) this.fx(power, offset(first, a + this.time, 204), radius, 3);
          }
          this.emit('cast');
          continue;
        }
        this.fx(power, p, radius, rank, power === 'sun' ? first : undefined);
        for (let i = candidates.length - 1; i >= 0; i--) {
          const v = candidates[i];
          if (power === 'sun') {
            const dx = first.x - p.x, dy = first.y - p.y;
            if (Math.abs(dx * (v.y - p.y) - dy * (v.x - p.x)) > distance(first, p) * (34 + rank * 20)) continue;
          } else if (distance(p, v) > radius) continue;
          if (power === 'snow' && !v.chill) v.chill = 3 + rank;
          else if (power === 'wind' && distance(v, p) > 120) approach(v, p, radius * .65);
          else this.befriend(v, p, power === 'sun');
          candidates.splice(i, 1);
        }
        if (power === 'love') this.shield = 1 + rank * .6;
        if (power === 'music') this.xp += rank;
      }
      this.emit('cast');
    }
  }

  // Campaign bosses keep their original, tappable one-second warnings.
  private pattern(dt: number) {
    const b = this.boss!;
    if (this.time >= b.next && distance(this.player, b) < 535) {
      this.emit('warn');
      const add = (p: Point, radius: number, speed = 0, vx = 0, vy = 0, duration = 1.5) =>
        b.hazards.push({ ...position(p), radius, speed, vx, vy, duration, age: -1, hit: false });
      const turn = b.turn++ * .68;
      switch (this.world) {
        case 0:
          for (let i = 0; i < 6; i++) add(offset(b, turn + i * tau / 6, 200), 44, 85);
          break;
        case 1:
          add(b, 96, 164, 0, 0, 2.4);
          break;
        case 2:
          for (let i = -1; i <= 1; i++) {
            const dir = b.turn % 2 ? 1 : -1;
            add({ x: b.x - 470 * dir, y: b.y + i * 215 + Math.sin(turn) * 70 }, 76, 0, 353 * dir, 0, 2.75);
          }
          break;
        case 3:
          add(this.player, 115);
          for (let i = 0; i < 5; i++) add(offset(b, i * tau / 5 + turn, 300), 93);
          break;
        case 4:
          for (let i = 0; i < 8; i++) {
            const angle = turn + i * tau / 8;
            add(offset(b, angle, 173), 48, 12, Math.cos(angle) * 141, Math.sin(angle) * 141, 2.4);
          }
      }
      b.next = this.time + 4.4 - b.hugs * .38;
    }
    for (let i = b.hazards.length - 1; i >= 0; i--) {
      const h = b.hazards[i];
      h.age += dt;
      if (h.age < 0) continue;
      if (h.age > h.duration) { b.hazards.splice(i, 1); continue; }
      h.radius += h.speed * dt;
      h.x += h.vx * dt; h.y += h.vy * dt;
      const d = distance(h, this.player);
      if (!h.hit && (this.world === 1 ? Math.abs(d - h.radius) < 35 : d < h.radius + 22)) {
        h.hit = true;
        if (!this.gentle) { this.damage(); continue; }
        this.shield = 2;
        this.fx('heart', this.player, 90);
        this.emit('super');
      }
    }
  }

  private feedback(dt: number) {
    this.trauma = Math.max(0, this.trauma - dt * 2.45);
    for (const v of this.visitors) {
      const s = v.strike;
      if (!s) continue;
      const before = s.travel;
      s.step(dt);
      // Move the collision disc too, so recoil can hit the next row.
      v.x += Math.cos(s.angle) * (s.travel - before);
      v.y += Math.sin(s.angle) * (s.travel - before);
      if (!v.joy && s.age > .28) v.strike = undefined;
    }
    this.boss?.strike?.step(dt);
    // Resolve the meteor on contact, after the shadow has warned of the landing.
    const impacts: Effect[] = [];
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.age += dt;
      if (e.kind === 'meteor' && e.age >= .4) impacts.push(e);
      if (e.age > .65 || (e.kind === 'meteor' && e.age >= .4)) this.effects.splice(i, 1);
    }
    for (const e of impacts) {
      this.fx('confetti', e, e.radius, e.rank);
      this.trauma = Math.max(.7, this.trauma);
      for (const v of this.visitors) if (!v.hidden && distance(v, e) < e.radius) this.befriend(v, e, true);
    }
  }

  levelUp() {
    if (this.scene !== 'PLAYING' || this.xpLevel >= 10) return;
    const available = powers.filter(p => this.powers[p] < 3);
    if (!available.length) return;
    this.xp = Math.max(0, this.xp - this.xpGoal);
    this.xpLevel++;
    const learned = available.filter(p => this.powers[p]);
    this.choices = [];
    this.choiceTime = 0;
    const focus = nextRecipe(this.powers)?.pair.find(p => this.powers[p] < 2);
    if (focus) this.choices.push(focus);
    else if (learned.length) this.choices.push(this.rng.pick(learned));
    while (this.choices.length < Math.min(3, available.length)) {
      const p = this.rng.pick(available);
      if (!this.choices.includes(p)) this.choices.push(p);
    }
    this.scene = 'UPGRADE';
  }

  choose(power: Power, automatic = false) {
    if (this.scene !== 'UPGRADE' || !this.choices.includes(power)) return;
    this.powers[power]++;
    this.evolve();
    this.next[power] = 0;
    this.scene = 'PLAYING';
    if (automatic) this.autoChoices++;
    else this.idle = 0;
    this.choiceTime = 0;
    this.choices = [];
    this.fx('boost', this.player, 125);
  }

  private win() {
    this.scene = 'LEVEL_CLEAR';
    this.score += 500;
  }

  step(dt: number, dx: number, dy: number) {
    if (this.scene === 'UPGRADE') {
      // Cards pause the adventure clock. A child can leave the choice to the guide.
      this.choiceTime += dt;
      if (this.gentle && this.choiceTime >= choiceSeconds) this.choose(this.choices[0], true);
      return;
    }
    if (this.scene !== 'PLAYING') return;
    this.ticks++;
    this.time += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    if (this.announcement && this.announcement.until < this.time) this.announcement = undefined;
    this.feedback(dt);
    this.boost = Math.max(0, this.boost - dt);
    this.shield = Math.max(0, this.shield - dt);
    if (!this.survival) this.animateTargets();
    const p = this.player, target = this.target;
    const d = distance(target, p);
    if (dx || dy) { this.idle = 0; this.steering = true; }
    else {
      this.idle += dt;
      if (this.handVisible && this.idle - dt < 8) this.emit('hint');
    }
    this.stuck += dt;
    if (d < this.bestDistance - 15) { this.bestDistance = d; this.stuck = 0; }
    // Measure the child's input *before* steering. Progress made by the guide
    // must not cancel the rescue, even across a pickup or a card.
    const tx = (target.x - p.x) / (d || 1), ty = (target.y - p.y) / (d || 1);
    const length = Math.max(1, Math.hypot(dx, dy));
    dx /= length; dy /= length;
    const forward = tx * dx + ty * dy;
    if ((this.steering && this.idle < .8) || this.guided) {
      // Short taps, a half-throw and repeated slow circles still need help.
      // A sustained deliberate direction hands control back to the child.
      const driftRate = this.guided ? (forward > .94 ? -1 : 2) : clamp(1 - forward * 1.18, -.18, 2);
      this.drift = clamp(this.drift + dt * driftRate, 0, 4);
    }
    if (!this.guided && (this.idle >= 10 || (this.stuck >= 4 && !this.idle) || this.drift >= 3)) {
      this.guided = true;
      this.drift = 4;
    } else if (this.drift < 1) this.guided = false;
    const assist = this.survival || !this.gentle ? 0 : this.guided ? 1 : clamp((this.drift - 1.5) / 1.5, 0, 1);
    this.assistance = assist;
    // Preserve a small amount of steering even under full assistance.
    const pull = assist * .96;
    dx = dx * (1 - pull) + tx * pull;
    dy = dy * (1 - pull) + ty * pull;
    const speed = (this.hero === 2 ? 264 : 242) * (this.boost ? 1.38 : 1);
    const k = speed / Math.max(1, Math.hypot(dx, dy));
    const v = this.velocity;
    const braking = !dx && !dy || dx * v.x + dy * v.y < 0;
    if (braking && Math.hypot(v.x, v.y) > 160 && this.time > this.brakeAt) {
      this.brakeAt = this.time + .23;
      this.fx('dust', { x: p.x, y: p.y + 48 }, 64, Math.atan2(v.y, v.x));
    }
    const grip = this.ice ? .085 : braking ? .28 : .23;
    v.x += (dx * k - v.x) * grip; v.y += (dy * k - v.y) * grip;
    this.moving = Math.hypot(v.x, v.y) > 12;
    if (Math.abs(v.x) > 12) this.facing = Math.sign(v.x);
    this.motion.step(dt, v, this.facing);
    if (!this.dash.active) { p.x += dt * v.x; p.y += dt * v.y; }
    this.dash.step(dt, p);
    if (!this.survival) {
      p.x = clamp(p.x, this.landmark.x - 2050, this.landmark.x + 1150);
      p.y = clamp(p.y, -1650, 1650);
    }
    if (this.mom && distance(this.mom, p) > 108) approach(this.mom, p, dt * (distance(this.mom, p) > 159 ? 396 : 256));
    this.companions.forEach((f, i) => {
      const follow = this.companions[i - 1] ?? this.mom ?? p;
      if (distance(follow, f) > 72) approach(f, follow, dt * 366);
    });
    this.visitorsStep(dt);
    this.projectiles(dt);
    this.cast();
    separate(this.visitors, (target, source) => {
      this.befriend(target, source, true);
      this.chains++;
    });
    if (this.boss) this.pattern(dt);
    if (this.scene !== 'PLAYING') return;
    const magnet = (this.goal === 'gate' || this.goal === 'hug' ? 130 : 88) + assist * 110;
    if (!this.survival && distance(target, p) < magnet && (!this.mom || distance(target, this.mom) < 243 + assist * 200)) this.collect(target);
    if (this.xpLevel === 10) this.xp = this.xpGoal;
    if (this.xp >= this.xpGoal) this.levelUp();
  }

  state() {
    return {
      game: 'dino-heroe', scene: this.scene, level: this.level, world: this.world + 1, hero: this.hero, score: this.score,
      difficulty: this.difficulty, mode: this.mode, hp: this.hp, maxHp: this.maxHp, hurt: this.hurt,
      dashCooldown: this.dash.cooldown, dashing: this.dash.active, dashInvulnerable: this.dash.immune,
      evolutions: this.evolutions.map(r => r.id), survivalTime: this.survivalTime, wave: this.wave,
      chains: this.chains, miniBosses: this.miniBosses, chests: this.chests,
      enemies: this.visitors.map(v => ({ ...position(v), radius: v.radius, hp: v.hp, kind: v.kind, boss: v.boss })),
      danger: this.visitors.flatMap(v => v.zones.map(z => ({ ...z, boss: v.boss }))),
      projectiles: this.shots.map(({ x, y, vx, vy, kind, bounces, returning, evolved }) =>
        ({ x, y, vx, vy, kind, bounces, returning, evolved })),
      velocity: position(this.velocity), lookAhead: position(this.motion.lead), cape: this.motion.cape,
      lift: this.lift, trauma: this.trauma, dust: this.effects.some(e => e.kind === 'dust'),
      impacts: [...this.visitors, ...(this.boss ? [this.boss] : [])].flatMap(v => {
        const s = v.strike;
        return s ? [{ at: position(v), offset: s.offset(), flash: s.flash, frozen: s.frozen, frame: s.frame,
          scale: s.scale, stretch: s.stretch, angle: s.angle, stop: s.stop, boss: v === this.boss }] : [];
      }),
      drops: this.drops.map(d => ({ ...d })), effects: this.effects.map(e => e.kind),
      player: position(this.player), elapsedSeconds: this.time, mission: this.mission, goal: this.goal, stars: this.stars,
      chapter: this.chapter, chapterDone: this.chapterDone, chapterGoal: this.chapterGoal,
      mark: this.mark, target: position(this.target), targets: this.targets.map(position), rescues: this.rescues,
      xp: this.xp, xpLevel: this.xpLevel, choices: this.choices, powers: this.powers, combo: this.combo,
      friends: this.friends, enemiesCount: this.visitors.length, companions: this.companions.length,
      hand: this.handVisible, stuck: this.stuck, assistance: this.assistance, autoChoices: this.autoChoices,
      choiceTime: this.choiceTime, shield: this.shield, boost: this.boost,
      bossActive: !!this.miniBoss || !!this.boss && this.scene !== 'LEVEL_CLEAR',
      boss: this.miniBoss ? this.miniBoss.kind : this.boss ? this.theme.boss : null,
      warnings: this.boss?.turn ?? 0, hugs: this.boss?.hugs ?? 0,
      pops: this.pops, balloons: this.drops.filter(d => d.kind === 'balloon').map(position),
    };
  }
}
