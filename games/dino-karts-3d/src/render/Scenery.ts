import * as T from 'three';
import type { SeededRng } from '@arturo/game-core';
import type { Circuit } from '../track/Circuit';
import { cream, gold, ink, plume, rod, sides, V } from '../models/paper';
import { bake, box, group, solid } from './geometry';
import type { Materials } from './materials';
import type { Shoreline } from './shaders';

// Each cutout is assembled and baked once. Its copies share a draw call.
function copies(scene: T.Scene, material: T.Material, template: T.Group, poses: T.Object3D[]) {
  bake(template, material);
  const batch = new T.InstancedMesh((template.children[0] as T.Mesh).geometry, material, poses.length);
  for (const [i, pose] of poses.entries()) {
    pose.updateMatrix();
    batch.setMatrixAt(i, pose.matrix);
  }
  batch.castShadow = batch.receiveShadow = true;
  scene.add(batch);
  return batch;
}

function pose(at: T.Vector3, angle = 0, size = 1) {
  const part = new T.Object3D();
  part.position.copy(at);
  part.rotation.y = angle;
  part.scale.setScalar(size);
  return part;
}

function stands(scene: T.Scene, track: Circuit, m: Materials, rng: SeededRng) {
  const benches = group(scene), crowd: T.Object3D[] = [];
  for (const [s, side] of [[15, 1], [track.length - 18, -1], [track.lip - 36, 1], [track.lip + 81, -1]]) {
    const f = track.frame(s);
    const stand = group(benches);
    stand.position.copy(f.at(15.8 * side));
    stand.rotation.y = -f.yaw - side * Math.PI / 2;
    for (let i = 0; i < 4; i++) {
      box(stand, 0xc07b41, 0, i * 1.15 - 8.5, -i * 1.6, 24, 18, 1.6);
      box(stand, i % 2 ? 0x008896 : 0xe54529, 0, i * 1.15 + 0.38, -i * 1.6, 24.2, 0.61, 1.73);
      for (let j = 0; j < 14; j++) {
        const at = stand.localToWorld(new V((j - 6.5) * 1.62, i * 1.15 + 0.68, -i * 1.6));
        crowd.push(pose(at, stand.rotation.y + rng.range(-0.2, 0.2), rng.range(0.82, 1.1)));
      }
    }
    for (const sign of sides) box(stand, ink, sign * 11.6, 5, -4.8, 0.36, 10, 0.36);
    for (let i = 0; i < 12; i++) {
      const color = i % 2 ? 0xf03721 : cream;
      box(stand, color, i * 2 - 11, 9.46, -3.2, 2, 0.32, 7.5).rotation.x = 0.19;
      box(stand, color, i * 2 - 11, 8.42, 0.41, 2, 0.83, 0.22);
    }
  }
  bake(benches, m.flute, 4);
  const fan = new T.Group();
  box(fan, 0xffffff, 0, 0.75, 0, 1.21, 1.52, 0.54, 0.27);
  for (const s of sides) {
    box(fan, ink, s * 0.226, 0.92, 0.28, 0.116, 0.28, 0.082);
    box(fan, 0xffffff, s * 0.67, 1, 0, 0.28, 0.66, 0.27).rotation.z = -s * 0.61;
  }
  const fans = copies(scene, m.card, fan, crowd);
  crowd.forEach((_, i) => fans.setColorAt(i, new T.Color(rng.pick([0xff7850, 0xffc42c, 0x49e2cd, 0x84baf1, cream]))));
  return (time: number) => {
    for (const [i, fan] of crowd.entries()) {
      fan.scale.y = fan.scale.x * (1 + 0.38 * Math.max(0, Math.sin(time * 6 + i * 0.56)));
      fan.updateMatrix();
      fans.setMatrixAt(i, fan.matrix);
    }
    fans.instanceMatrix.needsUpdate = true;
  };
}

