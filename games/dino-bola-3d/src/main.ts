/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import './style.css';
import { FixedTimestepLoop, InputController, loadAssetManifest, readGameBootParams, registerGameDebug } from '@arturo/game-core';
import { createOverlayRoot } from '@arturo/ui-kit';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, stickRadius, type Item, type Signal } from './game';
import { View } from './view';
import { Sound } from './sound';
import { difficulties, modes, metres, stopwatch, type Difficulty, type Mode } from './rules';
import { Book } from './save';
import { icon } from './art';
import { landscape } from './backdrop';
import { courses, missions } from './content';
import { markup, type Scene } from './ui';
import { preparePaper } from './paper';

const boot = readGameBootParams();
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
canvas.insertAdjacentHTML('beforebegin', landscape());
const root = createOverlayRoot();
const view = new View(canvas);
const sound = new Sound();
const input = new InputController();
const el = (id: string) => document.getElementById(id)!;
const book = new Book();
let scene: Scene = 'MENU', previous: Scene = 'MENU', page = 0, world = 0;
let game: Game | null = null, clock = 0, pointer: number | null = null, ox = 0, oy = 0;
let batching = false;
let joy = { x: 0, z: 0 }, lastTask = '', flashEnd = 0, held = 0;
function release() {
  pointer = null;
  joy = { x: 0, z: 0 };
  el('stick')?.setAttribute('hidden', '');
}

function show(next: Scene) {
  cancelHold();
  release();
  lastTask = '';
  flashEnd = 0;
  input.setVirtualKey('ArrowRight', false);
  if (next === 'ALBUM' || next === 'SKINS') {
    if (scene !== next) previous = scene;
  }
  scene = next;
  sound.music(scene === 'PLAYING' ? world : scene === 'LEVEL_CLEAR' || scene === 'RESULT' && game?.outcome === 'won' ? 5 : -1);
  if (next === 'LEVEL_CLEAR') view.celebrate(clock);
  root.className = 'arturo-overlay-root ' + scene;
  el('land').dataset.world = scene === 'LEVEL_CLEAR' ? String(world + 1) : '';
  root.innerHTML = markup(scene, book, scene === 'ALBUM' ? page : world, game);
  canvas.style.opacity = scene === 'MENU' ? '0' : '1';
  el('land').classList.toggle('playing', scene === 'PLAYING' || scene === 'PAUSED');
  canvas.style.visibility = ['MENU', 'LEVEL_CLEAR', 'PLAYING', 'PAUSED'].includes(scene) ? 'visible' : 'hidden';
  view.dress(book.skin);
  el('sound')?.setAttribute('aria-pressed', String(!book.muted));
  render();
}

function start(level: number, mode: Mode = 'campaign', restart = false) {
  if (!courses[level - 1]) return;
  game?.world.free();
  const checkpoint = restart || book.difficulty === 'maestro' || book.cleared[level - 1] ? 0 : book.stars[level - 1];
  game = new Game(level, boot.seed, mode, handle, checkpoint, book.difficulty);
  world = game.worldId;
  view.reset(game);
  show('PLAYING');
}

function setDifficulty(value: unknown) {
  const key = value as Difficulty;
  if (!difficulties.includes(key)) return;
  book.difficulty = key;
  book.save();
  if (scene === 'MENU') {
    for (const id of difficulties) el(id).setAttribute('aria-pressed', String(id === key));
  } else if (game && (scene === 'PLAYING' || scene === 'PAUSED')) start(game.level, game.mode, true);
}

function setMode(value: unknown) {
  const mode = value as Mode;
  if (modes.includes(mode)) start(mode === 'campaign' ? game?.level ?? 1 : mode === 'free' ? world * 4 + 1 : 1, mode, true);
}

function flash(message: string) {
  const box = el('feedback');
  if (!box) return;
  box.innerHTML = message;
  box.hidden = false;
  box.getAnimations().forEach(a => a.cancel());
  box.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 380 });
  flashEnd = clock + 1.32;
}

