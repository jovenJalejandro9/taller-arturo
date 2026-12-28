import * as T from 'three';
import { bake, box, group, Paper, solid } from '../render/geometry';
import type { Materials } from '../render/materials';
import { WHEEL_RADIUS } from '../physics/Suspension';
import type { Loadout } from './catalog';
import { cream, dot, gold, ink, rod, sides, span, V } from './paper';

type Chassis = Loadout['chassis'];
const tire = 0x101827;
const paints = {
  clasico:  [0xf5311b, 0x951d22, gold],
  libelula: [0x05caba, 0x05618a, 0xc9f348],
  cometa:   [0xff5240, 0x94205a, 0xffc225],
  meteoro:  [0x8248ce, 0x431e76, gold],
  avispa:   [0xffbd0c, 0x182330, 0xffd43e],
};

function makeWheel(side: number, id: Chassis, m: Materials) {
  const width = id === 'meteoro' ? 0.687 : id === 'libelula' ? 0.407 : 0.49;
  const [paint, , accent] = paints[id];
  const pivot = new T.Group(), wheel = group(pivot), cap = group(wheel), rubber = group(wheel);
  const x = width * 0.5;
  for (const [radius, w, offset, color] of [
    [WHEEL_RADIUS - 0.012, width, 0, tire], [0.367, width + 0.046, 0, 0x273446],
    [0.324, 0.036, x + 0.023, tire], [0.273, 0.045, x + 0.027, cream],
    [0.236, 0.046, x + 0.037, paint], [0.206, 0.041, x + 0.047, ink],
  ]) {
    solid(rubber, new T.CylinderGeometry(radius, radius, w, 24), color, side * offset).rotation.z = Math.PI / 2;
  }
  for (let j = 0; j < 20; j++) {
    const tread = group(rubber);
    tread.rotation.x = j * Math.PI / 10;
    for (const s of sides) {
      box(tread, 0x253243, s * width * 0.255, 0.393, 0, width * 0.456, 0.023, 0.079).rotation.y = s * 0.19;
    }
    if (j % 4 === 0) {
      box(tread, accent, side * (x + 0.071), 0.14, 0, 0.042, 0.157, 0.073, 0.013).rotation.x = 0.21;
    }
  }
  dot(cap, gold, side * (x + 0.085), 0, 0, 0.106, 0.106, 0.084, 6).rotation.y = Math.PI / 2;
  bake(rubber, m.card, 1.1);
  bake(cap, m.gold, 1);
  return { pivot, wheel };
}

function hood(body: T.Group, id: Chassis, m: Materials) {
  const [paint, shade, accent] = paints[id];
  const stout = id === 'meteoro', formula = id === 'avispa', slim = id === 'libelula' || formula;
  const half = stout ? 0.76 : slim ? 0.55 : 0.671;
  const tip = stout ? 0.728 : formula ? 0.172 : id === 'libelula' ? 0.265 : id === 'cometa' ? 0.437 : 0.581;
  const paper = new Paper();
  // Cross sections of a folded shell, including printed racing stripes.
  const stations = [
    [-0.48, half, stout ? 0.564 : 0.459], [-0.965, half * 0.92, stout ? 0.47 : 0.391],
    [-1.52, tip, stout ? 0.384 : 0.19], [-1.621, tip * 0.94, -0.035],
  ].map(([z, w, y]) => [-1, -0.78, -0.32, -0.119, 0.119, 0.32, 0.78, 1].map(x =>
    new V(x * w, y - (Math.abs(x) === 1 ? 0.121 : Math.abs(x) * 0.024), z)));
  const stripes = [shade, paint, formula ? ink : cream, accent, formula ? ink : cream, paint, shade];
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    for (let j = 0; j < stripes.length; j++) paper.quad(stripes[j], a[j], a[j + 1], b[j], b[j + 1]);
    for (const j of [0, 7]) paper.quad(paint, a[j], b[j], a[j].clone().setY(-0.219), b[j].clone().setY(-0.219));
  }
  body.add(paper.mesh(m.card));
}

