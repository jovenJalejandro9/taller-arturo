export const worlds = [
  { name: 'Pradera Soleada', boss: 'Tito Trébol', gift: 'flower', creatures: ['sprout', 'hopper', 'puff'], sky: ['#1ebcfb', '#d3ffed'], land: ['#d9f86b', '#78ce39'], shade: '#228753', path: '#ffe595', water: '#08afdc', glint: '#cfffff' },
  { name: 'Bosque de Helechos', boss: 'Luna Luciérnaga', gift: 'fly', creatures: ['moth', 'bud', 'roller'], sky: ['#1450a7', '#74ffe9'], land: ['#72e082', '#23ae84'], shade: '#0d6364', path: '#b2f3ac', water: '#087fbe', glint: '#65ffea' },
  { name: 'Desierto de los Huesos', boss: 'Paco Dunas', gift: 'bone', creatures: ['dune', 'beetle', 'hopper'], sky: ['#ff8176', '#ffe990'], land: ['#ffdf89', '#ffac54'], shade: '#b75e4c', path: '#fff0af', water: '#df5735', glint: '#ffeb54' },
  { name: 'Pico Helado', boss: 'Nina Nevada', gift: 'flame', creatures: ['puff', 'snow', 'skater'], sky: ['#464bcd', '#5afaea'], land: ['#dffcff', '#81d6fa'], shade: '#436aba', path: '#f2faff', water: '#7162ec', glint: '#d2faff' },
  { name: 'Castillo del Rey Rex', boss: 'Rey Rex', gift: 'crown', creatures: ['knight', 'wisp', 'roller'], sky: ['#351b88', '#fc87da'], land: ['#c9a7f9', '#9784dc'], shade: '#503686', path: '#ffe2ae', water: '#9128ef', glint: '#ffbbfc' },
] as const;
export const heroes = [
  { name: 'Rex', unlock: 0, ability: 'Rayo doble', power: 'bolt' },
  { name: 'Trini', unlock: 1, ability: 'Escudo de huevos', power: 'eggs' },
  { name: 'Pipo', unlock: 5, ability: 'Aleteo veloz', power: 'wind' },
  { name: 'Brisa', unlock: 9, ability: 'Corazón de hielo', power: 'snow' },
] as const;
export const powers = ['bolt', 'eggs', 'meteor', 'wind', 'snow', 'love', 'music', 'sun'] as const;
export type Power = typeof powers[number];
export const powerNames = {
  bolt: 'Rayo jurásico', eggs: 'Órbita de huevos', meteor: 'Lluvia arcoíris', wind: 'Remolino',
  snow: 'Copos mágicos', love: 'Abrazo', music: 'Baile', sun: 'Rayo de sol',
};
export type Point = { x: number; y: number };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export const position = ({ x, y }: Point) => ({ x, y });
export const goals = {
  bubble: '¡Rescata a los bebés!', gem: 'Cristales de colores', flag: '¡Guía a mamá!', nest: 'Todos al nido',
  dew: 'Busca una gota', flower: '¡Riega la flor!', fly: 'Sigue las luces', bud: 'Despierta el bosque',
  bone: 'Excava los fósiles', chest: '¡Abre el tesoro!', flame: 'Recoge una chispa', fire: 'Enciende la hoguera',
  gate: '¡Deslízate!', key: 'Busca la llave', door: 'Abre el portal', star: 'Lluvia de estrellas',
  fruit: 'Merienda de frutas', egg: 'Recoge los huevos', crown: 'Joyas reales', hug: '¡Un abrazo!',
};
export type Goal = keyof typeof goals;
export const objectives = {
  rescue: ['bubble'], crystals: ['gem'], escort: ['flag'], garden: ['dew', 'flower'],
  glow: ['fly', 'bud'], dig: ['bone', 'bone', 'chest'], warm: ['flame', 'fire'],
  slide: ['gate'], castle: ['key', 'door'], feast: ['fruit'], hatch: ['egg', 'egg', 'nest'],
  boss: ['hug'], shower: ['star', 'star', 'chest'],
} as const;
export type Mission = keyof typeof objectives;
export type Chapter = { kind: Mission; count: number };
type Stage = { name: string; chapters: Chapter[] };
function stage(name: string, ...parts: [Mission, number][]): Stage {
  return { name, chapters: parts.map(([kind, count]) => ({ kind, count })) };
}

