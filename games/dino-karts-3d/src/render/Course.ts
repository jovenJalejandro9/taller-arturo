import * as T from 'three';
import type { SeededRng } from '@arturo/game-core';
import { Circuit, CROSS_SECTION, EDGE, RAMP, ROAD } from '../track/Circuit';
import { bake, box, group, Paper, solid } from './geometry';
import { scenery } from './Scenery';
import type { Materials } from './materials';
import { lightShafts, makeMagma, makeSky, makeWater, Shoreline, waterLevel } from './shaders';

const cream = 0xfff6d9, coral = 0xf05138, ink = 0x223447, gold = 0xffbd30;
const sides = [-1, 1];
const bridgeHalfSpan = 37;
const palette = {
  valle: { fog: 0x8ddedf, sky: 0x18abea, glow: 1, density: 0.0058, road: 0xd5a36d, edge: 0x86c555, trim: 0xbad853, kerb: coral },
  cueva: { fog: 0x382e65, sky: 0x161330, glow: 0, density: 0.013, road: 0x616792, edge: 0x514278, trim: 0x7972a5, kerb: 0x146ba6 },
  playa: { fog: 0x9fe5fa, sky: 0x008df1, glow: 1.3, density: 0.0048, road: 0xe7be82, edge: 0xffe6a1, trim: 0xffc588, kerb: 0x008eaa },
  crater: { fog: 0xac4c59, sky: 0x361f43, glow: 0.21, density: 0.0061, road: 0x493749, edge: 0x734457, trim: 0xff9a27, kerb: 0xcc3118 },
};