function gallery(scene: T.Scene, track: Circuit, m: Materials, rng: SeededRng) {
  const rock = group(scene), lining = group(scene), wick = new T.Group(), light = new T.Group();
  const crystals: T.Object3D[] = [], lamps: T.Object3D[] = [], columns: T.Object3D[] = [];
  const shard = new T.Group(), pillar = new T.Group();
  solid(pillar, new T.CylinderGeometry(3.2, 6, 1, 7), 0x343054, 0, 0.5);
  for (const [x, h, r, color] of [[-1.6, 5, 0.89, 0x6eedff], [0, 10, 1.57, 0x42ffdb], [1.65, 6, 1.19, 0x61bfff]]) {
    const stem = group(shard, x);
    stem.rotation.z = -x * 0.2;
    solid(stem, new T.CylinderGeometry(r, r * 0.82, h, 5), color, 0, h * 0.5);
    solid(stem, new T.ConeGeometry(r, 2.8, 5), 0xb5ffff, 0, h + 1.4);
    box(stem, 0xffffff, r * 0.43, h * 0.62, r * 0.67, 0.08, h * 0.54, 0.09);
  }
  for (let i = 0; i < track.length; i += 9) {
    if (track.insideCut(i, track.cut.side)) continue;
    const f = track.frame(i), flight = i > track.lip - 27 && i < track.lip + 175;
    for (const sign of sides) {
      const edge = f.at(sign * rng.range(23, 27));
      const col = pose(edge.setY(-12), rng.next(), rng.range(1, 1.38));
      col.scale.y = rng.range(60, 75);
      columns.push(col);
      if (i % 18 === 0 || track.gap(i)) {
        const base = f.at(sign * 15.36, -0.5);
        if (track.gap(i)) base.y = -9;
        crystals.push(pose(base, -f.yaw + rng.range(-0.6, 0.6), track.gap(i) ? 2 : rng.range(0.43, 1.14)));
      }
    }
    if (i % 45 !== 0 && !track.gap(i)) continue;
    const arch = group(rock), trim = group(lining);
    arch.position.copy(f.center);
    arch.rotation.y = -f.yaw;
    trim.position.copy(f.center);
    trim.rotation.y = -f.yaw;
    const height = flight ? 26 : 9;
    for (const sign of sides) {
      box(arch, 0x453e70, 18.5 * sign, height / 2 - 5, 0, 5, height + 10, 4.4);
      const lantern = pose(f.at(sign * 12.6), -f.yaw);
      lantern.position.y = f.center.y + height - (flight ? 10 : 1.8);
      lamps.push(lantern);
      const p = flight ? 16 : 7.2;
      box(arch, ink, 12.6 * sign, height + 5.4 - p / 2, 0, 0.115, p, 0.115);
    }
    for (let j = 0; j < 12; ++j) {
      const a = (j + 0.5) * Math.PI / 12;
      const x = 18.4 * Math.cos(a), y = height + 18.4 * Math.sin(a);
      box(arch, j % 2 ? 0x46477a : 0x363765, x, y, 0, 6.4, 5.4, 4.35).rotation.z = a;
      box(trim, 0x9081bf, x, y, 2.22, 6.48, 0.26, 0.12).rotation.z = a;
      box(trim, 0x66e0f6, x * 0.825, y - 3.2 * Math.sin(a), 2.21, 0.17, 4, 0.14).rotation.z = a;
    }
    for (let j = -4; j <= 4; j++) {
      const length = rng.range(3, 10);
      solid(arch, new T.ConeGeometry(rng.range(1.3, 2.7), length, 5), 0x535481, j * 2.9,
        height + 16 - length / 2 - Math.abs(j), 0).rotation.x = Math.PI;
    }
  }
  box(rock, 0x24213d, -30, 59, 0, 570, 6, 485);
  bake(rock, m.flute, 6);
  bake(lining, m.card, 3);
  copies(scene, m.card, pillar, columns);
  copies(scene, m.crystal, shard, crystals);
  solid(light, new T.CylinderGeometry(0.76, 0.76, 1.73, 8), 0xffae42);
  for (const s of sides) solid(wick, new T.CylinderGeometry(0.86, 0.86, 0.24, 8), 0xae4a26, 0, s * 0.91);
  for (let i = -2; i <= 2; i++) solid(wick, new T.CylinderGeometry(0.775, 0.775, 0.042, 8), 0xcf492a, 0, i * 0.31);
  box(wick, gold, 0, -1.42, 0, 0.23, 0.85, 0.23);
  copies(scene, m.card, wick, lamps);
  copies(scene, m.turbo, light, lamps);
}

