/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import './style.css';
import { FixedTimestepLoop, readGameBootParams, registerGameDebug, SeededRng } from '@arturo/game-core';
import { createOverlayRoot } from '@arturo/ui-kit';
import RAPIER from '@dimforge/rapier3d-compat';
import { badge, icon, landscape, logo, stars } from './art';
import { Game } from './game';
import { themes } from './models';
import { View } from './view';

const boot = readGameBootParams();
const canvas = document.querySelector('canvas')!;
canvas.insertAdjacentHTML('beforebegin', landscape());
const root = createOverlayRoot();
const view = new View(canvas);
const el = (id: string) => document.getElementById(id)!;
const meters = (n: number) => n.toFixed(1).replace('.', ',') + ' m';
let game: Game;

let pointer: number | null = null;
let ox = 0, oy = 0;
function release() {
  if (pointer === null) return;
  game.joy.x = game.joy.z = 0;
  pointer = null;
  el('stick')?.setAttribute('hidden', '');
}

canvas.addEventListener('pointerdown', e => {
  if (game?.scene !== 'PLAYING' || pointer !== null) return;
  game.audio.unlock();
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  ox = e.clientX; oy = e.clientY;
  const stick = el('stick');
  stick.style.left = ox + 'px';
  stick.style.top = oy + 'px';
  stick.hidden = false;
  el('knob').style.transform = '';
});
canvas.addEventListener('pointermove', e => {
  if (pointer !== e.pointerId) return;
  const dx = e.clientX - ox, dz = e.clientY - oy;
  const d = Math.max(48, Math.hypot(dx, dz));
  game.joy = { x: dx / d, z: dz / d };
  el('knob').style.transform = `translate(${game.joy.x * 40}px,${game.joy.z * 40}px)`;
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  canvas.addEventListener(event, e => { if (pointer === e.pointerId) release(); });
}
window.addEventListener('blur', release);
window.addEventListener('keydown', e => {
  if (!game) return;
  if (e.code === 'Escape' && game.scene !== 'MENU') game.menu();
  if (e.code === 'Space' && game.scene === 'PLAYING') e.preventDefault();
});

function picker() {
  const choices = themes.map(({ title }, i) => {
    const score = game.records[i + 1];
    return `<button class="choice c${i}" id="level${i}" aria-label="${title}">
          ${badge(i)}<span class="copy">${title}
            <span class="rating">${stars(score?.stars ?? 0)}${score ? `<small>${meters(score.bestSize)}</small>` : ''}</span>
          </span><span class="play">${icon('play')}</span>
        </button>`;
  }).join('');
  return `<h1>${logo(false)}</h1>
    <nav aria-label="Elige un nivel">
      ${choices}
      <button class="choice free" id="free">${badge(3)}<span class="copy">Modo Libre</span>
        <span class="play">${icon('infinity')}</span></button>
    </nav>`;
}

function celebration() {
  const rng = new SeededRng(boot.seed);
  const confetti = Array.from({ length: 95 }, () => {
    const hue = rng.int(0, 359);
    return `<b style="left:${rng.next() * 100}%;top:${rng.next() * 100}%;background:hsl(${hue} 99% 59%);
      transform:rotate(${hue}deg);animation-delay:-${rng.next() * 3}s"></b>`;
  }).join('');
  return `<div id="party">${confetti}</div>
    <h1>${logo(true)}</h1>
    <section id="win">
      <div class="prize">${stars(3)}</div>
      <h2>¡Nivel superado!</h2><strong>${game.theme.title} · ${meters(game.size)}</strong>
      <button id="next">${icon('play')}${game.level === 3 ? 'Volver a jugar' : 'Siguiente nivel'}</button>
      <button id="continue">${icon('infinity')}Seguir en Modo Libre</button>
    </section>`;
}

function hud() {
  return `<div id="meter" role="meter" aria-label="Tamaño" aria-valuemin="1" aria-valuemax="${game.theme.target}">
      <span id="size"></span>
      <div id="track"><div id="fill"></div>${stars(0)}</div>
      <span id="goal">${game.freeMode ? icon('infinity') : meters(game.theme.target)}</span>
    </div>
    <button id="turbo" aria-label="Turbo">${icon('bolt')}Turbo</button>
    <div id="stick" hidden><div id="knob"></div></div>`;
}

function show() {
  release();
  game.input.setVirtualKey('ArrowRight', false);
  const menu = game.scene === 'MENU', play = game.scene === 'PLAYING';
  root.className = 'arturo-overlay-root ' + game.scene;
  root.innerHTML = `
    ${menu ? `<a id="back" class="corner" href="../../index.html">${icon('back')} Arcade</a>` :
      `<button id="home" class="corner" aria-label="Menú">${icon('home')}</button>`}
    <button id="sound" class="corner" aria-label="Sonido"></button>
    ${menu ? picker() : play ? hud() : celebration()}`;
  function sound() {
    el('sound').innerHTML = icon(game.audio.isMuted() ? 'mute' : 'sound');
    el('sound').setAttribute('aria-pressed', String(!game.audio.isMuted()));
  }
  sound();
  el('sound').onclick = () => {
    game.audio.unlock();
    game.audio.toggleMute();
    game.audio.playPop(3);
    sound();
  };
  if (menu) {
    themes.forEach((_, i) => el('level' + i).onclick = () => game.start(i + 1));
    el('free').onclick = () => game.start(1, true);
  } else {
    el('home').onclick = () => game.menu();
    if (play) el('turbo').onclick = () => { game.boost(); render(); };
    else {
      el('next').onclick = () => game.start(game.level % 3 + 1);
      el('continue').onclick = () => game.continueFree();
    }
  }
  render();
}

function render() {
  view.render(game);
  if (game.scene !== 'PLAYING') return;
  const value = meters(game.size);
  if (el('size').textContent !== value) {
    el('size').textContent = value;
    el('meter').setAttribute('aria-valuenow', String(Math.min(game.size, game.theme.target)));
  }
  el('fill').style.clipPath = `inset(0 ${100 - game.progress * 100}% 0 0 round 2em)`;
  el('track').querySelectorAll('i').forEach((e, i) => e.classList.toggle('lit', i < game.stars));
  el('turbo').classList.toggle('active', game.turbo > 0);
}

const loop = new FixedTimestepLoop({ onUpdate: dt => game.update(dt), onRender: render, manualOnly: boot.testMode });
async function bootGame() {
  await RAPIER.init();
  game = new Game(boot.seed, {
    reset: () => view.reset(game),
    roll: (dx, dz) => view.roll(game, dx, dz),
    hit: item => view.hit(game, item),
    change: show,
  });
  await game.audio.loadFromManifest();
  window.addEventListener('resize', render);
  if (boot.level) game.start(Number(boot.level));
  else show();
  if (boot.testMode || import.meta.env.DEV) registerGameDebug({
    getState: () => game.state(),
    advanceTime: ms => loop.advanceTime(ms),
    triggerAction: action => { game.action(action); render(); },
    loadLevel: id => game.start(Number(id)),
    teleport: (x, y, z) => { game.teleport(x, z ?? y); render(); },
  });
  loop.start();
}
void bootGame();
