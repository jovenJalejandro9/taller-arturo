import * as T from 'three';
import type { Kart } from '../physics/Kart';
import { WHEEL_RADIUS } from '../physics/Suspension';
import { bake, box, group, Paper, solid } from './geometry';

const ink = 0x182737, black = 0x101924, cream = 0xfff6d9, red = 0xef3825, gold = 0xffbc22;
const sides = [-1, 1];

// A single fixed greybox driver. All movement comes from the chassis.
function driver(body: T.Group) {
  const green = 0x77c944, dark = 0x3da254;
  const pilot = group(body, 0, 0.29);
  box(pilot, dark, 0, 0.27, 0, 0.86, 0.83, 0.75, 0.24);
  box(pilot, gold, 0, 0.67, 0, 1.03, 0.23, 0.87, 0.11);
  box(pilot, red, 0, 0.74, 0, 1.06, 0.17, 0.91, 0.08);
  const head = group(pilot, 0, 1.22, -0.02);
  box(head, green, 0, 0, 0, 1.34, 1.02, 1.14, 0.33);
  box(head, cream, 0, -0.24, -0.54, 1.17, 0.36, 1.08, 0.17);
  box(head, ink, 0, -0.13, -0.7, 1.21, 0.12, 0.86, 0.06);
  box(head, green, 0, 0.02, -0.77, 1.32, 0.4, 0.91, 0.18);
  for (const sign of sides) {
    box(head, dark, sign * 0.31, 0.17, -1.14, 0.11, 0.065, 0.12, 0.03);
    const eye = group(head, sign * 0.48, 0.26, -0.42);
    eye.rotation.y = -sign * 0.64;
    box(eye, cream, 0, 0, 0, 0.43, 0.52, 0.19, 0.094);
    box(eye, black, 0, -0.01, -0.08, 0.28, 0.405, 0.15, 0.074);
    box(eye, 0xffffff, -0.047, 0.08, -0.16, 0.09, 0.106, 0.028, 0.013);
    box(head, 0xff985b, sign * 0.666, -0.01, -0.22, 0.024, 0.146, 0.24, 0.012);
    const tooth = solid(head, new T.ConeGeometry(0.083, 0.142, 4), cream, sign * 0.47, -0.15, -1.09);
    tooth.rotation.x = Math.PI;
    box(pilot, dark, sign * 0.47, 0.4, -0.31, 0.28, 0.29, 0.78, 0.12).rotation.x = 0.22;
    box(pilot, cream, sign * 0.41, 0.5, -0.68, 0.32, 0.32, 0.33, 0.13);
    for (let j = 0; j < 3; j++) {
      box(head, dark, sign * (0.23 + j * 0.12), 0.19 - j * 0.12, 0.563, 0.115, 0.107, 0.032, 0.015);
    }
  }
  for (let j = 0; j < 5; j++) {
    const spike = group(head);
    spike.rotation.x = -0.4 + j * 0.55;
    box(spike, j % 2 ? 0xff8126 : gold, 0, 0.57, 0, 0.22, 0.3, 0.3, 0.05).rotation.x = 0.72;
  }
}