// Each count describes a set of landmarks. Some landmarks have several free-order targets.
export const stages = [
  stage('El primer vuelo', ['rescue', 9], ['garden', 6], ['crystals', 7], ['shower', 3], ['escort', 11], ['hatch', 4]),
  stage('El picnic de Trini', ['feast', 7], ['rescue', 10], ['hatch', 4], ['garden', 6], ['shower', 3], ['crystals', 7]),
  stage('La fiesta de Tito', ['garden', 5], ['escort', 10], ['feast', 6], ['rescue', 10], ['crystals', 7], ['boss', 3]),
  stage('Luces entre las hojas', ['glow', 6], ['crystals', 6], ['garden', 5], ['rescue', 10], ['shower', 3], ['escort', 11]),
  stage('El río de luciérnagas', ['hatch', 4], ['glow', 6], ['escort', 10], ['feast', 7], ['rescue', 10], ['shower', 3]),
  stage('El baile de Luna', ['crystals', 6], ['garden', 5], ['glow', 6], ['hatch', 4], ['rescue', 10], ['boss', 3]),
  stage('Huellas de gigante', ['dig', 4], ['escort', 11], ['rescue', 9], ['shower', 3], ['glow', 5], ['crystals', 7]),
  stage('El oasis perdido', ['feast', 7], ['garden', 6], ['dig', 4], ['hatch', 4], ['crystals', 6], ['rescue', 9]),
  stage('El tambor de Paco', ['escort', 10], ['dig', 4], ['shower', 3], ['crystals', 6], ['rescue', 10], ['boss', 3]),
  stage('Patines de nube', ['slide', 12], ['warm', 6], ['rescue', 10], ['dig', 4], ['shower', 3], ['hatch', 4]),
  stage('Refugio de estrellas', ['warm', 6], ['escort', 11], ['crystals', 7], ['slide', 13], ['glow', 5], ['rescue', 10]),
  stage('La aurora de Nina', ['slide', 12], ['warm', 6], ['feast', 7], ['hatch', 4], ['rescue', 10], ['boss', 3]),
  stage('Las llaves de oro', ['castle', 6], ['dig', 4], ['crystals', 6], ['escort', 10], ['glow', 5], ['rescue', 10]),
  stage('El salón de espejos', ['crystals', 7], ['slide', 12], ['castle', 6], ['shower', 3], ['rescue', 10], ['warm', 6]),
  stage('La corona de la amistad', ['rescue', 10], ['castle', 6], ['warm', 5], ['crystals', 7], ['escort', 11], ['boss', 3]),
];

export type Landmark = Point & { goal: Goal; group: Point[]; chapter: number };
const contours = [
  [0, -280, -660, -430, 140, 670, 530, 100],
  [310, -240, 340, -210, -710, -540, 10, 660],
  [-510, -670, -210, 420, 710, 350, -170, 280],
  [600, 140, -340, -680, -350, 320, 680, 360],
  [-380, 260, 650, 210, -440, 170, 690, 150],
];
export function trail(level: number) {
  const chapters = stages[level - 1].chapters;
  const route: Landmark[] = [];
  let x = 0, y = 0;
  chapters.forEach(({ kind, count }, chapter) => {
    const shape = contours[(level + chapter * 3) % contours.length];
    const sequence = objectives[kind];
    const length = kind === 'boss' ? 1 : count * sequence.length;
    for (let i = 0; i < length; i++) {
      const goal = sequence[i % sequence.length];
      const first = route.length === 0;
      const cluster = goal === 'gem' || goal === 'fruit' || goal === 'star';
      const turn = (level + chapter + i) % 2 === 0 ? -1 : 1;
      x += first ? 218 : (kind === 'slide' ? 950 : cluster ? 838 : 725) + Math.sin(i * 3 + level) * 80;
      y = first ? 65 : shape[(i + level) % shape.length] * (chapter % 2 ? 1 : -1);
      const group = !cluster ? [{ x, y }] : goal === 'fruit'
        ? [{ x: x - 115, y: y + turn * 172 }, { x: x + 115, y: y - turn * 172 }]
        : [{ x: x - 187, y: y - turn * 155 }, { x: x + 175, y: y - turn * 155 }, { x, y: y + turn * 165 }];
      route.push({ x, y, chapter, goal: kind === 'escort' && i === length - 1 ? 'nest' : goal, group });
    }
  });
  return route;
}

export const stickerNames = [
  'Pipa', 'Trébol', 'Melón', 'Lima', 'Mimo', 'Lola', 'Pecas', 'Duna', 'Tito',
  'Musgo', 'Mora', 'Rizo', 'Nené', 'Kiwi', 'Menta', 'Tica', 'Sol', 'Luna',
  'Chispa', 'Coco', 'Canela', 'Piru', 'Topo', 'Nube', 'Mango', 'Arena', 'Paco',
  'Copito', 'Azul', 'Pompón', 'Polar', 'Bruma', 'Bola', 'Pelusa', 'Polo', 'Nina',
  'Perla', 'Ópalo', 'Miel', 'Rubí', 'Ámbar', 'Zafiro', 'Lila', 'Estela', 'Rey Rex',
];
