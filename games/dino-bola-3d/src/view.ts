import * as T from 'three';
import { SeededRng } from '@arturo/game-core';
import { dt, type Item, type Game } from './game';
import { Terrain } from './terrain';
import { missions } from './content';
import { card as material, surface, paper } from './paper';
import { mascot, toy, shell } from './models';

const pi = Math.PI;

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
const haloPaint = new T.MeshBasicMaterial({ color: 0xffdd13, side: T.DoubleSide });
const trim = new T.MeshBasicMaterial({ color: 0xfff3c8, side: T.BackSide });
const rimShape = new T.SphereGeometry(1.043, 32, 18);
const dustMat = new T.MeshBasicMaterial({ color: 0xffe6ad, transparent: true, opacity: 0.67, depthWrite: false });

function rivalModel(skin: number) {
  const root = new T.Group();
  const face = new T.Mesh(mascot(false, skin), material);
  face.add(new T.Mesh(mascot(true), material));
  const ball = new T.Mesh(shell(skin), material);
  ball.castShadow = true;
  root.add(ball, face, new T.Mesh(rimShape, trim));
  return { root, face, ball };
}

const star = new T.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.48 : 1;
  star[i ? 'lineTo' : 'moveTo'](Math.sin(i * pi / 5) * r, Math.cos(i * pi / 5) * r);
}
const sparkle = new T.ShapeGeometry(star);
const rainbow = [0xff3775, 0xff9623, 0xffee21, 0x6fff23, 0x27ecfb, 0x9e5aff];
const trailColors = rainbow.map(c => new T.Color(c));
const trailSteps = 24;
const trailLength = trailSteps * rainbow.length;
const particleMaterial = paper('foil', false);
particleMaterial.side = T.DoubleSide;
const white = new T.MeshBasicMaterial({ color: 0xffffcf, side: T.DoubleSide });

function place(mesh: T.InstancedMesh, index: number, x: number, y: number, z: number, size: number, yaw = 0) {
  transform.position.set(x, y, z);
  transform.rotation.set(0, yaw, 0);
  transform.scale.setScalar(size);
  transform.updateMatrix();
  mesh.setMatrixAt(index, transform.matrix);
}
const transform = new T.Object3D();
const direction = new T.Vector3();
const inverse = new T.Quaternion();
const axis = new T.Vector3();

