export const worlds = [
  { title: 'Cueva de Cristales', light: '#ffe2a5', ink: '#213d40', accent: '#28665b' },
  { title: 'Cascada Jurásica', light: '#fff1ae', ink: '#174137', accent: '#507337' },
  { title: 'Lago de las Burbujas', light: '#b5e5db', ink: '#153947', accent: '#23707a' },
  { title: 'Bosque Nocturno', light: '#ffdd93', ink: '#372941', accent: '#a25042' },
  { title: 'Cráter de las Estrellas', light: '#ffce88', ink: '#422831', accent: '#ad4e36' },
];

// Each pair is a point in a 10 × 8 drawing grid (a = 10). Spaces lift the pencil.
// The constellation and the physical targets are sampled from the same outlines.
export const levels = [
  ['El corazón de la cueva', 'Brotito', '5230201102031425588594a3a291807052'],
  ['La joya azul', 'Zafiro', '032080a35803 03a3 2033587380 335073'],
  ['La corona de rubíes', 'Rubí', '01245084a1872701 2686'],
  ['El huevo de luna', 'Lila', '5031130517387897a5937150 0524456485a5'],
  ['Caracol de amatista', 'Pincho', '881806051624224060828466463443636454 88a69474 8491 a6a3'],
  ['Alas de cristal', 'Chispa', '5331100224051738557897a584a2907153 5355 534130 536170'],
  ['El lazo encantado', 'Chicle', '43110206174543636545 6391a2a69765 452848 658868'],
  ['El rey de la montaña', 'Cuarzo', '08334570a808 233443 627382'],
  ['La doble ola', 'Flor', '071533517090a18172738496a7 0726476687a7 14314050'],
  ['El sol que ríe', 'Solete', '325172847657362432 5051 0414 94a4 1122 8877 1827 8192 34456574'],
  ['Viaje en velero', 'Miel', '062888a606 55155055 60659560'],
  ['La piña', 'Fresa', '432141506181634324264868868463 2468 4884 4386 2663'],
  ['La hoja viajera', 'Pluma', '0825244170a096784825 25a0 5457 7493 4244'],
  ['Fuente de colores', 'Dalia', '06a687677838472706 4643210113 666381a193 5450'],
  ['Palmeras bailarinas', 'Mango', '3846435262566838 52301001220304525070a28183a452'],
  ['El gigante del río', 'Coco', '06263353608091a3736568585737382806 7282'],
  ['El gran pez', 'Ola', '0421416371a0a87765472704 324436 2425'],
  ['La concha cantora', 'Nácar', '4805032131507181a3a56848 4821 5850 6881'],
  ['Medusa bailarina', 'Buzo', '0412307092a404 142618 445648 748678'],
  ['Estrella de mar', 'Coral', '5063a37588562835034350'],
  ['El ancla dorada', 'Faro', '5041526150 5258371504061535 587795a4a69575 2383'],
  ['La ballena bebé', 'Brisa', '0122312324427193a597784826151301 7475 506170'],
  ['Rizos de caballito', 'Rizo', '92806042331517385866553646 424465739392 6272'],
  ['La reina del arrecife', 'Perla', '1703213345415061657391a39717 1898'],
  ['Luna de miel', 'Noche', '70402103052748789775545270'],
  ['La seta de las hadas', 'Seta', '0412307092a404 34387874 2232 6282'],
  ['El búho', 'Duende', '10317190957758371510 2332433423 6372837463 455665'],
  ['El árbol de luces', 'Ámbar', '3847462605032231507182a3a58666677838 2446 6684'],
  ['Dos cerezas', 'Mora', '1404062848463414 7464667898a69474 24416084 6080a28160'],
  ['Murciélago feliz', 'Violeta', '0321424152616281a39586765836261503'],
  ['El candil', 'Lucero', '033241506172a303 132738788793 474554656747'],
  ['El guardián alado', 'Ónix', '5240302200041635587596a4a082706052 435563'],
  ['El volcán arcoíris', 'Lumbre', '0825416185a808 3444556474 5031 5071'],
  ['Planeta anillado', 'Cosmo', '416182939577583715132241 04032385a6a7872504'],
  ['El copo de hielo', 'Nieve', '1098 1890 04a4 313212 717292 163637 7677 7696'],
  ['Despegue lunar', 'Astro', '38335073785638 35160838 7596a878 4352635443 485868'],
  ['La llama mágica', 'Menta', '38161435335061737593967838 3845546578'],
  ['Cometa veloz', 'Rayo', '7290a2a48666555372 5310 5503 6617 8648'],
  ['Dragón de las nubes', 'Neblina', '0826215362607081a2a38375583608 53424021 53334555'],
  ['El corazón del cráter', 'Solán', '581403022041526180a2a39458 5364846566554645244453'],
].map(([title, name, outline], i) => ({
  id: i + 1,
  title,
  name,
  outline,
  world: Math.floor(i / 8),
  boss: i % 8 === 7,
  chest: [1, 4, 7].includes(i % 8),
}));

