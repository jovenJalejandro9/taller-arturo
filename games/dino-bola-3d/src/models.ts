import { skins, worlds } from './content';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Bake the little sculpted parts into one vertex-coloured mesh per toy.
const bead = new T.SphereGeometry(1, 9, 6);
const smooth = new T.SphereGeometry(1, 18, 12);
const tube = new T.CylinderGeometry(1, 1, 2, 12);
const point = new T.ConeGeometry(1, 2, 10);
const ink = 0x301f2a, milk = 0xfffae7, honey = 0xffbd38, leaf = 0x96bf41;
const berry = 0xf34754, mint = 0x257955, orange = 0xfb6232;

// Two sides of a folded, notched leaf, pinched down at the tip.
function frond() {
  const vertices: number[] = [], indices: number[] = [], uv: number[] = [];
  const widths = [0, 0.65, 0.91, 0.45, 0.99, 1, 0.35, 0.91, 0.64, 0.21, 0.42, 0];
  for (const [i, width] of widths.entries()) {
    const u = i / (widths.length - 1);
    for (const side of [-1, 0, 1]) {
      vertices.push(2 * u - 1, Math.sin(Math.PI * u) * (side ? 0.52 : 1.36) - u * 0.5, width * side);
      uv.push(u, (side + 1) * 0.5);
    }
    if (i) for (const k of [3 * i - 3, 3 * i - 2]) indices.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  }
  const g = new T.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const blade = frond();

class Sculpt {
  parts: T.BufferGeometry[] = [];

  add(color: number, x: number, y: number, z: number, w: number, h = w, d = w,
    tilt = 0, shape: T.BufferGeometry = bead, yaw = 0, pitch = 0) {
    const g = shape.clone();
    const p = g.getAttribute('position');
    const c = new T.Color(color);
    const rgb = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const ao = 0.82 + p.getY(i) * 0.18;
      rgb.set([c.r * ao, c.g * ao, c.b * ao], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    g.scale(w, h, d).rotateX(pitch).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    this.parts.push(g);
  }

  bake() {
    return mergeGeometries(this.parts);
  }

  egg(x: number, y: number, z: number, r: number, color: number, spot: number) {
    this.add(color, x, y, z, r, r * 1.3, r, 0, smooth);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, b = 0.91 - i * 0.19;
      const l = r * Math.sqrt(1 - b * b);
      this.add(spot, x + l * Math.sin(a), y + r * b * 1.29, z + l * Math.cos(a),
        r * 0.22, r * 0.24, r * 0.047, 0, bead, a, -Math.asin(b));
    }
  }

  leaves(y: number, r: number, palm = false) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const tilt = palm ? -0.34 + i % 2 * 0.57 : 0.25 + i % 2 * 0.43;
      this.add([mint, 0xb0cc4e, 0x429753, 0x84b941][i % 4], r * 0.47 * Math.cos(a), y + r * Math.sin(tilt) * 0.47,
        -r * 0.47 * Math.sin(a), r * 0.59, r * 0.16, r * 0.224, tilt, blade, a);
    }
  }

  flower() {
    this.leaves(0.06, 0.39);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      this.add(milk, 0.225 * Math.cos(a), 0.34 + 0.18 * Math.sin(a), -0.14 * Math.sin(a),
        0.18, 0.18, 0.15);
    }
    this.add(honey, 0, 0.44, 0.1, 0.2);
  }

  baby(color: number, kind: string) {
    const rex = kind === 'rex';
    if (kind === 'fin') {
      for (const s of [-1, 1]) {
        this.add(0x20ddca, s * 0.4, 0.3, 0.04, 0.22, 0.08, 0.21, s * 0.42);
        this.add(0xff70ba, s * 0.18, 0.49, -0.69, 0.21, 0.11, 0.16, s * 0.8);
      }
    }
    if (kind === 'wool') {
      for (let i = 0; i < 10; i++) this.add(milk, Math.sin(i * 0.63) * 0.35, 0.52 + Math.cos(i * 0.63) * 0.34, 0.25, 0.135);
      this.add(berry, 0, 0.25, 0.29, 0.4, 0.082, 0.28);
    }
    const y = rex ? 0.82 : 0.54;
    this.add(color, 0, 0.32, -0.05, 0.35, 0.3, 0.43);
    this.add(color, 0, 0.32, -0.46, 0.16, 0.15, 0.38, 0, bead, 0, 0.34);
    for (const s of [-1, 1]) {
      this.add(color, s * 0.22, 0.15, 0, 0.15, 0.17, 0.22);
      if (kind === 'tri') {
        this.add(0x148bce, 0.22 * s, y + 0.08, 0.18, 0.27, 0.31, 0.12);
        this.add(milk, 0.21 * s, y + 0.25, 0.52, 0.08, 0.16, 0.08, -s * 0.35, point);
      } else {
        for (let i = 0; i < 4; i++) {
          this.add(kind === 'anky' ? milk : orange, 0.12 * s, 0.61 - i * 0.055, -i * 0.18, 0.095, 0.18, 0.12, -s * 0.35,
            kind === 'anky' ? point : bead);
        }
      }
      this.add(milk, s * 0.18, y + 0.061, 0.567, 0.084, 0.102, 0.052);
      this.add(ink, s * 0.182, y + 0.055, 0.595, 0.052, 0.072, 0.042);
      this.add(milk, s * 0.177, y + 0.08, 0.632, 0.016);
      this.add(0xff95ac, s * 0.245, y - 0.034, 0.56, 0.065, 0.03, 0.05);
    }
    if (kind === 'anky') this.add(orange, 0, 0.47, -0.78, 0.16);
    this.add(color, 0, y, 0.37, 0.345, 0.29, 0.29);
    this.add(0xffeca3, 0, y - 0.085, 0.6, 0.21, 0.125, 0.14);
    if (kind === 'tri') this.add(milk, 0, y + 0.035, 0.68, 0.06, 0.11, 0.06, 0, point);
  }
}

