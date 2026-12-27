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
import { Game, W, H, difficulties, powers, pointsFor, type Difficulty, type Mode, type Power, type Signal } from './game';
import { Progress } from './progress';
import { backgrounds } from './scenery';
import { Effects, mountGame } from './render';
import { Sound } from './sound';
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
  calloutTime = 0;
let view: View, sound: Sound, paint: () => void;
function message(text: string) {
  el('callout').textContent = text;
  el('callout').hidden = false;
  calloutTime = 1.15;
}

const signal: Signal = (cue, x, y, peg) => {
  if (cue !== 'pulse') fx.burst(cue, x, y, game.hits, game.info.boss,
    peg && cue !== 'pop' ? pointsFor(peg) : 0);
  sound.effect(cue, cue === 'pop' ? game.popped : game.hits, game.info.world);
  switch (cue) {
    case 'phase':
      if (game.friendly && game.level === profile.unlocked && !profile.records[game.level]) {
        profile.checkpoint = game.checkpoint();
        profile.save();
      }
      if (game.mode === 'campaign') message(missions[game.board.mission]);
      break;
    case 'win': {
      profile.complete(game.level, game.stars, game.score, rng.int(1, 5));
      idle = 0;
      view.prize(false);
      break;
    }
    case 'baby':
      fx.rescue(x, y, peg!.skin!);
      break;
    case 'note':
      if (game.lit.length % 2 === 0) fx.flash(game.lit.at(-2)!, game.lit.at(-1)!);
      break;
    case 'light':
      if (game.lit.length > 1) fx.flash(game.lit.at(-2)!, game.lit.at(-1)!);
      break;
    case 'refill':
      message('+5');
      break;
    case 'catch':
      if (game.friendly && game.catches % 3 === 0) {
        message('★ ¡Tiro mágico! ★');
      }
      break;
    case 'fever':
      el('callout').hidden = true;
      break;
  }
};
const game = new Game(signal);
game.difficulty = profile.difficulty;
game.power = profile.power;
fx.world = world;

function interact() {
  idle = 0;
  game.interact();
}
function render() {
  const hint = game.scene === 'PLAYING' ? game.hint : idle >= 8;
  view.sync(sound.muted, hint);
  paint();
}
function menu(nextWorld = world, book = false) {
  cancelDrag();
  if (game.scene !== 'MENU') fx.reset();
  game.scene = 'MENU';
  game.mode = 'campaign';
  game.power = profile.power;
  game.difficulty = profile.difficulty;
  game.balls.length = 0;
  game.litPegs = [];
  game.bulletTimeActive = game.feverActive = game.resolving = false;
  game.cameraZoom = 1;
  game.hitStop = 0;
  album = book;
  world = fx.world = nextWorld;
  view.map(world, album);
  interact();
}
function start(id: number, bypass = false, mode: Mode = 'campaign') {
  if (!levels[id - 1] || (!bypass && id > profile.unlocked)) return;
  interact();
  album = false;
  root.classList.remove('album');
  cancelDrag();
  game.power = profile.power;
  game.start(id, bypass ? undefined : profile.checkpoint, mode);
  fx.reset();
  world = fx.world = game.info.world;
  theme(world);
  el('callout').hidden = true;
}
function chooseDifficulty(d: Difficulty) {
  if (!difficulties.includes(d)) return;
  game.difficulty = profile.difficulty = d;
  profile.save();
  if (game.scene === 'MENU') view.options();
  else start(game.level, true, game.mode);
}
function duel(mode: Mode, level = Math.max(world * 8 + 1, Math.min(profile.unlocked, world * 8 + 8))) {
  if (mode === '2p' || mode === 'cpu') start(level, true, mode);
}
function pause() {
  cancelDrag();
  interact();
  if (game.scene === 'PAUSED') {
    stopHold();
    game.scene = 'PLAYING';
  } else if (game.scene === 'PLAYING') {
    game.scene = 'PAUSED';
    el('reset').hidden = false;
    el('confirm').hidden = true;
  }
}
function select(power: Power) {
  if (!powers.includes(power) || !game.canFire) return;
  game.interact();
  game.power = power;
  if (game.mode === 'campaign') {
    profile.power = power;
    profile.save();
  }
  sound.effect('green', powers.indexOf(power) + 3);
}
function wear(id: number) {
  if (!profile.records[id]) return;
  profile.skin = id;
  profile.save();
  sound.effect('phase', 0);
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
    } else if (d.level) start(Number(d.level));
    else if (d.difficulty) chooseDifficulty(d.difficulty as Difficulty);
    else if (d.duel) duel(d.duel as Mode);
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
          break;
        case 'home':
          stopHold();
          menu();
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
        case 'retry':
          start(game.level, true, game.mode);
          break;
        case 'open':
          view.prize(true);
          sound.effect('green', 6);
          fx.burst('win', 400, 415, 0, true);
          break;
        case 'wear':
          wear(game.level);
          break;
        case 'next':
          if (game.level === 40) {
            menu(world, true);
          } else if (game.level >= profile.unlocked) menu(Math.floor((profile.unlocked - 1) / 8));
          else if (game.info.boss) {
            menu(world + 1);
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
    if (!game.canFire || !e.isPrimary || e.button !== 0 || game.holding) return;
    field.setPointerCapture(e.pointerId);
    drag = e.pointerId;
    game.holding = true;
    aimPointer(e);
  };
  field.onpointermove = (e) => {
    if (game.canFire && (drag === e.pointerId || (!game.holding && e.pointerType === 'mouse'))) aimPointer(e);
  };
  field.onpointercancel = field.onlostpointercapture = (e) => {
    if (drag === e.pointerId) cancelDrag();
  };
  field.onpointerup = (e) => {
    if (drag !== e.pointerId || !game.canFire) return;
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
      sound.music(world, game.scene === 'PAUSED', game.bulletTimeActive, game.feverActive);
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
        record: profile.best[game.difficulty][game.level] ?? 0,
        muted: sound.muted,
        bgmSource: sound.source,
        musicLevel: sound.musicLevel,
        background: backgrounds[world],
        guide: game.guide(),
        firstBounce: game.ready ? game.firstBounce : undefined,
      }),
      advanceTime: (ms) => loop.advanceTime(ms),
      loadLevel: (id) => {
        start(Number(id), true);
        render();
      },
      triggerAction: (action, payload) => {
        const p = payload as
          | { angle?: number; x?: number; y?: number; level?: number; power?: Power; difficulty?: Difficulty; mode?: Mode }
          | undefined;
        switch (action) {
          case 'setDifficulty':
            chooseDifficulty(p?.difficulty ?? payload as Difficulty);
            break;
          case 'startDuel':
            duel(p?.mode ?? (payload as Mode | undefined) ?? '2p', p?.level);
            break;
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
          case 'triggerLastTargetDrama':
            start(p?.level ?? game.level, true);
            game.triggerLastTargetDrama();
            break;
          case 'clearLevel':
            // Fast-forward the companion's actual shots, including all phase saves.
            cancelDrag();
            if (game.scene === 'PLAYING') loop.advanceTime(180_000);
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
  sound = new Sound(manifest);
  mountGame(game, fx, profile, manifest, (draw, art) => {
    paint = draw;
    view = new View(game, profile, art);
    connect();
  });
});
