/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import './style.css';
import { FixedTimestepLoop, InputController, readGameBootParams, registerGameDebug } from '@arturo/game-core';
import { createOverlayRoot } from '@arturo/ui-kit';
import RAPIER from '@dimforge/rapier3d-compat';
import { Game, stickRadius, type Item, type Signal } from './game';
import { View } from './view';
import { Sound } from './sound';
import { Book } from './save';
import { icon, landscape } from './art';
import { courses, missions } from './content';
import { markup, type Scene } from './ui';
import type { AssetId } from './assets.generated';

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
const worldVoice = (id: number) => ('vo_mundo' + (id + 1)) as AssetId;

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
  sound.music(scene === 'PLAYING' ? world : -1);
  if (next === 'LEVEL_CLEAR') view.celebrate(clock);
  root.className = 'arturo-overlay-root ' + scene;
  el('land').dataset.world = scene === 'LEVEL_CLEAR' ? String(world + 1) : '';
  root.innerHTML = markup(scene, book, scene === 'ALBUM' ? page : world, game);
  canvas.style.visibility = ['MENU', 'LEVEL_CLEAR', 'PLAYING', 'PAUSED'].includes(scene) ? 'visible' : 'hidden';
  view.dress(book.skin);
  el('sound')?.setAttribute('aria-pressed', String(!book.muted));
  render();
}

function start(level: number, free = false, restart = false) {
  if (!courses[level - 1]) return;
  game?.world.free();
  const checkpoint = restart || book.cleared[level - 1] ? 0 : book.stars[level - 1];
  game = new Game(level, boot.seed, free, handle, checkpoint);
  world = game.worldId;
  view.reset(game);
  show('PLAYING');
  if (free) { sound.replace(worldVoice(world), 'vo_como'); return; }
  sound.replace(...(game.finale ? ['vo_jefe' as const] : level === 1 ? ['vo_como' as const] : [worldVoice(world)]));
  sound.instruct(game.mission);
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
      if (!batching) sound.pop(g.combo);
      if (g.combo === 7 && clock > flashEnd) flash(icon('star') + ' ×8');
      break;
    case 'bump':
      view.hit(g, item!);
      if (!batching) sound.fx.playBoing();
      break;
    case 'jump':
      if (!batching) sound.fx.playTone(824, 0.22, 'sine', 0.085);
      break;
    case 'boost': if (!batching) sound.fx.playTone(660, 0.19, 'sine'); break;
    case 'rainbow':
      flash('🌈 ×' + g.rainbows);
      if (!batching) sound.fx.playTone(988, 0.24, 'sine', 0.095);
      break;
    case 'goal':
      view.hit(g, item!, true);
      if (!batching) sound.pop(6 + g.remaining % 5);
      if (g.mission === 'chest') {
        flash(['', '🧲', '🌈', icon('bolt')][g.prize]);
        sound.say('vo_premio');
      } else if (g.remaining === 0 && g.phase < 2) sound.say(g.phase ? 'vo_genial' : 'vo_muy_bien');
      break;
    case 'surprise':
      if (clock > flashEnd) flash('🧲');
      if (item && g.phase === 0 && !g.zone) sound.say('vo_guau');
      break;
    case 'bridge':
      flash(starFlash(g.stars));
      sound.say(g.zone === 1 ? 'vo_increible_arturo' : 'vo_que_gigante');
      break;
    case 'task':
      if (g.mission === 'gate') {
        book.stars[g.level - 1] = Math.max(book.stars[g.level - 1], g.stars);
        book.save();
        sound.say('vo_ya_cabe');
      }
      sound.instruct(g.mission);
      break;
    case 'win': {
      const first = !book.cleared[g.level - 1];
      book.cleared[g.level - 1] = true;
      book.stars[g.level - 1] = 3;
      book.save();
      sound.fx.playFanfare();
      sound.replace(g.finale ? 'vo_jefe_amigo' : 'vo_nivel_superado');
      if (g.level === 20) sound.say('vo_ganaste_arturo');
      if (first) {
        if (g.finale) {
          sound.say('vo_dino_nuevo');
          if (g.level < 20) sound.say('vo_mundo_nuevo');
        } else sound.say('vo_pegatina');
      } else sound.say('vo_otra_vez');
      show('LEVEL_CLEAR');
      break;
    }
  }
}