function handle(type: Signal, item?: Item) {
  const g = game!;
  switch (type) {
    case 'pop':
      view.hit(g, item!);
      if (!batching) sound.pop(item!.size, g.combo);
      if (g.combo === 7 && clock > flashEnd) flash(icon('star') + ' ×8');
      break;
    case 'bump':
      view.hit(g, item!);
      if (!batching) sound.bounce();
      break;
    case 'land':
      view.land(g);
      if (!batching) sound.land();
      break;
    case 'finish':
      if (g.outcome === 'won' && g.mode === 'timeAttack') book.record(g.time);
      show('RESULT');
      break;
    case 'jump':
      if (!batching) sound.jump();
      break;
    case 'boost': if (!batching) sound.turbo(); break;
    case 'rainbow':
      flash('🌈 ×' + g.rainbows);
      if (!batching) sound.flourish();
      break;
    case 'goal':
      view.hit(g, item!, true);
      if (!batching) sound.pop(item!.size, g.remaining);
      if (g.mission === 'chest') {
        flash(['', '🧲', '🌈', icon('bolt')][g.prize]);
      }
      break;
    case 'surprise':
      if (clock > flashEnd) flash('🧲');
      break;
    case 'bridge':
      flash(starFlash(g.stars));
      if (!batching) sound.flourish();
      break;
    case 'task':
      if (g.mission === 'gate') {
        book.stars[g.level - 1] = Math.max(book.stars[g.level - 1], g.stars);
        book.save();
      }
      break;
    case 'win': {
      book.cleared[g.level - 1] = true;
      book.stars[g.level - 1] = 3;
      book.save();
      show('LEVEL_CLEAR');
      break;
    }
  }
}

function starFlash(count: number) { return icon('star').repeat(count); }
function pause() {
  show('PAUSED');
}
function resume() {
  show('PLAYING');
}
function back() {
  if (scene === 'PAUSED') resume();
  else if (scene === 'PLAYING') pause();
  else if (scene === 'ALBUM' || scene === 'SKINS') show(previous);
  else if (scene === 'ROUTE' || scene === 'LEVEL_CLEAR') show('MAP');
  else show('MENU');
}

root.addEventListener('click', e => {
  const button = (e.target as Element).closest('button');
  if (!button || button.disabled) return;
  sound.unlock();
  const id = button.id;
  if (id !== 'sound' && id !== 'turbo') sound.pop(0.52, 0);
  const n = Number(id.match(/\d+$/)?.[0]);
  switch (id) {
    case 'sound':
      book.muted = !book.muted;
      book.save();
      sound.mute(book.muted);
      button.innerHTML = icon(book.muted ? 'mute' : 'sound');
      button.setAttribute('aria-pressed', String(!book.muted));
      sound.pop(0.55, 3);
      break;
    case 'back': back(); break;
    case 'home': show(game?.challenge ? 'MENU' : 'MAP'); break;
    case 'peque': case 'aventurero': case 'maestro': setDifficulty(id); break;
    case 'duel': case 'timeAttack': setMode(id); break;
    case 'play': show('MAP'); break;
    case 'free': start(world * 4 + 1, 'free'); break;
    case 'album': page = world; show('ALBUM'); break;
    case 'skins': show('SKINS'); break;
    case 'prev': case 'nextPage':
      page = (page + (id === 'prev' ? 4 : 1)) % 5;
      show('ALBUM');
      break;
    case 'pause': pause(); break;
    case 'resume': resume(); break;
    case 'restart': start(game!.level, game!.mode, true); break;
    case 'continue': game!.continueFree(); show('PLAYING'); break;
    case 'next':
      if (game!.level === 20) { show('MAP'); }
      else start(game!.level + 1);
      break;
    case 'turbo': game!.boost(); render(); break;
    default:
      if (id.startsWith('world')) { world = n - 1; show('ROUTE'); }
      if (id.startsWith('level')) start(n);
      if (id.startsWith('skin') && book.owns(n)) {
        book.skin = n;
        book.save();
        show(previous);
      }
      if (id.startsWith('sticker')) {
        button.animate([{ rotate: '0deg' }, { rotate: '-10deg', scale: 1.28 }, { rotate: '7deg' }, { rotate: '0deg' }], { duration: 640 });
      }
  }
});

