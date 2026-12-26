import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Bake the little sculpted parts into one vertex-coloured mesh per toy.
const bead = new T.SphereGeometry(1, 10, 7);
const smooth = new T.SphereGeometry(1, 36, 24);
const tube = new T.CylinderGeometry(1, 1, 2, 12);
const point = new T.ConeGeometry(1, 2, 10);
const ink = 0x251936, milk = 0xfffdf1, honey = 0xffb312, leaf = 0x74d921;
const berry = 0xff315f, mint = 0x08af67, orange = 0xff5922;

class Sculpt {
  parts: T.BufferGeometry[] = [];

  add(color: number, x: number, y: number, z: number, w: number, h = w, d = w,
    tilt = 0, shape: T.BufferGeometry = bead, yaw = 0, pitch = 0) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    const p = g.getAttribute('position');
    const c = new T.Color(color);
    const rgb = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const ao = 0.82 + p.getY(i) * 0.18;
      rgb.set([c.r * ao, c.g * ao, c.b * ao], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    g.deleteAttribute('uv');
    g.scale(w, h, d).rotateX(pitch).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    this.parts.push(g);
  }

  bake() {
    return mergeGeometries(this.parts);
  }

  egg(x: number, y: number, z: number, r: number, color: number, spot: number) {
    this.add(color, x, y, z, r, r * 1.3, r, 0, bead);
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, b = 0.91 - i * 0.19;
      const l = r * Math.sqrt(1 - b * b);
      this.add(spot, x + l * Math.sin(a) * 0.93, y + r * b * 1.2, z + l * Math.cos(a) * 0.93, r * 0.245);
    }
  }

  leaves(y: number, r: number, palm = false) {
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      this.add([mint, 0x96ed2a, 0x29c743][i % 3], r * 0.47 * Math.cos(a), y + (i % 2) * r * 0.18,
        -r * 0.47 * Math.sin(a), r * 0.59, r * 0.115, r * 0.22, palm ? -0.22 + i % 2 * 0.55 : 0.22 + i % 2 * 0.4, bead, a);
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
      this.add(ink, s * 0.19, y + 0.055, 0.59, 0.052, 0.078, 0.05);
      this.add(milk, s * 0.19, y + 0.08, 0.635, 0.018);
      this.add(0xff95ac, s * 0.245, y - 0.034, 0.56, 0.065, 0.03, 0.05);
    }
    if (kind === 'anky') this.add(orange, 0, 0.47, -0.78, 0.16);
    this.add(color, 0, y, 0.37, 0.345, 0.29, 0.29);
    this.add(0xffeca3, 0, y - 0.085, 0.6, 0.21, 0.125, 0.14);
    if (kind === 'tri') this.add(milk, 0, y + 0.035, 0.68, 0.06, 0.11, 0.06, 0, point);
  }
}

export function mascot(eyes = false) {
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
      dot(0x7be21f, s * 0.929, -0.295, 0.23, 0.191, 0.274, 0.2, s * 0.55);
      dot(0x77dd21, s * 0.45, -0.804, 0.31, 0.275, 0.211, 0.315, -s * 0.21);
      for (let i = -1; i <= 1; i++) dot(0xfff6bb, 0.45 * s + i * 0.111, -0.851, 0.582 - Math.abs(i) * 0.02, 0.055, 0.065, 0.06);
      dot(0xa6e927, 0.56 * s, -0.15, 0.85, 0.115, 0.12, 0.098);
      dot(0x416617, s * 0.168, -0.057, 1.116, 0.042, 0.054, 0.029, -s * 0.28);
      for (let i = 0; i < 3; i++) dot(0x50c01b, s * (0.78 + i % 2 * 0.095), 0.34 - i * 0.118, 0.514, 0.072 - i * 0.008);
      dot(milk, s * 0.188, -0.343, 1.03, 0.049, 0.069, 0.038, -s * 0.23);
    }
  }
  if (!eyes) {
    dot(0x8bef21, 0, 0, 0, 1, 1, 1);
    dot(0xffee9e, 0, -0.5, 0.43, 0.72, 0.485, 0.576);
    dot(0x461336, 0, -0.325, 0.951, 0.328, 0.239, 0.087);
    dot(0xff4767, 0, -0.445, 1, 0.196, 0.095, 0.035);
    dot(0xa0f234, 0, -0.152, 0.841, 0.571, 0.189, 0.307);
    for (let i = 0; i < 5; i++) {
      const a = 0.12 + i * 0.55;
      b.add(i % 2 ? honey : orange, 0, Math.cos(a), -Math.sin(a), 0.178, 0.265, 0.238, 0, smooth, 0, -a);
    }
    for (const s of [-1, 1]) dot(0xff9822, 0.374 * s, 0.91, -0.195, 0.144, 0.184, 0.152, -s * 0.41);
    dot(0xdbff70, -0.18, 0.78, 0.608, 0.104, 0.042, 0.039, 0.22);
  }
  return b.bake();
}

export const themes = [
  {
    title: 'Valle de Huevos', target: 3.2,
    small: ['egg', 'berry', 'flower', 'pink', 'blue'], medium: ['bush', 'log', 'tri'], big: ['nest', 'tree']
  },
  {
    title: 'Selva de Palmeras', target: 4.2,
    small: ['shell', 'fruit', 'stone'], medium: ['fern', 'stego', 'drum'], big: ['palm', 'totem']
  },
  {
    title: 'Volcán de Gigantes', target: 5.2,
    small: ['crystal', 'bone', 'spark'], medium: ['fire', 'anky', 'arch'], big: ['volcano', 'rex']
  },
];

export function toy(kind: string) {
  const b = new Sculpt();
  const a = b.add.bind(b);
  switch (kind) {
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
      const y = kind === 'tree' ? 0.74 : 0.22;
      a(0x9e4722, 0, y * 0.49, 0, 0.106, y * 0.49, 0.106, 0, tube);
      for (const s of [-1, 1]) {
        a(0x10ad45, 0.23 * s, y, 0, 0.292, 0.33, 0.292);
        a(berry, 0.297 * s, y + 0.1, 0.276, 0.072);
      }
      a(leaf, 0, y + 0.122, 0, 0.33, 0.393, 0.37);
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
      b.leaves(0.88, 0.63, true);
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
      a(0x603178, 0, 0.38, 0, 0.611, 0.38, 0.611, 0, new T.CylinderGeometry(0.42, 1, 2, 10));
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