function pavement(scene: T.Scene, track: Circuit, m: Materials, shore: Shoreline) {
  const paletteId = palette[track.id], volcanic = track.id === 'crater';
  const kraft = new Paper(), card = new Paper(), flute = new Paper(), stitched = new Paper();
  const ice = new Paper(), foil = new Paper(), turbo = new Paper();
  for (let i = 0; i < track.length; i++) {
    if (track.gap(i)) continue;
    const f = track.frame(i), g = track.frame(i + 1);
    const strip = (paper: Paper, color: number, left: number, right: number, h: number) => {
      const seam = paper === stitched;
      const scale = seam ? 2 : 4;
      paper.quad(color, f.at(left, h), f.at(right, h), g.at(left, h), g.at(right, h),
        seam ? 0 : left / scale, i / scale, seam ? 1 : right / scale, (i + 1) / scale);
    };
    const surface = track.surface(i, 0), ramp = surface === 'ramp';
    const bridge = volcanic || track.bridge !== undefined && Math.abs(i - track.bridge) <= bridgeHalfSpan;
    for (let j = 1; j < CROSS_SECTION.length - 2; j++) {
      strip(kraft, ramp ? 0x168dd6 : paletteId.road, CROSS_SECTION[j], CROSS_SECTION[j + 1], 0);
    }
    for (const sign of sides) {
      strip(card, paletteId.edge, sign * ROAD, sign * EDGE, 0);
      strip(stitched, i % 6 < 3 ? paletteId.kerb : cream, sign * 9.55, sign * ROAD, 0.02);
      strip(card, 0x824a33, sign * 9.38, sign * 9.55, 0.025);
      strip(ramp || volcanic ? foil : card, ramp || volcanic ? gold : cream, sign * (volcanic ? 8.92 : 9.12), sign * 9.38, 0.03);
      if (i % 7 < 4 && !ramp) strip(card, 0xffe6b7, sign * 3.34, sign * 3.53, 0.021);
      if (i % 2 === 0) strip(card, 0xfff3bf, sign * 8.76, sign * 8.86, 0.028);
      strip(volcanic ? foil : card, paletteId.trim, sign * 14.8, sign * 15.95, 0.013);
      const x = EDGE * sign;
      const side = (paper: Paper, color: number, top: number, base: number) => {
        paper.quad(color, f.at(x, top), g.at(x, top), f.at(x, base), g.at(x, base),
          i / 3, 0, (i + 1) / 3, (top - base) / 3);
      };
      side(volcanic ? foil : card, paletteId.trim, 0, -0.16);
      side(flute, volcanic ? 0x682f3e : 0xe9b572, -0.16, -0.95);
      side(kraft, 0x774632, -0.95, -1.16);
      if (!bridge) {
        side(kraft, track.id === 'cueva' ? 0x332753 : 0xb47250, -1.16, -40);
        shore.polygon([f.at(x), g.at(x), g.at(x - sign), f.at(x - sign)]);
      }
    }
    if (bridge) {
      kraft.quad(0x75452f, f.at(-EDGE, -1.16), f.at(EDGE, -1.16), g.at(-EDGE, -1.16),
        g.at(EDGE, -1.16), -4, i / 4, 4, (i + 1) / 4);
    }
    const pad = i - track.cut.start, side = track.cut.side;
    if (pad >= -8 && pad < 0) {
      strip(turbo, 0x00889e, 4.7 * side, 9.2 * side, 0.093);
      for (const x of [4.7, 9.0]) strip(foil, gold, x * side, (x + 0.2) * side, 0.103);
      if (pad % 3 === 0) {
        const tip = track.frame(i + 2).at(8.7 * side, 0.13);
        turbo.triangle(cream, f.at(5.3 * side, 0.13), f.at(8.3 * side, 0.13), tip);
        turbo.triangle(cream, g.at(5.3 * side, 0.13), f.at(5.3 * side, 0.13), tip);
      }
    }
    if (surface === 'ice') {
      strip(ice, 0x49caed, -7, 7, 0.046);
      for (const side of sides) strip(ice, 0xd6fcff, side * 6.7, side * 7, 0.05);
      if (i % 3 === 0) ice.triangle(0xd2fbff, f.at(-5 + i % 9, 0.07),
        f.at(-2 + i % 9, 0.07), g.at(-4 + i % 9, 0.07));
    }
    if (surface === 'boost') {
      strip(turbo, 0xff5715, -5, 5, 0.05);
      for (const side of sides) strip(foil, gold, side * 4.5, side * 5, 0.06);
    }
    if (i <= 1) {
      for (let n = -9; n < 9; n++) strip(card, (n + i) % 2 ? ink : cream, n, n + 1, 0.05);
    }
  }
  function arrow(paper: Paper, i: number, width: number, color: number) {
    const a = track.frame(i), b = track.frame(i + 1), c = track.frame(i + 2), d = track.frame(i + 3);
    for (const side of sides) paper.quad(color, a.at(width * side, 0.09), c.at(0, 0.09),
      b.at(width * side, 0.09), d.at(0, 0.09));
  }
  for (const i of track.boosts) {
    arrow(turbo, i, 4.5, 0xffc31c);
    arrow(turbo, i + 3, 4.5, cream);
  }
  for (let i = track.lip - RAMP + 1; i < track.lip - 2; i += 5) arrow(foil, i, 8, 0xffdc50);
  for (let i = 28; i < track.length; i += 43) {
    if (track.surface(i, 0) === 'road' && track.surface(i + 3, 0) === 'road') arrow(card, i, 1.65, 0xffe0ab);
  }
  const ends = [track.lip, track.lip + track.spec.gap];
  if (track.bridge !== undefined && !volcanic) ends.push(track.bridge - bridgeHalfSpan, track.bridge + 1 + bridgeHalfSpan);
  for (const end of ends) {
    const f = track.frame(end);
    for (let j = 0; j < (volcanic ? 1 : 10); j++) {
      const y = -4 * j - (end < track.lip ? 1.16 : 0);
      flute.quad(j % 2 ? 0xa45537 : 0xd38f56, f.at(-EDGE, y - 0.23), f.at(EDGE, y - 0.23),
        f.at(-EDGE, y - 4), f.at(EDGE, y - 4), 0, 0, 8, 1);
      card.quad(0xf7c583, f.at(-EDGE, y), f.at(EDGE, y), f.at(-EDGE, y - 0.23),
        f.at(EDGE, y - 0.23), 0, 0, 8, 0.06);
    }
    shore.polygon([f.at(-EDGE), f.at(EDGE), f.at(EDGE).addScalar(0.1), f.at(-EDGE).addScalar(0.1)]);
  }
  for (const [stock, mat] of [[kraft, m.kraft], [card, m.card], [stitched, m.stitched],
    [flute, m.flute], [foil, m.gold], [ice, m.ice], [turbo, m.turbo]] as const) {
    const mesh = stock.mesh(mat);
    mesh.castShadow = stock === kraft || stock === flute;
    scene.add(mesh);
  }
}

