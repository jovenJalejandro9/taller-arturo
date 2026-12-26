import '@arturo/ui-kit/styles.css';
import {
  FixedTimestepLoop,
  InputController,
  SeededRng,
  readGameBootParams,
  registerGameDebug,
} from '@arturo/game-core';
import { createHudBar, createMenuOverlay, createOverlayRoot, createTouchPad } from '@arturo/ui-kit';

const boot = readGameBootParams();
const rng = new SeededRng(boot.seed);
const input = new InputController();
input.attach();

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const ctx = canvas.getContext('2d')!;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

let scene: 'MENU' | 'PLAYING' = 'MENU';
let score = 0;
let elapsedSeconds = 0;
const player = { x: 240, y: 360, speed: 300 };
const target = { x: 400 + rng.range(80, 320), y: 220 + rng.range(0, 220) };

const overlay = createOverlayRoot();
const hud = createHudBar([
  { id: 'score', label: 'Puntos', initialValue: '0' },
  { id: 'engine', label: 'Modo', initialValue: '3D' },
]);
hud.setVisible(false);

const menu = createMenuOverlay({
  title: 'Dino Bola Tragona 3D',
  subtitle: 'Plantilla lista para implementar el Hito M1 (Greybox jugable).',
  buttonLabel: 'Jugar',
  onAction: startGame,
});

const touchPad = createTouchPad(
  [
    { label: '◀', code: 'ArrowLeft', group: 'left' },
    { label: '▶', code: 'ArrowRight', group: 'left' },
    { label: '▲', code: 'ArrowUp', group: 'right' },
    { label: '▼', code: 'ArrowDown', group: 'right' },
  ],
  (code, pressed) => input.setVirtualKey(code, pressed),
);
touchPad.classList.add('arturo-hidden');

overlay.append(hud.element, touchPad, menu.element);

function startGame() {
  scene = 'PLAYING';
  score = 0;
  elapsedSeconds = 0;
  hud.setValue('score', '0');
  hud.setVisible(true);
  touchPad.classList.remove('arturo-hidden');
  menu.hide();
}

function update(dt: number) {
  if (scene !== 'PLAYING') {
    input.endFrame();
    return;
  }
  elapsedSeconds += dt;
  if (input.isDown('ArrowRight', 'KeyD')) player.x += player.speed * dt;
  if (input.isDown('ArrowLeft', 'KeyA')) player.x -= player.speed * dt;
  if (input.isDown('ArrowUp', 'KeyW')) player.y -= player.speed * dt;
  if (input.isDown('ArrowDown', 'KeyS')) player.y += player.speed * dt;

  player.x = Math.max(24, Math.min(canvas.width - 24, player.x));
  player.y = Math.max(80, Math.min(canvas.height - 24, player.y));

  const dx = player.x - target.x;
  const dy = player.y - target.y;
  if (Math.hypot(dx, dy) < 42) {
    score += 10;
    hud.setValue('score', String(score));
    target.x = rng.range(120, Math.max(240, canvas.width - 120));
    target.y = rng.range(120, Math.max(240, canvas.height - 120));
  }
  input.endFrame();
}

function render() {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(target.x, target.y, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(player.x, player.y, 24, 0, Math.PI * 2);
  ctx.fill();
}

const loop = new FixedTimestepLoop({
  onUpdate: update,
  onRender: render,
  manualOnly: boot.testMode,
});

registerGameDebug({
  getState: () => ({
    game: 'dino-bola-3d',
    scene,
    score,
    elapsedSeconds: Number(elapsedSeconds.toFixed(3)),
    player: { x: Math.round(player.x), y: Math.round(player.y) },
  }),
  advanceTime: (ms) => loop.advanceTime(ms),
  triggerAction: (action) => {
    if (action === 'start') startGame();
    if (action === 'moveRight') input.setVirtualKey('ArrowRight', true);
    if (action === 'stopMove') input.setVirtualKey('ArrowRight', false);
  },
});

loop.start();
