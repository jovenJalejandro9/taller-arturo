import * as T from 'three';
import { SeededRng } from '@arturo/game-core';
import { lava, type Item, type Game } from './game';
import { mascot, toy } from './models';

const pi = Math.PI;
const material = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x151219, shininess: 22 });
const library = new Map<string, T.BufferGeometry>();
function model(kind: string) {
  if (!library.has(kind)) library.set(kind, toy(kind));
  return library.get(kind)!;
}

function texture(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

const shadowMap = texture(64, c => {
  const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, '#1b133e99');
  g.addColorStop(0.55, '#1b194b56');
  g.addColorStop(1, '#042d5400');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
});
const shadowMat = new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false });
const disc = new T.PlaneGeometry(1, 1).rotateX(-pi / 2);
const star = new T.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.48 : 1;
  star[i ? 'lineTo' : 'moveTo'](Math.sin(i * pi / 5) * r, Math.cos(i * pi / 5) * r);
}
const sparkle = new T.ShapeGeometry(star);
const rainbow = [0xff3775, 0xff9623, 0xffee21, 0x6fff23, 0x27ecfb, 0x9e5aff];
const trailSteps = 14;
const trailLength = trailSteps * rainbow.length;
const particleMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide });
const white = new T.MeshBasicMaterial({ color: 0xffffcf, side: T.DoubleSide });

function ground(level: number) {
  return texture(1536, c => {
    const rng = new SeededRng(920);
    const colors = [
      ['#80dc45', '#70d642', '#96e64e', '#61cc46', '#b8f766'],
      ['#ffe48a', '#ffda7c', '#ffea9b', '#ffc85a', '#fff4ba'],
      ['#ab77ec', '#9d6ce3', '#b681ee', '#8959d9', '#d5a2ff'],
    ][level - 1];
    c.fillStyle = colors[0];
    c.fillRect(0, 0, 1536, 1536);
    c.translate(768, 768);
    c.scale(40, 40);
    for (let i = 0; i < 1700; i++) {
      const x = rng.range(-19, 19), z = rng.range(-19, 19), r = rng.range(0.05, i < 200 ? 1.65 : 0.32);
      c.fillStyle = colors[rng.int(1, 2)];
      c.beginPath();
      c.ellipse(x, z, r, r * 0.68, 0, 0, pi * 2);
      c.fill();
    }
    for (let i = 0; i < 1150; i++) {
      const x = rng.range(-19, 19), z = rng.range(-19, 19);
      c.fillStyle = colors[rng.int(3, 4)];
      for (let j = -1; j < 2; j++) {
        c.beginPath();
        c.ellipse(x + 0.085 * j, z, 0.038, 0.108, j * 0.7, 0, pi * 2);
        c.fill();
      }
    }
    if (level === 3) {
      c.lineJoin = 'round';
      c.beginPath();
      for (let z = -20; z < 20; z += 0.1) c.lineTo(lava(z), z);
      for (const [color, width] of [['#8b4a9d', 1.64], ['#ff6530', 1.42], ['#ffaf20', 1.02], ['#fff332', 0.48]] as const) {
        c.lineWidth = width; c.strokeStyle = color; c.stroke();
      }
    }
  });
}

function place(mesh: T.InstancedMesh, index: number, x: number, y: number, z: number, size: number, yaw = 0) {
  transform.position.set(x, y, z);
  transform.rotation.set(0, yaw, 0);
  transform.scale.setScalar(size);
  transform.updateMatrix();
  mesh.setMatrixAt(index, transform.matrix);
}
const transform = new T.Object3D();
const direction = new T.Vector3();
const axis = new T.Vector3();

