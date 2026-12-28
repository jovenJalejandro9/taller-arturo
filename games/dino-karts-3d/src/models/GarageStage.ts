import * as T from 'three';
import { bake, box, group, Paper, solid } from '../render/geometry';
import type { Materials } from '../render/materials';
import { cream, gold, ink, rod, V } from './paper';

function workbench(parent: T.Group, m: Materials) {
  const turntable = group(parent);
  const card = group(turntable), kraft = group(turntable), metal = group(turntable);
  for (const [radius, y, h, color, batch] of [
    [2.26, -0.023, 0.046, 0xf3cb87, kraft],
    [2.29, -0.065, 0.04, cream, card],
    [2.27, -0.159, 0.15, 0xb66931, kraft],
    [2.31, -0.246, 0.039, 0x794025, kraft],
    [2.29, -0.279, 0.046, gold, metal],
    [2.22, -0.357, 0.117, ink, card],
  ] as const) {
    solid(batch, new T.CylinderGeometry(radius, radius, h, 96), color, 0, y);
  }
  for (let i = 0; i < 144; i++) {
    const a = i * Math.PI / 72;
    const rib = group(kraft);
    rib.rotation.y = a;
    box(rib, 0xe9a954, 0, -0.161, 2.272, 0.063, 0.149, 0.021);
    if (i % 2 === 0) {
      const dash = group(card);
      dash.rotation.y = a;
      box(dash, cream, 0, 0.003, 1.926, 0.098, 0.007, 0.033);
      if (i % 12 < 8) {
        for (let j = 0; j < 2; j++) box(dash, (i / 2 + j) % 2 ? ink : cream, 0, 0.004,
          2.055 + j * 0.113, 0.183, 0.01, 0.115);
      } else {
        for (const sign of [-1, 1]) box(dash, 0xd53922, 0, 0.005, 2.114 + sign * 0.048,
          0.058, 0.012, 0.145).rotation.y = -sign * 0.58;
      }
    }
  }
  bake(kraft, m.flute, 2);
  bake(card, m.card, 1.34);
  bake(metal, m.gold);
  return turntable;
}

// Hang cut-paper flags in front of a printed sunburst. Everything is behind
// the turntable in camera space so a folded wing can rotate freely.
function backdrop(parent: T.Group, m: Materials) {
  const wall = group(parent);
  const board = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShaderMaterial({
    uniforms: { grain: { value: m.card.map } },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 p;
      uniform sampler2D grain;
      void main() {
        vec2 d = p + vec2(0., 0.14);
        float ray = smoothstep(-0.025, 0.025, sin(18. * atan(d.y, d.x)));
        float shade = smoothstep(0.06, 0.8, length(d));
        vec3 c = mix(vec3(0.17, 0.89, 0.83), vec3(0.008, 0.155, 0.35), shade);
        float noise = texture2D(grain, p * 1.75).r;
        gl_FragColor = vec4(c * (0.45 + noise * 0.55) * (0.92 + ray * 0.12), 1.);
      }
    `,
  }));
  wall.add(board);
  board.position.z = -0.04;
  const cord = group(wall), foil = group(wall), flags = new Paper();
  const line = (x: number) => new V(x, 0.467 + 0.318 * (Math.abs(x) - 0.44) ** 2, 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13; i++) {
      const x = (0.139 + i * 0.089) * s;
      const a = line(x), b = line(x + s * 0.089);
      rod(cord, cream, a, b, 0.0025);
      const left = a.clone().lerp(b, 0.084), right = b.clone().lerp(a, 0.084);
      const end = a.clone().lerp(b, 0.5).add(new V(-0.007 * s, -0.103, 0.001));
      flags.triangle([0xffc72b, 0xea321a, cream, 0x36c0a6][i % 4], left, end, right);
    }
    for (const [x, y, size] of [[0.347, 0.195, 0.031], [0.408, 0.137, 0.012],
      [0.45, -0.027, 0.021], [0.502, 0.255, 0.012], [0.39, -0.106, 0.012]]) {
      const star = group(foil, s * x, y + s * 0.025, 0.016);
      star.rotation.z = s * 0.19;
      solid(star, new T.OctahedronGeometry(size), gold).scale.set(0.48, 1, 0.2);
      solid(star, new T.OctahedronGeometry(size), cream).scale.set(0.88, 0.329, 0.2);
    }
  }
  bake(cord, m.card, 0.2);
  bake(foil, m.hoop, 0.3);
  wall.add(flags.mesh(m.card));
  wall.traverse(child => { child.castShadow = child.receiveShadow = false; });
  return wall;
}

export class GarageStage {
  readonly root = new T.Group();
  private base;
  private wall;
  angle = -0.73;
  displayWing = false;
  private idle = true;

  constructor(m: Materials) {
    this.base = workbench(this.root, m);
    this.wall = backdrop(this.root, m);
    const fill = new T.DirectionalLight(0xfff5dd, 1.03);
    fill.position.set(1, 1.4, -2);
    this.root.add(fill);
  }

  reset() {
    this.angle = -0.73;
    this.idle = true;
  }

  drag(delta: number) {
    this.angle += delta;
    this.idle = false;
  }

  step(dt: number) {
    if (this.idle) this.angle -= dt * 0.177;
  }

  compose(camera: T.PerspectiveCamera, bounds: DOMRect) {
    const w = innerWidth, h = innerHeight;
    const height = Math.max((this.displayWing ? 10.1 : 5.18) * h / bounds.width,
      (this.displayWing ? 8.53 : 6.03) * h / bounds.height);
    const distance = this.displayWing ? 14.8 : 10.4;
    const target = new V(0, this.displayWing ? 1.675 : 1.038, 0);
    camera.position.set(0, this.displayWing ? 0.452 : 0.241, -1).normalize().multiplyScalar(distance).add(target);
    camera.lookAt(target);
    camera.fov = 2 * Math.atan(0.5 * height / distance) * 180 / Math.PI;
    camera.setViewOffset(w, h, w / 2 - bounds.x - bounds.width / 2, h / 2 - bounds.y - bounds.height / 2, w, h);
    camera.updateProjectionMatrix();
    this.base.rotation.y = this.angle;
    this.wall.quaternion.copy(camera.quaternion);
    this.wall.position.copy(target).multiplyScalar(2).sub(camera.position);
    this.wall.scale.setScalar(height * 2 * bounds.height / h);
  }
}