function bodywork(body: T.Group, id: Chassis, m: Materials) {
  const [paint, shade, accent] = paints[id], panels = group(body), foil = group(body);
  const heavy = id === 'meteoro', classic = id === 'clasico', formula = id === 'avispa';
  box(panels, ink, 0, -0.206, 0, 1.272, 0.238, 2.67, 0.09);
  box(panels, paint, 0, 0.041, 0.13, 1.345, 0.428, 1.785, 0.133);
  box(panels, ink, 0, 0.397, 0.461, 1.074, 0.761, 0.252, 0.123);
  box(panels, paint, 0, 0.129, 1.043, 1.308, 0.545, 0.77, 0.116);
  box(panels, ink, 0, 0.027, 1.442, 1.463, 0.412, 0.262, 0.064);
  box(foil, gold, 0, 0.031, 1.587, 0.682, 0.257, 0.071, 0.03);
  for (let i = -1; i <= 1; i++) box(panels, ink, i * 0.16, 0.034, 1.631, 0.085, 0.166, 0.023).rotation.z = -0.31;
  const bumper = heavy ? 2.24 : formula ? 2.41 : classic ? 2.06 : 1.782;
  box(panels, ink, 0, -0.193, -1.469, bumper, heavy ? 0.312 : 0.156, 0.377, 0.074);
  box(foil, gold, 0, heavy ? -0.033 : -0.107, -1.509, bumper + 0.018, 0.086, 0.382, 0.041);
  if (classic || heavy) {
    box(panels, shade, 0, 0.061, -1.566, 1.302, 0.266, 0.189, 0.065);
    box(panels, ink, 0, 0.058, -1.665, 0.743, 0.151, 0.041, 0.018);
    for (let i = -2; i <= 2; i++) box(foil, gold, 0.121 * i, 0.057, -1.693, 0.037, 0.127, 0.023);
  }
  for (const s of sides) {
    const tailLight = group(panels, s * 0.544, 0.159, 1.582);
    box(tailLight, 0xfa2e22, 0, 0, 0, 0.32, 0.132, 0.054, 0.025);
    box(tailLight, 0xffc377, 0, 0, 0.03, 0.224, 0.061, 0.024);
    const pod = group(panels, 0.881 * s, 0, 0);
    box(pod, shade, 0, -0.107, 0, 0.627, 0.289, 0.912, 0.097);
    box(pod, accent, 0, -0.024, 0, 0.615, 0.09, 0.937, 0.042);
    box(pod, paint, 0, 0.128, 0, 0.573, 0.283, 0.881, 0.08);
    for (let j = -1; j <= 1; j++) box(pod, shade, 0.292 * s, 0.12, j * 0.207, 0.029, 0.184, 0.094).rotation.x = 0.39;
    if (classic || heavy) {
      const lamp = group(panels, 0.529 * s, heavy ? 0.181 : 0.101, -1.623);
      dot(lamp, ink, 0, 0, 0, 0.188, 0.188, 0.132, heavy ? 8 : 16);
      dot(lamp, accent, 0, 0, -0.061, 0.164, 0.164, 0.083);
      dot(lamp, 0xfffee1, 0, 0, -0.107, 0.129, 0.129, 0.054);
      dot(lamp, 0xffffff, 0.044, 0.04, -0.131, 0.054);
    }
    if (heavy) {
      box(panels, shade, s * 0.969, 0.296, 0.907, 0.844, 0.21, 0.96, 0.093);
      box(foil, gold, s * 0.971, 0.403, 0.912, 0.33, 0.055, 0.914);
      for (let j = 0; j < 3; j++) box(foil, gold, s * (0.694 + 0.13 * j), -0.192, -1.665, 0.069, 0.179, 0.042).rotation.z = s * 0.43;
    } else if (id === 'libelula') {
      pod.rotation.x = 0.205;
      for (let j = 0; j < 2; j++) {
        const fin = group(panels, s * (0.68 + j * 0.288), 0.278, 0.44);
        fin.rotation.x = -0.358;
        fin.rotation.y = 0.312 * s;
        box(fin, j ? paint : shade, 0, 0, 0.53, 0.272, 0.104, 1.5, 0.048);
        box(fin, j ? cream : accent, 0, 0, 1.138, 0.277, 0.109, 0.144);
      }
    } else {
      const count = id === 'cometa' ? 2 : 1;
      box(panels, shade, s * 0.561, 0.555, 1.283, 0.12, count * 0.43, 0.199);
      for (let j = 0; j < count; j++) {
        const aero = group(panels, s * 0.583, 0.66 + j * 0.28, 1.316 + j * 0.166);
        aero.rotation.y = s * (classic ? 0 : -0.234);
        box(aero, formula ? ink : paint, 0, 0, 0, 1.186, 0.117, 0.431, 0.05);
        box(aero, cream, s * 0.349, 0.004, 0, 0.124, 0.125, 0.434);
        box(aero, accent, s * 0.577, 0.035, 0, 0.084, 0.318, 0.541, 0.04).rotation.x = -0.22;
      }
    }
    if (formula || id === 'cometa') {
      const splitter = group(panels, s * 0.713, 0.01, -1.504);
      splitter.rotation.z = s * 0.112;
      box(splitter, formula ? ink : paint, 0, 0, 0, 0.951, 0.096, 0.445, 0.034);
      box(splitter, accent, 0.449 * s, 0.044, 0, 0.091, 0.342, 0.491, 0.041);
    }
  }
  hood(body, id, m);
  bake(panels, m.card, 1.21);
  bake(foil, m.gold, 1.17);
}

