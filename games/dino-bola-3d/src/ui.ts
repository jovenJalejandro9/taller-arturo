import { SeededRng } from '@arturo/game-core';
import { dino, icon, island, logo, ocean, stars } from './art';
import { courses, names, skins, worlds } from './content';
import type { Book } from './save';
import type { Game } from './game';

export type Scene = 'MENU' | 'MAP' | 'ROUTE' | 'ALBUM' | 'SKINS' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR';
const button = (id: string, label: string, art: string, style = 'round') =>
  `<button id="${id}" class="${style}" aria-label="${label}">${art}</button>`;
const sound = (muted: boolean) => button('sound', 'Sonido', icon(muted ? 'mute' : 'sound'));
const back = () => button('back', 'Volver', icon('back'));
const bookButton = () => button('album', 'Álbum', icon('album'), 'round pink');
const closet = (s: number) => button('skins', 'Mis dinos', dino(s, true), 'round yellow');
const banner = (name: string) => `<h2 class="banner">${name}</h2>`;
const mapPositions = [[12, 63], [31, 28], [50, 63], [69, 28], [88, 63]];
const tallPositions = [[27, 85], [72, 67], [27, 49], [72, 31], [27, 13]];
const routePositions = [[15, 68], [37, 32], [63, 68], [85, 32]];
const tallRoute = [[26, 81], [70, 60], [29, 36], [72, 15]];

function path(wide: number[][], tall: number[][]) {
  return [wide, tall].map((points, i) => `<svg class="path p${i}" viewBox="0 0 1000 1000" preserveAspectRatio="none">
    <polyline points="${points.map(([x, y]) => x * 10 + ',' + y * 10).join(' ')}" fill="none" stroke="#fffeda"
    vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-width="8" stroke-dasharray="2 19"/></svg>`).join('');
}
function position(w: number[], t: number[]) {
  return `style="--x:${w[0]}%;--y:${w[1]}%;--tx:${t[0]}%;--ty:${t[1]}%"`;
}

function map(book: Book) {
  return ocean(0) + back() + sound(book.muted) + banner('Mis mundos') + `<nav class="atlas">${path(mapPositions, tallPositions)}
  ${worlds.map((w, i) => {
    const unlocked = book.open(i * 4 + 1);
    return `<button id="world${i + 1}" class="world ${unlocked ? 'open' : 'locked'}" aria-label="${w.title}" ${unlocked ? '' : 'disabled'}
      ${position(mapPositions[i], tallPositions[i])}>${island(i)}
      <span class="pin">${unlocked ? (book.owns(i + 1) ? icon('crown') : icon('play')) : icon('lock')}</span>
      <span class="caption">${w.title}</span></button>`;
  }).join('')}</nav><footer>${bookButton()}${closet(book.skin)}</footer>`;
}

function route(book: Book, w: number) {
  return ocean(w) + back() + sound(book.muted) + banner(worlds[w].title) + `
  <nav class="atlas route">${path(routePositions, tallRoute)}
    ${routePositions.map((p, i) => {
    const level = w * 4 + i + 1;
    const unlocked = book.open(level);
    const crown = i === 3;
    return `<button id="level${level}" aria-label="${courses[level - 1][0]}" class="stop ${unlocked ? 'open' : 'locked'}"
        ${unlocked ? '' : 'disabled'} ${position(p, tallRoute[i])}>
        ${island(w)}
        <span class="orb">${crown ? dino(w * 8 + 7) : i + 1}</span>
        <span class="pin">${icon(unlocked ? 'play' : 'lock')}</span>
        <span class="caption">${courses[level - 1][0]}</span><span class="rating">${stars(book.stars[level - 1])}</span>
        </button>`;
  }).join('')}
  </nav><footer>${button('free', 'Modo libre', icon('infinity') + 'Modo libre', 'pill yellow')}</footer>`;
}

function album(book: Book, w: number) {
  return ocean(w) + back() + sound(book.muted) + banner('Álbum · ' + book.stickers.length + '/40') + `
  <section class="book"><h3>${worlds[w].title}</h3>
    <div class="page">${Array.from({ length: 8 }, (_, i) => {
    const n = w * 8 + i;
    const found = book.cleared[Math.floor(n / 2)];
    return `<button class="sticker ${found ? 'found' : 'missing'}" id="sticker${n}" ${found ? '' : 'disabled'}>
        ${dino(n)}<span>${found ? names[n] : '?'}</span></button>`;
  }).join('')}</div>
  </section>
  <footer>${button('prev', 'Anterior', icon('prev'))}
    <span class="dots">${worlds.map((_, i) => `<i class="${i === w ? 'on' : ''}"></i>`).join('')}</span>
    ${button('nextPage', 'Siguiente', icon('next'))}</footer>`;
}

