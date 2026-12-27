import { SeededRng } from '@arturo/game-core';
import { dino, icon, island, stars } from './art';
import { title } from './backdrop';
import { host, keepsake } from './paper';
import { courses, names, skins, worlds } from './content';
import { difficulties, rules, metres } from './rules';
import type { Book } from './save';
import type { Game } from './game';

export type Scene = 'MENU' | 'MAP' | 'ROUTE' | 'ALBUM' | 'SKINS' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' | 'RESULT';
const button = (id: string, label: string, art: string, style = 'round') =>
  `<button id="${id}" class="${style}" aria-label="${label}">${art}</button>`;
const sound = (muted: boolean) => button('sound', 'Sonido', icon(muted ? 'mute' : 'sound'));
const back = () => button('back', 'Volver', icon('back'));
const bookButton = () => button('album', 'Álbum', icon('album'), 'round pink');
const closet = (s: number) => button('skins', 'Mis dinos', dino(s, true), 'round yellow');
const banner = (name: string) => `<h2 class="banner">${name}</h2>`;
const routePositions = [[15, 68], [37, 32], [63, 68], [85, 32]];
const tallRoute = [[26, 81], [70, 60], [29, 36], [72, 15]];

function path(wide: number[][], tall: number[][]) {
  return [wide, tall].map((points, i) => `<svg class="path p${i}" viewBox="0 0 1000 1000" preserveAspectRatio="none">
    <polyline points="${points.map(([x, y]) => x * 10 + ',' + y * 10).join(' ')}" fill="none" stroke="#9c6039"
    vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-width="8" stroke-dasharray="2 19"/></svg>`).join('');
}
function position(w: number[], t: number[]) {
  return `style="--x:${w[0]}%;--y:${w[1]}%;--tx:${t[0]}%;--ty:${t[1]}%"`;
}

function worldsBook(book: Book, cover = false) {
  return `<nav class="atlas"><div class="pages"></div>
  ${worlds.map((w, i) => {
    const unlocked = book.open(i * 4 + 1);
    const stars = book.stars.slice(i * 4, i * 4 + 4).reduce((a, b) => a + b, 0);
    return `<button id="world${i + 1}" class="world ${unlocked ? 'open' : 'locked'}" aria-label="${w.title}" ${unlocked ? '' : 'disabled'}>
      <span class="window">${host(i)}</span>
      <span class="caption">${w.title}</span>
      ${cover ? '' : `<span class="score">${icon('star')}${stars}/12</span>`}
      <span class="pin">${icon(unlocked ? book.owns(i + 1) ? 'crown' : 'play' : 'lock')}</span>
    </button>`;
  }).join('')}</nav>`;
}

function map(book: Book) {
  return back() + sound(book.muted) + banner('Mis mundos') + worldsBook(book) +
    `<footer>${bookButton()}${closet(book.skin)}</footer>`;
}

function route(book: Book, w: number) {
  return back() + sound(book.muted) + banner(worlds[w].title) + `
  <nav class="route"><div class="pages"></div>${path(routePositions, tallRoute)}
    ${routePositions.map((p, i) => {
    const level = w * 4 + i + 1;
    const unlocked = book.open(level);
    const crown = i === 3;
    return `<button id="level${level}" aria-label="${courses[level - 1][0]}" class="stop ${unlocked ? 'open' : 'locked'}"
        ${unlocked ? '' : 'disabled'} ${position(p, tallRoute[i])}>
        ${island(w)}
        <span class="orb">${crown ? host(w) : i + 1}</span>
        <span class="pin">${icon(unlocked ? 'play' : 'lock')}</span>
        <span class="caption">${courses[level - 1][0]}</span><span class="rating">${stars(book.stars[level - 1])}</span>
        </button>`;
  }).join('')}
  </nav><footer>${button('free', 'Modo libre', icon('infinity') + 'Modo libre', 'pill yellow')}</footer>`;
}

