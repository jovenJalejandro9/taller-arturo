export const worlds = [
  {
    title: 'Valle de Huevos', boss: 'Trufa', friend: 'tri', accent: '#76d938',
    small: ['egg', 'berry', 'flower', 'pink', 'blue'], medium: ['bush', 'log', 'tri'], big: ['nest', 'tree'],
    ground: ['#b6cf74', '#afc86b', '#c5d983', '#8cac54', '#efe99c'], sea: '#338991', mist: '#ffeabd',
  },
  {
    title: 'Selva de Palmeras', boss: 'Tambor', friend: 'stego', accent: '#05c59d',
    small: ['fruit', 'berry', 'flower', 'gold'], medium: ['fern', 'stego', 'drum'], big: ['palm', 'totem'],
    ground: ['#66b68d', '#5dab83', '#7dc193', '#368267', '#bcdd89'], sea: '#13839b', mist: '#f9efc6',
  },
  {
    title: 'Playa de las Conchas', boss: 'Coral', friend: 'fin', accent: '#ffac28',
    small: ['shell', 'pearl', 'starfish', 'blue'], medium: ['crab', 'fin', 'coral'], big: ['palm', 'castle'],
    ground: ['#ffda83', '#ffd477', '#ffe392', '#ffa953', '#fff9bd'], sea: '#03addd', mist: '#fff3ce',
  },
  {
    title: 'Montaña de Nieve', boss: 'Pompón', friend: 'wool', accent: '#769bff',
    small: ['berry', 'ice', 'snow', 'blue'], medium: ['snowman', 'wool', 'crystal'], big: ['pine', 'igloo'],
    ground: ['#cbebff', '#c1e4ff', '#dcf6ff', '#83bef9', '#ffffff'], sea: '#575dd6', mist: '#eedaff',
  },
  {
    title: 'Volcán de Gigantes', boss: 'Candela', friend: 'rex', accent: '#ff624a',
    small: ['crystal', 'bone', 'spark', 'fire'], medium: ['arch', 'anky', 'drum'], big: ['volcano', 'rex'],
    ground: ['#925e65', '#88555c', '#a16b68', '#604053', '#eba467'], sea: '#f73f15', mist: '#ffc99d',
  },
];

export const missions = {
  egg: ['Huevos de oro', 'gold'], baby: ['Bebés dino', 'hatchling'], jump: ['Setas saltarinas', 'mushroom'],
  fruit: ['Mangos', 'fruit'], sing: ['Tambores', 'drum'], totem: ['Tótems', 'totem'],
  shell: ['Conchas', 'shell'], crab: ['Cangrejitos', 'crab'], pearl: ['Perlas', 'pearl'],
  flake: ['Copos', 'snow'], snowman: ['Muñecos', 'snowman'], ice: ['Cristales', 'ice'],
  geyser: ['Géiseres', 'geyser'], fire: ['Volcancitos', 'volcano'], bone: ['Fósiles', 'bone'],
  arch: ['Arcos', 'arch'], bloom: ['Flores', 'flower'], break: ['Troncos', 'log'],
  herd: ['La estampida', 'tri'], palm: ['Sacude las palmeras', 'palm'],
  build: ['Construye castillos', 'bucket'], slalom: ['Pista de hielo', 'flags'],
  tracks: ['Huellas gigantes', 'footprint'],
  nest: ['Nido', 'nest'], chest: ['Tesoro', 'chest'], boss: ['¡Atrápame!', 'king'],
  gate: ['Puente', 'gate'],
} as const;
export type Mission = keyof typeof missions;
type Course = [name: string, route: number, ...missions: [Mission, Mission, Mission, Mission, Mission, Mission]];
// Each pair is a different island. Route selects the shape of the first search.
export const courses: Course[] = [
  ['El primer nido', 0, 'egg', 'baby', 'jump', 'bloom', 'break', 'egg'],
  ['Setas hasta el cielo', 2, 'jump', 'egg', 'bloom', 'baby', 'arch', 'jump'],
  ['La gran estampida', 3, 'herd', 'bloom', 'jump', 'break', 'egg', 'herd'],
  ['Trufa y el arcoíris', 1, 'egg', 'jump', 'baby', 'break', 'bloom', 'arch'],

  ['El río cantor', 1, 'fruit', 'sing', 'egg', 'baby', 'totem', 'sing'],
  ['Palmeras bailarinas', 3, 'sing', 'palm', 'fruit', 'totem', 'palm', 'baby'],
  ['El templo flotante', 0, 'arch', 'egg', 'baby', 'sing', 'fruit', 'totem'],
  ['El baile de Tambor', 2, 'baby', 'fruit', 'sing', 'totem', 'arch', 'sing'],

  ['La marea rosa', 2, 'shell', 'pearl', 'crab', 'baby', 'arch', 'shell'],
  ['Pinzas a la carrera', 0, 'crab', 'shell', 'egg', 'pearl', 'shell', 'crab'],
  ['Castillos de arena', 1, 'pearl', 'build', 'shell', 'baby', 'crab', 'build'],
  ['Coral y las olas', 3, 'shell', 'crab', 'baby', 'egg', 'pearl', 'shell'],

  ['Bolas de algodón', 3, 'flake', 'snowman', 'ice', 'baby', 'arch', 'flake'],
  ['La cueva de cristal', 1, 'ice', 'egg', 'snowman', 'arch', 'flake', 'ice'],
  ['La pista de hielo', 2, 'slalom', 'flake', 'ice', 'baby', 'slalom', 'snowman'],
  ['El abrazo de Pompón', 0, 'snowman', 'flake', 'ice', 'baby', 'arch', 'snowman'],

  ['Despierta, volcán', 0, 'fire', 'bone', 'geyser', 'egg', 'arch', 'fire'],
  ['La fuente de fuego', 2, 'geyser', 'baby', 'fire', 'arch', 'bone', 'geyser'],
  ['Huellas gigantes', 3, 'tracks', 'egg', 'geyser', 'fire', 'baby', 'tracks'],
  ['La corona de Candela', 1, 'egg', 'geyser', 'baby', 'bone', 'fire', 'arch'],
];

export const skins = [
  ['Lima', 0x92ed2c, 0xff7623], ['Cielo', 0x40dbff, 0x6265e8], ['Mango', 0xffc42c, 0x00b782],
  ['Burbuja', 0xff83c2, 0xff4362], ['Nube', 0xcbb0ff, 0x23dbed], ['Chispa', 0xff6844, 0xffdf2a],
] as const;
export const names = [
  'Kiwi', 'Pipa', 'Tito', 'Lola', 'Fresa', 'Chispi', 'Tilo', 'Trufa',
  'Menta', 'Tango', 'Liana', 'Coco', 'Yuka', 'Tiki', 'Bongo', 'Tambor',
  'Nácar', 'Ola', 'Mar', 'Brisa', 'Pinza', 'Perla', 'Arena', 'Coral',
  'Hielo', 'Mora', 'Copo', 'Luna', 'Nata', 'Polo', 'Yeti', 'Pompón',
  'Ascuas', 'Roca', 'Chili', 'Lava', 'Sol', 'Ámbar', 'Fénix', 'Candela',
];

export const zoneSizes = [1, 1.94, 3.45, 6.4];
export const river = (z: number) => 0.26 * Math.sin(z * 6.8);
export const wave = (time: number, z: number) => 0.56 + 0.19 * Math.sin(time * 1.24 + z * 4.2);