function starFlash(count: number) { return icon('star').repeat(count); }
function pause() {
  if (document.hidden) sound.replace();
  else sound.replace('vo_descanso');
  show('PAUSED');
}
function resume() {
  sound.replace();
  if (game && !game.free) sound.instruct(game.mission);
  show('PLAYING');
}
function back() {
  sound.replace();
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
  const n = Number(id.match(/\d+$/)?.[0]);
  switch (id) {
    case 'sound':
      book.muted = !book.muted;
      book.save();
      sound.mute(book.muted);
      button.innerHTML = icon(book.muted ? 'mute' : 'sound');
      button.setAttribute('aria-pressed', String(!book.muted));
      sound.pop(3);
      break;
    case 'back': back(); break;
    case 'home': sound.replace('vo_elige_mundo'); show('MAP'); break;
    case 'play': sound.replace('vo_hola_arturo', 'vo_elige_mundo'); show('MAP'); break;
    case 'free': start(world * 4 + 1, true); break;
    case 'album': page = world; sound.replace('vo_album'); show('ALBUM'); break;
    case 'skins': sound.replace(); show('SKINS'); break;
    case 'prev': case 'nextPage':
      page = (page + (id === 'prev' ? 4 : 1)) % 5;
      sound.replace(worldVoice(page));
      show('ALBUM');
      break;
    case 'pause': pause(); break;
    case 'resume': resume(); break;
    case 'restart': start(game!.level, game!.free, true); sound.say('vo_otra_vez'); break;
    case 'continue': game!.continueFree(); sound.replace(); show('PLAYING'); break;
    case 'next':
      if (game!.level === 20) { sound.replace('vo_elige_mundo'); show('MAP'); }
      else start(game!.level + 1);
      break;
    case 'turbo': game!.boost(); render(); break;
    default:
      if (id.startsWith('world')) { world = n - 1; sound.replace(worldVoice(world)); show('ROUTE'); }
      if (id.startsWith('level')) start(n);
      if (id.startsWith('skin') && book.owns(n)) {
        book.skin = n;
        book.save();
        sound.replace('vo_genial');
        show(previous);
      }
      if (id.startsWith('sticker')) {
        sound.replace('vo_pegatina');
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
    sound.replace();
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
  if (e.code === 'Escape') back();
  if (e.code === 'Space' && scene === 'PLAYING') e.preventDefault();
});
window.addEventListener('blur', () => { release(); cancelHold(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  cancelHold();
  if (scene === 'PLAYING') pause();
  else sound.replace();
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
    gesture.hidden = g.idle < 8 || (g.idle - 8) % 16 > 5;
    if (next) {
      const a = Math.atan2(next.x - g.x, g.z - next.z);
      el('pointer').style.transform = 'rotate(' + a + 'rad) translateY(calc(-1 * var(--arm)))';
      if (!gesture.hidden) gesture.style.setProperty('--swipe', a + 'rad');
    }
    const meter = (g.free ? '∞ ' : '') + g.size.toFixed(1).replace('.', ',') + ' m';
    if (el('size').textContent !== meter) el('size').textContent = meter;
    el('fill').style.transform = 'scaleX(' + g.progress + ')';
    el('feedback').hidden = clock >= flashEnd || g.mission === 'boss';
    el('turbo').classList.toggle('active', g.boostTime > 0);
    el('turbo').classList.toggle('charging', g.recharge > 0 && !g.boostTime);
  }
  view.render(game, scene, clock);
  if (scene === 'PLAYING' && game) el('pointer').hidden = !game.next || view.closeTarget;
  sound.update();
}

function update(dt: number) {
  if (scene !== 'PAUSED') clock += dt;
  if (scene === 'PLAYING' && game) {
    if (input.wasJustPressed('Space')) game.boost();
    const x = game.x, z = game.z, idle = game.idle;
    game.step(joy.x + +input.isDown('ArrowRight', 'KeyD') - +input.isDown('ArrowLeft', 'KeyA'),
      joy.z + +input.isDown('ArrowDown', 'KeyS') - +input.isDown('ArrowUp', 'KeyW'));
    if (idle < 8 && game.idle >= 8 && !game.done) sound.say('vo_como');
    view.roll(game, game.x - x, game.z - z);
  }
  input.endFrame();
}

function state() {
  const g = game;
  return {
    game: 'dino-bola-3d', scene, level: g?.level, world: world + 1, freeMode: g?.free, elapsedSeconds: g?.time,
    size: g?.size, player: g ? { x: g.x, z: g.z, y: g.size / 2 + g.height } : undefined, stars: g?.stars, zone: g?.zone, phase: g?.phase,
    mission: g?.mission, next: g?.next, remaining: g?.remaining, absorbedCount: g?.count, boss: g?.boss,
    befriended: g?.befriended, chests: g?.chests, followers: g?.followers.length, assist: g?.assist, idle: g?.idle,
    turbo: g?.boostTime, recharge: g?.recharge, rainbows: g?.rainbows, bounce: g?.bounce,
    muted: book.muted, voices: sound.loaded, activeVoices: sound.playing, cleared: book.cleared, savedStars: book.stars,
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
  await Promise.all([RAPIER.init(), sound.load().catch(() => console.warn('Voces no disponibles'))]);
  sound.mute(book.muted);
  input.attach();
  window.addEventListener('resize', render);
  const level = Number(boot.level);
  if (courses[level - 1] && (boot.testMode || book.open(level))) start(level);
  else show('MENU');
  if (boot.testMode || import.meta.env.DEV) registerGameDebug({
    getState: state,
    advanceTime: ms => loop.advanceTime(ms),
    loadLevel: id => start(Number(id), false, true),
    teleport: (x, y, z) => { if (game) { game.x = x; game.z = z ?? y; game.vx = game.vz = 0; render(); } },
    triggerAction: (action, payload) => {
      if (action === 'batch') batching = payload === true && boot.testMode;
      if (action === 'start') start(1);
      if (action === 'startFreeMode') start(world * 4 + 1, true);
      if (action === 'turbo') game?.boost();
      if (action === 'moveRight' || action === 'stopMove') input.setVirtualKey('ArrowRight', action === 'moveRight');
      if (action === 'stick' && Array.isArray(payload)) joy = { x: Number(payload[0]), z: Number(payload[1]) };
      render();
    },
  });
  loop.start();
}
void bootGame();
