/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop,
  InputController,
  SeededRng,
  loadAssetManifest,
  readGameBootParams,
  registerGameDebug,
} from '@arturo/game-core';
import { levels, missions } from './content';
import { Game, W, H, powers, type Power, type Signal } from './game';
import { Progress } from './progress';
import { Effects, mountGame } from './render';
import { Sound, type Voice } from './sound';
import { View, root, el, theme } from './view';

const boot = readGameBootParams();
const input = new InputController();
const profile = new Progress();
const fx = new Effects(new SeededRng(boot.seed));
const rng = new SeededRng(boot.seed);
const field = el('field');
let world = Math.floor((profile.unlocked - 1) / 8);
let idle = 0,
  album = false,
  hintSpoken = false,
  calloutTime = 0,
  greeted = false;
let view: View, sound: Sound, paint: () => void;
const worldVoice = () => ('vo_mundo' + (world + 1)) as Voice;

function message(text: string) {
  el('callout').textContent = text;
  el('callout').hidden = false;
  calloutTime = 1.15;
}

const signal: Signal = (cue, x, y, peg) => {
  fx.burst(cue, x, y, game.hits, game.info.boss);
  sound.effect(cue, game.hits);
  switch (cue) {
    case 'phase':
      if (game.level === profile.unlocked && !profile.records[game.level]) {
        profile.checkpoint = game.checkpoint();
        profile.save();
      }
      message(missions[game.board.mission]);
      if (game.board.mission === 'tickle') sound.narrate('vo_jefe');
      else sound.cheer(game.phase % 2 ? 'vo_genial' : 'vo_muy_bien');
      break;
    case 'win': {
      const first = !profile.records[game.level];
      profile.complete(game.level, game.stars, game.score, rng.int(1, 5));
      idle = 0;
      view.prize(false);
      sound.narrate(game.info.boss ? 'vo_jefe_amigo' : first ? 'vo_nivel_superado' : 'vo_increible_arturo');
      if (game.level === 40) sound.say('vo_ganaste_arturo');
      else if (game.info.boss && first) sound.say('vo_mundo_nuevo');
      if (first) sound.say(game.info.chest ? 'vo_premio' : 'vo_pegatina');
      break;
    }
    case 'green':
      sound.cheer('vo_poder_nuevo');
      break;
    case 'baby':
      fx.rescue(x, y, peg!.skin!);
      if (game.rescued % 8 === 1) sound.say('vo_bebe_rescatado');
      break;
    case 'note':
      if (game.lit.length % 2 === 0) fx.flash(game.lit.at(-2)!, game.lit.at(-1)!);
      break;
    case 'light':
      if (game.lit.length > 1) fx.flash(game.lit.at(-2)!, game.lit.at(-1)!);
      if (game.hits === 5) sound.cheer('vo_super_combo');
      break;
    case 'refill':
      sound.say('vo_huevos_extra');
      message('+5');
      break;
    case 'catch':
      if (game.catches % 3 === 0) {
        message('★ ¡Tiro mágico! ★');
        sound.cheer('vo_guau');
      }
      break;
    case 'wall':
    case 'fire':
    case 'return':
      break;
    default:
      if (game.hits === 5) sound.cheer('vo_super_combo');
      if (game.hits === 10) sound.cheer('vo_increible_arturo');
  }
};
const game = new Game(signal);
game.power = profile.power;
fx.world = world;