function wardrobe(book: Book) {
  return ocean(3) + back() + sound(book.muted) + banner('Mis dinos') + `
    <section class="wardrobe">
    ${skins.map(([name], i) => `<button class="skin ${book.skin === i ? 'wearing' : ''}" id="skin${i}" ${book.owns(i) ? '' : 'disabled'}>
      ${dino(i, true)}<span>${name}</span>${book.owns(i) ? (book.skin === i ? icon('tick') : '') : icon('lock')}
    </button>`).join('')}</section>
    <footer>${button('reset', 'Borrar progreso manteniendo pulsado', icon('bin') + '<span>Adultos · 4 s</span>', 'pill danger')}</footer>`;
}

function party(seed: number) {
  const rng = new SeededRng(seed);
  return `<div id="party">${Array.from({ length: 76 }, () =>
    `<b style="left:${rng.next() * 100}%;top:${rng.next() * 100}%;background:hsl(${rng.int(0, 359)} 99% 59%);
      animation-delay:-${rng.next() * 3}s"></b>`).join('')}</div>`;
}

function win(game: Game, book: Book) {
  const i = game.level * 2 - 2;
  const title = game.finale ? '¡' + game.biome.boss + ' es tu amigo!' : '¡Nivel superado!';
  return party(game.level) + button('home', 'Mapa', icon('map')) + sound(book.muted) + banner(title) + `
    <section id="rewards">
      <div class="prize">${stars(3)}</div>
      <div class="gifts">${[i, i + 1].map(n => `<span>${dino(n)}${names[n]}</span>`).join('')}</div>
      <div class="actions">
        ${button('continue', 'Seguir en modo libre', icon('infinity'), 'round yellow')}
        ${game.finale ? closet(game.worldId + 1) : bookButton()}
        ${button('next', game.level === 20 ? 'Volver al mapa' : 'Siguiente nivel', icon(game.level === 20 ? 'map' : 'play'), 'pill green')}
      </div>
    </section>`;
}

function hud() {
  return button('pause', 'Pausa', icon('pause')) + button('home', 'Volver al mapa', icon('map')) + `
    <div id="meter"><div id="track"><div id="fill"></div>${stars(0)}</div><span id="size"></span></div>
    <div id="mission"><canvas id="sample"></canvas><span id="count"></span></div>
    <div id="pointer"><svg viewBox="0 0 64 54"><path fill="#ffdb16" stroke="#fff" stroke-width="6"
    stroke-linejoin="round" d="M32 4L60 43L32 32L4 43Z"/><path fill="#fff794" d="M32 11V26L14 34Z"/></svg></div>
    <div id="feedback" hidden></div>
    <div id="gesture" hidden><span>👆</span></div>
    <div id="stick" hidden><div id="knob"></div></div>
    ${button('turbo', 'Turbo', icon('bolt'), 'round yellow')}`;
}
export function markup(scene: Scene, book: Book, w: number, game: Game | null) {
  switch (scene) {
    case 'MENU': return `<a id="back" class="round" aria-label="Arcade" href="../../index.html">${icon('back')}</a>
      ${sound(book.muted)}<h1>${logo(false)}</h1>
      <footer>${bookButton()}${button('play', 'Jugar', icon('play') + 'Jugar', 'pill green')}${closet(book.skin)}</footer>`;
    case 'MAP': return map(book);
    case 'ROUTE': return route(book, w);
    case 'ALBUM': return album(book, w);
    case 'SKINS': return wardrobe(book);
    case 'PLAYING': return hud();
    case 'PAUSED': return `<div class="scrim"></div>${sound(book.muted)}
      <section class="pause">${banner('Pausa')}
      ${button('resume', 'Continuar', icon('play'), 'pill green')}
      <div class="actions">${button('restart', 'Repetir', icon('retry'))}${button('home', 'Mapa', icon('map'))}</div></section>`;
    case 'LEVEL_CLEAR': return win(game!, book);
  }
}