function bridge(scene: T.Scene, m: Materials, shore: Shoreline) {
  const wood = group(scene), brass = group(scene);
  for (const side of sides) {
    const z = side * 12.5;
    for (const x of [-21, 21]) {
      box(wood, 0xb16c45, x, 1, z, 3.6, 23, 3.6);
      box(wood, 0x71412f, x, -6.9, z, 4.9, 3.1, 4.9);
      box(wood, 0xf4c078, x, -5.3, z, 5, 0.43, 5);
      box(brass, gold, x, 10.1, z, 3.8, 0.6, 3.8);
      for (const dx of sides) {
        box(wood, 0x92512c, x + dx * 3.4, 8.7, z, 1.34, 10.3, 2.5).rotation.z = -dx * 0.79;
      }
      shore.polygon([[-1,-1], [1,-1], [1,1], [-1,1]].map(([u, v]) => new T.Vector3(x + u * 2.45, 0, z + v * 2.45)));
    }
    box(wood, 0x874732, 0, 12.22, z, bridgeHalfSpan * 2 + 1, 1.25, 3.82);
    box(wood, 0xe2a461, 0, 11.84, z, bridgeHalfSpan * 2 + 1, 0.36, 4);
    box(wood, 0xc07742, 0, 14.87, side * 15.6, bridgeHalfSpan * 2 + 1, 0.48, 0.65);
    box(brass, gold, 0, 15.16, side * 15.6, bridgeHalfSpan * 2 + 1, 0.15, 0.77);
    for (let x = -36; x <= 36; x += 4) {
      box(wood, 0x804531, x, 14.65, side * 15.6, 0.75, 1.85, 0.75);
      box(brass, gold, x, 15.62, side * 15.6, 0.84, 0.2, 0.84);
    }
  }
  bake(wood, m.flute, 5);
  bake(brass, m.gold);
}

