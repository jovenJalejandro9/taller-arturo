export const floor = 606;
export const sling = { x: 275, y: 418 };
export const worlds = [
  { title: 'Bosque de Cartón', bg: 'bg_paper_world1' },
  { title: 'Cueva de Papel Vegetal', bg: 'bg_paper_world0' },
  { title: 'Fortaleza del Volcán', bg: 'bg_paper_world4' },
] as const;
export const heroes = ['rex', 'raptor', 'estego'] as const;
export type Hero = typeof heroes[number];
export type Block = 'wood' | 'ice' | 'stone' | 'tnt';
export type Piece = { kind: Block | 'target'; x: number; y: number; w: number; h: number };

// All heights are measured from the supporting surface. Adjacent storeys
// share an exact edge so the solver never needs to eject overlapping pieces.
export function castle(level: number) {
  const pieces: Piece[] = [];
  function put(kind: Piece['kind'], x: number, base: number, w: number, h: number) {
    pieces.push({ kind, x, y: floor - base - h / 2, w, h });
  }
  const guest = (x: number, base: number) => put('target', x, base, 62, 54);
  const crate = (x: number, base = 0) => put('tnt', x, base, 64, 64);
  const beam = (kind: Block, x: number, base: number, width: number) => put(kind, x, base, width, 28);
  function arch(x: number, base: number, width: number, posts: Block, roof: Block, height = 100) {
    for (const sign of [-1, 1]) put(posts, x + sign * (width / 2 - 25), base, 32, height);
    beam(roof, x, base + height, width);
    return base + height + 28;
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
    case 4: { // Crystal bell
      const base = arch(988, 0, 284, 'ice', 'wood', 120);
      crate(901);
      guest(1024, 0);
      guest(988, arch(988, base, 206, 'ice', 'ice', 116));
      break;
    }
    case 5: { // Twins joined by a fuse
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
    case 6: { // Lantern
      const deck = arch(968, 0, 350, 'wood', 'ice');
      crate(866);
      guest(968, 0);
      crate(1070);
      const mid = arch(968, deck, 256, 'ice', 'wood', 86);
      guest(968, deck);
      guest(968, arch(968, mid, 174, 'ice', 'ice', 80));
      break;
    }
    case 7: { // Stone gate on explosive feet
      crate(858);
      crate(1086);
      guest(972, 0);
      beam('stone', 972, 64, 316);
      const deck = arch(972, 92, 274, 'wood', 'stone', 118);
      guest(972, 92);
      guest(972, arch(972, deck, 166, 'ice', 'wood', 84));
      break;
    }
    case 8: { // Keep with a low powder room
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
    case 9: { // Caldera
      for (const x of [858, 1082]) {
        crate(x - 54);
        crate(x + 54);
        beam('wood', x, 64, 180);
        arch(x, 92, 180, 'stone', 'wood', 92);
        guest(x, 92);
      }
      beam('stone', 970, 212, 358);
      guest(970, arch(970, 240, 236, 'wood', 'stone', 86));
      crate(970, 240);
      break;
    }
  }
  return pieces;
}
