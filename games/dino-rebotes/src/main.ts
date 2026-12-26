/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop,
  GameAudio,
  InputController,
  readGameBootParams,
  registerGameDebug,
} from '@arturo/game-core';
import { createOverlayRoot } from '@arturo/ui-kit';
import { icon, logo, sprite } from './art';
import { Game, W, H, levels, powers, type Power } from './game';
import { mountGame } from './render';

const boot = readGameBootParams();
const input = new InputController();
const audio = new GameAudio();
const game = new Game(boot.seed, audio);
const root = createOverlayRoot();
root.style.visibility = 'hidden';
const titles = ['Huevo Gigante', 'Lluvia Triple', 'Imán Arcoíris'];
const stars = (won: boolean) => icon(won ? 'star' : 'empty').repeat(3);
const choices = powers
  .map(
    (name, i) => `
  <button data-power="${name}" aria-label="${titles[i]}">
    ${icon(name)}<span>${titles[i].replace(' ', '<br>')}</span>${icon('check')}
  </button>`,
  )
  .join('');

root.innerHTML = `${sprite}
  <section id="menu" data-testid="game-menu-overlay">
    <h1 aria-label="Dino Rebotes Mágicos">${logo}</h1>
    <div id="levels" role="group" aria-label="Elige tu nivel">
      ${levels
        .map(
          (name, i) => `
      <button data-level="${i + 1}" aria-label="${name}">
        ${icon('world' + i)}<b>${i + 1}</b>${icon('check')}
        <span>${name}</span><div class="stars"></div>
      </button>`,
        )
        .join('')}
    </div>
    <h2>Elige tu poder</h2>
    <div class="powers">${choices}</div>
    <button class="action" id="start" data-testid="game-menu-action">${icon('play')}¡JUGAR!</button>
  </section>
  <div id="field"></div>
  <div id="hud" data-testid="game-hud">
    <div class="counts">
      <div aria-label="Huevos">${icon('giant')}<span id="balls"></span></div>
      <div aria-label="Dorados">${icon('gold')}<span id="gold"></span></div>
      <div aria-label="Puntos">${icon('star')}<span id="score"></span></div>
    </div>
    <div class="controls">
      <div class="powers">${choices}</div>
      <button class="action" id="fire">${icon('rocket')}¡LANZA!</button>
    </div>
    <button class="action" id="rescue">${icon('dino')}+5 Huevos de Dino</button>
  </div>
  <section id="victory">
    <div class="stars">${stars(true)}</div>
    <h2>¡Increíble, Arturo!</h2>
    <div id="result"></div>
    <button class="action" id="next">${icon('play')}<span></span></button>
  </section>
  <a class="corner" id="arcade" href="../../index.html">${icon('back')}Arcade</a>
  <button class="corner" id="home" aria-label="Menú">${icon('home')}</button>
  <button class="corner" id="sound"></button>`;

const el = (id: string) => document.getElementById(id)!;
const fire = root.querySelector<HTMLButtonElement>('#fire')!;
const field = el('field');
const levelButtons = root.querySelectorAll<HTMLButtonElement>('[data-level]');
const powerButtons = root.querySelectorAll<HTMLButtonElement>('[data-power]');

let lastView = '';
function sync() {
  const menu = game.scene === 'MENU';
  const won = game.scene === 'LEVEL_CLEAR' && game.victoryTime >= 0.85;
  const key = [
    game.scene,
    game.level,
    game.power,
    game.score,
    game.ballsLeft,
    game.ready,
    game.rescue,
    won,
    audio.isMuted(),
  ].join('/');
  if (lastView === key) return;
  lastView = key;
  el('menu').hidden = el('arcade').hidden = !menu;
  el('hud').hidden = game.scene !== 'PLAYING';
  el('home').hidden = menu;
  el('rescue').hidden = !game.rescue;
  el('victory').hidden = !won;
  field.classList.toggle('aim', game.ready);
  fire.disabled = !game.ready;
  el('balls').textContent = String(game.ballsLeft);
  el('gold').textContent = String(game.goldenRemaining);
  el('score').textContent = String(game.score);
  el('sound').innerHTML = icon(audio.isMuted() ? 'silent' : 'sound');
  el('sound').setAttribute('aria-label', audio.isMuted() ? 'Activar sonido' : 'Silenciar');
  levelButtons.forEach((btn, i) => {
    btn.setAttribute('aria-pressed', String(i + 1 === game.level));
    if (menu) btn.querySelector('.stars')!.innerHTML = stars(!!game.records[i + 1]);
  });
  powerButtons.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(game.power === btn.dataset.power));
    btn.disabled = !menu && !game.ready;
  });
  if (won) {
    el('result').textContent = levels[game.level - 1] + ' · ' + game.score + ' puntos';
    el('next').querySelector('span')!.textContent = game.level === 3 ? '¡Otra vez!' : 'Siguiente nivel';
  }
}