export class View {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(48, 1, 0.04, 100);
  private portrait = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private stage = new T.Group();
  private island = new T.Group();
  private hero = new T.Group();
  private body = new T.Mesh(mascot(), material);
  private eyes = new T.Mesh(mascot(true), material);
  private ring = new T.Group();
  private shade = new T.Mesh(disc, shadowMat);
  private batches = new Map<string, T.InstancedMesh>();
  private shadows!: T.InstancedMesh;
  private glints = new T.InstancedMesh(sparkle, white, 360);
  private attached = new T.Group();
  private sparks = new T.InstancedMesh(sparkle, particleMaterial, 48);
  private particles = Array.from({ length: 48 }, () => ({
    pos: new T.Vector3(), velocity: new T.Vector3(), life: 0,
  }));
  private nextParticle = 0;
  private trail = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), particleMaterial, trailLength);
  private history = Array.from({ length: trailLength }, () => new T.Vector3());
  private effectsRng!: SeededRng;
  private cameraScale = 1;
  private squash = 0;
  private width = 0;
  private height = 0;
  private prop = new T.Group();
  private terrain = new T.Mesh(new T.CircleGeometry(19.2, 96).rotateX(-pi / 2), new T.MeshLambertMaterial());
  private sky = new T.Color(0x9feafa);
  private fog = new T.Fog(0xb9faf6, 10, 26);

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    const sun = new T.DirectionalLight(0xfff4da, 2.1);
    sun.position.set(-5, 9, 5);
    const rim = new T.DirectionalLight(0xedfffa, 1.9);
    rim.position.set(1, 3, -4);
    this.scene.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xffd0db, 1.97),
      this.hero, this.shade, this.stage, this.island);
    this.hero.add(this.body, this.attached);
    this.body.add(this.eyes);
    this.stage.add(this.prop);
    this.glints.frustumCulled = false;
    const sea = new T.Mesh(new T.CircleGeometry(70, 80).rotateX(-pi / 2), new T.MeshBasicMaterial({ color: 0x23d6dc }));
    sea.position.y = -0.38;
    const coast = new T.Mesh(new T.CylinderGeometry(19.2, 19.65, 0.68, 96),
      new T.MeshLambertMaterial({ color: 0xffcb74 }));
    coast.position.y = -0.35;
    this.island.add(this.terrain, sea, coast, this.ring, this.sparks, this.trail, this.glints);
    for (const [r, w, c, o] of [[1.24, 0.14, 0xfffc38, 0.42], [1.24, 0.046, 0xffffbf, 1]]) {
      const band = new T.Mesh(new T.RingGeometry(r - w, r + w, 64).rotateX(-pi / 2),
        new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }));
      this.ring.add(band);
    }
    this.trail.frustumCulled = this.sparks.frustumCulled = false;
    for (let i = 0; i < trailLength; i++) {
      this.trail.setColorAt(i, new T.Color(rainbow[Math.floor(i / trailSteps)]));
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.sparks.setColorAt(i, new T.Color(i % 3 ? 0xffe321 : 0xffffcf));
    }

    // The title screen uses the same toys and light as the playfield.
    for (const [kind, x, y, r, tilt] of [
      ['blue', -1.42, -1.12, 0.88, 0.31], ['pink', -1, -1.27, 0.69, -0.23],
      ['egg', 1.17, -1.14, 0.84, -0.28], ['flower', 1.72, -1.21, 0.57, -0.1],
      ['flower', -1.91, -1.03, 0.52, 0.24], ['flower', 0.82, -1.25, 0.46, 0.21],
    ] as const) {
      const m = new T.Mesh(model(kind), material);
      m.position.set(x, y, -y - 0.36);
      m.scale.setScalar(r);
      m.rotation.z = tilt;
      const s = new T.Mesh(disc, shadowMat);
      s.position.set(x, y - 0.01, m.position.z);
      s.scale.setScalar(r * 1.72);
      this.prop.add(m, s);
    }
  }

  reset(game: Game) {
    this.effectsRng = new SeededRng(7);
    this.cameraScale = 1;
    this.squash = 0;
    this.attached.clear();
    this.attached.quaternion.identity();
    this.particles.forEach(p => p.life = 0);
    this.nextParticle = 0;
    this.history.forEach(p => p.y = 0);
    this.terrain.material.map?.dispose();
    this.terrain.material.map = ground(game.level);
    this.terrain.material.needsUpdate = true;
    for (const mesh of this.batches.values()) {
      this.island.remove(mesh);
      mesh.dispose();
    }
    this.batches.clear();
    const counts = new Map<string, number>();
    for (const t of game.items) counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
    for (const [kind, n] of counts) {
      const batch = new T.InstancedMesh(model(kind), material, n);
      batch.frustumCulled = false;
      this.batches.set(kind, batch);
      this.island.add(batch);
    }
    if (this.shadows) {
      this.island.remove(this.shadows);
      this.shadows.dispose();
    }
    this.shadows = new T.InstancedMesh(disc, shadowMat, game.items.length);
    this.shadows.frustumCulled = false;
    this.island.add(this.shadows);
  }

  hit(game: Game, item: Item) {
    this.squash = 1;
    if (item.collected) {
      const mesh = new T.Mesh(model(item.kind), material);
      // Golden angle distributes successive finds over the rolling shell.
      const angle = game.count * 2.39996;
      direction.set(Math.cos(angle), Math.sin(angle), -0.44 * Math.sin(angle)).normalize();
      direction.applyQuaternion(this.attached.quaternion.clone().invert());
      mesh.position.copy(direction).multiplyScalar(0.97);
      mesh.quaternion.setFromUnitVectors(axis.set(0, 1, 0), direction);
      mesh.userData.size = T.MathUtils.clamp(item.size / game.size, 0.44, 0.7);
      this.attached.add(mesh);
      if (this.attached.children.length > 45) this.attached.remove(this.attached.children[0]);
    }
    const rng = this.effectsRng;
    for (let i = 0; i < 12; i++) {
      const p = this.particles[this.nextParticle++ % this.particles.length];
      p.life = 0.58;
      p.pos.set(game.x, game.size * 0.62, game.z);
      const a = i * pi / 6, v = rng.range(1.3, 2.7) * game.size;
      p.velocity.set(Math.cos(a) * v, rng.range(1.3, 3.8) * game.size, Math.sin(a) * v);
    }
  }

  roll(game: Game, dx: number, dz: number) {
    const dist = Math.hypot(dx, dz);
    if (dist > 0.00001) this.attached.rotateOnWorldAxis(axis.set(dz, 0, -dx).normalize(), dist * 2 / game.size);
    this.squash *= 0.86;
    this.cameraScale += (game.size - this.cameraScale) * 0.065;
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.pos.addScaledVector(p.velocity, 1 / 60);
      p.velocity.y -= game.size * 0.25;
      p.life -= 1 / 60;
    }
    for (let j = 0; j < rainbow.length; j++) {
      const first = j * trailSteps;
      for (let i = first + trailSteps - 1; i > first; i--) this.history[i].copy(this.history[i - 1]);
      const offset = (j - 2.5) * game.size * 0.104;
      if (game.turbo > 0 && dist > 0.001) {
        this.history[first].set(game.x + dz / dist * offset, 0.05 * game.size, game.z - dx / dist * offset);
      } else this.history[first].y = 0;
    }
  }

  private drawEffects(size: number) {
    this.sparks.count = 0;
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      transform.position.copy(p.pos);
      transform.rotation.set(-0.65, 0, p.life * 6);
      transform.scale.setScalar(size * p.life * 0.24);
      transform.updateMatrix();
      this.sparks.setMatrixAt(this.sparks.count++, transform.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
    this.trail.visible = this.history.some(p => p.y > 0);
    if (this.trail.visible) {
      this.history.forEach((p, i) => {
        const radius = p.y ? (1 - i % trailSteps / trailSteps * 0.72) * 0.141 * size : 0;
        place(this.trail, i, p.x, p.y, p.z, radius);
      });
      this.trail.instanceMatrix.needsUpdate = true;
    }
  }

  private field(game: Game) {
    const { x, z, size, time } = game, r = size / 2;
    const scale = (0.44 + 0.56 * this.cameraScale) * (1 + 0.13 * (game.level - 1)) * Math.max(1, 0.77 / this.camera.aspect);
    this.camera.position.set(x, 4.76 * scale, z + 5.23 * scale);
    this.camera.lookAt(x, r, z - 0.42 * scale);
    this.fog.near = 8.6 * scale;
    this.fog.far = 23 * scale;
    this.hero.scale.setScalar(r);
    this.hero.position.set(x, r + Math.sin(game.bounce / 0.36 * pi) * r * 0.54, z);
    this.body.rotation.set(-0.49, game.vx * 0.045, -game.vx * 0.028 + Math.sin(time * 8) * 0.035);
    this.body.scale.set(1 + this.squash * 0.14, 1 - this.squash * 0.19, 1);
    this.ring.position.set(x, 0.027, z);
    this.ring.scale.setScalar(r * (1 + 0.025 * Math.sin(time * 4)));
    this.shade.position.set(x, 0.021, z);
    this.shade.scale.setScalar(1.67 * size);
    for (const b of this.batches.values()) b.count = 0;
    this.shadows.count = this.glints.count = 0;
    for (let i = 0; i < game.items.length; i++) {
      const t = game.items[i];
      if (t.collected) continue;
      const dx = t.x - x, dz = t.z - z;
      if (dz > 5.5 * scale || dz < -16 * scale || Math.abs(dx) > (7 * scale - dz * 0.48) * this.camera.aspect + t.size) continue;
      const batch = this.batches.get(t.kind)!;
      const edible = t.size < size;
      // Keep foreground trees from hiding the player.
      const near = dz > 0 && Math.abs(dx) < r + t.size * 0.53 && dz < t.size * 1.6 + r;
      const s = near && !edible ? Math.min(t.size, Math.max(0.32, dz * 0.44)) : t.size;
      const bob = edible ? 0.036 * (1 + Math.sin(time * 3 + i)) : 0;
      place(batch, batch.count++, t.x, bob, t.z, s, t.yaw + Math.sin(i + time * 2) * 0.1);
      place(this.shadows, this.shadows.count++, t.x, 0.012, t.z, s * 1.54);
      const shine = Math.sin(time * 4 + i * 37);
      if (edible && shine > 0.16) {
        place(this.glints, this.glints.count++, t.x + s * 0.33, s * 1.09 + bob, t.z, shine * 0.118 * s);
      }
    }
    for (const b of this.batches.values()) b.instanceMatrix.needsUpdate = true;
    this.shadows.instanceMatrix.needsUpdate = this.glints.instanceMatrix.needsUpdate = true;
    this.drawEffects(size);
    this.renderer.render(this.scene, this.camera);
  }

  private pose(game: Game) {
    const w = this.width, h = this.height;
    const compact = w <= h * 0.9;
    const radius = compact ? Math.min(w * 0.185, h * 0.101) : Math.min(w * 0.117, h * 0.194);
    const x = compact ? 0 : -Math.min(w * 0.202, h * 0.372) / radius;
    const y = (compact ? (w <= h * 0.6 ? 0.147 : 0.163) : -0.131) * h / radius;
    const cam = this.portrait;
    cam.right = w / 2 / radius;
    cam.left = -cam.right;
    cam.top = h / 2 / radius;
    cam.bottom = -cam.top;
    cam.position.set(0, 2.8, 12);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    this.hero.position.set(x, y / 0.974 + 0.046 * Math.sin(game.time * 3), 0);
    this.hero.scale.setScalar(1);
    this.body.scale.set(1, 1 + 0.017 * Math.cos(game.time * 3), 1);
    this.body.rotation.set(-0.11, compact ? 0.12 : 0.28, -0.112 + Math.sin(game.time * 2) * 0.044);
    this.prop.position.set(x, y / 0.974, 0);
    this.shade.position.set(x, y / 0.974 - 1.094, 0);
    this.shade.scale.set(3.08, 1, 2.75);
    this.renderer.render(this.scene, cam);
  }

  render(game: Game) {
    if (this.width !== innerWidth || this.height !== innerHeight) {
      this.width = innerWidth; this.height = innerHeight;
      this.renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
      this.renderer.setSize(this.width, this.height, false);
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
    }
    const play = game.scene === 'PLAYING';
    this.island.visible = play;
    this.stage.visible = !play;
    this.scene.background = play ? this.sky : null;
    this.scene.fog = play ? this.fog : null;
    this.attached.visible = game.scene !== 'MENU';
    this.eyes.scale.y = Math.max(0.075, Math.min(1, Math.abs((game.time + 1) % 3.8 - 2) * 11));
    this.eyes.position.y = (1 - this.eyes.scale.y) * 0.26;
    // Leave the face clear while the collection rolls around the silhouette.
    if (this.attached.visible) for (const m of this.attached.children) {
      direction.copy(m.position).applyQuaternion(this.attached.quaternion);
      const front = play ? direction.z * 0.78 + direction.y * 0.63 : direction.z + direction.y * 0.2;
      m.scale.setScalar(m.userData.size * Math.max(0, Math.min(1, (0.56 - front) * 4)));
    }
    if (play) this.field(game);
    else this.pose(game);
  }
}