function lighthouse(scene: T.Scene, track: Circuit, m: Materials) {
  const tower = group(scene), glass = group(scene);
  const base = track.frame(track.lip + 56).at(-30, -11);
  tower.position.copy(base);
  glass.position.copy(base);
  solid(tower, new T.CylinderGeometry(10, 15, 39, 9), 0xc06c48, 0, -19.5);
  solid(tower, new T.CylinderGeometry(10.3, 10.5, 1, 9), 0xffdf96);
  for (let i = 1; i < 6; i++) {
    solid(tower, new T.CylinderGeometry(10.45 + i * 0.5, 10.53 + i * 0.5, 0.52, 9), 0xffb773, 0, -i * 3.9);
  }
  for (let i = 0; i < 6; i++) {
    solid(tower, new T.CylinderGeometry(5.6 - i * 0.46, 6.06 - i * 0.46, 4.24, 16),
      i % 2 ? 0xef4424 : cream, 0, 2.12 + i * 4.24);
    if (i % 2 === 0) box(tower, ink, -5.85 + i * 0.46, i * 4.24 + 2.4, 0, 0.37, 2.2, 1.23);
  }
  solid(tower, new T.CylinderGeometry(5.4, 5.2, 0.93, 18), ink, 0, 25.7);
  solid(glass, new T.CylinderGeometry(2.8, 2.8, 5.5, 12), 0xffe26b, 0, 28.9);
  for (let j = 0; j < 18; j++) {
    const post = group(tower);
    post.rotation.y = j * Math.PI / 9;
    box(post, cream, 0, 27, 4.98, 0.18, 2, 0.18);
    if (j % 3 === 0) box(post, ink, 0, 28.9, 2.8, 0.35, 5.5, 0.35);
  }
  solid(tower, new T.TorusGeometry(5, 0.14, 6, 18), cream, 0, 28).rotation.x = Math.PI / 2;
  solid(tower, new T.ConeGeometry(4.4, 4.8, 12), 0xf34220, 0, 33.85);
  solid(tower, new T.OctahedronGeometry(0.92), gold, 0, 36.6);
  tower.scale.setScalar(0.74);
  glass.scale.copy(tower.scale);
  bake(tower, m.card, 4);
  bake(glass, m.turbo, 2);
}

