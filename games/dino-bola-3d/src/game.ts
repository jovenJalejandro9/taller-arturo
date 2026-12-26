import { GameAudio, InputController, SeededRng } from '@arturo/game-core';
import RAPIER from '@dimforge/rapier3d-compat';
import { themes } from './models';

export const edge = 18;
export const saveKey = 'arturo_dino_bola_v1';
export const lava = (z: number) => 4.8 + Math.sin(z * 0.52) * 1.6;
export interface Item {
  x: number; z: number; size: number; kind: string; yaw: number; collected: boolean;
}
type RecordBook = Record<number, { stars: number; bestSize: number }>;
function readScores(): RecordBook {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey) || '{}');
    if (data && typeof data === 'object' && !Array.isArray(data)) return data;
  } catch { /* Private browsing can disable storage. */ }
  return {};
}

export class Game {
  scene: 'MENU' | 'PLAYING' | 'LEVEL_CLEAR' = 'MENU';
  level = 1;
  freeMode = false;
  size = 1;
  growth = 1;
  stars = 0;
  count = 0;
  time = 0;
  x = 0;
  z = 0;
  vx = 0;
  vz = 0;
  turbo = 0;
  bounce = 0;
  joy = { x: 0, z: 0 };
  items: Item[] = [];
  records = readScores();
  audio = new GameAudio();
  input = new InputController();
  private world!: RAPIER.World;
  private sensors = new Map<number, Item>();
  private reach = new RAPIER.Ball(0.5);
  private lastPickup = -1;
  private combo = 0;

  constructor(private seed: number, private effects: {
    reset: () => void;
    hit: (item: Item) => void;
    roll: (dx: number, dz: number) => void;
    change: () => void;
  }) {
    this.input.attach();
  }

  get theme() { return themes[this.level - 1]; }
  get progress() { return Math.min(1, (this.size - 1) / (this.theme.target - 1)); }

  private populate() {
    this.world?.free();
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.world.timestep = 1 / 60;
    this.sensors.clear();
    this.items = [];
    const rng = new SeededRng(this.seed + this.level);
    const { small, medium, big, target } = this.theme;
    const add = (kind: string, x: number, z: number, size: number) => {
      const item = { x, z, kind, size, yaw: rng.range(-0.88, 0.88), collected: false };
      const sensor = this.world.createCollider(RAPIER.ColliderDesc.ball(size * 0.43)
        .setSensor(true).setTranslation(x, 0, z));
      this.sensors.set(sensor.handle, item);
      this.items.push(item);
    };
    for (let i = 0; i < 6; i++) add(small[i % small.length], 1.45 + i * 1.25, Math.sin(i) * 0.32, 0.55 + i * 0.052);
    add(medium[2], -2.85, -1.7, 1.52);
    add(medium[0], 3.7, -2.62, 1.16);
    add(big[1], -5.78, -3.18, target * 0.82);
    add(big[0], 6.9, -4.75, target * 0.75);
    add(small[0], -1.6, 0.6, 0.71);
    add(small[1], -0.8, -1.78, 0.59);
    add(small[2], 0.42, -2.65, 0.76);
    add(small[0], -2.4, 1.86, 0.82);
    add(small[1], 2.6, 1.62, 0.68);
    // Place large toys first. Leave an open runway and a traversable halo around each.
    for (const [kinds, total, min, max] of [
      [big, 18, target * 0.56, target * 0.97], [medium, 64, 1.04, 1.83], [small, 218, 0.43, 0.85],
    ] as const) {
      let placed = 0;
      for (let i = 0; placed < total && i < 3000; i++) {
        const x = rng.range(-edge, edge), z = rng.range(-edge, edge), size = rng.range(min, max);
        const r = Math.hypot(x, z);
        if (r > edge - 0.2 || r < (min > 1 ? 5 : 2.9) || (x > 0 && x < 8 && Math.abs(z) < 1.25)) continue;
        if (size > 1 && z > 0 && z < 4 && Math.abs(x) < 4) continue;
        if (this.items.some(t => Math.hypot(t.x - x, t.z - z) < (t.size + size) * 0.52 + 0.29)) continue;
        add(rng.pick(kinds), x, z, size);
        placed++;
      }
    }
    this.world.step();
  }

  start(level = 1, free = false) {
    this.level = themes[level - 1] ? level : 1;
    this.freeMode = free;
    this.scene = 'PLAYING';
    this.count = this.stars = this.turbo = this.bounce = this.time = 0;
    this.size = this.growth = 1;
    this.lastPickup = -1;
    this.teleport(0, 0);
    this.populate();
    this.effects.reset();
    this.effects.change();
    this.audio.unlock();
    this.audio.playVoice('vo_hola_arturo', 2500);
  }

  continueFree() {
    this.scene = 'PLAYING';
    this.freeMode = true;
    this.effects.change();
  }

  menu() {
    this.scene = 'MENU';
    this.effects.change();
  }

  teleport(x: number, z: number) {
    this.x = x;
    this.z = z;
    this.vx = this.vz = 0;
  }

  boost() {
    if (this.scene !== 'PLAYING') return;
    this.turbo = 1.5;
    this.audio.playTone(680, 0.23, 'sine');
  }

  private remember() {
    const old = this.records[this.level];
    const bestSize = Math.max(old?.bestSize || 0, Number(this.growth.toFixed(2)));
    this.records[this.level] = { stars: Math.max(this.stars, old?.stars || 0), bestSize };
    try { localStorage.setItem(saveKey, JSON.stringify(this.records)); } catch { /* Keep in memory. */ }
  }

