/// <reference types="vite/client" />
import Phaser from 'phaser';
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop, InputController, SeededRng, loadAssetManifest, readGameBootParams,
  registerGameDebug, type AssetManifest,
} from '@arturo/game-core';
import { heroes, type Hero } from './castles';
import { Game, gravity, type Point } from './game';
import { Effects, paint } from './render';
import { Theatre } from './scenery';
import { Sound } from './sound';
import { View } from './view';
import type { Art } from './paper';

const boot = readGameBootParams();
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;

function connect(scene: Phaser.Scene, manifest: AssetManifest) {
  const art: Art = id => scene.textures.get(id).getSourceImage() as HTMLImageElement;
  const theatre = new Theatre(art);
  const input = new InputController();
  const sound = new Sound(manifest);
  const fx = new Effects(new SeededRng(boot.seed));
  const game = new Game(scene.matter, (cue, p, strength) => {
    sound.effect(cue, strength);
    fx.burst(cue, p, strength);
  });
  const texture = scene.textures.createCanvas('theatre', 1280, 720)!;
  const board = scene.add.image(0, 0, 'theatre').setOrigin(0);
  let drag: (Point & { id: number }) | undefined;
  const start = (id: number, seed?: number, streak?: number) => {
    drag = undefined;
    fx.reset();
    game.start(id, seed, streak);
  };
  const view = new View(game, art, sound, start, boot.seed);
  // Many inputs (and entire debug replays) may arrive before the next
  // display frame. Only rasterise the latest fixed-step state.
  let dirty = true;
  const render = () => {
    view.sync();
    dirty = true;
  };
  scene.events.on(Phaser.Scenes.Events.PRE_RENDER, () => {
    if (!dirty) return;
    paint(texture.context, game, fx, art, theatre);
    dirty = false;
  });
  const resize = () => {
    const { width, height } = scene.scale;
    const density = Math.min(1.5, 1920 / Math.max(width, height));
    texture.setSize(Math.round(width * density), Math.round(height * density));
    board.setDisplaySize(width, height);
    render();
  };
  scene.scale.on('resize', resize);
  resize();

  const cancel = () => {
    drag = undefined;
    game.pull = undefined;
  };
  document.addEventListener('pointerdown', () => sound.unlock(), { capture: true });
  document.addEventListener('keydown', () => sound.unlock(), { capture: true });
  document.addEventListener('click', () => {
    if (game.scene === 'MAP' || game.scene === 'MENU') cancel();
    render();
  });
  window.addEventListener('blur', cancel);
  canvas.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary || game.scene !== 'PLAYING') return;
    if (game.flying) game.activate();
    else if (game.ready) {
      // Use the finger's displacement. A child can start beside the fork
      // or further right for extra room without displacing the loaded dino.
      game.skipPan();
      game.aim(0, 0);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }
    render();
  };
  function aim(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    const ratio = Math.min(canvas.clientWidth / 1280, canvas.clientHeight / 720);
    game.aim((e.clientX - drag.x) / ratio, (e.clientY - drag.y) / ratio);
  }
  canvas.onpointermove = e => {
    if (!drag) return;
    aim(e);
    if (boot.testMode) render();
  };
  canvas.onpointerup = e => {
    if (e.pointerId !== drag?.id) return;
    aim(e);
    drag = undefined;
    game.launch();
    render();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = e => {
    if (drag?.id === e.pointerId) {
      cancel();
      render();
    }
  };

  input.attach();
  function keyboard() {
    if (input.wasJustPressed('Escape')) {
      cancel();
      game.open('MENU');
    }
    if (game.ready && !drag) {
      const dx = +input.isDown('ArrowRight') - +input.isDown('ArrowLeft');
      const dy = +input.isDown('ArrowDown') - +input.isDown('ArrowUp');
      if (dx || dy) game.aim((game.pull?.x ?? -94) + dx * 1.5, (game.pull?.y ?? 59) + dy * 1.5);
    }
    if (input.wasJustPressed('Space') && !drag && !(document.activeElement instanceof HTMLButtonElement)) {
      if (game.flying) game.activate();
      else if (game.scene === 'MENU') start(1);
      else if (game.ready) game.launch();
    }
    input.endFrame();
  }
  const loop = new FixedTimestepLoop({
    manualOnly: boot.testMode,
    onUpdate(dt) {
      keyboard();
      game.tick(dt);
      fx.update(game, dt);
      sound.update(game.scene === 'MENU' || game.scene === 'MAP' ? 0 : game.world, game.scene === 'LEVEL_CLEAR');
    },
    onRender: render,
  });
  if (boot.level) start(Number(boot.level));
  if (import.meta.env.DEV || boot.testMode) registerGameDebug({
    getState: () => ({ ...game.snapshot(), bgmSource: sound.source, muted: sound.muted }),
    loadLevel(id) {
      start(Number(id));
      render();
    },
    advanceTime: ms => loop.advanceTime(ms),
    triggerAction(action, data) {
      const p = data as { level?: number; x?: number; y?: number; seed?: number; hero?: Hero; difficulty?: string; dx?: number; dy?: number } | undefined;
      switch (action) {
        case 'selectHero':
          game.selectHero(p?.hero ?? (typeof data === 'number' ? heroes[data] : data as Hero));
          break;
        case 'setDifficulty': view.setDifficulty(p?.difficulty ?? String(data)); break;
        case 'startInfinite': start(1, p?.seed ?? (typeof data === 'number' ? data : boot.seed)); break;
        case 'start': start(p?.level ?? Number(data ?? 1)); break;
        case 'skipPan': game.skipPan(); break;
        case 'pull': game.aim(p?.dx ?? p?.x, p?.dy ?? p?.y); break;
        case 'launch': game.launch(); break;
        case 'activateAbility': game.activate(); break;
        case 'grantExtraBirds': game.grantExtra(); break;
        case 'clearLevel': game.clearLevel(); break;
        case 'next': game.next(); break;
      }
      render();
    },
  });
  document.getElementById('loading')!.hidden = true;
  loop.start();
}

void loadAssetManifest().then(manifest => {
  class Story extends Phaser.Scene {
    preload() {
      for (const asset of manifest.assets)
        if (asset.kind === 'sprite' || asset.kind === 'background') this.load.image(asset.id, asset.path);
    }
    create() { connect(this, manifest); }
  }
  new Phaser.Game({
    type: Phaser.CANVAS, canvas, scene: Story, banner: false,
    input: { keyboard: false, touch: false, mouse: false },
    audio: { noAudio: true }, loader: { imageLoadType: 'HTMLImageElement' },
    scale: { mode: Phaser.Scale.RESIZE, parent: 'stage', width: '100%', height: '100%' },
    physics: {
      default: 'matter',
      matter: {
        autoUpdate: false, enableSleeping: true, gravity: { x: 0, y: gravity },
        positionIterations: 18, velocityIterations: 14, constraintIterations: 4,
      },
    },
  });
});
