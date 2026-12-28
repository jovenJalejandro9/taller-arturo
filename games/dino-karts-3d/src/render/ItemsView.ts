import * as T from 'three';
import type { Race } from '../gameplay/Race';
import { waveRadius, waveTicks } from '../gameplay/items';
import { bake, box, group, solid } from './geometry';
import type { Materials } from './materials';

const tau = Math.PI * 2, cream = 0xfff6cf, gold = 0xffc42c, ink = 0x182b52;
const rainbow = [0xff2545, 0xff8310, 0xffe722, 0x1af68b, 0x20dbff, 0xa43bff, 0xff46de];

function stamp(shape: T.Shape, depth = 0.05) {
  return new T.ExtrudeGeometry(shape, { depth, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 6 });
}

function mystery() {
  const die = new T.Group();
  box(die, gold, 0, 0, 0, 2.12, 2.12, 2.12, 0.19);
  const mark = new T.Shape();
  mark.moveTo(-0.49, 0.31);
  mark.bezierCurveTo(-0.48, 0.97, 0.53, 0.98, 0.51, 0.36);
  mark.bezierCurveTo(0.5, 0.05, 0.15, 0.02, 0.15, -0.21);
  mark.lineTo(-0.16, -0.21);
  mark.bezierCurveTo(-0.16, 0.15, 0.17, 0.16, 0.17, 0.39);
  mark.bezierCurveTo(0.17, 0.58, -0.16, 0.62, -0.17, 0.31);
  mark.closePath();
  for (let i = 0; i < 4; i++) {
    const face = group(die);
    face.rotation.y = i * Math.PI / 2;
    box(face, i % 2 ? 0x5844bc : 0x0877a5, 0, 0, 1.04, 1.88, 1.88, 0.09, 0.07);
    box(face, i % 2 ? 0xb361e7 : 0x17c9cc, 0, 0, 1.09, 1.32, 1.32, 0.036).rotation.z = Math.PI / 4;
    for (const x of [-1, 1]) for (const y of [-1, 1])
      box(face, gold, x * 0.73, y * 0.73, 1.1, 0.14, 0.14, 0.04).rotation.z = Math.PI / 4;
    for (const [color, y, z] of [[ink, -0.1, 1.12], [cream, 0, 1.19]]) {
      solid(face, stamp(mark), color, 0, y, z);
      box(face, color, 0, y - 0.51, z + 0.03, 0.31, 0.31, 0.069, 0.04);
    }
  }
  return die;
}

// A whorl of folded, overlapping scales around an ammonite core.
function shell(red: boolean) {
  const root = new T.Group();
  const color = red ? 0xf82e37 : 0x02c36d;
  solid(root, new T.DodecahedronGeometry(0.73), red ? 0x971f42 : 0x007564);
  for (let i = 0; i < 12; i++) {
    const rib = group(root);
    rib.rotation.z = i * tau / 12;
    const plate = solid(rib, new T.OctahedronGeometry(0.43), i % 2 ? color : red ? 0xff7926 : 0x92e52b, 0, 0.56);
    plate.scale.set(0.92, 0.81, 1.4);
    plate.rotation.z = 0.34;
  }
  for (const side of [-1, 1]) {
    const disc = group(root, 0, 0, side * 0.57);
    disc.rotation.y = side < 0 ? Math.PI : 0;
    solid(disc, new T.TorusGeometry(0.414, 0.086, 5, 12, 5.36), cream);
    solid(disc, new T.TorusGeometry(0.25, 0.079, 5, 10, 4.77), gold, 0.103, -0.11, 0.093).rotation.z = 2.15;
    solid(disc, new T.OctahedronGeometry(0.16), cream, 0, 0, 0.14);
  }
  return root;
}

function egg() {
  const root = new T.Group();
  const shape = Array.from({ length: 11 }, (_, i) => {
    const a = i * Math.PI / 10;
    return new T.Vector2(Math.sin(a) * (0.72 + 0.13 * Math.cos(a)), 0.96 - Math.cos(a));
  });
  solid(root, new T.LatheGeometry(shape, 12), cream);
  for (let i = 0; i < 9; i++) {
    const spot = group(root);
    spot.rotation.y = i * tau / 9;
    const top = i % 2;
    const dot = solid(spot, new T.IcosahedronGeometry(0.23), top ? 0xff7742 : 0x8543c9, 0, top ? 1.38 : 0.69, top ? 0.59 : 0.71);
    dot.scale.z = 0.38;
    dot.rotation.x = top ? -0.6 : 0.19;
  }
  return root;
}

function star() {
  const root = new T.Group(), shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.21 : 0.51, a = i * Math.PI / 5;
    const x = Math.sin(a) * r, y = Math.cos(a) * r;
    if (i) shape.lineTo(x, y); else shape.moveTo(x, y);
  }
  solid(root, stamp(shape, 0.1), gold);
  solid(root, new T.OctahedronGeometry(0.17), cream, 0, 0, 0.11);
  return root;
}

function feather() {
  const root = new T.Group();
  box(root, cream, 0, 0, 0, 0.074, 1.93, 0.07);
  for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
    const quill = solid(root, new T.OctahedronGeometry(1), i % 2 ? gold : 0xffeb68, side * 0.19, i * 0.18 - 0.41, 0);
    quill.scale.set(0.094, 0.37 - i * 0.018, 0.08);
    quill.rotation.z = -side * 0.92;
  }
  return root;
}

