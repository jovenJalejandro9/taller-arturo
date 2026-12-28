import * as T from 'three';
import { bake, box, group, solid } from '../render/geometry';
import type { Materials } from '../render/materials';
import type { Loadout } from './catalog';
import { cream, dot, gold, ink, plume, rod, sides, span, V } from './paper';

type Driver = Loadout['driver'];
const colors = {
  rex:    [0x44c578, 0x108857, 0xa2e665, 0xe63220],
  chispa: [0xff9621, 0xd94a16, 0xffcb32, 0x00778c],
  ola:    [0x23d5cd, 0x007f9b, 0x96fff0, 0xff9f14],
  trini:  [0xc196ff, 0x8550bb, 0xf6cbff, 0xc52c79],
};

function makeEye(head: T.Group, side: number, m: Materials, id: Driver) {
  const eye = group(head, side * 0.482, 0.267, -0.522);
  eye.rotation.y = -side * 0.54;
  const white = group(eye);
  dot(white, colors[id][1], 0, 0, 0, 0.237, 0.285, 0.09);
  dot(white, cream, 0, 0, -0.043, 0.216, 0.264, 0.075);
  if (id === 'chispa') box(white, 0x93321a, 0, 0.238, -0.075, 0.45, 0.062, 0.047, 0.02).rotation.z = side * 0.25;
  bake(white, m.card, 0.9);
  const pupil = group(eye);
  dot(pupil, 0x753a22, 0, 0, -0.081, 0.149, 0.209, 0.035);
  dot(pupil, 0x101929, 0, 0.019, -0.101, 0.137, 0.177);
  dot(pupil, 0xffffff, 0.047, 0.104, -0.12, 0.059);
  dot(pupil, 0xfff8d7, -0.05, -0.046, -0.12, 0.026);
  bake(pupil, m.card, 0.8);
  return { eye, pupil, side };
}

function makeFace(head: T.Group, id: Driver, m: Materials) {
  const [skin, dark, light] = colors[id];
  const rex = id === 'rex', trini = id === 'trini', ola = id === 'ola';
  const face = group(head);
  const width = rex ? 1.32 : trini ? 0.99 : ola ? 1.08 : 0.86;
  const nose = rex ? 1.34 : trini ? 0.99 : ola ? 1.09 : 1.32;
  box(face, skin, 0, 0.016, 0, 1.415, 1.12, 1.18, 0.39);
  box(face, skin, 0, -0.116, -0.441, 1.05, 0.441, 0.32, 0.151);
  box(face, skin, 0, -0.103, -nose + 0.46, width, rex ? 0.368 : 0.313, 0.92, 0.167);
  const jaw = group(head, 0, -0.294, -0.27);
  const length = nose - 0.285;
  box(jaw, cream, 0, -0.115, -length * 0.44, width * 0.925, 0.24, length * 1.09, 0.113);
  box(jaw, 0x591e30, 0, 0, -length * 0.49, width * 0.906, 0.118, length, 0.054);
  box(jaw, 0xf3645b, 0, 0.038, -length * 0.68, width * 0.59, 0.103, length * 0.514, 0.05);
  bake(jaw, m.card, 1.1);
  for (const s of sides) {
    const cheek = group(face, 0.70 * s, -0.078, -0.19);
    cheek.rotation.y = -s * 1.35;
    dot(cheek, id === 'chispa' ? 0xff5230 : 0xff9468, 0, 0, 0, 0.135, 0.079);
    for (let i = 0; i < 3; i++) {
      dot(cheek, light, s * (0.17 + i * 0.088), 0.08 + i % 2 * 0.09, 0.045 + i * 0.019, 0.045);
      dot(face, dark, s * (0.26 + 0.10 * i), 0.31 - i * 0.128, 0.565 - i * 0.003, 0.076 - i * 0.011, 0.065, 0.07, 8);
    }
    const nostril = group(face, width * 0.257 * s, -0.041, -nose + 0.009);
    nostril.rotation.x = 0.38;
    dot(nostril, dark, 0, 0, 0, 0.064, 0.05, 0.032, 9);
    dot(nostril, ink, 0, 0, -0.018, 0.043, 0.033, 0.014, 9);
    if (rex || id === 'chispa') {
      for (let i = 0; i < 3; i++) {
        const fang = solid(face, new T.ConeGeometry(0.074, i ? 0.13 : 0.19, 4),
          cream, s * width * (i === 0 ? 0.34 : 0.477), rex ? -0.307 : -0.253, -nose + 0.068 + 0.207 * i);
        fang.rotation.z = Math.PI;
      }
    }
  }
  bake(face, m.card, 1.23);
  return { eyes: sides.map(s => makeEye(head, s, m, id)), jaw };
}

