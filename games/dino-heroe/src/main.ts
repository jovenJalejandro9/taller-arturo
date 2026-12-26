/// <reference types="vite/client" />
import Phaser from 'phaser';
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop, InputController, getAssetPath, loadAssetManifest,
  readGameBootParams, registerGameDebug,
} from '@arturo/game-core';
import { heroes, type Point, type Power } from './adventure';
import { Battle, stickRadius, type Event } from './battle';
import { makeTextures, Renderer, viewport } from './renderer';
import { UI } from './ui';
import { Sound } from './sound';
import { grant, newSave, readSave, store, unlocked } from './save';

const boot = readGameBootParams();
const input = new InputController();
const save = readSave();
const worldVoices = ['vo_mundo1', 'vo_mundo2', 'vo_mundo3', 'vo_mundo4', 'vo_mundo5'] as const;

function run(scene: Phaser.Scene, renderer: Renderer, sound: Sound, meadow: string) {
  input.attach();
  let game = new Battle(1, save.hero, boot.seed);
  let stick: { id: number; x: number; y: number; dx: number; dy: number; drag: boolean } | undefined;
  let walk: Point | undefined;
  let debugMove: Point | undefined;
  const ui = new UI(save, meadow, act);
  const firstIncomplete = Array.from({ length: 15 }, (_, i) => i + 1).find(n => !save.completed.includes(n));
  ui.world = Math.floor(((firstIncomplete ?? 15) - 1) / 3);

  function release() {
    stick = walk = debugMove = undefined;
    ui.release();
  }
  function render() {
    if (['PLAYING', 'LEVEL_CLEAR', 'PAUSED', 'UPGRADE'].includes(game.scene)) renderer.draw(game);
    ui.render(game);
  }

  function event(kind: Event) {
    if (kind === 'pick' && game.goal === 'bubble') {
      const i = game.level - 1;
      if (save.rescued[i] < game.rescues + 1) {
        save.rescued[i] = game.rescues + 1;
        store(save);
      }
    }
    if (kind === 'chest') {
      const id = (game.level - 1) * 3 + (game.chapter === 4 ? 1 : 0);
      grant(save, id);
      ui.stickerReward(id);
    }
    if ((kind === 'chapter' || kind === 'boss') && game.chapter > 0) {
      save.checkpoints[game.level] = game.checkpoint();
      store(save);
    }
    sound.event(kind, game);
  }
  function start(n: number, resume = false) {
    if (!Number.isInteger(n) || n < 1 || n > 15) return;
    if (!boot.testMode && !unlocked(save, n)) return;
    release();
    sound.clear();
    const saved = resume ? save.checkpoints[n] : undefined;
    if (!resume) { delete save.checkpoints[n]; store(save); }
    game = new Battle(n, save.hero, boot.seed, event);
    ui.world = game.world;
    ui.opened = false;
    ui.rewardHero = -1;
    ui.invalidate();
    sound.say(worldVoices[ui.world]);
    if (n === 1 && !saved) sound.say('vo_como');
    game.start(saved);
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
    sound.celebrate();
    if (game.boss) sound.say('vo_jefe_amigo');
    sound.say(n === 15 ? 'vo_ganaste_arturo' : 'vo_nivel_superado');
    if (first && n % 3 === 0 && n < 15) sound.say('vo_mundo_nuevo');
    if (ui.rewardHero >= 0) sound.say('vo_dino_nuevo');
    sound.say('vo_premio');
  }

  function transition(before: string) {
    if (game.scene === before) return;
    release();
    if (game.scene === 'UPGRADE') sound.say('vo_poder_elige');
    if (game.scene === 'LEVEL_CLEAR') victory();
  }

  function act(action: string) {
    const [cmd, arg] = action.split('-'), n = Number(arg);
    sound.unlock();
    if (cmd === 'sound') {
      save.muted = !save.muted;
      store(save);
      sound.mute(save.muted);
      ui.updateSound();
      return;
    }
    release();
    const before = game.scene;
    switch (cmd) {
      case 'home': game.scene = 'MENU'; sound.clear(); break;
      case 'map':
        game.scene = 'MAP';
        ui.adult = false;
        ui.sticker = -1;
        sound.clear();
        if (before === 'MENU') sound.say('vo_hola_arturo');
        sound.say('vo_elige_mundo');
        break;
      case 'world': ui.world = n; sound.clear(); sound.say(worldVoices[n]); break;
      case 'camp': game.scene = 'CAMP'; sound.clear(); break;
      case 'hero':
        if (heroes[n].unlock <= save.completed.length) { save.hero = n; store(save); sound.say('vo_guau'); }
        break;
      case 'album': game.scene = 'ALBUM'; sound.clear(); sound.say('vo_album'); break;
      case 'sticker': ui.sticker = n; sound.say('vo_genial'); break;
      case 'close': ui.sticker = -1; break;
      case 'prev': case 'next': ui.world = (ui.world + (cmd === 'next' ? 1 : 4)) % 5; break;
      case 'level': return start(n, true);
      case 'pause': game.scene = 'PAUSED'; sound.clear(); sound.say('vo_descanso'); break;
      case 'resume': game.scene = 'PLAYING'; sound.clear(); break;
      case 'again': start(game.level); sound.say('vo_otra_vez'); return;
      case 'continue': return start(game.level + 1);
      case 'power':
        game.choose(arg as Power);
        if (game.scene === 'PLAYING') { sound.clear(); sound.say('vo_poder_nuevo'); }
        break;
      case 'prize': ui.opened = true; sound.celebrate(); sound.say('vo_pegatina'); break;
      case 'confirm': ui.adult = true; break;
      case 'cancel': ui.adult = false; break;
      case 'reset':
        if (!ui.adult) return;
        Object.assign(save, newSave(), { muted: save.muted });
        store(save);
        ui.adult = false; ui.world = 0; game.scene = 'MENU';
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
    walk = renderer.tappedTarget(game, e.clientX, e.clientY);
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, drag: false };
    ui.joystick(stick.x, stick.y, 0, 0);
  });
  canvas.addEventListener('pointermove', e => {
    if (!stick || stick.id !== e.pointerId) return;
    const x = e.clientX - stick.x, y = e.clientY - stick.y;
    if (Math.hypot(x, y) > 9) { stick.drag = true; walk = undefined; }
    const size = Math.max(stickRadius, Math.hypot(x, y));
    stick.dx = x / size; stick.dy = y / size;
    ui.joystick(stick.x, stick.y, stick.dx, stick.dy);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(name, e => {
      if (stick?.id !== e.pointerId) return;
      if (stick.drag || name !== 'pointerup') walk = undefined;
      stick = undefined;
      ui.release();
    });
  }
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.scene === 'PLAYING' && !boot.testMode) act('pause');
  });
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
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
    if (before !== 'PLAYING') return;
    let dx = Number(input.isDown('ArrowRight', 'KeyD')) - Number(input.isDown('ArrowLeft', 'KeyA'));
    let dy = Number(input.isDown('ArrowDown', 'KeyS')) - Number(input.isDown('ArrowUp', 'KeyW'));
    if (dx || dy) walk = undefined;
    if (stick?.drag) { dx = stick.dx; dy = stick.dy; }
    if (walk && !game.targets.includes(walk)) walk = stick && !stick.drag ? game.target : undefined;
    if (walk) { dx = walk.x - game.player.x; dy = walk.y - game.player.y; }
    if (debugMove) { dx = debugMove.x; dy = debugMove.y; }
    game.step(dt, dx, dy);
    transition(before);
    input.endFrame();
  }

  const loop = new FixedTimestepLoop({
    manualOnly: boot.testMode, onUpdate: tick,
    onRender() {
      if (game.scene === 'PLAYING') render();
      else ui.render(game);
      if (game.scene !== 'PAUSED') sound.music(ui.world, !!game.boss && game.scene === 'PLAYING');
    },
  });
  if (import.meta.env.DEV || boot.testMode) registerGameDebug({
    getState: () => ({
      ...game.state(), muted: save.muted, selected: save.hero, completed: save.completed,
      stickers: save.stickers, voices: sound.loaded, audioFailed: sound.failed, mapWorld: ui.world + 1
    }),
    advanceTime: ms => loop.advanceTime(ms), loadLevel: id => start(Number(id)),
    triggerAction(action, payload) {
      switch (action) {
        case 'start': return start(Number(payload ?? 1));
        case 'moveRight': debugMove = { x: 1, y: 0 }; break;
        case 'move': debugMove = payload as Point; return;
        case 'stopMove': release(); break;
        case 'levelUp': game.levelUp(); break;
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
  const [manifest, textures] = await Promise.all([loadAssetManifest(), makeTextures()]);
  const sound = new Sound(manifest, save.muted, boot.seed);
  const meadow = getAssetPath(manifest, 'bg_heroe_pradera');
  const cover = new Image();
  cover.src = meadow;
  await cover.decode();
  const { w, h } = viewport();
  new Phaser.Game({
    type: Phaser.CANVAS, parent: 'game', width: w, height: h, banner: false,
    input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true },
    scene: { create(this: Phaser.Scene) { run(this, new Renderer(this, textures), sound, meadow); } },
  });
}
void init();