function album(book: Book, w: number) {
  return back() + sound(book.muted) + banner('Álbum · ' + book.stickers.length + '/40') + `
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
  return back() + sound(book.muted) + banner('Mis dinos') + `
    <section class="wardrobe">
    ${skins.map(([name], i) => `<button class="skin ${book.skin === i ? 'wearing' : ''}" id="skin${i}" ${book.owns(i) ? '' : 'disabled'}>
      ${dino(i, true)}<span>${name}</span>${book.owns(i) ? (book.skin === i ? icon('tick') : '') : icon('lock')}
    </button>`).join('')}</section>
    <footer>${button('reset', 'Borrar progreso manteniendo pulsado', icon('bin') + '<span>Adultos · 4 s</span>', 'pill danger')}</footer>`;
}

function party(seed: number) {
  const rng = new SeededRng(seed);
  return `<div id="party">${Array.from({ length: 76 }, () =>
    `<b style="left:${rng.next() * 100}%;top:${rng.next() * 100}%;background:${rng.pick(['#ffd458', '#e95839', '#82bc71', '#fff4bd', '#65cbba'])};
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
        ${button('continue', 'Seguir en Modo Libre', icon('infinity') + '<span>Seguir en<br>Modo Libre</span>', 'pill yellow')}
        ${game.finale ? closet(game.worldId + 1) : bookButton()}
        ${button('next', game.level === 20 ? 'Volver al mapa' : 'Siguiente nivel', icon(game.level === 20 ? 'map' : 'play') +
          (game.level === 20 ? '<span>Volver al mapa</span>' : '<span>Siguiente nivel</span>'), 'pill green')}
      </div>
    </section>`;
}

function selectors(book: Book) {
  return `<div id="difficulties" role="group" aria-label="Dificultad">${difficulties.map(key =>
    `<button id="${key}" aria-pressed="${book.difficulty === key}"><span>${rules[key].label}</span>
    <small>${rules[key].age}</small></button>`).join('')}</div>
    <footer>${button('duel', 'Duelo', icon('duel') + 'Duelo', 'pill teal')}
    ${button('play', 'Jugar', icon('play') + 'Jugar', 'pill green')}
    ${button('timeAttack', 'Contrarreloj', icon('clock') + 'Contrarreloj', 'pill yellow')}</footer>`;
}

function result(game: Game, book: Book) {
  const won = game.outcome === 'won';
  const timed = game.mode === 'timeAttack';
  const heading = won ? '¡Lo lograste!' : game.outcome === 'timeout' ? '¡Tiempo!' : '¡Ganó tu rival!';
  const times = book.records[game.difficulty];
  const efforts = timed ? `<h3>Mejores tiempos · ${game.rules.label}</h3>
    <ol>${[0, 1, 2].map(n => `<li>${n+1}° <strong>${times[n] ? seconds(times[n]) : '—'}</strong></li>`).join('')}</ol>` : '';
  return (won ? party(game.level) : '') + `<section class="pause result">
    ${banner(heading)}
    <div class="summary">${icon(won ? 'crown' : 'clock')}${metres(game.size)} · ${seconds(game.time)}</div>
    ${efforts}
    <div class="actions">${button('home', game.challenge ? 'Inicio' : 'Mapa', icon(game.challenge ? 'home' : 'map'))}
    ${button('restart', 'Otra vez', icon('retry') + 'Otra vez', 'pill green')}</div></section>`;
}
const seconds = (value: number) => value.toFixed(2).replace('.', ',') + ' s';

function hud(game: Game) {
  const challenge = game.challenge;
  const title = game.mode === 'duel' ? 'Duelo' : game.mode === 'timeAttack' ? 'Contrarreloj' : game.free ? 'Libre' : '';
  return button('pause', 'Pausa', icon('pause')) +
    button('home', challenge ? 'Inicio' : 'Volver al mapa', icon(challenge ? 'home' : 'map')) + `
    <div id="meter" class="${challenge ? 'challenge' : ''}">
      <div id="track"><div id="fill"></div>${challenge ? '' : stars(0)}</div><span id="size"></span>
      <span id="difficulty">${title ? title + ' · ' : ''}${game.rules.label}</span>
    </div>
    ${game.timer === null ? '' : `<div id="timer">${icon('clock')}<span></span></div>`}
    ${game.mode !== 'duel' ? '' : `<div id="rivals">${game.rivals.map((_, i) =>
      `<span>${dino(i ? 3 : 1, true)}<b></b>${icon('next')}</span>`).join('')}</div>`}
    <div id="mission"><canvas id="sample"></canvas><span id="count"></span></div>
    <div id="pointer"><svg viewBox="0 0 64 54"><path fill="#ffdb16" stroke="#fff" stroke-width="6"
    stroke-linejoin="round" d="M32 4L60 43L32 32L4 43Z"/><path fill="#fff794" d="M32 11V26L14 34Z"/></svg></div>
    <div id="feedback" hidden></div>
    <div id="gesture" hidden><span>👆</span></div>
    <div id="stick" hidden><div id="knob"></div></div>
    ${button('turbo', 'Turbo', icon('bolt') + '<span>Turbo</span>', 'round yellow')}`;
}
export function markup(scene: Scene, book: Book, w: number, game: Game | null) {
  switch (scene) {
    case 'MENU': return `<a id="back" class="round" aria-label="Arcade" href="../../index.html">${icon('back')}</a>
      ${sound(book.muted)}<h1>${title()}</h1>
      ${worldsBook(book, true)}<div class="treasures">${keepsake('egg')}${keepsake('crystal')}</div>
      ${bookButton()}${closet(book.skin)}${selectors(book)}`;
    case 'MAP': return map(book);
    case 'ROUTE': return route(book, w);
    case 'ALBUM': return album(book, w);
    case 'SKINS': return wardrobe(book);
    case 'PLAYING': return hud(game!);
    case 'RESULT': return result(game!, book);
    case 'PAUSED': return `<div class="scrim"></div>${sound(book.muted)}
      <section class="pause">${banner('Pausa')}
      ${button('resume', 'Continuar', icon('play'), 'pill green')}
      <div class="actions">${button('restart', 'Repetir', icon('retry'))}${button('home', game?.challenge ? 'Inicio' : 'Mapa', icon(game?.challenge ? 'home' : 'map'))}</div></section>`;
    case 'LEVEL_CLEAR': return win(game!, book);
  }
}