function chassis(body: T.Group) {
  box(body, ink, 0, -0.21, 0, 1.76, 0.26, 2.92, 0.12);
  box(body, red, 0, 0, -0.01, 1.61, 0.48, 2.76, 0.18);
  box(body, red, 0, 0.25, -1.02, 1.59, 0.45, 0.98, 0.18).rotation.x = -0.24;
  box(body, cream, 0, 0.26, -1.042, 0.45, 0.468, 0.99, 0.15).rotation.x = -0.24;
  box(body, gold, 0, 0.26, -1.06, 0.16, 0.48, 1, 0.15).rotation.x = -0.24;
  box(body, ink, 0, -0.1, -1.51, 2.08, 0.24, 0.31, 0.1);
  box(body, gold, 0, 0.04, -1.55, 2.09, 0.12, 0.32, 0.055);
  box(body, ink, 0, 0.4, 0.4, 1.14, 0.83, 0.31, 0.15);
  box(body, red, 0, 0.2, 1.06, 1.53, 0.54, 0.67, 0.12);
  box(body, ink, 0, 0.11, 1.44, 1.73, 0.48, 0.24, 0.08);
  box(body, red, 0, 0.68, 1.3, 2.15, 0.14, 0.48, 0.06);
  box(body, cream, 0, 0.685, 1.3, 0.38, 0.151, 0.5, 0.04);
  box(body, gold, 0, 0.04, 1.57, 0.67, 0.31, 0.06, 0.025);
  for (let i = -1; i < 2; i++) box(body, ink, i * 0.16, 0.04, 1.61, 0.088, 0.22, 0.028).rotation.z = -0.3;
  solid(body, new T.TorusGeometry(0.39, 0.058, 6, 16), ink, 0, 0.68, -0.69).rotation.x = 0.38;
  for (const side of sides) {
    box(body, gold, side * 0.88, 0.01, 0, 0.43, 0.42, 0.93, 0.09);
    box(body, red, side * 0.9, 0.12, 0, 0.44, 0.3, 0.94, 0.085);
    box(body, ink, side * 0.61, 0.49, 1.3, 0.11, 0.41, 0.16);
    box(body, cream, side * 1.07, 0.7, 1.28, 0.103, 0.34, 0.58, 0.045);
    box(body, cream, side * 0.57, 0.25, -1.47, 0.35, 0.19, 0.13, 0.065);
    box(body, 0xff4423, side * 0.58, 0.2, 1.56, 0.39, 0.15, 0.04);
    box(body, 0xffbf62, side * 0.58, 0.2, 1.583, 0.25, 0.06, 0.01);
    for (const [radius, color, z] of [[0.195, 0xa2adb3, 1.44], [0.15, black, 1.49]]) {
      solid(body, new T.CylinderGeometry(radius, radius, 0.42, 10), color,
        side * 0.58, -0.142, z).rotation.x = Math.PI / 2;
    }
  }
  driver(body);
  bake(body);
}

function tire(root: T.Group, side: number) {
  const wheel = group(root);
  for (const [r, w, x, color] of [
    [WHEEL_RADIUS, 0.46, 0, black], [0.38, 0.54, 0, ink], [0.29, 0.05, 0.274, cream],
    [0.24, 0.07, 0.29, gold], [0.14, 0.08, 0.31, ink], [0.067, 0.1, 0.34, 0xa9bbc0],
  ]) {
    solid(wheel, new T.CylinderGeometry(r, r, w, 18), color, x * side).rotation.z = Math.PI / 2;
  }
  for (let j = 0; j < 12; ++j) {
    const tread = group(wheel);
    tread.rotation.x = j * Math.PI / 6;
    box(tread, 0x253241, 0, 0.4, 0, 0.445, 0.025, 0.12);
    if (j % 2) box(tread, 0xf07610, side * 0.326, 0.196, 0, 0.013, 0.073, 0.062);
  }
  bake(wheel);
  return wheel;
}

function glider(wing: T.Group) {
  const paper = new Paper();
  for (const sign of sides) {
    const nose = new T.Vector3(0, 0.37, -2.35);
    let last = new T.Vector3(0, -0.19, 1.54);
    for (const [x, y, z, color] of [[0.44, 0.21, 1.17, gold], [2.28, 0.03, 0.88, cream],
      [2.65, 0.19, 1, red], [3.28, 0.13, 1.2, 0x159ebc], [4.42, 0.48, 1.84, 0x04688b]]) {
      const next = new T.Vector3(sign * x, y, z);
      paper.triangle(color, nose, next, last);
      last = next;
    }
    const rod = box(wing, ink, sign * 0.99, -0.95, 0.25, 0.06, 2.67, 0.06);
    rod.rotation.z = -sign * 0.51;
  }
  wing.add(paper.mesh());
}

const sparkColors = [0xffc42c, 0x00bfff, 0xff7300, 0xb423ff];
export class Racer {
  readonly root: T.Group;
  private body: T.Group;
  private wing: T.Group;
  private shadow: T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>;
  private wheels: { pivot: T.Group; wheel: T.Group; arm: T.Mesh }[];
  private trail: T.InstancedMesh<T.OctahedronGeometry, T.MeshBasicMaterial>;
  private hook: T.Group;
  private pulse = new T.Object3D();

