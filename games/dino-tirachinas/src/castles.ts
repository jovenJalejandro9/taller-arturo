import { SeededRng } from '@arturo/game-core';

export const floor = 606;
export const sling = { x: 275, y: 418 };
export const worlds = [
  { title: 'Bosque de Cartón', bg: 'bg_paper_world1' },
  { title: 'Cueva de Papel Vegetal', bg: 'bg_paper_world0' },
  { title: 'Fortaleza del Volcán', bg: 'bg_paper_world4' },
] as const;
export const heroes = ['rex', 'raptor', 'estego', 'huevo', 'trini'] as const;
export type Hero = typeof heroes[number];
export const sprite = {
  rex: 'spr_paper_host0', raptor: 'spr_paper_host2', estego: 'spr_paper_host4',
  huevo: 'spr_paper_host1', trini: 'spr_paper_host3',
} as const;
export const difficulties = ['peque', 'aventurero', 'maestro'] as const;
export type Difficulty = typeof difficulties[number];
export type Block = 'wood' | 'ice' | 'stone' | 'tnt' | 'rubber' | 'balloon';
export type Shape = 'box' | 'column' | 'arch' | 'roof' | 'wheel' | 'balloon';
export type Plan = {
  kind: Block | 'target'; x: number; y: number; w: number; h: number; shape: Shape;
  boss?: boolean; rig?: 'rope' | 'pivot' | 'lift'; cargo?: boolean;
};

export const perWorld = 8;
export const levelCount = worlds.length * perWorld;