function interact() {
  idle = 0;
  hintSpoken = false;
  game.interact();
}
function render() {
  const hint = game.scene === 'PLAYING' ? game.hint : idle >= 8;
  if (hint && !hintSpoken && game.ready) {
    sound.cheer('vo_como');
    hintSpoken = true;
  }
  view.sync(sound.muted, hint);
  paint();
}
function menu(nextWorld = world, book = false) {
  cancelDrag();
  if (game.scene !== 'MENU') fx.reset();
  game.scene = 'MENU';
  game.balls.length = 0;
  album = book;
  world = fx.world = nextWorld;
  view.map(world, album);
  interact();
}
function start(id: number, bypass = false) {
  if (!levels[id - 1] || (!bypass && id > profile.unlocked)) return;
  interact();
  album = false;
  root.classList.remove('album');
  cancelDrag();
  game.start(id, bypass ? undefined : profile.checkpoint);
  fx.reset();
  world = fx.world = game.info.world;
  theme(world);
  el('callout').hidden = true;
  const guide = game.board.mission === 'tickle'
    ? 'vo_jefe'
    : game.level === 1 || game.phase > 0 ? 'vo_como' : 'vo_rompe_huevos';
  if (!greeted) sound.narrate('vo_hola_arturo', guide, worldVoice());
  else sound.narrate(worldVoice(), guide);
  greeted = true;
}
function pause() {
  cancelDrag();
  interact();
  if (game.scene === 'PAUSED') {
    stopHold();
    game.scene = 'PLAYING';
    sound.narrate('vo_otra_vez');
  } else if (game.scene === 'PLAYING') {
    game.scene = 'PAUSED';
    el('reset').hidden = false;
    el('confirm').hidden = true;
    sound.narrate('vo_descanso');
  }
}
function select(power: Power) {
  if (!powers.includes(power) || !game.ready) return;
  game.interact();
  game.power = profile.power = power;
  profile.save();
  sound.effect('green', powers.indexOf(power) + 3);
  sound.cheer('vo_poder_nuevo');
}
function wear(id: number) {
  if (!profile.records[id]) return;
  profile.skin = id;
  profile.save();
  sound.effect('phase', 0);
  sound.cheer('vo_dino_nuevo');
  if (album) view.map(world, true);
  else view.prize(true);
}

let hold = 0;
let drag: number | undefined;
function cancelDrag() {
  if (drag !== undefined && field.hasPointerCapture(drag)) field.releasePointerCapture(drag);
  drag = undefined;
  game.holding = false;
}
function stopHold() {
  clearTimeout(hold);
  el('reset').classList.remove('holding');
}
function wire() {
  input.attach();
  function gesture() {
    interact();
    sound.unlock();
  }
  window.addEventListener('pointerdown', gesture, { capture: true });
  window.addEventListener('keydown', (e) => {
    gesture();
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') pause();
    if (e.code === 'Space' && game.scene === 'PLAYING' && !game.holding) {
      e.preventDefault();
      game.fire();
    }
    render();
  });
  document.addEventListener('visibilitychange', () => {
    sound.background(document.hidden);
    if (document.hidden && game.scene === 'PLAYING') {
      pause();
      render();
    }
  });
  root.onclick = (e) => {
    const b = (e.target as Element).closest('button');
    if (!b || b.disabled) return;
    interact();
    const d = b.dataset;
    if (d.world) {
      menu(Number(d.world) - 1, album);
      sound.narrate(worldVoice());
    } else if (d.level) start(Number(d.level));
    else if (d.power) select(d.power as Power);
    else if (d.skin) wear(Number(d.skin));
    else
      switch (b.id) {
        case 'start':
          if (profile.unlocked <= world * 8) menu(Math.floor((profile.unlocked - 1) / 8));
          else start(Math.min(profile.unlocked, world * 8 + 8));
          break;
        case 'book':
          menu(world, true);
          sound.narrate('vo_album');
          break;
        case 'home':
          stopHold();
          menu();
          sound.narrate('vo_elige_mundo');
          break;
        case 'sound':
          sound.toggle();
          break;
        case 'pause':
        case 'resume':
          pause();
          break;
        case 'fire':
          game.fire();
          break;
        case 'open':
          view.prize(true);
          sound.say('vo_dino_nuevo');
          sound.effect('green', 6);
          fx.burst('win', 400, 415, 0, true);
          break;
        case 'wear':
          wear(game.level);
          break;
        case 'next':
          if (game.level === 40) {
            menu(world, true);
            sound.narrate('vo_album');
          } else if (game.level >= profile.unlocked) menu(Math.floor((profile.unlocked - 1) / 8));
          else if (game.info.boss) {
            menu(world + 1);
            sound.narrate(worldVoice());
          } else start(game.level + 1);
          break;
        case 'cancel':
          el('confirm').hidden = true;
          el('reset').hidden = false;
          break;
        case 'erase':
          if (game.scene !== 'PAUSED' || el('confirm').hidden) break;
          profile.reset();
          game.power = profile.power;
          menu(0);
          sound.narrate('vo_elige_mundo');
          break;
      }
    render();
  };
  const reset = el('reset');
  reset.oncontextmenu = (e) => e.preventDefault();
  reset.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    reset.setPointerCapture(e.pointerId);
    reset.classList.add('holding');
    hold = window.setTimeout(() => {
      if (game.scene !== 'PAUSED' || !reset.hasPointerCapture(e.pointerId)) return;
      reset.hidden = true;
      el('confirm').hidden = false;
      stopHold();
    }, 4000);
  };
  reset.onlostpointercapture = reset.onpointerup = reset.onpointercancel = stopHold;
  window.addEventListener('blur', () => {
    stopHold();
    cancelDrag();
  });

  function aimPointer(e: PointerEvent) {
    const r = field.getBoundingClientRect();
    game.aimAt({
      x: ((e.clientX - r.left) * W) / r.width,
      y: ((e.clientY - r.top) * H) / r.height - game.scrollOffset,
    });
    interact();
    if (boot.testMode) render();
  }
  field.onpointerdown = (e) => {
    if (!game.ready || !e.isPrimary || e.button !== 0 || game.holding) return;
    field.setPointerCapture(e.pointerId);
    drag = e.pointerId;
    game.holding = true;
    aimPointer(e);
  };
  field.onpointermove = (e) => {
    if (game.ready && (drag === e.pointerId || (!game.holding && e.pointerType === 'mouse'))) aimPointer(e);
  };
  field.onpointercancel = field.onlostpointercapture = (e) => {
    if (drag === e.pointerId) cancelDrag();
  };
  field.onpointerup = (e) => {
    if (drag !== e.pointerId || !game.ready) return;
    aimPointer(e);
    cancelDrag();
    game.fire();
    render();
  };
}