export type Point = { x: number; y: number };
export type Kind =
  | 'gold'
  | 'comet'
  | 'star'
  | 'light'
  | 'note'
  | 'baby'
  | 'feather'
  | 'ice'
  | 'blue'
  | 'green'
  | 'flower'
  | 'bubble'
  | 'spring'
  | 'portal';
export type Peg = Point & {
  id: number;
  kind: Kind;
  r: number;
  target: boolean;
  cx: number;
  cy: number;
  orbit: number;
  offset: number;
  speed: number;
  skin?: number;
  spring?: { dx: number; dy: number; vx: number; vy: number };
};
export type Shield = Point & { angle: number; speed: number; half: number; r: number };
export const missions = {
  sky: 'Enciende el cielo',
  figure: 'Huevos de oro',
  wheels: 'Ruedas mágicas',
  rescue: 'Bebés dino',
  flight: 'Estrellas fugaces',
  lights: 'Luciérnagas',
  duet: 'Notas gemelas',
  tickle: '¡Cosquillas!',
};
export type Mission = keyof typeof missions;

export function chapters(id: number): Mission[] {
  const { world, boss } = levels[id - 1];
  const dance = world === 3 ? 'lights' : 'flight';
  const orders: Mission[][] = [
    ['wheels', 'rescue', dance],
    ['duet', 'rescue', 'wheels'],
    [dance, 'wheels', 'rescue'],
    ['rescue', dance, 'duet'],
    ['wheels', dance, 'rescue'],
    ['rescue', 'duet', 'wheels'],
    [dance, 'rescue', 'duet'],
    ['duet', 'wheels', 'rescue'],
  ];
  const middle = orders[(id - 1 + world * 3) % 8];
  // Some routes visit the full orchestra. Other routes go straight to the sky.
  if (!boss && middle.includes('duet') && (middle[0] === 'rescue' || world === 1)) {
    middle.push(middle.includes('wheels') ? dance : 'wheels');
  }
  return ['figure', ...middle, 'sky', ...(boss ? ['tickle' as const] : [])];
}

const tau = 2 * Math.PI;
export function animate(p: Peg, time: number, dt = 0) {
  const s = p.spring;
  if (!p.orbit && !s) return;
  const a = p.offset + p.speed * time;
  p.x = p.cx + p.orbit * Math.cos(a);
  p.y = p.cy + (p.orbit > 50 ? p.orbit : p.orbit * 0.38) * Math.sin(a);
  if (!s) return;
  // Underdamped mount relative to the (possibly orbiting) socket.
  s.vx -= (1225 * s.dx + 17 * s.vx) * dt;
  s.vy -= (1225 * s.dy + 17 * s.vy) * dt;
  s.dx += s.vx * dt;
  s.dy += s.vy * dt;
  if (s.dx ** 2 + s.dy ** 2 < 0.0004 && s.vx ** 2 + s.vy ** 2 < 0.36) {
    p.spring = undefined;
    return;
  }
  p.x += s.dx;
  p.y += s.dy;
}

