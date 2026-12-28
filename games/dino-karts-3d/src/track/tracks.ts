export const trackIds = ['valle', 'cueva', 'playa', 'crater'] as const;
export type TrackId = typeof trackIds[number];
type XZ = [number, number];
interface TrackSpec {
  name: string;
  points: number[][];
  bank: XZ;
  banking: number;
  lip: XZ;
  gap: number;
  thermals: [number, number][];
  hoops: number[];
  ice: [number, number, number][];
  boosts: XZ[];
  bridge?: XZ;
  shortcutSide: number;
  cut: [number, number, number];
}

// The straight at z=0 crosses the starting straight one deck above it.
const valley = [
  [0, 0, 56], [0, 0, 22], [0, 0, 0], [0, 0, -26], [0, 1, -50],
  [6.4, 2, -74], [24, 4, -91.6], [48, 6, -98], [72, 8, -91.6],
  [89.6, 10, -74], [96, 12, -50], [89.6, 13, -25], [72, 14, -6.4],
  [48, 14, 0], [22, 14, 0], [0, 14, 0], [-32, 14, 0], [-52, 14, 0],
  [-80, 14, 0], [-104, 14, 0], [-134, 14, 0], [-178, 13, 0], [-222, 11, 0],
  [-249, 9, 7], [-269, 7, 27], [-276, 5, 54], [-276, 4, 85],
  [-269, 3, 112], [-249, 2, 132], [-222, 1, 139],
  [-170, 1, 139], [-120, 4, 125], [-61, 2, 139], [-30, 1, 133],
  [-8, 0, 112], [0, 0, 86],
];

// The gallery descends into a double hairpin, then climbs to the lanterns.
const cave = [
  [0, 7, 74], [0, 6, 40], [0, 4, 5], [-7, 2, -21], [-26, 0, -40], [-52, 0, -47],
  [-78, 1, -40], [-97, 3, -21], [-104, 5, 5], [-104, 7, 41], [-111, 9, 67],
  [-130, 10, 86], [-156, 11, 93], [-182, 12, 86], [-201, 12, 67], [-208, 12, 41],
  [-208, 10, -13], [-216, 7, -68], [-208, 6, -105], [-184, 7, -131], [-150, 10, -140],
  [-111, 13, -140], [-72, 13, -140], [-42, 13, -140], [-5, 13, -140], [35, 12, -140],
  [80, 8, -140], [118, 5, -131], [144, 2, -105], [153, 0, -69], [146, 0, -28],
  [114, 3, 32], [110, 6, 86], [101, 9, 118], [81, 11, 138], [53, 12, 145],
  [26, 11, 138], [7, 9, 118], [0, 8, 92],
];

// A long coastal shelf, a headland with the lighthouse and a chain of coves.
const coast = [
  [-229, 1, 62], [-229, 2, 20], [-222, 6, -18], [-196, 11, -45], [-152, 15, -54],
  [-110, 17, -63], [-84, 19, -94], [-59, 21, -126], [-21, 22, -138],
  [15, 22, -138], [51, 22, -138], [87, 22, -138], [126, 21, -138], [160, 17, -138],
  [199, 12, -129], [226, 8, -102], [236, 5, -64], [226, 3, -26], [199, 1, 1],
  [161, 0, 11], [110, 1, 14], [75, 4, 33], [56, 9, 68], [36, 14, 111],
  [7, 17, 132], [-30, 17, 132], [-84, 13, 105], [-121, 9, 103], [-165, 5, 116],
  [-198, 3, 111], [-221, 2, 91],
];

// Two successive balconies of the volcanic cone. The exit crosses the
// outer turn on a suspended viaduct before the long westward flight.
const spiral = Array.from({ length: 29 }, (_, i) => {
  const a = i * Math.PI / 8, r = 104 - 1.94 * i;
  return [104 - r * Math.cos(a), i * 1.18, -92 - r * Math.sin(a)];
});
const volcano = [
  [0, 3, 60], [0, 1, 11], [-2, 0, -48], ...spiral,
  [82, 34, -42], [58, 34, -42], [24, 34, -42], [-14, 34, -42], [-52, 34, -42],
  [-84, 34, -42], [-122, 34, -42], [-158, 33, -42], [-200, 30, -42], [-238, 25, -42],
  [-275, 21, -32], [-302, 17, -5], [-312, 13, 32], [-303, 10, 69], [-276, 7, 96],
  [-237, 5, 106], [-162, 3, 101], [-96, 7, 126], [-53, 8, 133], [-26, 7, 126],
  [-7, 5, 107], [0, 4, 81],
];

export const tracks: Record<TrackId, TrackSpec> = {
  valle: {
    name: 'Valle Pop-Up', points: valley, bank: [6.4, -74], banking: 0.39, bridge: [0, 0],
    lip: [-52, 0], gap: 52, thermals: [[16, 27]], hoops: [22, 44], shortcutSide: -1,
    cut: [-260, 16, 45],
    ice: [[-276, 65, 30]], boosts: [[0, -14], [-12, 0], [-178, 139]],
  },
  cueva: {
    name: 'Cueva de Papel Vegetal', points: cave, bank: [-26, -40], banking: 0.34,
    lip: [-72, -140], gap: 59, thermals: [[14, 26], [40, 47]], hoops: [21, 49], shortcutSide: 1,
    cut: [53, 145, 44],
    ice: [[0, 5, 115], [-104, 41, 126], [114, 32, 54]], boosts: [[-208, 0], [-106, -140], [4, 109]],
  },
  playa: {
    name: 'Playa de Origami', points: coast, bank: [-196, -45], banking: 0.54, bridge: [-30, 132],
    lip: [15, -138], gap: 68, thermals: [[15, 28], [42, 51]], hoops: [23, 55], shortcutSide: 1,
    cut: [236, -64, 53],
    ice: [[199, 1, 26]], boosts: [[-153, -54], [-20, -138], [-57, 119]],
  },
  crater: {
    name: 'Cráter de Pan de Oro', points: volcano, bank: [40, -162], banking: 0.59, bridge: [-2, -42],
    lip: [-52, -42], gap: 98, thermals: [[12, 24], [37, 49], [65, 78]], hoops: [20, 45, 72, 92], shortcutSide: -1,
    cut: [-312, 32, 54],
    ice: [], boosts: [[0, -8], [194, -96], [85, -148], [-11, -42], [-218, 104]],
  },
};