export class View {
  private renderer: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(48, 1, 0.07, 280);
  private portrait = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  private stage = new T.Group();
  private island = new T.Group();
  private hero = new T.Group();
  private press = new T.Group();
  private body = new T.Mesh(mascot(), material);
  private eyes = new T.Mesh(mascot(true), material);
  private globe = new T.Mesh(shell(0), material);
  private sun = new T.DirectionalLight(0xffefd0, 2.85);
  private ring = new T.Group();
  private shade = new T.Mesh(new T.PlaneGeometry(1, 1, 14, 14).rotateX(-pi / 2), shadowMat.clone());
  private rivals = [rivalModel(1), rivalModel(3)];
  private groundFocus = 0;
  private landing = 0;
  private dust = new T.InstancedMesh(new T.IcosahedronGeometry(), dustMat, 16);
  private batches = new Map<string, T.InstancedMesh>();
  private shadows!: T.InstancedMesh;
  private glints = new T.InstancedMesh(sparkle, white, 360);
  private attached = new T.Group();
  private shellIndex = 0;
  private projected = new T.Vector3();
  bossScreen: { x: number; top: number; bottom: number } | null = null;
  closeTarget = false;
  private sparks = new T.InstancedMesh(sparkle, particleMaterial, 48);
  private particles = Array.from({ length: 48 }, () => ({
    pos: new T.Vector3(), velocity: new T.Vector3(), life: 0, scrap: false, dust: false,
  }));
  private nextParticle = 0;
  private scraps = new T.InstancedMesh(new T.PlaneGeometry(1, 2), particleMaterial, 48);
  private trail = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial({ side: T.DoubleSide }), trailLength);
  private history = Array.from({ length: trailLength }, () => new T.Vector3());
  private effectsRng!: SeededRng;
  private frustum = new T.Frustum();
  private clip = new T.Matrix4();
  private volume = new T.Sphere();
  private squash = 0;
  private focus = new T.Vector3();
  private spring = new T.Vector3();
  private bank = 0;
  private heading = new T.Vector2();
  private jolts = new Map<Item, number>();
  private flights: { mesh: T.Mesh; from: T.Vector3; size: number; age: number }[] = [];
  private spin = new T.Quaternion();
  get motion() {
    return { roll: this.spin.toArray(), fov: this.camera.fov, focus: this.focus.toArray(),
      attached: this.attached.children.length, airborne: this.flights.length,
      landing: this.landing, dust: this.dust.count, shadowY: this.shade.position.y, shadowOpacity: this.shade.material.opacity };
  }
  private width = 0;
  private height = 0;
  private friend = new T.Mesh(model("king0"), material);
  private terrain = new Terrain();
  private skin = 0;
  private shake = 0;
  private halos = Array.from({ length: 20 }, () =>
    new T.Mesh(new T.RingGeometry(0.84, 1, 48).rotateX(-pi / 2), haloPaint));
  private path = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffffb1 }), 30);
  private motes = new T.InstancedMesh(sparkle, white, 40);
  private breeze = 0;
  private celebrationAt = 0;

  celebrate(time: number) { this.celebrationAt = time; }
  private skinModels = new Map([[0, [this.body.geometry, this.globe.geometry]]]);
  private sky = new T.Color(0x9feafa);
  private fog = new T.FogExp2(0xffebaf, 0.044);

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    const sun = this.sun;
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.00036;
    sun.shadow.intensity = 0.83;
    const rim = new T.DirectionalLight(0xffe6bc, 1.67);
    rim.position.set(1, 1.4, -4);
    this.scene.add(sun, sun.target, rim, new T.HemisphereLight(0xfff9ed, 0xffc7ba, 1.61),
      this.hero, this.shade, this.stage, this.island);
    this.hero.add(this.press);
    this.press.add(this.body, this.attached, this.globe, new T.Mesh(rimShape, trim));
    this.dust.frustumCulled = false;
    this.island.add(this.dust, ...this.rivals.map(r => r.root));
    this.body.add(this.eyes);
    this.globe.castShadow = this.body.castShadow = true;
    this.stage.add(this.friend);
    this.glints.frustumCulled = false;
    this.path.frustumCulled = this.motes.frustumCulled = false;
    this.island.add(this.terrain, ...this.halos, this.path, this.motes, this.ring, this.sparks, this.scraps, this.trail, this.glints);
    for (const [r, w, c, o] of [[1, 0.19, 0xffaf26, 0.17], [1, 0.09, 0xffcf3a, 0.49], [1, 0.032, 0xffffcc, 1]]) {
      const band = new T.Mesh(new T.RingGeometry(r - w, r + w, 64, 2).rotateX(-pi / 2),
        new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }));
      this.ring.add(band);
    }
    this.scraps.frustumCulled = this.trail.frustumCulled = this.sparks.frustumCulled = false;
    for (let i = 0; i < trailLength; i++) {
      this.trail.setColorAt(i, trailColors[Math.floor(i / trailSteps)]);
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.sparks.setColorAt(i, new T.Color(i % 3 ? 0xffdf64 : 0xfff1bc));
      this.scraps.setColorAt(i, new T.Color(i % 2 ? 0xffce34 : 0xfff2ae));
    }

  }

  center(game: Game) {
    this.groundFocus = game.terrainHeight;
    this.focus.set(game.x, this.zoom(game.size), game.z);
    this.spring.setScalar(0);
  }

  private zoom(size: number) {
    return 1 + 4.1 * Math.log1p(0.24 * (size - 1));
  }

  reset(game: Game) {
    this.effectsRng = new SeededRng(7);
    this.center(game);
    this.jolts.clear();
    this.spin.identity();
    this.heading.setScalar(0);
    this.bank = 0;
    for (const f of this.flights) this.island.remove(f.mesh);
    this.flights = [];
    this.shake = 0;
    this.landing = this.squash = 0;
    this.attached.clear();
    this.shellIndex = 0;
    this.attached.quaternion.identity();
    this.particles.forEach(p => p.life = 0);
    this.nextParticle = 0;
    this.history.forEach(p => p.y = 0);
    this.terrain.build(game);
    for (const mesh of this.batches.values()) {
      this.island.remove(mesh);
      mesh.dispose();
    }
    this.batches.clear();
    const counts = new Map<string, number>();
    for (const zone of game.zones) for (const t of zone.items) counts.set(t.kind, (counts.get(t.kind) ?? 0) + 1);
    for (const k of [...Object.values(missions).map(m => m[1]), 'king' + game.worldId,
      'tree', 'pine', 'crab', 'egg', 'berry', 'spark', 'snow', 'shell', 'castle', 'starfish', game.biome.friend]) {
      if (k !== 'king') counts.set(k, (counts.get(k) ?? 0) + 40);
    }
    for (const [kind, n] of counts) {
      const batch = new T.InstancedMesh(model(kind), surface(kind), n);
      batch.castShadow = batch.receiveShadow = true;
      batch.frustumCulled = false;
      this.batches.set(kind, batch);
      this.island.add(batch);
    }
    if (this.shadows) {
      this.island.remove(this.shadows);
      this.shadows.dispose();
    }
    this.shadows = new T.InstancedMesh(disc, shadowMat, game.total + 128);
    this.shadows.frustumCulled = false;
    this.island.add(this.shadows);
  }

  thumbnail(kind: string, canvas: HTMLCanvasElement) {
    const scene = new T.Scene();
    const light = new T.DirectionalLight(0xfff1de, 2.4);
    light.position.set(-4, 6, 6);
    scene.add(light, new T.HemisphereLight(0xffffff, 0xffcfce, 2.3), new T.Mesh(model(kind), surface(kind)));
    const camera = new T.OrthographicCamera(-0.88, 0.88, 0.88, -0.88, 0.1, 10);
    camera.position.set(0.61, 1.76, 3.8);
    camera.lookAt(0, 0.52, 0);
    const renderer = this.renderer;
    const viewport = renderer.getViewport(new T.Vector4());
    renderer.setViewport(0, 0, 96, 96);
    renderer.render(scene, camera);
    const pixels = Math.floor(renderer.getPixelRatio() * 96);
    canvas.width = canvas.height = pixels;
    canvas.getContext('2d')!.drawImage(renderer.domElement, 0, renderer.domElement.height - pixels, pixels, pixels, 0, 0, pixels, pixels);
    renderer.setViewport(viewport);
  }

  dress(skin: number) {
    if (this.skin === skin) return;
    this.skin = skin;
    if (!this.skinModels.has(skin)) this.skinModels.set(skin, [mascot(false, skin), shell(skin)]);
    [this.body.geometry, this.globe.geometry] = this.skinModels.get(skin)!;
  }

  hit(game: Game, item: Item, special = false) {
    if (!item.collected) {
      this.shake = 1;
      this.jolts.set(item, game.time);
    } else if (special) this.squash = 1;
    else {
      const slot = this.shellIndex++ % 22;
      const mesh = new T.Mesh(model(item.kind), surface(item.kind));
      mesh.castShadow = true;
      mesh.userData.slot = slot;
      mesh.userData.size = T.MathUtils.clamp(item.size / game.size, 0.39, 0.75);
      mesh.rotation.y = item.yaw;
      const from = new T.Vector3(item.x, game.airborne.includes(item) ? game.base : game.floor(item.x, item.z), item.z);
      mesh.position.copy(from);
      mesh.scale.setScalar(item.size);
      this.island.add(mesh);
      this.flights.push({ mesh, from, size: item.size, age: 0 });
    }
    this.burst(game, special ? 27 : 8);
  }

  land(game: Game) {
    this.landing = 1;
    this.burst(game, 14, true);
  }

  private burst(game: Game, count: number, dust = false) {
    const rng = this.effectsRng;
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.nextParticle++ % this.particles.length];
      p.dust = dust;
      p.scrap = i % 2 === 0;
      p.life = count === 1 ? 0.37 : 0.58;
      p.pos.set(game.x, game.base + game.size * 0.62, game.z);
      const a = rng.range(0, 2 * pi), v = rng.range(1.3, 2.7) * game.size;
      p.velocity.set(Math.cos(a) * v, rng.range(1.3, 3.8) * game.size, Math.sin(a) * v);
      if (dust) {
        p.life = 0.42;
        p.pos.y = game.base + 0.08 * game.size;
        p.pos.x += Math.cos(a) * game.size * 0.37;
        p.pos.z += Math.sin(a) * game.size * 0.37;
        p.velocity.y *= 0.54;
      }
      if (count === 1) {
        p.pos.y = game.base + game.size * 0.1;
        p.velocity.y *= 0.66;
      }
    }
  }

  private snap(game: Game) {
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const f = this.flights[i], mesh = f.mesh;
      const u = Math.min(1, ++f.age / 11), radius = game.size / 2;
      const a = mesh.userData.slot * 2.39996;
      direction.set(Math.cos(a), Math.sin(a) * 0.82, -0.42 * Math.sin(a)).normalize();
      mesh.position.set(game.x, game.base + radius, game.z).addScaledVector(direction, radius);
      mesh.position.lerp(f.from, 1 - u * u);
      mesh.position.y += Math.sin(u * pi) * game.size * 0.72;
      mesh.scale.setScalar(T.MathUtils.lerp(f.size, mesh.userData.size * radius, u));
      mesh.rotation.z = Math.cos(a) * u * 1.2;
      if (u < 1) continue;
      this.squash = 1;
      const old = this.attached.children.find(child => child.userData.slot === mesh.userData.slot);
      if (old) this.attached.remove(old);
      this.attached.add(mesh);
      direction.applyQuaternion(inverse.copy(this.spin).invert());
      mesh.position.copy(direction).multiplyScalar(1.02);
      mesh.quaternion.setFromUnitVectors(axis.set(0, 1, 0), direction);
      this.flights.splice(i, 1);
    }
  }

  roll(game: Game, dx: number, dz: number, radius: number) {
    const dist = Math.hypot(dx, dz);
    let turn = 0;
    if (dist > 0) {
      this.spin.premultiply(inverse.setFromAxisAngle(axis.set(dz, 0, -dx).normalize(), dist / radius)).normalize();
      turn = (this.heading.x * dz - this.heading.y * dx) / dist;
      this.heading.set(dx / dist, dz / dist);
      if (game.boostTime && Math.round(game.time / dt) % 2 === 0) this.burst(game, 1);
    }
    this.bank += (T.MathUtils.clamp(turn * dist * 16, -0.3, 0.3) - this.bank) * 0.18;
    this.landing = Math.max(0, this.landing - dt * 2.8);
    this.groundFocus += (game.terrainHeight - this.groundFocus) * 0.18;
    this.squash *= 0.84;
    this.shake *= 0.85;
    this.snap(game);
    for (const [t, when] of this.jolts) if (game.time - when > 0.68) this.jolts.delete(t);
    // Critically damped follow spring. Predict two tenths ahead so the player
    // sees more of the route, but the camera never outruns a sharp turn.
    const lead = Math.min(0.26, 1.7 * game.size / Math.max(0.1, Math.hypot(game.vx, game.vz)));
    direction.set(game.x + game.vx * lead, this.zoom(game.size), game.z + game.vz * lead);
    this.spring.multiplyScalar(1 - 26 * dt).addScaledVector(direction.sub(this.focus), 13 * 13 * dt);
    this.focus.addScaledVector(this.spring, dt);
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.pos.addScaledVector(p.velocity, 1 / 60);
      p.velocity.y -= game.size * (p.dust ? 0.092 : 0.25);
      p.life -= 1 / 60;
    }
    for (let j = 0; j < rainbow.length; j++) {
      const first = j * trailSteps;
      for (let i = first + trailSteps - 1; i > first; i--) this.history[i].copy(this.history[i - 1]);
      const offset = (j - 2.5) * game.size * 0.104;
      if (game.boostTime > 0 && dist > 0.001) {
        this.history[first].set(game.x + dz / dist * offset, 0.09 * game.size + game.base, game.z - dx / dist * offset);
      } else this.history[first].y = 0;
    }
  }

  private drawEffects(size: number) {
    this.dust.count = this.scraps.count = this.sparks.count = 0;
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      transform.position.copy(p.pos);
      transform.rotation.set(-0.55, p.scrap ? p.life * 17 : 0, p.life * 8);
      transform.scale.setScalar(size * p.life * (p.dust ? 0.53 : 0.24));
      transform.updateMatrix();
      const pool = p.dust ? this.dust : p.scrap ? this.scraps : this.sparks;
      pool.setMatrixAt(pool.count++, transform.matrix);
    }
    this.upload(this.dust);
    this.upload(this.sparks);
    this.upload(this.scraps);
    this.trail.visible = this.history.some(p => p.y !== 0);
    if (this.trail.visible) {
      this.trail.count = 0;
      this.history.forEach((p, i) => {
        const q = this.history[i + 1];
        if (!p.y || i % trailSteps === trailSteps - 1 || !q.y) return;
        const delta = direction.subVectors(q, p);
        transform.position.copy(p).lerp(q, 0.5);
        transform.rotation.set(-pi / 2 + Math.atan2(delta.y, Math.hypot(delta.x, delta.z)),
          Math.atan2(-delta.x, -delta.z), 0, 'YXZ');
        transform.scale.set(size * 0.115, delta.length() + 0.022 * size, 1);
        transform.updateMatrix();
        this.trail.setMatrixAt(this.trail.count++, transform.matrix);
        this.trail.setColorAt(this.trail.count - 1, trailColors[Math.floor(i / trailSteps)]);
      });
      this.trail.instanceColor!.needsUpdate = true;
      this.trail.instanceMatrix.needsUpdate = true;
    }
  }

  // Drape the contact shadow and the reach ring over the exact terrain
  // triangles. A flat decal would vanish into banks or float above valleys.
  private drape(mesh: T.Mesh, game: Game, span: number, x = game.x, z = game.z, ground = game.terrainHeight) {
    const pos = mesh.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const px = x + pos.getX(i) * span, pz = z + pos.getZ(i) * span;
      pos.setY(i, game.floor(px, pz) - ground);
    }
    pos.needsUpdate = true;
    mesh.scale.set(span, 1, span);
  }

  private field(game: Game) {
    const { x, z, size, time } = game, r = size / 2;
    const aspect = this.camera.aspect;
    let scale = this.focus.y * Math.max(1, 0.72 / aspect);
    let portrait = 0;
    const boss = game.boss;
    const chase = game.mission === 'boss' && !!boss;
    if (boss && (chase || time < 5)) {
      const intro = T.MathUtils.smoothstep(time, 1.5, 5);
      const wide = (chase ? 1.58 : 1.86) + (this.height < 520 ? 0.33 : 0);
      const framing = size * wide * Math.max(1, 0.86 / aspect);
      portrait = chase ? 1 : 1 - intro;
      scale = T.MathUtils.lerp(scale, framing, portrait);
    }
    if (game.mode === 'duel') scale *= 1.24;
    scale += Math.min(game.height * 0.23, scale * 0.65);
    const shock = this.shake * scale * 0.102 * Math.cos(time * 48);
    const cx = T.MathUtils.lerp(this.focus.x, x, portrait) + game.impact.x * shock;
    const cz = T.MathUtils.lerp(this.focus.z, z, portrait) + game.impact.z * shock;
    const fov = 48 + game.thrust * 5.4;
    if (this.camera.fov !== fov) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    const lift = T.MathUtils.lerp(3.96, 5.55, portrait);
    const distance = T.MathUtils.lerp(5.43, 5.33, portrait);
    this.camera.position.set(cx, this.groundFocus + lift * scale + game.height * 0.51, cz + distance * scale);
    this.camera.lookAt(cx, this.groundFocus + r + game.height * 0.68, cz - (1.07 - portrait * 0.43) * scale);
    this.camera.updateMatrixWorld();
    this.bossScreen = null;
    if (boss) {
      const p = this.projected.set(boss.x, game.floor(boss.x, boss.z) + boss.size * (game.worldId === 4 ? 1.55 : 1.26), boss.z).project(this.camera);
      const top = (1 - p.y) * this.height / 2;
      p.set(boss.x, game.floor(boss.x, boss.z), boss.z).project(this.camera);
      this.bossScreen = { x: (1 + p.x) * this.width / 2, top, bottom: (1 - p.y) * this.height / 2 };
    }
    const dest = game.next;
    this.closeTarget = false;
    if (dest) {
      const p = this.projected.set(dest.x, game.floor(dest.x, dest.z) + 0.4 * dest.size, dest.z).project(this.camera);
      const pixels = Math.hypot(p.x * this.width / 2, (p.y + 0.112) * this.height / 2);
      const arm = Math.min(this.height * 0.19, this.width * 0.27);
      this.closeTarget = Math.abs(p.x) < 0.92 && Math.abs(p.y) < 0.77 &&
        pixels < arm + this.height * 0.11 * dest.size / scale + 24;
    }
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse));
    this.fog.density = 0.042 / scale;
    const sun = this.sun, area = scale * 9;
    sun.target.position.set(x, game.terrainHeight, z - scale * 2);
    sun.position.copy(sun.target.position).addScaledVector(axis.set(-7, 10, 4), scale);
    sun.shadow.normalBias = 0.015 * scale;
    Object.assign(sun.shadow.camera, { left: -area, right: area, top: area, bottom: -area, far: 27 * scale });
    sun.shadow.camera.updateProjectionMatrix();
    this.fog.color.set(game.biome.mist);
    this.sky.copy(this.fog.color);
    this.terrain.update(game);
    this.hero.position.set(x, game.base + r * (1 - 0.22 * this.landing ** 3), z);
    const squash = 0.26 * this.shake;
    this.hero.rotation.y = Math.atan2(game.impact.x, game.impact.z);
    this.hero.scale.set(r * (1 + squash * 0.4), r * (1 + squash * 0.33), r * (1 - squash));
    this.press.rotation.set(game.lean.z * game.tilt * 0.27, -this.hero.rotation.y, -(0.3 + game.lean.x * 0.12) * game.tilt, 'YXZ');
    this.press.position.set(game.tilt * game.lean.x * 0.14, 0, game.tilt * game.lean.z * 0.14);
    this.globe.quaternion.copy(this.spin);
    this.attached.quaternion.copy(this.spin);
    const pulse = this.squash * Math.cos(this.squash * 7) + 1.65 * this.landing ** 2 * Math.cos((1 - this.landing) * 9);
    this.press.scale.set(1 + pulse * 0.13, 1 - pulse * 0.17 + game.height * 0.07 / size, 1);
    const lean = T.MathUtils.clamp(game.vx * 0.034, -0.36, 0.36);
    this.body.rotation.set(-0.43, lean, this.bank - lean * 0.65 + Math.sin(time * 8) * 0.035);
    this.body.scale.setScalar(1);
    const separation = game.height / size;
    this.ring.position.set(x, game.terrainHeight + 0.05 * size, z);
    for (const mesh of this.ring.children) this.drape(mesh as T.Mesh, game, game.reachRadius);
    this.shade.position.set(x, game.terrainHeight + 0.039 * size, z);
    this.shade.material.opacity = 1 / (1 + separation * 0.53);
    this.drape(this.shade, game, size * (1.67 - Math.min(0.79, separation * 0.43)));
    for (const b of this.batches.values()) b.count = 0;
    this.shadows.count = this.glints.count = this.path.count = 0;
    let haloCount = 0;
    const decal = (batch: T.InstancedMesh, px: number, pz: number, h: number, span: number) => {
      const slope = game.island.field.slope(px, pz);
      transform.quaternion.setFromUnitVectors(axis.set(0, 1, 0), direction.set(-slope.x, 1, -slope.z).normalize());
      transform.position.set(px, h, pz);
      transform.scale.setScalar(span);
      transform.updateMatrix();
      batch.setMatrixAt(batch.count++, transform.matrix);
    };
    this.rivals.forEach(({ root, face, ball }, i) => {
      const rival = game.rivals[i];
      root.visible = !!rival && !rival.absorbed;
      if (!root.visible) return;
      root.position.set(rival.x, rival.base + rival.size / 2, rival.z);
      root.scale.setScalar(rival.size / 2);
      face.rotation.set(-0.45, Math.sin(rival.heading) * 0.42, rival.tilt * 0.2);
      ball.rotation.set(rival.roll, rival.heading, 0, 'YXZ');
      decal(this.shadows, rival.x, rival.z, rival.terrainHeight + 0.03, rival.size * 1.7);
    });
    const draw = (t: Item, i: number, goal = false) => {
      const dx = t.x - x, dz = t.z - z;
      if (dz > 5 * scale + t.size || dz < -28 * scale || Math.abs(dx) > (6 * scale - dz * 0.48) * this.camera.aspect + t.size) return;
      const floor = game.floor(t.x, t.z);
      this.volume.center.set(t.x, floor + t.size * 0.52, t.z);
      this.volume.radius = t.size * (goal ? 1.54 : 1.04);
      if (!this.frustum.intersectsSphere(this.volume)) return;
      const batch = this.batches.get(t.kind)!;
      const near = dz > 0 && Math.abs(dx) < r + t.size * 0.55 && dz < t.size * 1.6 + r;
      let s = near && t.size > size && !goal ? Math.min(t.size, Math.max(0.32, dz * 0.44)) : t.size;
      if (t.plantedAt !== undefined) {
        const age = Math.min(1, (time - t.plantedAt) / 0.65);
        s *= 0.1 + age * 0.9 + 0.41 * Math.sin(pi * age);
      }
      const bob = (goal ? 0.105 : 0.026) * s * (1 + Math.sin(time * 3 + i));
      const breathing = t.kind.startsWith('king') ? Math.abs(Math.sin(time * 3)) * 0.15 : 0;
      const dance = t.kind === 'palm' && (goal || t.plantedAt !== undefined);
      const wind = ['palm', 'tree', 'bush', 'pine', 'fern', 'flower'].includes(t.kind);
      const when = this.jolts.get(t);
      if (wind || when !== undefined) {
        const age = when === undefined ? 0 : time - when;
        const jolt = Math.sin(age * 34) * Math.exp(-age * 6) * 0.46;
        const sway = wind ? Math.sin(time * (dance ? 5 : 1.7) + i) * (dance ? 0.27 : 0.084) : 0;
        transform.position.set(t.x, floor + (goal ? bob : 0), t.z);
        transform.rotation.set(-game.impact.z * jolt, t.yaw, sway + game.impact.x * jolt);
        transform.scale.setScalar(s);
        transform.updateMatrix();
        batch.setMatrixAt(batch.count++, transform.matrix);
      } else place(batch, batch.count++, t.x, floor + bob + breathing * s, t.z, s, t.yaw + Math.sin(i + time * 2) * 0.11);
      decal(this.shadows, t.x, t.z, floor + 0.024 * s, s * 1.54);
      const shine = Math.sin(time * 4 + i * 37);
      if (goal) {
        const halo = this.halos[haloCount++];
        halo.visible = true;
        halo.position.set(t.x, floor + 0.066 * s, t.z);
        this.drape(halo, game, s * (0.89 + 0.09 * Math.sin(time * 5)), t.x, t.z, floor);
        for (let j = 0; j < 4; j++) {
          const a = time * 2.7 + j * pi / 2;
          place(this.glints, this.glints.count++, t.x + Math.sin(a) * s * 0.7, floor + s * (1 + Math.sin(a * 3) * 0.41), t.z + Math.cos(a) * s * 0.65, s * 0.146);
        }
      } else if (t.size < size && shine > 0.71 && this.glints.count < 275) {
        place(this.glints, this.glints.count++, t.x + s * 0.33, floor + s * 1.06 + bob, t.z, shine * 0.114 * s);
      }
    };
    for (const zone of game.zones) {
      if (Math.abs(zone.center - z) > zone.radius + 17 * scale) continue;
      for (let i = 0; i < zone.items.length; i++) {
        const t = zone.items[i];
        if (!t.collected && Math.abs(t.z - z) < scale * 29) draw(t, i);
      }
    }
    for (const t of game.effects) draw(t, 1);
    for (const t of game.playToys) if (!t.collected) draw(t, 1, true);
    for (const t of game.gift) if (!t.collected) draw(t, 2);
    for (const [i, t] of game.airborne.entries()) if (!t.collected) {
      const batch = this.batches.get(t.kind)!;
      const h = game.floor(t.x, t.z) + size * (0.6 + 1.24 * Math.sin(pi * (i + 1) / 8));
      place(batch, batch.count++, t.x, h, t.z, t.size, time * 3);
      place(this.glints, this.glints.count++, t.x, h + t.size, t.z, t.size * 0.2);
    }
    for (const t of game.targets) if (!t.collected) draw(t, t.index, true);
    if (game.boss && game.mission !== 'boss') draw(game.boss, 1);
    if (game.befriended && game.free) {
      const friend = this.batches.get('king' + game.worldId)!;
      place(friend, friend.count++, x - size * 1.14, game.floor(x - size * 1.14, z + r) + Math.abs(Math.sin(time * 4)) * r * 0.37, z + r, r, 0.44);
    }
    let tail: { x: number; z: number } = game;
    for (const [i, t] of game.followers.entries()) {
      const friends = this.batches.get(t.kind)!;
      place(friends, friends.count++, t.x, game.floor(t.x, t.z) + Math.abs(Math.sin(time * 6 + i)) * r * 0.18, t.z, r * 1.02, Math.atan2(tail.x - t.x, tail.z - t.z));
      decal(this.shadows, t.x, t.z, game.floor(t.x, t.z) + 0.023, r * 1.52);
      tail = t;
    }
    // A dotted path appears in perspective and leads to the nearest mission token.
    if (dest) {
      const d = Math.hypot(dest.x - x, dest.z - z);
      for (let step = 0; step < 24; step++) {
        const dist = (1.01 + (step + (time * 2) % 1) * 0.49) * size;
        if (dist >= d - dest.size * 0.94) break;
        const px = x + (dest.x - x) * dist / d, pz = z + (dest.z - z) * dist / d;
        place(this.path, this.path.count++, px, game.floor(px, pz) + 0.13 * size, pz, size * (step % 3 ? 0.072 : 0.109));
      }
    }
    const flakes = game.worldId === 3;
    this.motes.count = flakes ? 39 : 19;
    for (let i = 0; i < this.motes.count; i++) {
      const shift = (i * 3.97 + time * 0.46 - x / scale * 0.33 + 150) % 16 - 8;
      const depth = (i * 4.74 - z / scale * 0.31 + 180) % 12 - 8;
      const h = (i * 9.91 + time * 0.76) % 5;
      place(this.motes, i, x + shift * scale, game.terrainHeight + (flakes ? 5 - h : h) * scale, z + depth * scale, (flakes ? 0.054 : 0.043) * scale * Math.sin(h * pi / 5));
    }
    for (const b of this.batches.values()) this.upload(b);
    for (let i = haloCount; i < this.halos.length; i++) this.halos[i].visible = false;
    for (const b of [this.shadows, this.glints, this.path, this.motes]) this.upload(b);
    this.drawEffects(size);
    this.renderer.render(this.scene, this.camera);
  }

  private upload(b: T.InstancedMesh) {
    b.visible = b.count > 0;
    if (!b.visible) return;
    b.instanceMatrix.clearUpdateRanges();
    b.instanceMatrix.addUpdateRange(0, b.count * 16);
    b.instanceMatrix.needsUpdate = true;
  }

  private pose(won: boolean) {
    const w = this.width, h = this.height;
    const radius = Math.min(w * 0.196, h * (won ? 0.114 : h <= 520 ? 0.159 : 0.186));
    const cam = this.portrait;
    cam.right = w / 2 / radius;
    cam.left = -cam.right;
    cam.top = h / 2 / radius;
    cam.bottom = -cam.top;
    cam.position.set(0, 2.8, 12);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    const y = (won ? 0.185 : h <= 520 ? 0.01 : -0.044) * h / radius;
    const t = this.breeze;
    this.hero.position.set(this.friend.visible ? -0.49 : 0, y + 0.079 * Math.sin(t * 3), 0);
    this.hero.scale.setScalar(1);
    this.hero.rotation.y = 0;
    this.press.rotation.set(0, 0, 0);
    this.press.position.setScalar(0);
    this.press.scale.setScalar(1);
    this.globe.quaternion.identity();
    this.sun.position.set(-5, 9, 6);
    this.sun.target.position.setScalar(0);
    this.body.scale.set(1, 1 + 0.023 * Math.cos(t * 3), 1);
    this.body.rotation.set(-0.11, 0.17 * Math.sin(t * 1.4 + 0.8), -0.11 + Math.sin(t * 2) * 0.063);

    if (this.friend.visible) {
      const leap = Math.min(1, Math.max(0, (t - this.celebrationAt) * 1.8));
      this.friend.position.set(1.23 * leap, y - 0.8 + Math.abs(Math.sin(t * 3)) * 0.24 + 1.33 * Math.sin(pi * leap), 1.3);
      this.friend.scale.setScalar(1.26 * leap);
      this.friend.rotation.set(-0.15, -0.36, Math.sin(t * 3) * 0.14);
    }
    const pos = this.shade.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) pos.setY(i, 0);
    pos.needsUpdate = true;
    this.shade.material.opacity = 1;
    this.shade.position.set(0, y - 1.09, 0);
    this.shade.scale.set(3.08, 1, 2.75);
    this.renderer.render(this.scene, cam);
  }

  render(game: Game | null, scene: string, time: number) {
    const play = scene === 'PLAYING' || scene === 'PAUSED';
    if (!play && scene !== 'LEVEL_CLEAR') {
      if (this.island.visible || this.stage.visible) {
        this.island.visible = this.stage.visible = false;
        this.renderer.clear();
      }
      return;
    }
    if (this.width !== innerWidth || this.height !== innerHeight) {
      this.width = innerWidth; this.height = innerHeight;
      this.renderer.setPixelRatio(Math.min(1.55, devicePixelRatio));
      this.renderer.setSize(this.width, this.height, false);
      this.camera.aspect = this.width / this.height;
      this.camera.updateProjectionMatrix();
    }
    this.breeze = time;
    this.sun.castShadow = play;
    this.island.visible = play;
    this.stage.visible = !play;
    this.scene.background = play ? this.sky : null;
    this.scene.fog = play ? this.fog : null;
    this.attached.visible = play;
    this.eyes.scale.y = Math.max(0.075, Math.min(1, Math.abs((time + 1) % 3.8 - 2) * 11));
    this.eyes.position.y = (1 - this.eyes.scale.y) * 0.26;
    if (play) for (const m of this.attached.children) {
      const speed = game ? Math.hypot(game.vx, game.vz) / game.size : 0;
      const tremor = Math.sin(time * 25 + m.userData.slot * 2.4) * Math.min(1, speed * 0.21);
      m.position.setLength(1.02 + 0.062 * tremor);
      m.quaternion.setFromUnitVectors(axis.set(0, 1, 0), direction.copy(m.position).normalize());
      m.rotateZ(0.135 * tremor);
      direction.copy(m.position).applyQuaternion(this.spin);
      const front = direction.z * 0.83 + direction.y * 0.56;
      m.scale.setScalar(m.userData.size * Math.max(0, Math.min(1, (0.56 - front) * 4)));
    }
    this.friend.visible = scene === 'LEVEL_CLEAR' && !!game?.befriended;
    if (this.friend.visible) this.friend.geometry = model('king' + game!.worldId);
    if (play && game) this.field(game);
    else this.pose(scene === 'LEVEL_CLEAR');
  }
}