function fixtures(scene: T.Scene, track: Circuit, m: Materials) {
  const world = group(scene), flags = group(scene), frames = group(scene), rings = group(scene);
  const gate = group(world);
  gate.position.copy(track.frame(1).center);
  for (const sign of sides) {
    box(gate, ink, sign * 11.6, 4.7, 0, 1.35, 9.4, 1.25);
    box(gate, coral, sign * 11.6, 1.5, 0, 2, 3, 2);
    box(gate, cream, sign * 11.6, 5.2, 0, 1.44, 2.8, 1.36);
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
      if (track.insideCut(i, side)) continue;
      const rail = group(world);
      rail.position.copy(frame.at(13.8 * side));
      rail.rotation.y = -frame.yaw;
      box(rail, ink, 0, 0.66, 0, 0.28, 1.9, 0.32);
      box(rail, cream, 0, 1.47, 0, 0.39, 0.48, 0.4);
      if (side * frame.bank < -0.145 && i % 16 === 0) {
        const board = group(rail, 0, 2.88);
        board.rotation.y = -side * 0.55;
        const rim = group(frames);
        board.updateWorldMatrix(true, false);
        board.matrixWorld.decompose(rim.position, rim.quaternion, rim.scale);
        box(rim, gold, 0, 0, 0, 6.25, 2.85, 0.23, 0.1);
        box(board, ink, 0, 0, 0.13, 6, 2.6, 0.18, 0.08);
        box(board, 0x176c74, 0, 0, -0.13, 6, 2.6, 0.18, 0.08);
        for (const x of [-1.72, 0, 1.72]) box(board, cream, x, 0, -0.23, 1.02, 1.02, 0.12).rotation.z = Math.PI / 4;
        for (const x of [-1.72, 0, 1.72]) for (const j of sides) {
          box(board, 0xffdb4d, x, j * 0.45, 0.25, 0.58, 1.38, 0.12).rotation.z = -side * j * 0.76;
        }
      } else if (i % 24 === 0 || Math.abs(i - track.lip + 9) < 10) {
        const flag = group(flags);
        flag.position.copy(rail.position);
        flag.rotation.y = rail.rotation.y;
        const color = i % 48 ? 0x00989d : coral;
        box(rail, ink, 0, 3, 0, 0.11, 6, 0.11);
        box(flag, color, side * 0.9, 4.3, 0, 1.75, 3.5, 0.12);
        box(rail, cream, side * 0.9, 3.2, 0, 1.77, 0.34, 0.13);
        box(rail, cream, side * 0.9, 4.73, 0, 0.79, 0.79, 0.14).rotation.z = Math.PI / 4;
        box(rail, color, side * 0.9, 4.73, 0, 0.4, 0.4, 0.15).rotation.z = Math.PI / 4;
      }
    }
  }
  for (const ring of track.rings) {
    const hoop = group(rings);
    hoop.position.copy(ring.center);
    hoop.rotation.y = -track.frame(ring.index).yaw;
    solid(hoop, new T.TorusGeometry(ring.radius, 0.41, 10, 48), 0xff9312);
    solid(hoop, new T.TorusGeometry(ring.radius, 0.112, 6, 48), cream, 0, 0, 0.38);
    for (let i = 0; i < 12; ++i) {
      const marker = group(hoop);
      marker.rotation.z = i * Math.PI / 6;
      box(marker, i % 3 ? 0xffec6f : ring.shortcut ? 0x00ffca : 0xff7022, 0, ring.radius, 0.11, 0.52, 1.12, 0.78);
    }
  }
  bake(world, m.card);
  bake(flags, m.stitched, 0);
  bake(frames, m.gold);
  bake(rings, m.hoop);
}

function pine(world: T.Group, base: T.Vector3, height: number, rng: SeededRng) {
  const tree = group(world);
  tree.position.copy(base);
  tree.rotation.y = rng.range(0, Math.PI);
  box(tree, 0x805034, 0, height * 0.18, 0, 0.57, height * 0.46, 0.57);
  const colors = rng.pick([[0x166256, 0x278969, 0x64b14d], [0x1e676e, 0x239687, 0x5ac599], [0x4e893a, 0x80b236, 0xc3d346]]);
  for (let layer = 0; layer < 3; layer++) {
    const radius = height * (0.32 - layer * 0.055);
    const cone = new T.ConeGeometry(radius, height * 0.5, 14);
    const p = cone.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      if (Math.cos(7 * Math.atan2(p.getX(i), p.getZ(i))) < 0 && p.getY(i) < 0) {
        p.setXYZ(i, p.getX(i) * 0.63, p.getY(i) + height * 0.046, p.getZ(i) * 0.63);
      }
    }
    cone.computeVertexNormals();
    solid(tree, cone, colors[layer], 0, height * (0.46 + layer * 0.17)).rotation.y = layer * 0.2;
  }
}