export function shell(skin: number) {
  const b = new Sculpt();
  b.add(skins[skin][1], 0, 0, 0, 1, 1, 1, 0, new T.SphereGeometry(1, 32, 20));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, yaw = j * Math.PI / 3;
    b.add(0xffedb5, Math.sin(a) * Math.cos(yaw), Math.cos(a), -Math.sin(a) * Math.sin(yaw),
      0.062, 0.013, 0.019, -a, bead, yaw);
  }
  return b.bake();
}

export function mascot(eyes = false, skin = 0) {
  const [, color, crest] = skins[skin];
  const b = new Sculpt();
  const dot = (c: number, x: number, y: number, z: number, w: number, h = w, d = w, t = 0) =>
    b.add(c, x, y, z, w, h, d, t, smooth);
  for (const s of [-1, 1]) {
    if (eyes) {
      dot(0x386229, 0.398 * s, 0.265, 0.795, 0.235, 0.295, 0.129);
      dot(milk, 0.398 * s, 0.27, 0.81, 0.224, 0.288, 0.135);
      dot(ink, 0.38 * s, 0.268, 0.866, 0.183, 0.251, 0.123);
      dot(0x523052, 0.38 * s, 0.186, 0.965, 0.125, 0.122, 0.023);
      dot(0x130e21, 0.38 * s, 0.30, 0.965, 0.141, 0.176, 0.03);
      dot(0xffffff, 0.38 * s - 0.047, 0.375, 0.995, 0.068);
      dot(0xffffff, 0.38 * s + 0.062, 0.218, 0.995, 0.033);
    } else {
      dot(0xff7284, 0.646 * s, -0.04, 0.742, 0.157, 0.087, 0.068, 0.18 * s);
      dot(0xffb9a3, 0.646 * s - 0.023, -0.012, 0.805, 0.051, 0.017, 0.014);
      dot(0x51950e, 0.39 * s, 0.634, 0.663, 0.115, 0.042, 0.047, -s * 0.22);
      dot(color, s * 0.929, -0.295, 0.23, 0.191, 0.274, 0.2, s * 0.55);
      dot(color, s * 0.45, -0.804, 0.31, 0.275, 0.211, 0.315, -s * 0.21);
      for (let i = -1; i <= 1; i++) dot(0xfff6bb, 0.45 * s + i * 0.111, -0.851, 0.582 - Math.abs(i) * 0.02, 0.055, 0.065, 0.06);
      dot(color, 0.56 * s, -0.15, 0.85, 0.115, 0.12, 0.098);
      dot(0x416617, s * 0.168, -0.057, 1.116, 0.042, 0.054, 0.029, -s * 0.28);
      for (let i = 0; i < 3; i++) dot(0x50c01b, s * (0.78 + i % 2 * 0.095), 0.34 - i * 0.118, 0.514, 0.072 - i * 0.008);
      dot(milk, s * 0.188, -0.343, 1.03, 0.049, 0.069, 0.038, -s * 0.23);
    }
  }
  if (!eyes) {
    // The stitched shell underneath rotates independently of the face applique.
    for (let i = 0; i < 31; i++) {
      const a = i * Math.PI * 2 / 31;
      b.add(0xffefbf, 0.85 * Math.sin(a), 0.85 * Math.cos(a), 0.52, 0.052, 0.019, 0.02, -a);
    }
    dot(0xffee9e, 0, -0.5, 0.43, 0.72, 0.485, 0.576);
    dot(0x461336, 0, -0.325, 0.951, 0.328, 0.239, 0.087);
    dot(0xff4767, 0, -0.445, 1, 0.196, 0.095, 0.035);
    dot(color, 0, -0.152, 0.841, 0.571, 0.189, 0.307);
    for (let i = 0; i < 5; i++) {
      const a = 0.12 + i * 0.55;
      b.add(i % 2 ? honey : crest, 0, Math.cos(a), -Math.sin(a), 0.178, 0.29, 0.238, 0, point, 0, -a);
    }
    for (const s of [-1, 1]) dot(crest, 0.374 * s, 0.91, -0.195, 0.144, 0.184, 0.152, -s * 0.41);
    if (skin) {
      for (const s of [-1, 1]) {
        if (skin === 1 || skin === 4) b.add(milk, s * 0.67, 0.82, 0.12, 0.14, 0.29, 0.13, -s * 0.43, point);
        if (skin === 2 || skin === 3) dot(crest, s * 0.95, 0.39, -0.01, 0.22, 0.4, 0.13, -s * 0.76);
        if (skin === 5) b.add(honey, s * 0.23, 1.08, 0.21, 0.12, 0.2, 0.12, -s * 0.2, point);
      }
    }
    dot(0xdbff70, -0.18, 0.78, 0.608, 0.104, 0.042, 0.039, 0.22);
  }
  return b.bake();
}