function beach(scene: T.Scene, track: Circuit, m: Materials, rng: SeededRng, shore: Shoreline) {
  lighthouse(scene, track, m);
  const pier = group(scene), cable = group(scene);
  for (const sign of sides) {
    const center = track.bridge!;
    const anchor = (n: number) => track.frame(center + n).at(15.15 * sign);
    const line = (n: number) => anchor(n).add(new V(0, 3.8 + n * n * 0.015, 0));
    for (let n = -36; n <= 36; n += 4) {
      const foot = anchor(n);
      if (n === -36 || n === 36) {
        const mast = group(pier);
        mast.position.copy(foot);
        mast.rotation.y = -track.frame(center + n).yaw;
        box(mast, 0xb83a26, 0, -6.5, 0, 1.86, 62, 1.88);
        box(mast, cream, 0, 22, 0, 2.16, 3.58, 2.16);
        solid(mast, new T.ConeGeometry(1.86, 3, 4), 0xf13921, 0, 25.2);
        rod(cable, cream, line(n), anchor(n * 1.63), 0.32);
      }
      if (n !== 36) rod(cable, cream, line(n), line(n + 4), 0.22);
      rod(cable, 0xfa6536, foot, line(n), 0.127);
    }
  }
  bake(pier, m.flute, 4);
  bake(cable, m.card);
  const palm = new T.Group(), shell = new T.Group(), boat = new T.Group();
  const trees: T.Object3D[] = [], shells: T.Object3D[] = [], boats: T.Object3D[] = [];
  for (let i = 0; i < 10; i++) {
    rod(palm, i % 2 ? 0x95432b : 0xd28641, new V(i * i * 0.015, i - 0.2, 0),
      new V((i + 1) ** 2 * 0.015, i + 1, 0), 0.57 - i * 0.025, 0.48 - i * 0.025);
  }
  for (let i = 0; i < 11; i++) {
    const frond = group(palm, 1.5, 9.9);
    frond.rotation.y = i * 2.4;
    frond.rotation.x = i % 2 ? 0.85 : 1.4;
    plume(frond, [0x00aa82, 0x64bf32, 0x078861, 0x97d632][i % 4], 1.28, 4.4, 3.76);
    if (i % 3 === 0) solid(frond, new T.DodecahedronGeometry(0.54), 0x935028, 0, 0.66, 0.62);
  }
  for (let i = -4; i <= 4; i++) {
    const rib = group(shell);
    rib.rotation.z = i * 0.273;
    solid(rib, new T.CylinderGeometry(0.25, 0.06, 1.52, 6), i % 2 ? 0xff7655 : 0xffc899, 0, 0.81);
    solid(rib, new T.IcosahedronGeometry(0.25), cream, 0, 1.56);
  }
  const islands = group(scene);
  for (let i = 9; i < track.length; i += 9) {
    if (track.gap(i) || track.insideCut(i, track.cut.side) || Math.abs(i - track.bridge!) < 59) continue;
    const f = track.frame(i), side = rng.pick(sides);
    shells.push(pose(f.at(side * 12.2), -f.yaw + rng.range(-0.6, 0.6), rng.range(0.47, 0.94)));
    if (i % 27 === 0 && Math.abs(i - track.lip) > 24) trees.push(pose(f.at(-side * 15, -0.25), rng.next() * 6, rng.range(0.76, 1.44)));
  }
  for (let i = 0; i < 110; i++) {
    const x = rng.range(-335, 320), z = rng.range(-252, 216), r = rng.range(7, 27);
    if (track.frames.some(f => (f.center.x - x) ** 2 + (f.center.z - z) ** 2 < (r + 34) ** 2)) continue;
    if (Math.hypot(x - 71, z + 168) < r + 18) continue;
    const y = rng.range(-5, 20);
    solid(islands, new T.CylinderGeometry(r, r * 1.24, y + 14, 8), 0xce6641, x, y / 2 - 7, z);
    solid(islands, new T.CylinderGeometry(r + 0.4, r + 0.75, 1.7, 8), 0xffdb94, x, y, z);
    trees.push(pose(new V(x, y, z), i, rng.range(0.81, 1.82)));
    shore.polygon(Array.from({ length: 8 }, (_, j) => new V(x + r * Math.cos(j * Math.PI / 4), 0, z + r * Math.sin(j * Math.PI / 4))));
  }
  solid(boat, new T.CylinderGeometry(3, 1.9, 1.68, 6), 0x154677).scale.x = 2.3;
  box(boat, ink, 0, 6.8, 0, 0.24, 14, 0.24);
  for (const s of sides) {
    const sail = group(boat, s * 0.47, 1.4, 0);
    sail.rotation.z = -s * 0.44;
    solid(sail, new T.ConeGeometry(3.5, s < 0 ? 11 : 8, 3), s < 0 ? 0xff583a : cream, 0, 4.6).scale.z = 0.28;
  }
  for (const [x, z] of [[72, -181], [122, -80], [-275, 6], [31, -3], [276, -103], [-69, 163]]) {
    boats.push(pose(new V(x, -7.9, z), Math.PI / 2 + rng.range(-0.65, 0.65)));
  }
  bake(islands, m.flute, 9);
  copies(scene, m.card, palm, trees);
  copies(scene, m.card, shell, shells);
  copies(scene, m.card, boat, boats);
}