  private contact(sensor: RAPIER.Collider) {
    const item = this.sensors.get(sensor.handle);
    if (!item || item.collected) return;
    if (item.size < this.size) {
      item.collected = true;
      this.count++;
      this.combo = this.time - this.lastPickup < 0.7 ? Math.min(10, this.combo + 1) : 0;
      this.lastPickup = this.time;
      this.audio.playPop(this.combo);
      const gain = 0.061 + item.size * 0.075;
      const excess = Math.max(0, this.growth - this.theme.target);
      this.growth += gain / (1 + excess * excess * 3);
      if (!this.freeMode) this.growth = Math.min(this.growth, this.theme.target);
      this.effects.hit(item);
    } else if (this.bounce <= 0) {
      const dx = this.x - item.x, dz = this.z - item.z;
      const len = Math.hypot(dx, dz);
      const nx = len ? dx / len : 1, nz = len ? dz / len : 0;
      this.x = item.x + nx * (this.reach.radius + sensor.radius() + 0.03);
      this.z = item.z + nz * (this.reach.radius + sensor.radius() + 0.03);
      this.vx = nx * 5;
      this.vz = nz * 5;
      this.bounce = 0.36;
      this.audio.playBoing();
      this.effects.hit(item);
    }
  }

  update(dt: number) {
    this.time += dt;
    if (this.scene === 'PLAYING') {
      const input = this.input;
      if (input.wasJustPressed('Space')) this.boost();
      const dx = this.joy.x + Number(input.isDown('ArrowRight', 'KeyD')) - Number(input.isDown('ArrowLeft', 'KeyA'));
      const dz = this.joy.z + Number(input.isDown('ArrowDown', 'KeyS')) - Number(input.isDown('ArrowUp', 'KeyW'));
      this.turbo = Math.max(0, this.turbo - dt);
      this.bounce = Math.max(0, this.bounce - dt);
      if (this.level === 3 && Math.abs(this.x - lava(this.z)) < 0.65) this.turbo = 1.5;
      const speed = (3.9 + this.size * 0.81) * (this.turbo > 0 ? 1.87 : 1) / Math.max(1, Math.hypot(dx, dz));
      if (this.bounce < 0.24) {
        this.vx += (dx * speed - this.vx) * 0.23;
        this.vz += (dz * speed - this.vz) * 0.23;
      }
      const oldX = this.x, oldZ = this.z;
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      const dist = Math.hypot(this.x, this.z);
      if (dist > edge) {
        this.x *= edge / dist;
        this.z *= edge / dist;
      }
      this.effects.roll(this.x - oldX, this.z - oldZ);
      this.world.step();
      this.reach.radius = this.size * 0.54;
      const hits: RAPIER.Collider[] = [];
      this.world.intersectionsWithShape({ x: this.x, y: 0, z: this.z }, { x: 0, y: 0, z: 0, w: 1 }, this.reach,
        collider => { hits.push(collider); return true; });
      // Resolve after Rapier releases its read lock on the query pipeline.
      for (const hit of hits) this.contact(hit);
      this.size += (this.growth - this.size) * 0.16;
      if (this.growth - this.size < 0.002) this.size = this.growth;
      const stars = Math.floor(this.progress * 3);
      const gainedStar = stars > this.stars;
      if (gainedStar) {
        this.stars = stars;
        if (stars === 1) this.audio.playVoice('vo_increible_arturo', 2200);
        if (stars === 2 || (stars === 3 && this.freeMode)) this.audio.playVoice('vo_que_gigante', 2200);
      }
      if (gainedStar || this.lastPickup === this.time) this.remember();
      if (!this.freeMode && this.size >= this.theme.target) {
        this.scene = 'LEVEL_CLEAR';
        this.vx = this.vz = 0;
        this.audio.playFanfare();
        this.audio.playVoice(this.level === 3 ? 'vo_ganaste_arturo' : 'vo_nivel_superado', 0);
        this.effects.change();
      }
    }
    this.input.endFrame();
  }

  action(name: string) {
    switch (name) {
      case 'start': this.start(); break;
      case 'startFreeMode': this.start(1, true); break;
      case 'moveRight': this.input.setVirtualKey('ArrowRight', true); break;
      case 'stopMove': this.input.setVirtualKey('ArrowRight', false); break;
      case 'turbo': this.boost(); break;
      case 'absorbNearby': {
        const next = this.items.filter(t => !t.collected && t.size < this.size)
          .sort((a, b) => Math.hypot(a.x - this.x, a.z - this.z) - Math.hypot(b.x - this.x, b.z - this.z))[0];
        if (next) { this.teleport(next.x, next.z); this.update(1 / 60); }
        break;
      }
      case 'completeLevel':
        if (this.scene === 'PLAYING' && !this.freeMode) {
          this.growth = this.theme.target;
          this.size = this.growth;
          this.update(1 / 60);
        }
        break;
    }
  }

  state() {
    return {
      game: 'dino-bola-3d', scene: this.scene, level: this.level, size: this.size, targetSize: this.theme.target,
      absorbedCount: this.count, total: this.items.length, stars: this.stars, freeMode: this.freeMode,
      player: { x: this.x, y: this.size / 2, z: this.z }, turbo: this.turbo, bounce: this.bounce,
      muted: this.audio.isMuted(), elapsedSeconds: this.time,
    };
  }
}