function connect() {
  wire();
  menu();
  const loop = new FixedTimestepLoop({
    manualOnly: boot.testMode,
    onUpdate(dt) {
      const key = (k: string) => Number(input.isDown(k) || input.wasJustPressed(k));
      const direction = key('ArrowRight') - key('ArrowLeft');
      if (direction && !game.holding) game.aim(game.angle + dt * 1.35 * direction);
      game.tick();
      fx.tick(game);
      if (game.scene !== 'PAUSED' && calloutTime > 0 && (calloutTime -= dt) <= 0) el('callout').hidden = true;
      idle += dt;
      sound.music(world, game.scene === 'PAUSED');
      input.endFrame();
    },
    onRender: render,
  });
  if (boot.level) start(Number(boot.level), boot.testMode);
  if (boot.testMode || import.meta.env.DEV)
    registerGameDebug({
      getState: () => ({
        ...game.snapshot(),
        scene: album ? 'ALBUM' : game.scene,
        world: world + 1,
        unlocked: profile.unlocked,
        stickers: profile.count,
        skin: profile.skin,
        gift: profile.gift,
        stars: profile.records[game.level]?.stars ?? 0,
        muted: sound.muted,
        voices: sound.loaded,
      }),
      advanceTime: (ms) => loop.advanceTime(ms),
      loadLevel: (id) => {
        start(Number(id), true);
        render();
      },
      triggerAction: (action, payload) => {
        const p = payload as
          | { angle?: number; x?: number; y?: number; level?: number; power?: Power }
          | undefined;
        switch (action) {
          case 'start':
            start(p?.level ?? Number(payload ?? profile.unlocked), boot.testMode);
            break;
          case 'aim':
            if (p?.x !== undefined && p.y !== undefined) game.aimAt({ x: p.x, y: p.y });
            else game.aim(Number(p?.angle ?? payload));
            break;
          case 'fire':
            game.fire();
            break;
          case 'selectPower':
            select(p?.power ?? (payload as Power));
            break;
          case 'pause':
            pause();
            break;
          case 'home':
            menu();
            break;
        }
        render();
      },
    });
  loop.start();
  root.style.visibility = 'visible';
  el('loading').hidden = true;
}

void loadAssetManifest().then((manifest) => {
  sound = new Sound(manifest, boot.seed);
  mountGame(game, fx, profile, manifest, (draw, art) => {
    paint = draw;
    view = new View(game, profile, art);
    connect();
  });
});