function caldera(scene: T.Scene, track: Circuit, m: Materials, rng: SeededRng) {
  const castle = group(scene), foil = group(scene), fire = group(scene);
  for (const sign of sides) {
    for (const [x, z, h] of [[18, 61, 24], [24, 41, 17], [29, 21, 13]]) {
      const tower = group(castle, sign * x, 0, z);
      solid(tower, new T.CylinderGeometry(4.8, 5.8, h + 12, 8), 0x523052, 0, (h - 12) / 2);
      for (const y of [2, h - 8, h - 1]) solid(foil, new T.CylinderGeometry(5.32, 5.32, 0.82, 8), gold, sign * x, y, z);
      solid(foil, new T.ConeGeometry(6.39, 11, 8), 0xffad31, sign * x, h + 5, z);
      solid(fire, new T.OctahedronGeometry(1.31), 0xff9647, sign * x, h + 11, z);
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * Math.PI / 4;
        const window = group(fire, x * sign, h - 4.5, z);
        window.rotation.y = a;
        box(window, 0xff7c1d, 0, 0, 4.64, 1.19, 3.14, 0.4);
        box(tower, 0x6c4263, 4.3 * Math.sin(a), h, 4.3 * Math.cos(a), 1.86, 2.3, 1.82);
      }
    }
    box(castle, 0x5b3653, sign * 20, 2, 42, 2.7, 23, 43).rotation.y = -sign * 0.26;
    box(foil, gold, sign * 20, 13.45, 42, 2.91, 0.81, 43).rotation.y = -sign * 0.26;
  }
  box(foil, gold, 0, 14.67, 59, 30, 1.69, 1.98);
  for (let i = -5; i <= 5; i++) box(foil, gold, i * 2.55, 16.1, 59, 1.19, 1.59, 1.86);
  const basalt = new T.Group(), cap = new T.Group();
  const spires: T.Object3D[] = [];
  solid(basalt, new T.CylinderGeometry(1, 1.18, 1, 6), 0x483143, 0, 0.5);
  solid(cap, new T.CylinderGeometry(1.042, 1.052, 0.051, 6), 0xff6a14, 0, 0.936);
  for (let i = 0; i < 650; i++) {
    const x = rng.range(-391, 270), z = rng.range(-246, 202), r = rng.range(2, 10);
    if (track.frames.some(f => (f.center.x - x) ** 2 + (f.center.z - z) ** 2 < (r + 23) ** 2)) continue;
    if (Math.hypot(x + 290, z - 32) < r + 50) continue;
    const stone = pose(new V(x, -12, z), i, r);
    stone.scale.y = rng.range(6, 43);
    spires.push(stone);
  }
  for (const [x, z, r, h] of [[104, -92, 35, 71], [-173, 211, 72, 114], [-415, -45, 83, 117], [276, -261, 96, 153]]) {
    solid(castle, new T.CylinderGeometry(r * 0.33, r, h, 9), 0x51304a, x, h / 2 - 12, z);
    solid(fire, new T.CylinderGeometry(r * 0.31, r * 0.41, h * 0.11, 9), 0xff6712, x, h * 0.95 - 12, z);
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9;
      const edge = (t: number) => new V(x + r * (0.33 + t * 0.67) * Math.sin(a), h * (1 - t) - 12,
        z + r * (0.33 + t * 0.67) * Math.cos(a));
      rod(fire, 0xff5314, edge(0.02), edge(rng.range(0.43, 0.92)), 1.66, 0.28, 5);
    }
  }
  bake(castle, m.flute, 5);
  bake(foil, m.gold);
  bake(fire, m.turbo);
  copies(scene, m.card, basalt, spires);
  copies(scene, m.turbo, cap, spires);
}

export function scenery(scene: T.Scene, track: Circuit, m: Materials, rng: SeededRng, shore: Shoreline) {
  switch (track.id) {
    case 'valle': return stands(scene, track, m, rng);
    case 'cueva': gallery(scene, track, m, rng); break;
    case 'playa': beach(scene, track, m, rng, shore); break;
    case 'crater': caldera(scene, track, m, rng); break;
  }
}
