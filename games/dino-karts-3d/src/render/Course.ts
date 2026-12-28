import * as T from 'three';
import type { SeededRng } from '@arturo/game-core';
import { Circuit, CROSS_SECTION, EDGE, GAP, RAMP, ROAD, THERMAL } from '../track/Circuit';
import { bake, box, group, Paper, solid } from './geometry';

const cream = 0xfff6d9, coral = 0xf05138, ink = 0x223447, gold = 0xffb71b;
const sides = [-1, 1];

function pavement(scene: T.Scene, track: Circuit) {
  const paper = new Paper();
  for (let i = 0; i < track.length; i++) {
    if (track.gap(i)) continue;
    const f = track.frame(i), g = track.frame(i + 1);
    const strip = (color: number, left: number, right: number, h: number) => {
      paper.quad(color, f.at(left, h), f.at(right, h), g.at(left, h), g.at(right, h));
    };
    const surface = track.surface(i, 0);
    const ramp = surface === 'ramp';
    for (let j = 1; j < CROSS_SECTION.length - 2; j++) {
      strip(ramp ? 0x1479d4 : 0x838991, CROSS_SECTION[j], CROSS_SECTION[j + 1], 0);
    }
    for (const sign of sides) {
      strip(i % 12 < 6 ? 0x9fc66d : 0xaace74, sign < 0 ? -EDGE : ROAD, sign < 0 ? -ROAD : EDGE, 0);
      strip(i % 6 < 3 ? coral : cream, sign * 9.55, sign * ROAD, 0.02);
      strip(ink, sign * 9.38, sign * 9.55, 0.025);
      strip(ramp ? gold : cream, sign * 9.12, sign * 9.38, 0.03);
      if (i % 7 < 4 && !ramp) strip(0xece9d9, sign * 3.34, sign * 3.53, 0.021);
      if (i % 16 < 8) strip(0xcedb82, sign * 13.7, sign * 15.4, 0.021);
      const x = EDGE * sign;
      const bridge = Math.abs(i - (track.lip - 52)) <= 25;
      paper.quad(0xd59d68, f.at(x), g.at(x), f.at(x, -0.75), g.at(x, -0.75));
      paper.quad(bridge ? 0x864a36 : 0xae7158, f.at(x, -0.75), g.at(x, -0.75),
        f.at(x, bridge ? -1.3 : -40), g.at(x, bridge ? -1.3 : -40));
    }
    if (surface === 'ice') {
      strip(i % 8 ? 0x78deff : 0xaff6ff, -7, 7, 0.046);
      for (const side of sides) strip(cream, side * 6.7, side * 7, 0.05);
      if (i % 3 === 0) paper.triangle(0xd2fbff, f.at(-5 + i % 9, 0.07),
        f.at(-2 + i % 9, 0.07), g.at(-4 + i % 9, 0.07));
    }
    if (surface === 'boost') {
      strip(0xf7701a, -5, 5, 0.05);
      for (const side of sides) strip(gold, side * 4.5, side * 5, 0.06);
    }
    if (i <= 1) {
      for (let n = -9; n < 9; n++) strip((n + i) % 2 ? ink : cream, n, n + 1, 0.05);
    }
  }
  function arrow(i: number, width: number, color: number) {
    const a = track.frame(i), b = track.frame(i + 1), c = track.frame(i + 2), d = track.frame(i + 3);
    for (const side of sides) paper.quad(color, a.at(width * side, 0.09), c.at(0, 0.09),
      b.at(width * side, 0.09), d.at(0, 0.09));
  }
  for (const i of track.boosts) {
    arrow(i, 4.5, 0xffdd31);
    arrow(i + 3, 4.5, cream);
  }
  for (let i = track.lip - RAMP + 1; i < track.lip - 2; i += 5) arrow(i, 8, gold);
  for (let i = 28; i < track.length; i += 43) {
    if (track.surface(i, 0) === 'road' && track.surface(i + 3, 0) === 'road') arrow(i, 1.65, 0xd7d9d4);
  }
  for (const end of [track.lip, track.lip + GAP]) {
    const f = track.frame(end);
    paper.quad(0xc78258, f.at(-EDGE), f.at(EDGE), f.at(-EDGE, -40), f.at(EDGE, -40));
  }
  scene.add(paper.mesh());
}