function headwear(head: T.Group, id: Driver, m: Materials) {
  const ornament = group(head, 0, 0.36, 0.13);
  const paper = group(ornament);
  const foil = group(head);
  switch (id) {
    case 'rex':
      for (let i = 0; i < 5; i++) {
        const spike = group(paper, 0, -0.36, -0.13);
        spike.rotation.x = -0.27 + 0.51 * i;
        rod(spike, i % 2 ? 0xff7f17 : gold, new V(0, 0.51, 0), new V(0, 0.882, 0.155), 0.182, 0.054, 4);
      }
      break;
    case 'chispa':
      for (let i = -2; i <= 2; i++) {
        const feather = group(paper, i * 0.14, 0.04, 0);
        feather.rotation.z = -i * 0.34;
        plume(feather, i % 2 ? 0xff4516 : 0xda241d, 0.239, 0.84 - Math.abs(i) * 0.134, 0.82);
        plume(feather, i % 2 ? 0xffb024 : 0xff7623, 0.173, 0.6 - Math.abs(i) * 0.116, 0.39);
      }
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          const tuft = group(paper, s * 0.52, -0.46 + 0.12 * i, 0);
          tuft.rotation.z = -s * 1.25;
          plume(tuft, i % 2 ? gold : 0xec3e1b, 0.14, 0.29 + i * 0.063, 0.68);
        }
      }
      break;
    case 'ola': {
      box(paper, 0x603322, 0, 0.058, -0.108, 1.333, 0.124, 1.068, 0.059);
      box(foil, gold, 0, 0.652, -0.409, 0.32, 0.11, 0.087, 0.039);
      const lenses = group(head);
      for (const s of sides) {
        const lens = group(lenses, s * 0.314, 0.647, -0.363);
        lens.rotation.set(0.56, -s * 0.31, 0);
        dot(lens, 0x08658d, 0, 0, -0.069, 0.204, 0.204, 0.085);
        box(lens, cream, 0.051, 0.031, -0.119, 0.039, 0.2, 0.012).rotation.z = -0.56;
        const rim = group(foil);
        rim.position.copy(lens.position);
        rim.rotation.copy(lens.rotation);
        solid(rim, new T.TorusGeometry(0.224, 0.044, 6, 18), gold, 0, 0, -0.09);
        for (let i = 0; i < 3; i++) {
          const fin = group(paper, s * 0.531, -0.38, 0.05);
          fin.rotation.z = -s * (1.1 + i * 0.46);
          plume(fin, i % 2 ? 0x84fbea : 0x1199bc, 0.145, 0.46 - 0.061 * i, 0.325);
        }
      }
      bake(lenses, m.ice, 1);
      break;
    }
    case 'trini':
      for (let i = -4; i <= 4; i++) {
        const petal = group(paper, 0, -0.43, 0.218);
        petal.rotation.z = i * 0.455;
        petal.rotation.x = 0.13;
        dot(petal, cream, 0, 0.81, 0, 0.316, 0.4, 0.092, 10);
        dot(petal, 0x9353d1, 0, 0.77, -0.044, 0.281, 0.398, 0.087, 10);
        plume(petal, 0xe188de, 0.21, 1.1, -0.147);
        dot(petal, 0xffc675, 0, 0.983, -0.18, 0.079, 0.09, 0.02, 6);
      }
      for (const s of sides) {
        rod(foil, gold, new V(s * 0.37, 0.419, -0.18), new V(s * 0.515, 0.897, -0.62), 0.164, 0.012, 7);
      }
      rod(foil, gold, new V(0, 0.066, -0.828), new V(0, 0.406, -1.075), 0.144, 0.008);
  }
  bake(paper, m.card, 1.12);
  if (foil.children.length) bake(foil, m.gold, 1);
  return ornament;
}