// Heights are measured up from the floor. Every storey returns its top edge.
export function castle(level: number, seed?: number) {
  const pieces: Plan[] = [];
  function put(kind: Plan['kind'], x: number, base: number, w: number, h: number, shape: Shape = 'box') {
    const plan: Plan = { kind, x, y: floor - base - h / 2, w, h, shape };
    pieces.push(plan);
    return plan;
  }
  const guest = (x: number, base = 0) => put('target', x, base, 62, 54);
  function king(x: number, base: number) {
    put('target', x, base, 82, 72).boss = true;
  }
  const crate = (x: number, base = 0) => put('tnt', x, base, 64, 64);
  const beam = (kind: Block, x: number, base: number, width: number) => put(kind, x, base, width, 28);
  const roof = (x: number, base: number, w: number, material: Block = 'wood') => put(material, x, base, w, 62, 'roof');
  const wheel = (x: number, base = 0) => put('stone', x, base, 66, 66, 'wheel');
  const bounce = (x: number) => put('rubber', x, 0, 122, 42);
  function arch(x: number, base: number, width: number, posts: Block, lintel: Block, height = 100) {
    for (const sign of [-1, 1]) put(posts, x + sign * (width / 2 - 25), base, 32, height, 'column');
    beam(lintel, x, base + height, width).shape = 'arch';
    return base + height + 28;
  }
  function hanging(x: number, base: number) {
    wheel(x, base).rig = 'rope';
  }
  function balance(x: number, base: number, width: number) {
    beam('stone', x, base, width).rig = 'pivot';
    for (const sign of [-1, 1]) guest(x + sign * (width / 2 - 52), base + 28);
  }
  function lift(x: number, base: number) {
    beam('wood', x, base, 186).rig = 'lift';
  }

  if (seed !== undefined) {
    // Two disjoint bays. Variation never changes the contact edge of the
    // next module, and a suspended payload always has room to fall.
    const rng = new SeededRng(seed);
    const materials = ['wood', 'ice', 'stone'] as const;
    const bays = [rng.int(790, 844), rng.int(1074, 1114)];
    if (rng.next() < .5) bays.reverse();
    const [a, b] = bays;
    const width = rng.int(174, 218);
    const deck = arch(a, 0, width, rng.pick(materials), rng.pick(materials), rng.int(96, 142));
    guest(a);
    if (rng.next() < .5) {
      crate(a, deck);
      guest(a, deck + 64);
    } else {
      guest(a, deck);
      roof(a, arch(a, deck, 168, rng.pick(materials), 'wood'), 160, rng.pick(materials));
    }
    const variant = rng.int(0, 3);
    if (variant === 0) {
      balance(b, 132, 212);
      crate(b);
      hanging(b, 278);
    } else {
      const porch = arch(b, 0, rng.int(172, 210), rng.pick(materials), 'ice', rng.int(90, 114));
      guest(b);
      if (variant === 1) lift(b, porch + rng.int(55, 96));
      if (variant === 2) { crate(b, porch); hanging(b, porch + 124); }
      if (variant === 3) guest(b, arch(b, porch, 162, 'ice', 'stone', rng.int(92, 130)));
    }
    if (rng.next() < .5) bounce(594);
    return pieces;
  }

  switch (level) {
    case 1: { // The tree house
      const balcony = arch(972, 0, 284, 'wood', 'wood', 118);
      guest(972, 0);
      const top = arch(972, balcony, 194, 'ice', 'wood');
      guest(972, top);
      break;
    }
    case 2: { // Steps
      const porch = arch(852, 0, 170, 'ice', 'wood');
      guest(852, porch);
      const ledge = arch(1058, 0, 216, 'wood', 'ice');
      guest(1058, 0);
      guest(1058, arch(1058, ledge, 176, 'wood', 'wood', 124));
      break;
    }
    case 3: { // Suspension bridge
      for (const x of [870, 1070]) {
        arch(x, 0, 192, 'wood', 'ice', 112);
        guest(x, 0);
      }
      beam('wood', 970, 140, 320);
      const top = arch(970, 168, 206, 'ice', 'ice', 124);
      guest(970, top);
      break;
    }
    // Forest: learn to remove a support, roll a wheel, then cut a cord.
    case 4: {
      const deck = arch(884, 0, 210, 'wood', 'wood', 126);
      guest(884);
      wheel(950, deck);
      guest(1100, arch(1100, 0, 174, 'wood', 'wood', 84));
      break;
    }
    case 5: {
      const porch = arch(950, 0, 320, 'wood', 'wood');
      guest(884);
      guest(1016);
      hanging(950, porch + 94);
      break;
    }
    case 6: {
      for (const x of [840, 1080]) {
        const top = arch(x, 0, 186, 'wood', 'wood', 122);
        guest(x);
        if (x === 840) hanging(x, top + 78);
        else roof(x, top, 180);
      }
      wheel(960);
      break;
    }
    case 7: {
      const top = arch(964, 0, 324, 'wood', 'wood');
      guest(964);
      crate(874);
      guest(1060, top);
      hanging(874, top + 114);
      break;
    }
    case 8: {
      for (const x of [766, 1134]) {
        guest(x);
        roof(x, arch(x, 0, 166, 'wood', 'wood', 146), 166);
      }
      const top = arch(950, 0, 192, 'wood', 'wood');
      crate(950);
      king(950, top);
      hanging(950, top + 130);
      break;
    }
    // Cavern: brittle floors, fuses, then the pivot and air lift.
    case 9: { // Crystal bell
      const base = arch(988, 0, 284, 'ice', 'wood', 120);
      crate(930);
      guest(1024, 0);
      guest(988, arch(988, base, 206, 'ice', 'ice', 116));
      break;
    }
    case 10: { // Twins joined by a fuse
      for (const x of [844, 1092]) {
        const base = arch(x, 0, 174, 'ice', 'ice');
        guest(x, 0);
        arch(x, base, 160, 'wood', 'ice');
      }
      crate(968);
      beam('ice', 968, 256, 320);
      guest(968, 284);
      break;
    }
    case 11: { // Lantern
      const deck = arch(968, 0, 350, 'wood', 'ice');
      crate(866);
      guest(968, 0);
      crate(1070);
      const mid = arch(968, deck, 256, 'ice', 'wood', 86);
      guest(968, deck);
      guest(968, arch(968, mid, 174, 'ice', 'ice', 80));
      break;
    }
    case 12: {
      balance(956, 140, 370);
      guest(956);
      roof(956, 168, 124, 'ice');
      break;
    }
    case 13: {
      balance(910, 180, 328);
      hanging(800, 284);
      crate(1020);
      guest(1158, arch(1158, 0, 160, 'ice', 'ice'));
      break;
    }
    case 14: {
      lift(966, 222);
      const top = arch(966, 0, 280, 'ice', 'wood');
      guest(966);
      crate(966, top);
      break;
    }
    case 15: {
      hanging(806, 248);
      crate(806, arch(806, 0, 186, 'ice', 'wood'));
      guest(806);
      lift(1082, 242);
      guest(1082);
      roof(1082, arch(1082, 0, 210, 'ice', 'ice'), 202, 'ice');
      break;
    }
    case 16: {
      balance(944, 138, 442);
      king(944, 166);
      crate(944);
      hanging(778, 272);
      lift(1108, 268);
      break;
    }
    // Volcano: armour, ricochets and compound mechanisms.
    case 17: { // Stone gate on explosive feet
      crate(858);
      crate(1086);
      guest(972, 0);
      beam('stone', 972, 64, 316);
      const deck = arch(972, 92, 274, 'wood', 'stone', 118);
      guest(972, 92);
      guest(972, arch(972, deck, 166, 'ice', 'wood', 84));
      break;
    }
    case 18: { // Keep with a low powder room
      const porch = arch(842, 0, 172, 'wood', 'wood', 90);
      crate(842);
      guest(842, porch);
      const base = arch(1050, 0, 224, 'stone', 'wood');
      guest(1050, 0);
      crate(985, base);
      crate(1115, base);
      beam('stone', 1050, base + 64, 214);
      guest(1050, arch(1050, 220, 184, 'wood', 'stone', 94));
      break;
    }
    case 19: {
      bounce(678);
      const top = arch(972, 0, 308, 'stone', 'stone');
      guest(972);
      guest(972, top);
      roof(972, arch(972, top, 210, 'wood', 'stone', 122), 210, 'ice');
      break;
    }
    case 20: {
      bounce(600);
      const top = arch(820, 0, 184, 'stone', 'wood');
      guest(820);
      wheel(870, top);
      crate(994);
      guest(1116, arch(1116, 0, 170, 'ice', 'stone', 160));
      hanging(994, 218);
      break;
    }
    case 21: {
      balance(830, 150, 260);
      crate(830);
      const top = arch(1086, 0, 224, 'stone', 'stone', 146);
      guest(1086);
      lift(1086, top + 62);
      break;
    }
    case 22: {
      const gate = arch(954, 0, 422, 'stone', 'stone');
      for (const x of [840, 1068]) {
        crate(x);
        guest(x, gate);
        hanging(x, gate + 138);
      }
      guest(954);
      wheel(954, gate);
      break;
    }
    case 23: {
      bounce(578);
      lift(800, 244);
      guest(800);
      crate(800, arch(800, 0, 190, 'stone', 'ice'));
      balance(1074, 138, 260);
      crate(1074);
      hanging(996, 280);
      break;
    }
    case 24: { // Caldera
      for (const x of [858, 1082]) {
        crate(x - 54);
        crate(x + 54);
        beam('wood', x, 64, 180);
        arch(x, 92, 180, 'stone', 'wood', 92);
        guest(x, 92);
      }
      beam('stone', 970, 212, 358);
      king(970, arch(970, 240, 236, 'wood', 'stone', 102));
      for (const x of [734, 1206]) {
        put('stone', x, 0, 48, 202, 'column');
        roof(x, 202, 62, 'wood');
      }
      hanging(788, 293);
      bounce(580);
      crate(970, 240);
      break;
    }
  }
  return pieces;
}