function fixtures(world: T.Group, track: Circuit) {
  const gate = group(world);
  gate.position.copy(track.frame(1).center);
  for (const sign of sides) {
    box(gate, ink, sign * 11.6, 4.7, 0, 1.35, 9.4, 1.25);
    box(gate, coral, sign * 11.6, 1.5, 0, 2, 3, 2);
    box(gate, cream, sign * 11.6, 5.2, 0, 1.44, 2.8, 1.36);
    for (const x of [-21, 21]) box(world, 0xa56245, x, 6, sign * 11, 3, 13, 3);
  }
  box(gate, ink, 0, 9.1, 0, 25.8, 2.4, 1.4);
  box(gate, coral, 0, 10.48, 0, 26.4, 0.53, 1.62);
  for (let x = -12; x < 12; x++) {
    box(gate, cream, x + 0.5, x % 2 ? 9.6 : 8.6, 0, 1, 1, 1.43);
  }
  for (let i = 0; i < track.length; i += 8) {
    if (track.gap(i)) continue;
    const frame = track.frame(i);
    for (const side of sides) {
      const rail = group(world);
      rail.position.copy(frame.at(13.8 * side));
      rail.rotation.y = -frame.yaw;
      box(rail, ink, 0, 0.66, 0, 0.28, 1.9, 0.32);
      box(rail, cream, 0, 1.47, 0, 0.39, 0.48, 0.4);
      if (side * frame.bank < -0.145 && i % 16 === 0) {
        const board = group(rail, 0, 2.88);
        board.rotation.y = -side * 0.55;
        box(board, ink, 0, 0, 0, 6, 2.6, 0.22);
        box(board, gold, 0, 0, 0.13, 5.74, 2.34, 0.1);
        for (const x of [-1.72, 0, 1.72]) for (const j of sides) {
          box(board, ink, x, j * 0.45, 0.25, 0.58, 1.38, 0.12).rotation.z = -side * j * 0.76;
        }
      } else if (i % 24 === 0 || Math.abs(i - track.lip + 9) < 10) {
        const color = i % 48 ? 0x008f9d : coral;
        box(rail, ink, 0, 3, 0, 0.11, 6, 0.11);
        box(rail, color, side * 0.9, 4.3, 0, 1.75, 3.5, 0.12);
        box(rail, cream, side * 0.9, 3.2, 0, 1.77, 0.34, 0.13);
      }
    }
  }
  for (const ring of track.rings) {
    const hoop = group(world);
    hoop.position.copy(ring.center);
    hoop.rotation.y = Math.PI / 2;
    solid(hoop, new T.TorusGeometry(ring.radius, 0.42, 8, 32), gold);
    solid(hoop, new T.TorusGeometry(ring.radius, 0.12, 6, 32), cream, 0, 0, 0.36);
    for (let i = 0; i < 12; ++i) {
      const marker = group(hoop);
      marker.rotation.z = i * Math.PI / 6;
      box(marker, i % 3 ? 0xffec6f : 0xff7822, 0, ring.radius, 0.11, 0.52, 1.12, 0.78);
    }
  }
}

function landscape(scene: T.Scene, world: T.Group, track: Circuit, rng: SeededRng) {
  const sky = document.createElement('canvas');
  sky.width = 4;
  sky.height = 512;
  const ctx = sky.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 350);
  gradient.addColorStop(0, '#67c9eb');
  gradient.addColorStop(0.65, '#d7f4ed');
  gradient.addColorStop(1, '#ffeace');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 512);
  const texture = new T.CanvasTexture(sky);
  texture.colorSpace = T.SRGBColorSpace;
  scene.background = texture;
  scene.fog = new T.FogExp2(0xccebea, 0.006);
  box(world, 0x55bbcc, -70, -12, 0, 1400, 1, 1400);
  for (let i = 0; i < 64; ++i) {
    const a = i * 2.4, r = rng.range(285, 395);
    const x = -90 + r * Math.cos(a), z = r * Math.sin(a);
    const h = rng.range(42, 135);
    solid(world, new T.CylinderGeometry(11, 68, h, 7), rng.pick([0x6199a0, 0x85b2a1, 0x679388]), x, h * 0.5 - 16, z);
    if (i % 2) {
      const c = group(world, x * 0.72, rng.range(27, 73), z * 0.72);
      for (let j = -1; j <= 1; j++) solid(c, new T.DodecahedronGeometry(j ? 7 : 10), 0xfffdf0,
        12 * j, j ? 0 : 4, 0).scale.set(1.47, 0.75, 1);
    }
  }
  // Flat-topped, layered cliff blocks leave the entire jump corridor clear.
  for (let i = 0; i < 150; i++) {
    const x = rng.range(-310, 120), z = rng.range(-135, 174);
    const r = rng.range(5, 19);
    if (track.frames.some(f => f.center.distanceToSquared(new T.Vector3(x, f.center.y, z)) < (r + 17) ** 2)) continue;
    const h = rng.range(12, 48);
    solid(world, new T.CylinderGeometry(r, r * 1.2, h, 7), rng.pick([0xe1a776, 0xc98e69, 0xda9062]), x, h / 2 - 13, z);
    solid(world, new T.CylinderGeometry(r, r, 2.2, 7), 0xaec969, x, h - 12, z);
  }
  for (let i = 10; i < track.length; i += 11) {
    if (Math.abs(i - track.lip + 52) < 28 || i < 82 && i > 30 || i > track.lip - 22 && i < track.lip + GAP + 12) continue;
    const p = track.frame(i).at(15.3 * rng.pick(sides));
    const h = rng.range(3.2, 8.4);
    box(world, 0x825c40, p.x, p.y + 0.9, p.z, 0.65, 2.4, 0.65);
    for (let j = 0; j < 2; j++) solid(world, new T.ConeGeometry(h * (0.32 - j * 0.063), h * 0.73, 7),
      j ? 0x4ea97d : 0x268675, p.x, p.y + 1.6 + h * (0.3 + j * 0.29), p.z);
  }
}

export function buildCourse(scene: T.Scene, track: Circuit, rng: SeededRng) {
  pavement(scene, track);
  const world = group(scene);
  fixtures(world, track);
  landscape(scene, world, track, rng);
  bake(world);
  const wind = group(scene);
  wind.position.copy(track.frame(track.lip + (THERMAL[0] + THERMAL[1]) / 2).center);
  const curls = Array.from({ length: 5 }, (_, i) => {
    const arc = solid(wind, new T.TorusGeometry(5 + i * 0.18, 0.075, 4, 28, 4.4), 0xfff6c6);
    arc.rotation.x = Math.PI / 2;
    return arc;
  });
  return (time: number) => {
    wind.rotation.y = time * 2;
    curls.forEach((arc, i) => {
      arc.position.y = (i * 3 + time * 6) % 15 - 9;
      arc.rotation.z = i * 2.5;
    });
  };
}