// One draw call per paper stock/model, shared by both views.
function batch(parent: T.Group, pattern: T.Group, stock: T.Material, capacity: number) {
  bake(pattern, stock, 1.65);
  const mesh = new T.InstancedMesh((pattern.children[0] as T.Mesh).geometry, stock, capacity);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
  const pose = new T.Object3D();
  return {
    clear() { mesh.count = 0; mesh.instanceMatrix.needsUpdate = true; },
    add(p: T.Vector3, yaw: number, tilt = 0, size = 1) {
      if (mesh.count === capacity) return;
      pose.position.copy(p);
      pose.rotation.set(0, yaw, tilt, 'YXZ');
      pose.scale.setScalar(size);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count++, pose.matrix);
    },
  };
}

function spectrum() {
  const ring = new T.Group();
  for (let i = 0; i < rainbow.length; i++) {
    const band = solid(ring, new T.TorusGeometry(1, 0.025, 5, 10, tau / 7), rainbow[i]);
    band.rotation.z = i * tau / 7;
  }
  ring.rotation.x = Math.PI / 2;
  const root = new T.Group();
  root.add(ring);
  return root;
}

function burst(parent: T.Group) {
  const material = new T.ShaderMaterial({
    uniforms: { progress: { value: 0 } },
    vertexShader: `
      uniform float progress;
      varying vec3 color;
      void main() {
        float i = float(gl_InstanceID), a = i * 2.4, t = progress;
        float q = fract(i * .331), d = t * (7.0 + q * 8.0);
        vec3 pos = vec3(cos(a)*d, .45 + (2. + fract(i*.14)*4.)*sin(t*3.14), sin(a)*d);
        vec3 card = position * (1.2 - .86*t);
        card.xy = mat2(cos(a+t*16.),-sin(a+t*16.),sin(a+t*16.),cos(a+t*16.))*card.xy;
        color = 1.5 + 1.48 * cos(i * 3.1 + vec3(0.,2.094,4.188));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos + card, 1.);
      }`,
    fragmentShader: 'varying vec3 color; void main(){ gl_FragColor=vec4(color,0.12); }',
  });
  const mesh = new T.InstancedMesh(new T.BoxGeometry(0.47, 0.19, 0.064), material, 165);
  mesh.frustumCulled = false;
  parent.add(mesh);
  return mesh;
}

export class ItemsView {
  readonly root: T.Group;
  private models;
  private bursts: ReturnType<typeof burst>[] = [];

  constructor(scene: T.Scene, m: Materials) {
    this.root = group(scene);
    this.models = {
      box: batch(this.root, mystery(), m.box, 40),
      conchaVerde: batch(this.root, shell(false), m.box, 20),
      conchaRoja: batch(this.root, shell(true), m.box, 20),
      huevo: batch(this.root, egg(), m.card, 64),
      star: batch(this.root, star(), m.turbo, 36),
      feather: batch(this.root, feather(), m.hoop, 8),
      ring: batch(this.root, spectrum(), m.turbo, 24),
    };
  }

  update(field: Race) {
    const { pack, items } = field, models = this.models;
    const time = Math.max(pack[0].k.ticks, field.p2?.k.ticks ?? 0) / 60;
    for (const model of Object.values(models)) model.clear();
    for (const b of items.boxes) {
      if (b.cooldown || !pack.some(e => !e.pilot && b.p.distanceToSquared(e.k.p) < 145 ** 2)) continue;
      const phase = time * 2.1 + b.lane * 0.078;
      const p = b.p.clone();
      p.y += Math.sin(phase * 2) * 0.17;
      models.box.add(p, phase, 0.17 * Math.cos(phase));
    }
    for (const shot of items.shots) {
      const trap = shot.kind === 'huevo', p = shot.p.clone();
      if (trap) p.y -= 0.72;
      models[shot.kind].add(p, time * (trap ? 1.4 : 7), trap ? Math.sin(time * 5) * 0.1 : time * 12);
    }
    for (const { k } of pack) {
      if (k.starTicks) {
        for (let i = 0; i < 7; i++) {
          const a = time * 4 + i * tau / 7;
          const p = k.p.clone().add(new T.Vector3(2.12 * Math.cos(a), 1.07 + 1.26 * Math.sin(2 * a), 2.12 * Math.sin(a)));
          models.star.add(p, -k.yaw + Math.sin(a), a, 0.72 + 0.27 * Math.cos(time * 7 + i));
        }
        models.ring.add(k.p, time * 5, Math.sin(time * 4) * 0.21, 2.2);
      }
      if (k.featherTicks) for (const side of [-1, 1]) {
        const a = k.yaw;
        const p = k.p.clone().add(new T.Vector3(side * 1.94 * Math.cos(a), 0.69, side * 1.94 * Math.sin(a)));
        models.feather.add(p, -a, side * (-0.59 + Math.sin(time * 10) * 0.26), Math.min(1, k.featherTicks / 18));
      }
    }
    this.bursts.forEach(b => b.visible = false);
    items.waves.forEach((wave, i) => {
      const fx = this.bursts[i] ??= burst(this.root);
      fx.visible = true;
      fx.position.copy(wave.p);
      const t = wave.age / waveTicks;
      fx.material.uniforms.progress.value = t;
      models.ring.add(wave.p, time * 6, 0, t * waveRadius);
      models.ring.add(wave.p, -time * 6, 0.13, t * waveRadius * 0.84);
    });
  }
}