function arm(parent: T.Group, s: number, skin: number, m: Materials) {
  const upper = group(parent), lower = group(parent), fist = group(parent);
  for (const part of [upper, lower]) {
    solid(part, new T.CylinderGeometry(0.126, 0.153, 1.15, 8), skin);
    bake(part, m.card, 1);
  }
  box(fist, cream, 0, 0, 0, 0.288, 0.302, 0.31, 0.119);
  for (let i = -1; i <= 1; i++) box(fist, 0xfff8e6, i * 0.079, 0.04, -0.12, 0.07, 0.169, 0.094, 0.03);
  bake(fist, m.card, 1);
  const shoulder = new V(), elbow = new V();
  function pose(torso: T.Group, wheel: T.Group, cheer: number) {
    shoulder.set(s * 0.37, 0.378, -0.115).applyQuaternion(torso.quaternion).add(torso.position);
    fist.position.set(s * 0.408, 0, 0).applyQuaternion(wheel.quaternion).add(wheel.position)
      .lerp(new V(s * 1.118, 1.919, 0.043), cheer);
    elbow.lerpVectors(shoulder, fist.position, 0.49);
    elbow.x += s * 0.19;
    elbow.y -= 0.09;
    span(upper, shoulder, elbow);
    span(lower, elbow, fist.position);
  }
  return { fist, pose };
}

export function makeDriver(id: Driver, m: Materials) {
  const root = new T.Group(), [skin, dark, light, fabric] = colors[id];
  const torso = group(root, 0, 0.32, 0.021);
  const chest = group(torso);
  box(chest, dark, 0, 0.242, 0, 0.89, 0.878, 0.791, 0.243);
  box(chest, cream, 0, 0.268, -0.313, 0.622, 0.708, 0.32, 0.158);
  if (id === 'ola') {
    rod(chest, skin, new V(0, 0.38, 0), new V(0, 1.296, -0.16), 0.33, 0.245, 10);
    rod(chest, cream, new V(0, 0.451, -0.216), new V(0, 1.24, -0.34), 0.15, 0.113);
  } else {
    rod(chest, skin, new V(0, 0.61, 0), new V(0, 1.055, 0), 0.331, 0.294, 10);
  }
  box(chest, fabric, 0, 0.602, 0, 1.016, 0.218, 0.909, 0.1);
  box(chest, fabric, -0.34, 0.629, 0.442, 0.318, 0.264, 0.251, 0.084);
  for (let i = -4; i <= 4; i++) {
    for (const s of sides) box(chest, cream, i * 0.094, 0.613, s * 0.457, 0.06, 0.019, 0.009);
  }
  bake(chest, m.card, 1.13);
  const scarf = group(torso, -0.38, 0.612, 0.474);
  for (let i = 0; i < 2; i++) {
    const flap = group(scarf);
    flap.rotation.y = -0.44 + i * 0.51;
    flap.rotation.x = i * 0.225;
    box(flap, fabric, 0, 0, 0.503, 0.263, 0.063, 1.03, 0.027);
    box(flap, gold, 0, 0, 0.876, 0.265, 0.068, 0.08);
    for (const s of sides) {
      for (let j = 0; j < 7; j++) box(flap, cream, s * 0.096, 0.033, j * 0.11 + 0.08, 0.017, 0.009, 0.063);
    }
  }
  bake(scarf, m.card, 0.94);
  const tail = group(root, 0.216, 0.538, 0.32);
  rod(tail, skin, new V(), new V(0.22, 0.16, 0.87), 0.234, 0.134, 9);
  rod(tail, light, new V(0.18, 0.122, 0.69), new V(0.36, 0.238, 1.12), 0.158, 0.114);
  rod(tail, skin, new V(0.348, 0.226, 1.078), new V(0.66, 0.57, 1.59), 0.119, 0.015);
  bake(tail, m.card, 1.2);
  const head = group(torso, 0, id === 'ola' ? 1.607 : 1.316, id === 'ola' ? -0.124 : 0);
  head.scale.setScalar(id === 'ola' ? 0.88 : id === 'chispa' ? 0.91 : 1);
  const { eyes, jaw } = makeFace(head, id, m);
  const crest = headwear(head, id, m);
  const arms = sides.map(s => arm(root, s, skin, m));
  return {
    root, head, torso, tail, scarf, jaw, crest, eyes,
    arms,
    grip(wheel: T.Group, cheer: number) { for (const arm of arms) arm.pose(torso, wheel, cheer); },
  };
}