root.addEventListener('pointerdown', e => {
  const reset = (e.target as Element).closest('#reset');
  if (!reset || held) return;
  reset.setPointerCapture(e.pointerId);
  held = window.setTimeout(() => {
    held = 0;
    game?.world.free();
    game = null;
    book.clearProgress();
    book.save();
    world = page = 0;
    show('MENU');
  }, 4000);
});
function cancelHold() { clearTimeout(held); held = 0; }
root.addEventListener('pointermove', e => {
  if (!held) return;
  const reset = el('reset');
  if (!reset.hasPointerCapture(e.pointerId)) return;
  const r = reset.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancelHold();
});
for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  root.addEventListener(evt, cancelHold);
  canvas.addEventListener(evt, e => { if (pointer === e.pointerId) release(); });
}

canvas.addEventListener('pointerdown', e => {
  if (scene !== 'PLAYING' || pointer !== null) return;
  sound.unlock();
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
  if (e.pointerId !== pointer) return;
  const dx = e.clientX - ox, dz = e.clientY - oy, d = Math.max(stickRadius, Math.hypot(dx, dz));
  joy = { x: dx / stickRadius, z: dz / stickRadius };
  el('knob').style.transform = 'translate(' + dx / d * 40 + 'px,' + dz / d * 40 + 'px)';
});
window.addEventListener('keydown', e => {
  sound.unlock();
  if (e.code === 'Escape') back();
  if (e.code === 'Space' && scene === 'PLAYING') e.preventDefault();
});
window.addEventListener('blur', () => { release(); cancelHold(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { if (scene === 'LEVEL_CLEAR') sound.music(5); return; }
  cancelHold();
  if (scene === 'PLAYING') pause();
  else sound.music(-1);
});

function render() {
  if (batching) return;
  if (scene === 'PLAYING' && game) {
    const g = game, next = g.next;
    const tag = g.zone + '-' + g.mission + '-' + g.remaining;
    if (lastTask !== tag) {
      lastTask = tag;
      el('mission').hidden = !next;
      if (next) {
        const sample = el('sample') as HTMLCanvasElement;
        if (sample.dataset.kind !== next.kind) {
          view.thumbnail(next.kind, sample);
          sample.dataset.kind = next.kind;
        }
        el('count').textContent = g.targets.length === 1 ? '' : String(g.targets.length - g.remaining) + '/' + g.targets.length;
        el('mission').setAttribute('aria-label', missions[g.mission][0]);
      }
      el('track').querySelectorAll('i').forEach((e, i) => e.classList.toggle('lit', i < g.stars));
    }
    const gesture = el('gesture');
    gesture.hidden = g.difficulty !== 'peque' || g.idle < 8 || (g.idle - 8) % 16 > 5;
    if (next) {
      const a = Math.atan2(next.x - g.x, g.z - next.z);
      el('pointer').style.transform = 'rotate(' + a + 'rad) translateY(calc(-1 * var(--arm)))';
      if (!gesture.hidden) gesture.style.setProperty('--swipe', a + 'rad');
    }
    if (g.timer !== null) {
      const timer = el('timer'), label = timer.querySelector('span')!;
      const time = stopwatch(Math.ceil(g.timer));
      if (label.textContent !== time) label.textContent = time;
      timer.classList.toggle('urgent', g.timer <= 10);
    }
    g.rivals.forEach((r, i) => {
      const badge = el('rivals').children[i];
      const label = badge.querySelector('b')!;
      const score = r.absorbed ? '✓' : metres(r.size);
      if (label.textContent !== score) label.textContent = score;
      const arrow = badge.querySelector<SVGElement>('svg:last-child')!;
      arrow.style.visibility = r.absorbed ? 'hidden' : '';
      arrow.style.rotate = Math.atan2(r.z - g.z, r.x - g.x) + 'rad';
    });
    const meter = (g.free ? '∞ ' : '') + metres(g.size) + (g.challenge ? ' / ' + metres(g.goal) : '');
    if (el('size').textContent !== meter) el('size').textContent = meter;
    el('fill').style.transform = 'scaleX(' + g.progress + ')';
    el('feedback').hidden = clock >= flashEnd || g.mission === 'boss';
    el('turbo').classList.toggle('active', g.boostTime > 0);
    el('turbo').classList.toggle('charging', g.recharge > 0 && !g.boostTime);
  }
  view.render(game, scene, clock);
  if (scene === 'PLAYING' && game) el('pointer').hidden = !game.next || view.closeTarget;
  sound.update(scene === 'PLAYING' && game && !game.flight ? Math.hypot(game.vx, game.vz) : 0);
}

function update(dt: number) {
  if (scene !== 'PAUSED') clock += dt;
  if (scene === 'PLAYING' && game) {
    if (input.wasJustPressed('Space')) game.boost();
    const x = game.x, z = game.z, radius = game.size / 2;
    game.step(joy.x + +input.isDown('ArrowRight', 'KeyD') - +input.isDown('ArrowLeft', 'KeyA'),
      joy.z + +input.isDown('ArrowDown', 'KeyS') - +input.isDown('ArrowUp', 'KeyW'));
    view.roll(game, game.x - x, game.z - z, radius);
  }
  input.endFrame();
}

function state() {
  const g = scene === 'MENU' || scene === 'MAP' || scene === 'ROUTE' ? null : game;
  return {
    difficulty: book.difficulty, mode: g?.mode ?? 'campaign',
    terrainHeight: g?.terrainHeight ?? 0, vy: g?.vy ?? 0, clearance: g?.height ?? 0,
    wobble: g?.wobble ?? 0, massInertia: g?.massInertia ?? 0, landings: g?.landings ?? 0,
    timer: g?.timer ?? null, goal: g?.goal, outcome: g?.outcome, records: book.records,
    rivals: g?.rivals.map(r => ({ x: r.x, z: r.z, size: r.size, count: r.count, absorbed: r.absorbed })) ?? [],
    game: 'dino-bola-3d', scene, level: g?.level, world: world + 1, freeMode: g?.free, elapsedSeconds: g?.time,
    size: g?.size, player: g ? { x: g.x, z: g.z, y: g.size / 2 + g.base } : undefined, stars: g?.stars, zone: g?.zone, phase: g?.phase,
    mission: g?.mission, next: g?.next, remaining: g?.remaining, absorbedCount: g?.count, boss: g?.boss,
    befriended: g?.befriended, chests: g?.chests, followers: g?.followers.length, assist: g?.assist, idle: g?.idle,
    turbo: g?.boostTime, recharge: g?.recharge, rainbows: g?.rainbows, bounce: g?.bounce,
    muted: book.muted, music: sound.source, velocity: g && { x: g.vx, z: g.vz },
    motion: view.motion, cleared: book.cleared, savedStars: book.stars,
    bossScreen: g?.boss ? view.bossScreen : null,
    stickers: book.stickers, skin: book.skin, jumps: g?.jumps, snow: g?.snow, waves: g?.waveCount
  };
}
export type State = ReturnType<typeof state>;

const loop = new FixedTimestepLoop({
  onUpdate: update, manualOnly: boot.testMode,
  onRender: () => { if (scene !== 'PAUSED') render(); },
});
async function bootGame() {
  const [manifest] = await Promise.all([loadAssetManifest(), RAPIER.init()]);
  await preparePaper(manifest);
  sound.load(manifest);
  sound.mute(book.muted);
  input.attach();
  window.addEventListener('resize', render);
  const level = Number(boot.level);
  if (courses[level - 1] && (boot.testMode || book.open(level))) start(level);
  else show('MENU');
  if (boot.testMode || import.meta.env.DEV) registerGameDebug({
    ...{ setDifficulty, setMode },
    getState: state,
    advanceTime: ms => loop.advanceTime(ms),
    loadLevel: id => start(Number(id), 'campaign', true),
    teleport: (x, y, z) => { if (game) { game.teleport(x, z ?? y); view.center(game); render(); } },
    triggerAction: (action, payload) => {
      if (action === 'setDifficulty') setDifficulty(payload);
      if (action === 'setMode') setMode(payload);
      if (action === 'batch') batching = payload === true && boot.testMode;
      if (action === 'start') start(1);
      if (action === 'startFreeMode') start(world * 4 + 1, 'free');
      if (action === 'turbo') game?.boost();
      if (action === 'moveRight' || action === 'stopMove') input.setVirtualKey('ArrowRight', action === 'moveRight');
      if (action === 'stick' && Array.isArray(payload)) joy = { x: Number(payload[0]), z: Number(payload[1]) };
      render();
    },
  });
  loop.start();
}
void bootGame();