  constructor(scene: T.Scene, private kart: Kart) {
    this.root = group(scene);
    this.body = group(this.root);
    chassis(this.body);
    this.wing = group(this.body, 0, 2.64);
    glider(this.wing);
    this.wheels = kart.suspension.wheels.map(w => {
      const pivot = group(this.root, w.x, 0, w.z);
      const arm = box(this.root, 0x546479, w.x / 2, 0, w.z, 1, 0.11, 0.21);
      return { pivot, wheel: tire(pivot, Math.sign(w.x)), arm };
    });
    this.hook = group(this.root, 0, 2.35);
    solid(this.hook, new T.TorusGeometry(0.41, 0.12, 6, 12, Math.PI * 1.5), gold).rotation.z = 1.54;
    box(this.hook, gold, 0.41, 1.02, 0, 0.22, 2, 0.19);
    this.shadow = new T.Mesh(new T.CircleGeometry(1, 20),
      new T.MeshBasicMaterial({ color: 0x172236, transparent: true, opacity: 0.36, depthWrite: false }));
    scene.add(this.shadow);
    this.trail = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 60);
    this.trail.frustumCulled = false;
    this.root.add(this.trail);
  }

  update() {
    const k = this.kart;
    this.root.position.copy(k.p);
    this.root.rotation.y = -k.yaw;
    this.hook.visible = !!k.rescue;
    this.body.rotation.set(k.pitch, 0, k.roll);
    this.wing.visible = k.wing > 0.025;
    this.wing.scale.set(k.wing, k.wing, k.wing);
    this.wing.position.y = 1.18 + 1.46 * k.wing;
    const { wheels, extension } = k.suspension;
    for (const [i, w] of wheels.entries()) {
      const { pivot, wheel, arm } = this.wheels[i];
      const y = w.x * Math.sin(k.roll) - w.z * Math.sin(k.pitch) - extension + w.compression + WHEEL_RADIUS;
      pivot.position.y = y;
      pivot.rotation.set(0, w.z < 0 ? -k.steering * 0.44 : 0, k.roll);
      wheel.rotation.x = k.wheelSpin;
      arm.rotation.z = Math.atan(y / w.x);
      arm.position.y = y / 2;
    }
    this.shadow.visible = !k.rescue && wheels.every(w => Number.isFinite(w.ground));
    if (this.shadow.visible) {
      const height = wheels.reduce((sum, w) => sum + w.ground, 0) / 4;
      this.shadow.position.set(k.p.x, height + 0.128, k.p.z);
      const size = Math.max(0.4, 1 - (k.p.y - height) * 0.095);
      this.shadow.scale.set(1.63 * size, 1.92 * size, 1);
      const up = wheels.reduce((v, w) => v.add(w.normal), new T.Vector3()).normalize();
      this.shadow.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), up);
      this.shadow.rotateZ(-k.yaw);
    }
    this.effects();
  }

  private effects() {
    const k = this.kart, obj = this.pulse;
    this.trail.visible = !k.rescue && !!(k.tier || k.boost || k.landing || k.ringFlash);
    if (!this.trail.visible) return;
    const burst = k.ringFlash > 0 || !k.boost && !k.tier;
    const tint = new T.Color(k.landing && !k.tier ? 0xffedd4 : sparkColors[k.tier]);
    const core = new T.Color(0xfffbe0);
    const pale = tint.clone().lerp(core, 0.46);
    for (let i = 0; i < 60; i++) {
      const side = i % 2 ? 1 : -1;
      const t = (k.ticks / 25 + i * 0.618) % 1;
      const a = i * 12.57 / 60;
      const size = (1 - 0.75 * t) * (k.tier ? 0.058 + 0.032 * Math.cos(i * 3.7) : 0.09);
      if (burst) {
        const progress = 1 - (k.ringFlash ? k.ringFlash / 0.55 : k.landing / 0.4);
        const r = 1.2 + progress * (k.ringFlash ? 5 : 1.6);
        obj.position.set(Math.cos(a) * r, k.ringFlash ? 1 + r * Math.sin(a) : t * progress - 0.47,
          k.ringFlash ? t * 3 : r * Math.sin(a));
        obj.scale.setScalar(size * (1 - progress));
      } else {
        const x = side * (k.tier ? 1.05 + t * (0.51 + 1.23 * Math.sin(i) ** 2) : 0.57 + 0.1 * Math.cos(i));
        obj.position.set(x, -0.3 + k.roll * x + Math.sin(t * Math.PI) * (k.tier ? 0.35 + 1.1 * Math.cos(i * 2.2) ** 2 : 0.2),
          1.24 + t * (k.tier ? 2.42 : 3.25));
        obj.scale.set(size, size, size * (k.tier ? 4.1 : 7));
      }
      obj.rotation.set(-0.2 + Math.sin(i) * 0.4, side * (k.tier ? 0.38 : 0.04), a);
      obj.updateMatrix();
      this.trail.setMatrixAt(i, obj.matrix);
      this.trail.setColorAt(i, i % 7 === 0 ? core : i % 3 === 0 ? pale : tint);
    }
    this.trail.instanceMatrix.needsUpdate = true;
    this.trail.instanceColor!.needsUpdate = true;
  }
}