function landscape(scene: T.Scene, track: Circuit, m: Materials, shore: Shoreline, rng: SeededRng) {
  const far = group(scene), cliffs = group(scene), trees = group(scene);
  for (let i = 0; i < 64; ++i) {
    const a = i * 2.4, r = rng.range(295, 398);
    const x = -90 + r * Math.cos(a), z = r * Math.sin(a);
    const h = rng.range(40, 122);
    const color = rng.pick([0x387e91, 0x489c81, 0x4ea2a4]);
    solid(far, new T.CylinderGeometry(4, 65, h, 7), color, x, h * 0.5 - 16, z);
    solid(far, new T.CylinderGeometry(4, 18, h * 0.21, 7), cream, x, h * 0.895 - 15.6, z);
    if (i % 2) {
      const c = group(far, x * 0.72, rng.range(35, 75), z * 0.72);
      for (let j = -1; j <= 1; j++) solid(c, new T.DodecahedronGeometry(j ? 7 : 10), 0xfffdf0,
        12 * j, j ? 0 : 4, 0).scale.set(1.47, 0.75, 1);
    }
  }
  bake(far, m.card, 15);
  far.children[0].castShadow = far.children[0].receiveShadow = false;

  // Layered cutouts stay clear of both decks and the full flight corridor.
  for (let i = 0; i < 162; i++) {
    const x = rng.range(-310, 120), z = rng.range(-135, 174), r = rng.range(5, 19);
    if (track.frames.some(f => (f.center.x - x) ** 2 + (f.center.z - z) ** 2 < (r + 17) ** 2)) continue;
    if (track.cut.launch.clone().lerp(track.cut.landing, 0.5).distanceTo(new T.Vector3(x, 8, z)) < r + 39) continue;
    const h = rng.range(12, 42), radius = r * 1.15;
    // Leave the channel alongside the lower deck open up to the trestle.
    if (Math.abs(x) < bridgeHalfSpan + r && Math.abs(z) < 51 + r) continue;
    solid(cliffs, new T.CylinderGeometry(r, radius, h, 8), rng.pick([0xd99459, 0xb06644, 0xcc784c]), x, h / 2 - 13, z);
    solid(cliffs, new T.CylinderGeometry(r + 0.4, r + 0.4, 0.64, 8), 0xf3b670, x, h - 13.42, z);
    solid(trees, new T.CylinderGeometry(r, r * 1.04, 1.3, 8), 0x97be4f, x, h - 12.44, z);
    // Exposed layers of kraft between folded grass and the waterline.
    for (let j = 1; j <= 3; j++) {
      const ledge = r * (1.025 + j * 0.0375);
      solid(cliffs, new T.CylinderGeometry(ledge, ledge, 0.34, 8), 0xe7a863, x, h * (1 - j / 4) - 13, z);
      solid(cliffs, new T.CylinderGeometry(ledge, ledge, 0.42, 8), 0x90412e, x, h * (1 - j / 4) - 13.38, z);
    }
    if (i % 3) pine(trees, new T.Vector3(x, h - 11.9, z), rng.range(4.5, 12), rng);
    shore.polygon(Array.from({ length: 8 }, (_, j) => new T.Vector3(
      x + Math.sin(j * Math.PI / 4) * radius, 0, z + Math.cos(j * Math.PI / 4) * radius)));
  }
  const verge = new Paper();
  for (let i = 3; i < track.length; i += 3) {
    if (track.gap(i) || Math.abs(i - track.lip + 52) <= bridgeHalfSpan || i > 34 && i < 78) continue;
    const frame = track.frame(i);
    const sign = rng.pick(sides);
    if (track.insideCut(i, sign)) continue;
    if (i % 9 === 0 && (i < track.lip - 22 || i > track.lip + track.spec.gap + 12)) {
      pine(trees, frame.at(15.45 * sign, -0.3), rng.range(4.6, 9.5), rng);
    }
    const p = frame.at(rng.range(11.5, 15.8) * sign, -0.05);
    for (let j = -2; j <= 2; j++) {
      const v = new T.Vector3(j * 0.42, rng.range(0.48, 1.22) - Math.abs(j) * 0.12, rng.range(-0.4, 0.4));
      const tip = p.clone().add(v), mid = v.multiplyScalar(0.54).add(p);
      const left = mid.clone().add(new T.Vector3(-0.22, 0, -0.1));
      const right = mid.clone().add(new T.Vector3(0.22, 0, -0.1));
      verge.triangle(0x42913e, p, left, tip);
      verge.triangle(0x79b52c, p, tip, right);
    }
    if (i % 4 === 0) {
      const flower = group(trees, p.x, p.y + 0.83, p.z);
      flower.rotation.y = -frame.yaw;
      const petal = rng.pick([cream, 0xff6a46, 0xffb328]);
      for (let n = 0; n < 5; n++) {
        const a = n * Math.PI * 0.4;
        solid(flower, new T.IcosahedronGeometry(0.25), petal, Math.cos(a) * 0.32, Math.sin(a) * 0.32);
      }
      solid(flower, new T.IcosahedronGeometry(0.26), gold, 0, 0, 0.1);
    }
  }
  scene.add(verge.mesh(m.card));
  bake(trees, m.card, 4);
  bake(cliffs, m.flute, 11);
}