export function makeChassis(id: Chassis, m: Materials) {
  const root = new T.Group(), body = group(root);
  bodywork(body, id, m);
  const steering = group(body, 0, 0.676, -0.711);
  solid(steering, new T.TorusGeometry(0.407, 0.059, 7, 18), ink);
  box(steering, 0x7d919e, 0, 0, 0, 0.772, 0.087, 0.05);
  dot(steering, gold, 0, 0, 0, 0.119, 0.119, 0.106, 8);
  bake(steering, m.card, 1.18);
  const pipes = group(body, 0, -0.142, 1.461);
  for (const s of sides) {
    for (const [r, z, c] of [[0.189, 0.009, 0x98aebd], [0.196, 0.069, gold], [0.145, 0.08, tire]]) {
      solid(pipes, new T.CylinderGeometry(r, r, 0.373, 12), c, s * 0.58, 0, z).rotation.x = Math.PI / 2;
    }
  }
  bake(pipes, m.card, 1.26);
  const wheels = [-1, 1].flatMap(end => sides.map(s => {
    const { wheel, pivot } = makeWheel(s, id, m);
    root.add(pivot);
    const arms = group(root);
    for (const offset of sides) {
      rod(arms, 0x778698, new V(0, -0.5, offset * 0.341), new V(0, 0.5, offset * 0.083), 0.058);
    }
    bake(arms, m.card, 1);
    // Exposed upper shock from the shoulder of the body to the upright.
    const shock = group(root);
    rod(shock, ink, new V(0, -0.5, 0), new V(0, 0.5, 0), 0.049);
    for (let i = 0; i < 5; i++) solid(shock, new T.CylinderGeometry(0.076, 0.076, 0.061, 9),
      gold, 0, -0.378 + i * 0.131);
    bake(shock, m.card, 1);
    const anchor = new V(0.346 * s, -0.116, end * 0.92);
    const mount = new V(0.403 * s, 0.369, end * 0.828);
    return { pivot, wheel, arms, update(x: number, y: number, z: number) {
      pivot.position.set(x, y, z);
      span(arms, anchor.clone().applyQuaternion(body.quaternion), pivot.position);
      span(shock, mount.clone().applyQuaternion(body.quaternion), new V(x * 0.90, y + 0.285, z));
    } };
  }));
  return { root, body, steering, pipes, wheels };
}
