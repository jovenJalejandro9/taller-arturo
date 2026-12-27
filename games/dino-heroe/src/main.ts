/// <reference types="vite/client" />
import Phaser from 'phaser';
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop, InputController, loadAssetManifest,
  readGameBootParams, registerGameDebug,
} from '@arturo/game-core';
import { heroes, type Point, type Power } from './adventure';
import { Battle, dragThreshold, joystick, type Event } from './battle';
import { difficulties } from './combat';
import { makeTextures } from './paper';
import { Renderer, viewport } from './renderer';
import { UI } from './ui';
import { Sound } from './sound';
import { grant, newSave, readSave, store, unlocked } from './save';

const boot = readGameBootParams();
const input = new InputController();
const save = readSave();

function run(scene: Phaser.Scene, renderer: Renderer, sound: Sound, backgrounds: string[]) {
  input.attach();
  let game = new Battle(1, save.hero, boot.seed, event, save.difficulty);
  let stick: { id: number; x: number; y: number; dx: number; dy: number; drag: boolean } | undefined;
  let lastTap: (Point & { at: number }) | undefined;
  let walk: Point | undefined;
  let debugMove: Point | undefined;
  const ui = new UI(save, backgrounds, act);
  const firstIncomplete = Array.from({ length: 15 }, (_, i) => i + 1).find(n => !save.completed.includes(n));
  ui.world = Math.floor(((firstIncomplete ?? 15) - 1) / 3);

  function release() {
    game.releaseTarget();
    lastTap = stick = walk = debugMove = undefined;
    ui.release();
  }
  // Projection is synchronous for taps and debug queries. Batch repeated updates
  // in the same JS turn into the single frame Phaser can actually present.
  let pending = false;
  function render() {
    renderer.follow(game);
    if (pending) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      if (['PLAYING', 'LEVEL_CLEAR', 'PAUSED', 'UPGRADE', 'GAME_OVER'].includes(game.scene)) renderer.draw(game);
      ui.render(game);
    });
  }

  function remember() {
    if (game.survival) {
      const best = save.survivalRecords[game.difficulty];
      const seconds = Math.floor(game.survivalTime);
      if (seconds > best.seconds || game.score > best.score) {
        best.seconds = Math.max(best.seconds, seconds);
        best.score = Math.max(best.score, game.score);
        store(save);
      }
      return;
    }
    if (game.scene !== 'PLAYING' && game.scene !== 'UPGRADE') return;
    const i = game.level - 1;
    save.rescued[i] = Math.max(save.rescued[i], game.rescues);
    save.checkpoints[game.level] = game.checkpoint();
    store(save);
  }
  function event(kind: Event) {
    if (kind === 'chest' && !game.survival) {
      const id = (game.level - 1) * 3 + (game.chapter === 4 ? 1 : 0);
      grant(save, id);
      ui.stickerReward(id);
    }
    sound.event(kind);
  }
  function start(n: number, resume = false, survival = false) {
    if (!Number.isInteger(n) || n < 1 || n > 15) return;
    if (!boot.testMode && !unlocked(save, n)) return;
    release();
    sound.clear();
    const saved = resume && !survival ? save.checkpoints[n] : undefined;
    if (!resume && !survival) { delete save.checkpoints[n]; store(save); }
    game = new Battle(n, save.hero, boot.seed, event, save.difficulty, survival ? 'survival' : 'campaign');
    ui.world = game.world;
    ui.opened = false;
    ui.rewardHero = -1;
    ui.invalidate();
    game.start(saved);
    if (game.scene === 'UPGRADE') sound.celebrate();
    render();
  }

  function victory() {
    const n = game.level;
    delete save.checkpoints[n];
    const first = !save.completed.includes(n);
    if (first) {
      save.completed.push(n);
      ui.rewardHero = heroes.findIndex(h => h.unlock === save.completed.length);
    }
    for (let i = 3 * n - 3; i < 3 * n; i++) grant(save, i);
    save.records[n - 1] = Math.max(save.records[n - 1], game.score);
    store(save);
    sound.clear();
    sound.music(game.world, false, true);
    if (sound.backing === 'music-box') sound.celebrate();
  }

  function transition(before: string) {
    if (game.scene === before) return;
    release();
    if (game.scene === 'UPGRADE') sound.celebrate();
    if (before === 'UPGRADE' && game.scene === 'PLAYING') {
      sound.event('boost');
    }
    if (game.scene === 'GAME_OVER') {
      sound.clear();
      if (!game.survival) { delete save.checkpoints[game.level]; store(save); }
    }
    if (game.scene === 'LEVEL_CLEAR') victory();
  }

  function keys() {
    return {
      x: Number(input.isDown('ArrowRight', 'KeyD')) - Number(input.isDown('ArrowLeft', 'KeyA')),
      y: Number(input.isDown('ArrowDown', 'KeyS')) - Number(input.isDown('ArrowUp', 'KeyW')),
    };
  }
  function dash(toward?: Point) {
    const direction = stick?.drag ? { x: stick.dx, y: stick.dy } : debugMove ?? keys();
    if (toward) game.triggerDash({ x: toward.x - game.player.x, y: toward.y - game.player.y });
    else game.triggerDash(direction);
    render();
  }

  function act(action: string) {
    const [cmd, arg] = action.split('-'), n = Number(arg);
    sound.unlock();
    if (cmd === 'dash') return dash();
    if (cmd === 'sound') {
      save.muted = !save.muted;
      store(save);
      sound.mute(save.muted);
      ui.updateSound();
      return;
    }
    release();
    const before = game.scene;
    if (cmd === 'pause' || cmd === 'map' || cmd === 'home') remember();
    switch (cmd) {
      case 'difficulty': {
        const chosen = difficulties.find(d => d === arg);
        if (!chosen) return;
        remember();
        save.difficulty = chosen;
        store(save);
        game = new Battle(1, save.hero, boot.seed, event, save.difficulty);
        break;
      }
      case 'survival': return start(1, false, true);
      case 'home': game = new Battle(1, save.hero, boot.seed, event, save.difficulty); sound.clear(); break;
      case 'map':
        game.scene = 'MAP';
        ui.adult = false;
        ui.sticker = -1;
        sound.clear();
        break;
      case 'world': ui.world = n; sound.clear(); break;
      case 'camp': game.scene = 'CAMP'; sound.clear(); break;
      case 'hero':
        if (heroes[n].unlock <= save.completed.length) { save.hero = n; store(save); }
        break;
      case 'album': game.scene = 'ALBUM'; sound.clear(); break;
      case 'sticker': ui.sticker = n; break;
      case 'close': ui.sticker = -1; break;
      case 'prev': case 'next': ui.world = (ui.world + (cmd === 'next' ? 1 : 4)) % 5; break;
      case 'level': return start(n, true);
      case 'pause': game.scene = 'PAUSED'; sound.clear(); break;
      case 'resume': game.scene = 'PLAYING'; sound.clear(); break;
      case 'again': return start(game.level, false, game.survival);
      case 'continue': return start(game.level + 1, true);
      case 'power':
        game.choose(arg as Power);
        if (game.scene === 'PLAYING') { transition(before); remember(); }
        break;
      case 'prize': ui.opened = true; sound.celebrate(); break;
      case 'confirm': ui.adult = true; break;
      case 'cancel': ui.adult = false; break;
      case 'reset':
        if (!ui.adult) return;
        Object.assign(save, newSave(), { muted: save.muted });
        store(save);
        ui.adult = false; ui.world = 0; game = new Battle(1, save.hero, boot.seed, event, save.difficulty);
        break;
    }
    ui.invalidate();
    render();
  }
  const canvas = scene.game.canvas;
  canvas.addEventListener('pointerdown', e => {
    if (game.scene !== 'PLAYING' || stick || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    sound.unlock();
    const at = renderer.worldPoint(e.clientX, e.clientY);
    const double = lastTap && e.timeStamp - lastTap.at < 310 && Math.hypot(lastTap.x - e.clientX, lastTap.y - e.clientY) < 44;
    lastTap = undefined;
    if (double) { walk = undefined; dash(at); return; }
    walk = game.tap(at);
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, drag: false };
    ui.joystick(stick.x, stick.y, 0, 0);
  });
  canvas.addEventListener('pointermove', e => {
    if (!stick || stick.id !== e.pointerId) return;
    const x = e.clientX - stick.x, y = e.clientY - stick.y;
    if (Math.hypot(x, y) > dragThreshold) { stick.drag = true; walk = undefined; game.releaseTarget(); }
    const direction = joystick(x, y);
    stick.dx = direction.x; stick.dy = direction.y;
    ui.joystick(stick.x, stick.y, stick.dx, stick.dy);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(name, e => {
      if (stick?.id !== e.pointerId) return;
      if (stick.drag || name !== 'pointerup') { walk = undefined; game.releaseTarget(); }
      else lastTap = { x: e.clientX, y: e.clientY, at: e.timeStamp };
      stick = undefined;
      ui.release();
    });
  }
  window.addEventListener('blur', release);
  window.addEventListener('pagehide', remember);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !boot.testMode) {
      if (game.scene === 'PLAYING') act('pause');
      sound.clear();
    }
  });
  window.addEventListener('keydown', e => {
    if (e.code === 'Space' && game.scene === 'PLAYING') {
      e.preventDefault();
      if (!e.repeat) dash();
    }
    if (!e.repeat && (e.code === 'Escape' || e.code === 'KeyP')) {
      if (game.scene === 'PLAYING') act('pause');
      else if (game.scene === 'PAUSED') act('resume');
    }
  });
  window.addEventListener('resize', () => {
    release();
    const { w, h } = viewport();
    scene.scale.resize(w, h);
    renderer.resize();
    render();
  });

  function tick(dt: number) {
    const before = game.scene;
    if (before === 'UPGRADE') {
      if (document.hidden && !boot.testMode) return;
      game.step(dt, 0, 0);
      if (game.scene !== before) { transition(before); remember(); }
      return;
    }
    if (before !== 'PLAYING') return;
    const chapter = game.chapter, done = game.chapterDone;
    const hp = game.hp;
    let { x: dx, y: dy } = keys();
    if (dx || dy) { walk = undefined; game.releaseTarget(); }
    if (stick?.drag) { dx = stick.dx; dy = stick.dy; }
    if (walk && stick && !stick.drag) walk = game.target;
    if (walk && !game.targets.includes(walk)) walk = undefined;
    if (walk) { dx = walk.x - game.player.x; dy = walk.y - game.player.y; }
    if (debugMove) { dx = debugMove.x; dy = debugMove.y; }
    game.step(dt, dx, dy);
    transition(before);
    if (game.scene !== before || chapter !== game.chapter || done !== game.chapterDone || hp !== game.hp
      || game.survival && Number.isInteger(game.survivalTime)) remember();
    input.endFrame();
  }

  const loop = new FixedTimestepLoop({
    manualOnly: boot.testMode, onUpdate: tick,
    onRender() {
      if (game.scene === 'PLAYING' || boot.testMode) render();
      else if (!pending) ui.render(game);
      if (game.scene !== 'PAUSED') sound.music(ui.world, !!(game.boss || game.miniBoss) && game.scene === 'PLAYING', game.scene === 'LEVEL_CLEAR');
    },
  });
  if (import.meta.env.DEV || boot.testMode) registerGameDebug({
    getState: () => ({
      ...game.state(), muted: save.muted, selected: save.hero, completed: save.completed,
      survivalRecord: save.survivalRecords[game.difficulty],
      screenTargets: game.targets.map(t => renderer.screenPoint(t)),
      screenBalloons: game.drops.filter(d => d.kind === 'balloon').map(t => renderer.screenPoint(t)),
      stickers: save.stickers, backing: sound.backing, audioFailed: sound.failed, mapWorld: ui.world + 1
    }),
    advanceTime: ms => loop.advanceTime(ms), loadLevel: id => start(Number(id)),
    triggerAction(action, payload) {
      switch (action) {
        case 'setDifficulty': return act('difficulty-' + String(payload));
        case 'startSurvival': remember(); return act('survival');
        case 'triggerDash': return dash();
        case 'start': return start(Number(payload ?? 1));
        case 'moveRight': debugMove = { x: 1, y: 0 }; break;
        case 'move': debugMove = payload as Point; return;
        case 'stopMove': release(); break;
        case 'levelUp': game.levelUp(); sound.celebrate(); break;
        case 'chooseUpgrade': return act('power-' + (game.choices.find(p => p === payload) ?? game.choices[0]));
        case 'pause': case 'resume': case 'map': return act(action);
      }
      render();
    },
  });
  if (boot.level) start(Number(boot.level));
  loop.start();
}

async function init() {
  const manifest = await loadAssetManifest();
  const paper = await makeTextures(manifest);
  const sound = new Sound(manifest, save.muted, boot.seed);
  const { w, h } = viewport();
  new Phaser.Game({
    type: Phaser.CANVAS, parent: 'game', width: w, height: h, banner: false,
    input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true },
    scene: { create(this: Phaser.Scene) { run(this, new Renderer(this, paper), sound, paper.backgrounds.map(img => img.src)); } },
  });
}
void init();