export function buildCourse(scene: T.Scene, circuit: Circuit, rng: SeededRng, m: Materials) {
  // Reflect every decorative mesh together, including asymmetric seeded
  // cutouts. Physics uses the corresponding right-handed mirrored frames.
  const track = circuit.mirror ? new Circuit(circuit.id) : circuit;
  const colors = palette[track.id];
  const fog = new T.FogExp2(colors.fog, colors.density);
  scene.fog = fog;
  scene.add(makeSky(fog, colors.sky, colors.glow));
  const diorama = new T.Scene();
  scene.add(diorama);
  const shore = new Shoreline();
  pavement(diorama, track, m, shore);
  fixtures(diorama, track, m);
  if (track.id === 'valle') {
    diorama.add(lightShafts());
    bridge(diorama, m, shore);
    landscape(diorama, track, m, shore, rng);
  }
  const animate = scenery(diorama, track, m, rng, shore);
  diorama.scale.x = circuit.mirror ? -1 : 1;

  const water = makeWater(fog, shore, circuit.mirror);
  const river = new T.Mesh(new T.PlaneGeometry(930, 760, 372, 304), water);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, waterLevel, 0);
  river.receiveShadow = true;
  scene.add(river);
  let magma: T.ShaderMaterial | undefined;

  const winds = track.spec.thermals.flatMap(([start, end]) => [0, track.shortcutLane].map(lane => {
    const wind = group(diorama);
    wind.position.copy(track.frame(track.lip + (start + end) / 2).at(lane));
    const curls = Array.from({ length: 5 }, (_, i) => {
      const arc = solid(wind, new T.TorusGeometry((lane ? 3.2 : 5) + i * 0.18, 0.055, 4, 28, 4.4),
        lane ? 0x83ffde : 0xfff6c6);
      arc.rotation.x = Math.PI / 2;
      arc.castShadow = false;
      return arc;
    });
    return { wind, curls, start };
  }));
  return {
    setMagma(active: boolean) { river.material = active ? (magma ??= makeMagma(fog)) : water; },
    update(time: number) {
      river.material.uniforms.t.value = time;
      animate?.(time);
      for (const { wind, curls, start } of winds) {
        wind.rotation.y = time * 2;
        curls.forEach((arc, i) => {
          arc.position.y = (i * 3 + time * 6) % 15 - 9 + start * 0.067;
          arc.rotation.z = i * 2.5;
        });
      }
    },
    dispose() {
      const shared = new Set<T.Material>(Object.values(m));
      scene.traverse(node => {
        if (node instanceof T.Mesh) {
          node.geometry.dispose();
          if (!shared.has(node.material)) node.material.dispose();
          if (node instanceof T.InstancedMesh) node.dispose();
        }
      });
      water.uniforms.banks.value.dispose();
      water.dispose();
      magma?.dispose();
      scene.clear();
    },
  };
}