export function toy(kind: string) {
  const b = new Sculpt();
  const a = b.add.bind(b);
  if (kind.startsWith('king')) {
    const id = Number(kind[4]);
    b.baby(skins[id + 1][1], worlds[id].friend);
    const y = id === 4 ? 1.14 : 0.85;
    a(0xff9223, 0, y, 0.3, 0.234, 0.06, 0.22, 0, tube);
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * Math.PI / 3) * 0.18, z = Math.cos(i * Math.PI / 3) * 0.18 + 0.3;
      a(0xffdf21, x, y + 0.09, z, 0.10, 0.14, 0.09, 0, point);
      a(i % 2 ? berry : 0x4ae8fc, x, y + 0.21, z, 0.047);
    }
    return b.bake();
  }
  switch (kind) {
    case 'bucket':
      a(0xff3861, 0, 0.32, 0, 0.35, 0.31, 0.35, 0, new T.CylinderGeometry(1, 0.7, 2, 12));
      a(honey, 0, 0.6, 0, 0.39, 0.05, 0.39, 0, tube);
      a(0xffeba7, 0, 0.65, 0, 0.34, 0.12, 0.34);
      a(0x24cfff, 0.17, 0.89, 0, 0.042, 0.31, 0.042, -0.41, tube);
      a(0x24cfff, 0.28, 1.13, 0, 0.14, 0.09, 0.06, -0.41);
      a(milk, 0, 0.35, 0.32, 0.105, 0.11, 0.04);
      break;
    case 'flags':
      for (const s of [-1, 1]) {
        a(0x4470cd, s * 0.58, 0.55, 0, 0.04, 0.56, 0.04, 0, tube);
        a(0x75edff, s * 0.58, 0.09, 0, 0.2, 0.14, 0.2);
        a(s < 0 ? berry : orange, s * 0.43, 0.9, 0, 0.17, 0.2, 0.08, s * Math.PI / 2, point);
      }
      for (let i = -1; i <= 1; i++) a(0x148bce, i * 0.16, 0.07, Math.abs(i) * 0.14, 0.12, 0.04, 0.11);
      break;
    case 'footprint':
      a(0x54246a, 0, 0.08, 0, 0.54, 0.09, 0.6);
      a(honey, 0, 0.18, 0.2, 0.29, 0.085, 0.23);
      for (let i = -1; i <= 1; i++) {
        a(0xffeb49, i * 0.261, 0.17, -0.28 + i * i * 0.147, 0.107, 0.088, 0.213, 0, bead, -i * 0.53);
      }
      break;
    case 'hatchling': b.baby(0xffa4de, 'stego'); break;
    case 'fin': b.baby(0xff7f9f, kind); break;
    case 'wool': b.baby(0x8881ff, kind); break;
    case 'gold':
      b.egg(0, 0.55, 0, 0.425, 0xffcb13, 0xfff9ab);
      a(milk, -0.13, 0.8, 0.34, 0.072, 0.117, 0.064, -0.3);
      break;
    case 'mushroom':
      a(milk, 0, 0.27, 0, 0.26, 0.3, 0.26);
      a(berry, 0, 0.53, 0, 0.57, 0.32, 0.57);
      for (let i = 0; i < 7; i++) a(milk, Math.sin(i * 0.9) * 0.41, 0.718, Math.cos(i * 0.9) * 0.41, 0.095, 0.063, 0.095);
      a(milk, 0, 0.844, 0, 0.13, 0.019, 0.13);
      for (const s of [-1, 1]) a(ink, s * 0.094, 0.22, 0.244, 0.027, 0.06, 0.025);
      break;
    case 'chest':
      a(0xc05b25, 0, 0.32, 0, 0.48, 0.26, 0.34, 0, new T.BoxGeometry(2, 2, 2));
      a(0xf58331, 0, 0.58, 0, 0.53, 0.28, 0.38, 0, tube, 0, Math.PI / 2);
      for (const s of [-1, 1]) a(honey, s * 0.32, 0.43, 0, 0.075, 0.38, 0.37, 0, new T.BoxGeometry(2, 2, 2));
      a(0xffd323, 0, 0.45, 0.4, 0.15, 0.14, 0.06);
      a(ink, 0, 0.46, 0.45, 0.041, 0.063, 0.024);
      break;
    case 'gate':
      for (const s of [-1, 1]) {
        a(honey, s * 0.74, 0.56, 0, 0.045, 0.61, 0.045, 0, tube);
        a(berry, s * 0.74, 1.21, 0, 0.093);
        a(0x26ddbc, s * 0.57, 1.05, 0, 0.154, 0.167, 0.06, Math.PI, point);
      }
      break;
    case 'pearl': case 'snow':
      a(kind === 'pearl' ? 0xffddee : milk, 0, 0.38, 0, 0.4);
      a(0xffffff, -0.14, 0.58, 0.28, 0.09);
      a(0x9cebff, 0, 0.13, 0, 0.47, 0.09, 0.47);
      break;
    case 'starfish':
      for (let i = 0; i < 5; i++) {
        const angle = i * 1.257;
        a(0xff684c, Math.sin(angle) * 0.25, 0.18, Math.cos(angle) * 0.25, 0.15, 0.124, 0.32, 0, bead, angle);
      }
      for (const s of [-1, 1]) a(ink, s * 0.092, 0.293, 0.049, 0.04);
      break;
    case 'crab':
      a(orange, 0, 0.31, 0, 0.42, 0.27, 0.31);
      for (const s of [-1, 1]) {
        for (let i = -1; i < 2; i++) a(berry, s * 0.34, 0.118, i * 0.166, 0.18, 0.07, 0.079, s * 0.33);
        a(orange, s * 0.44, 0.46, 0.21, 0.17, 0.18, 0.13);
        a(milk, s * 0.17, 0.58, 0.16, 0.117);
        a(ink, s * 0.17, 0.61, 0.24, 0.065);
      }
      break;
    case 'coral':
      for (let i = -2; i <= 2; i++) {
        const h = 0.48 - Math.abs(i) * 0.097;
        a(i % 2 ? 0xff7ca9 : 0xff495d, i * 0.17, h, 0, 0.13, h, 0.132, -i * 0.19);
      }
      break;
    case 'castle': case 'igloo': {
      const c = kind === 'castle' ? 0xffc662 : milk;
      a(c, 0, 0.06, 0, 0.55, 0.65, 0.55);
      a(0x594587, 0, 0.12, 0.46, 0.163, 0.242, 0.147);
      if (kind === 'castle') for (const s of [-1, 1]) {
        a(c, s * 0.32, 0.39, 0, 0.23, 0.4, 0.23, 0, tube);
        a(berry, s * 0.32, 0.96, 0, 0.26, 0.21, 0.26, 0, point);
      }
      break;
    }
    case 'snowman':
      a(milk, 0, 0.32, 0, 0.368);
      a(milk, 0, 0.79, 0, 0.28);
      a(berry, 0, 0.574, 0, 0.31, 0.074, 0.31);
      for (const s of [-1, 1]) a(ink, s * 0.095, 0.85, 0.25, 0.04);
      a(orange, 0, 0.774, 0.32, 0.072, 0.064, 0.126);
      a(0x415998, 0, 1.04, 0, 0.25, 0.065, 0.25, 0, tube);
      a(0x415998, 0, 1.15, 0, 0.16, 0.11, 0.16, 0, tube);
      break;
    case 'pine':
      a(0x9a4936, 0, 0.2, 0, 0.11, 0.21, 0.11, 0, tube);
      for (let i = 0; i < 3; i++) {
        const w = 0.51 - i * 0.094;
        a(0x08a990, 0, 0.52 + i * 0.312, 0, w, 0.33, w, 0, point);
        a(milk, 0, 0.61 + i * 0.312, 0, w * 0.89, 0.322, w * 0.89, 0, point);
      }
      break;
    case 'geyser':
      a(0x8841a7, 0, 0.13, 0, 0.56, 0.16, 0.56);
      a(orange, 0, 0.27, 0, 0.42, 0.1, 0.42);
      for (let i = -1; i <= 1; i++) {
        const h = 0.52 - Math.abs(i) * 0.19;
        a(honey, i * 0.19, 0.32 + h, 0, 0.118, h, 0.118, -i * 0.27);
        a(0xfffa74, i * 0.29, h * 2 + 0.43, 0, 0.089);
      }
      break;
    case 'ice':
      a(0x5bafff, 0, 0.36, 0, 0.35, 0.48, 0.35, 0, new T.CylinderGeometry(0.5, 1, 1.7, 6));
      break;
    case 'pink': case 'blue': case 'egg': case 'fire': {
      const colors = {
        pink: [0xffafdb, 0xf43281], blue: [0xb1faff, 0x2592ff],
        egg: [0xfff5ac, 0xff9200], fire: [orange, 0xffea34]
      }[kind];
      b.egg(0, 0.53, 0, 0.42, colors[0], colors[1]);
      break;
    }
    case 'berry': case 'fruit':
      a(kind === 'fruit' ? honey : berry, 0, 0.42, 0, 0.448, 0.44, 0.448);
      a(0xffebe1, -0.144, 0.63, 0.344, 0.092, 0.12, 0.054, -0.4);
      a(mint, 0.11, 0.9, 0, 0.27, 0.09, 0.127, 0.46);
      a(leaf, -0.14, 0.86, 0, 0.18, 0.085, 0.13, -0.31);
      break;
    case 'flower': b.flower(); break;
    case 'log':
      a(0x994629, 0, 0.28, 0, 0.29, 0.55, 0.29, Math.PI / 2, tube);
      for (const s of [-1, 1]) a(0xffc267, s * 0.55, 0.28, 0, 0.229, 0.02, 0.229, Math.PI / 2, tube);
      b.leaves(0.56, 0.21);
      break;
    case 'bush': case 'tree': {
      const y = kind === 'tree' ? 0.78 : 0.22;
      a(0x9e572f, 0, y * 0.49, 0, 0.106, y * 0.49, 0.106, 0, tube);
      for (let i = 0; i < 9; i++) {
        const yaw = i * 2.4, x = Math.sin(yaw), z = Math.cos(yaw);
        const h = y + i * 0.033;
        a([0x28754c, 0x328550, 0x71a439, 0x97be32][i % 4], 0.21 * x, h, 0.21 * z,
          0.31, 0.048, 0.37, 0, tube, yaw, Math.PI / 2 - 0.45);
        if (i % 2 === 0) a(berry, 0.33 * x, h - 0.06, 0.33 * z, 0.069);
      }
      b.leaves(y + 0.44, 0.35);
      break;
    }
    case 'nest':
      for (let i = 0; i < 3; i++) a(i % 2 ? 0xa6542a : 0xdf882b, 0, 0.066 + i * 0.096, 0, 0.398 + i * 0.05, 0.068, 0.398 + i * 0.05, 0, tube);
      for (let i = -1; i <= 1; i++) b.egg(i * 0.269, 0.414, 0.12 - Math.abs(i) * 0.148, 0.194, 0xfff6cb, 0xfa9830);
      break;
    case 'shell':
      for (let i = -2; i <= 2; i++) a(i % 2 ? 0xff95bf : 0xffddd7, i * 0.14, 0.26, 0, 0.13, 0.33, 0.11, -i * 0.39);
      a(orange, 0, 0.073, 0, 0.22, 0.085, 0.122);
      break;
    case 'stone': a(0x978fb2, 0, 0.26, 0, 0.47, 0.318, 0.397); break;
    case 'fern': b.leaves(0.16, 0.59); b.leaves(0.35, 0.36); break;
    case 'drum': case 'totem':
      for (let i = 0; i < (kind === 'drum' ? 1 : 3); i++) {
        const y = 0.2 + i * 0.383;
        a(i % 2 ? 0x08bfbf : 0xf36c26, 0, y, 0, 0.31, 0.2, 0.31, 0, tube);
        for (const s of [-1, 1]) {
          a(honey, 0, y + 0.17 * s, 0, 0.34, 0.03, 0.34, 0, tube);
          a(ink, s * 0.125, y, 0.286, 0.043, 0.062, 0.04);
        }
        a(milk, 0, y + 0.201, 0, 0.29, 0.017, 0.29, 0, tube);
      }
      break;
    case 'palm':
      for (let i = 0; i < 7; i++) a(i % 2 ? 0xac542e : 0xd47e36, 0, i * 0.123 + 0.07, 0, 0.09, 0.068, 0.09, 0, tube);
      b.leaves(0.88, 0.76, true);
      b.leaves(1.02, 0.48);
      for (const s of [-1, 1]) a(0x994222, 0.1 * s, 0.805, 0.105, 0.101);
      break;
    case 'bone':
      a(milk, 0, 0.21, 0, 0.459, 0.089, 0.089, 0.24);
      for (const s of [-1, 1]) for (const t of [-1, 1]) a(milk, 0.37 * s, 0.21 + s * 0.089 + t * 0.081, 0, 0.125);
      break;
    case 'spark': case 'crystal':
      for (let i = -1; i <= 1; i++) {
        const y = 0.37 - Math.abs(i) * 0.11, c = kind === 'spark' ? honey : 0x26e8ff;
        a(c, 0.243 * i, y, 0, 0.145, y, 0.145, -i * 0.42, tube);
        a(kind === 'spark' ? 0xfff978 : 0x93faff, 0.37 * i, y * 2.15, 0, 0.149, 0.148, 0.149, -i * 0.42, point);
      }
      break;
    case 'arch':
      for (const s of [-1, 1]) a(0xc44a67, s * 0.34, 0.334, 0, 0.16, 0.34, 0.16, 0, tube);
      a(0xff9063, 0, 0.69, 0, 0.56, 0.211, 0.221);
      break;
    case 'volcano':
      for (let j = 0; j < 4; j++) {
        const r = 0.66 - j * 0.098;
        a([0x513952, 0x75445c, 0x955155, 0xb15840][j], 0, j * 0.18 + 0.1, 0, r, 0.104, r, 0,
          new T.CylinderGeometry(0.72, 1, 2, 9), j * 0.22);
      }
      a(orange, 0, 0.731, 0, 0.285, 0.106, 0.284);
      a(0xffec28, 0, 0.805, 0, 0.218, 0.078, 0.218);
      for (let i = 0; i < 5; i++) a(orange, 0.261 * Math.cos(i * 1.257), 0.63, 0.261 * Math.sin(i * 1.257),
        0.066, 0.182, 0.061, 0.41, bead, -i * 1.257);
      break;
    case 'tri': b.baby(0x37dfff, kind); break;
    case 'stego': b.baby(leaf, kind); break;
    case 'anky': b.baby(0xff8047, kind); break;
    case 'rex': b.baby(0xffc441, kind); break;
    default: throw new Error(kind);
  }
  return b.bake();
}