function selectPower(name: unknown) {
  if (game.scene !== 'MENU' && !game.ready) return;
  if (!powers.includes(name as Power)) return;
  game.power = name as Power;
  audio.playPop(powers.indexOf(game.power) + 3);
}
function connect(paint: () => void) {
  function render() {
    sync();
    paint();
  }
  function click(id: string, action: () => void) {
    el(id).onclick = () => {
      action();
      render();
    };
  }
  input.attach();
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  click('start', () => game.start());
  click('home', () => game.menu());
  click('sound', () => {
    audio.unlock();
    if (!audio.toggleMute()) audio.playPop(4);
  });
  click('next', () => game.start((game.level % 3) + 1));
  click('fire', () => game.fire());
  click('rescue', () => game.grantExtraBalls());
  levelButtons.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        game.menu(i + 1);
        audio.playPop(i);
        render();
      }),
  );
  powerButtons.forEach(
    (btn) =>
      (btn.onclick = () => {
        selectPower(btn.dataset.power);
        render();
      }),
  );

  function aimPointer(e: PointerEvent) {
    const rect = field.getBoundingClientRect();
    game.aimAt(((e.clientX - rect.x) * W) / rect.width, ((e.clientY - rect.y) * H) / rect.height);
    paint();
  }
  field.onpointerdown = (e) => {
    if (!game.ready || !e.isPrimary || e.button !== 0) return;
    field.setPointerCapture(e.pointerId);
    aimPointer(e);
  };
  field.onpointermove = (e) => {
    if (game.ready && (field.hasPointerCapture(e.pointerId) || e.pointerType === 'mouse')) aimPointer(e);
  };
  field.onpointerup = (e) => {
    if (!field.hasPointerCapture(e.pointerId)) return;
    aimPointer(e);
    game.fire();
    render();
  };
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || game.scene !== 'PLAYING') return;
    e.preventDefault();
    if (!e.repeat) {
      game.fire();
      render();
    }
  });

  const loop = new FixedTimestepLoop({
    manualOnly: boot.testMode,
    onUpdate(dt) {
      const pressed = (key: string) => Number(input.isDown(key) || input.wasJustPressed(key));
      game.aim(game.angle + dt * 1.35 * (pressed('ArrowRight') - pressed('ArrowLeft')));
      game.step(dt);
      input.endFrame();
    },
    onRender: render,
  });
  if (boot.level) game.start(Number(boot.level));
  if (import.meta.env.DEV || boot.testMode)
    registerGameDebug({
      getState: () => game.snapshot(),
      advanceTime: (ms) => loop.advanceTime(ms),
      loadLevel: (id) => {
        game.start(Number(id));
        render();
      },
      triggerAction: (action, payload) => {
        const args = payload as
          | { angle?: number; x?: number; y?: number; power?: Power; level?: number }
          | undefined;
        switch (action) {
          case 'start':
            game.start(args?.level ?? (typeof payload === 'number' ? payload : game.level));
            break;
          case 'aim':
            if (args?.x !== undefined && args.y !== undefined) game.aimAt(args.x, args.y);
            else game.aim(Number(args?.angle ?? payload));
            break;
          case 'fire':
            game.fire();
            break;
          case 'selectPower':
            selectPower(args?.power ?? payload);
            break;
          case 'clearLevel':
            game.clearLevel();
            break;
          case 'grantExtraBalls':
            game.grantExtraBalls();
            break;
        }
        render();
      },
    });
  loop.start();
  root.style.visibility = 'visible';
}

sync();
// GameAudio uses loadAssetManifest internally. Reuse its result for Phaser.
void audio.loadFromManifest().then((manifest) => {
  const background = manifest?.assets.find((asset) => asset.id === 'bg_rebotes_cueva');
  mountGame(game, background?.path, connect);
});