// Keep the entire swept disk clear of the drawing, including spring travel.
function shieldsFor(id: number, pegs: Peg[]) {
  const shields: Shield[] = [];
  for (const side of [-1, 1]) {
    for (const y of [370, 480, 265, 580, 185, 640]) {
      const x = [185, 90, 275, 325].map(d => 400 + side * d)
        .find(x => pegs.every(p => Math.hypot(p.x - x, p.y - y) > p.r + 64));
      if (x === undefined) continue;
      shields.push({ x, y, angle: side * 0.48, speed: side * (1.35 + id * 0.025), half: 41, r: 13 });
      break;
    }
    if (id < 25 && shields.length) break;
  }
  return shields;
}

function outlineFor(id: number) {
  return levels[id - 1].outline.split(' ').map((line) =>
    line.match(/../g)!.map((pair) => ({
      x: 95 + parseInt(pair[0], 11) * 61,
      y: 174 + Number(pair[1]) * 60,
    })),
  );
}

export function layout(id: number, phase: number) {
  const { world } = levels[id - 1];
  const mission = chapters(id)[phase];
  const pegs: Peg[] = [];
  const paths = mission === 'figure' ? outlineFor(id) : [];
  const radii = {
    comet: 23,
    star: 32,
    gold: 23,
    baby: 35,
    feather: 28,
    light: 23,
    note: 28,
    ice: 26,
    blue: 16,
    green: 22,
    flower: 24,
    bubble: 24,
    spring: 26,
    portal: 29,
  };
  function add(cx: number, cy: number, kind: Kind, orbit = 0, offset = 0, speed = 0) {
    const target = ['gold', 'comet', 'star', 'baby', 'light', 'ice', 'feather', 'note'].includes(kind);
    const p = { id: pegs.length, kind, r: radii[kind], target, cx, cy, x: cx, y: cy, orbit, offset, speed };
    animate(p, 0);
    pegs.push(p);
  }
  const stride = id % 8;
  const special: Kind = (['spring', 'flower', 'bubble', 'flower', 'portal'] as const)[world];
  const goal = (n: number): Kind => {
    if (world === 4 && n % 3 === 1) return 'ice';
    if (world === 3 && (n % 2 || mission === 'lights')) return 'light';
    return 'gold';
  };
  if (mission === 'figure') {
    for (const path of paths) {
      let next = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        for (; next < d; next += 61) {
          const x = a.x + ((b.x - a.x) * next) / d,
            y = a.y + ((b.y - a.y) * next) / d;
          if (pegs.some((p) => Math.hypot(x - p.x, y - p.y) < 52)) continue;
          const n = pegs.length;
          add(x, y, n % 9 === 5 ? 'green' : n % 4 === 1 ? 'blue' : goal(n));
        }
        next -= d;
      }
    }
    // Place world objects only in empty pockets of the drawing.
    for (const x of [70, 730]) {
      const y = [405, 245, 565, 165, 645].find((y) => pegs.every((p) => Math.hypot(p.x - x, p.y - y) > 66));
      if (y) add(x, y, special);
      if (world === 1) {
        const ramp = [450, 365, 530, 290].find((v) => pegs.every((p) => Math.hypot(p.x - x, p.y - v) > 62));
        if (ramp) add(x, ramp, 'spring');
      }
    }
  } else if (mission === 'wheels') {
    const three = stride % 3 === 0;
    const rings = three
      ? [
          [196, 290],
          [604, 290],
          [400, 570],
        ]
      : [
          [215, 335 + 26 * stride],
          [585, 475 - 26 * stride],
        ];
    const count = three ? 8 : 11;
    rings.forEach(([x, y], k) => {
      add(x, y, world === 4 && k === 2 ? 'green' : special);
      for (let n = 0; n < count; n++)
        add(
          x,
          y,
          n === 0 ? 'green' : n % 5 === 1 ? 'blue' : goal(n),
          three ? 116 : 140,
          (tau * n) / count + id,
          (k % 2 ? -1 : 1) * (0.32 + stride * 0.044),
        );
    });
  } else if (mission === 'duet') {
    // Consecutive IDs form a chord. Either end can be played first.
    for (let row = 0; row < 5; row++) {
      const shift = Math.sin(id + row * 1.6) * 30;
      for (const x of [214, 586]) {
        for (const sign of [-1, 1]) {
          add(x + shift + sign * 88, 189 + row * 112 + sign * shift * 0.32,
            'note', 20, row + id, x < 400 ? 0.86 : -0.86);
        }
      }
    }
    for (const y of [245, 581]) add(400, y, special);
    for (const y of [357, 469]) add(400, y, 'green');
  } else if (mission === 'rescue' && (stride === 2 || stride === 4 || stride === 7)) {
    for (let n = 0; n < 8; n++) {
      add(400, 413, 'baby', 223, (tau * n) / 8 + id, stride === 4 ? -0.44 : 0.36);
      pegs.at(-1)!.skin = world * 8 + 1 + n;
    }
    for (const x of [100, 700]) {
      add(x, 240, special);
      add(x, 572, 'green');
    }
    for (let n = 0; n < 5; n++) add(400, 413, 'blue', 105, (tau * n) / 5, -0.55);
  } else if (mission === 'rescue') {
    for (let n = 0; n < 8; n++) {
      const x = 119 + (n % 4) * 187;
      const y = 262 + Math.floor(n / 4) * 270 + Math.sin(n * 1.65 + id) * 44;
      add(x, y, 'baby', 23, n, 0.85);
      pegs.at(-1)!.skin = world * 8 + 1 + n;
      add(x, y + 80, n % 4 === 1 ? 'green' : 'blue');
      if (n % 2 === stride % 2) add(x, Math.max(142, y - 78), world === 4 && n > 3 ? 'bubble' : special);
    }
  } else if (mission === 'sky') {
    // Constellation relay. One star at a time lights up, in drawing order.
    const count = world === 1 ? 9 : 7;
    const turn = id % 3 === 0 ? 1 : id % 2 ? (count - 1) / 2 : 2;
    for (let n = 0; n < count; n++) {
      const a = ((turn * n + id) * tau) / count;
      const tilt = Math.sin(id) * 55 * Math.sin(a);
      if (world === 4) add(400, 416, 'star', 245, a, 0.21);
      else add(400 + 295 * Math.sin(a), 416 - 207 * Math.cos(a) + tilt, 'star', 32, a, 0.9);
      pegs[n].target = n === 0;
    }
    for (const x of [295, 505]) add(x, 415, special);
    add(400, 326, 'green');
    add(400, 512, 'green');
  } else if (mission === 'tickle') {
    // The five guardians have different orbit shapes and rhythms.
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16;
      const r = 234 + 32 * Math.cos((world + 2) * a);
      add(400, 409, i % 4 === 0 ? special : 'feather', r, a, (world % 2 ? -1 : 1) * (0.28 + world * 0.04));
    }
  } else {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        const n = row * 6 + col;
        const y = 215 + row * 182 + Math.sin(col * (1 + stride / 6) + id + row) * 47;
        add(
          107 + col * 117,
          y,
          n === 7 || n === 10 ? special : n === 3 ? 'green' : goal(n) === 'gold' ? 'comet' : goal(n),
          30,
          row + col * 0.3,
          (row % 2 ? -1 : 1) * (0.82 + stride * 0.11),
        );
      }
    }
  }
  // An unpaired portal is a collectible, never a dead end.
  const portals = pegs.filter((p) => p.kind === 'portal');
  if (portals.length % 2) portals.at(-1)!.kind = 'green';
  const shields = mission === 'figure' && world >= 2 ? shieldsFor(id, pegs) : [];
  return { pegs, paths, mission, shields };
}
