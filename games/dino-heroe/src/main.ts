/// <reference types="vite/client" />
import Phaser from 'phaser';
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop, GameAudio, InputController, getAssetPath, loadAssetManifest,
  readGameBootParams, registerGameDebug,
} from '@arturo/game-core';
import { Battle, powers, type Event, type Power } from './battle';
import { makeTextures, Renderer } from './renderer';
import { UI } from './ui';

const boot = readGameBootParams();
const audio = new GameAudio();
const input = new InputController();

function arena() {
  const scale = 720 / Math.min(innerWidth, innerHeight);
  const bar = innerWidth <= innerHeight ? 88 : Math.max(54, innerHeight * .125);
  return { width: Math.round(innerWidth * scale), height: Math.round(innerHeight * scale), top: bar * scale };
}

function effect(event: Event) {
  switch (event) {
    case 'gem': audio.playPop(5); break;
    case 'apple': audio.playPop(8); break;
    case 'hit': audio.playBoing(); break;
    case 'zap': audio.playTone(880,.09,'triangle',.07); break;
    case 'boom': audio.playTone(165,.27,'triangle',.15); break;
    case 'super': audio.playFanfare(); audio.playVoice('vo_increible_arturo'); break;
    case 'boss': audio.playBoing(); break;
    case 'combo': audio.playVoice('vo_super_combo',2500); break;
  }
}

function run(scene: Phaser.Scene, renderer: Renderer) {
  input.attach();
  let game = new Battle(1,arena(),boot.seed,effect);
  let stick: { id: number; x: number; y: number; dx: number; dy: number } | undefined;
  const ui = new UI({
    start, choose, menu() {
      release();
      game = new Battle(1,arena(),boot.seed,effect);
      render();
    },
    sound(muted) {
      audio.unlock();
      audio.setMuted(muted);
      if (!muted) audio.playPop(6);
    },
  });
  audio.setMuted(ui.save.muted);

  function release() {
    stick = undefined;
    ui.release();
    input.setVirtualKey('ArrowRight',false);
  }

  function start(level: number) {
    release();
    audio.unlock();
    audio.playVoice('vo_hola_arturo');
    game = new Battle([1,2,3].includes(level) ? level : 1,arena(),boot.seed,effect);
    game.start();
    render();
  }

  function choose(power: Power) {
    game.choose(power);
    audio.playPop(9);
    render();
  }

  const canvas = scene.game.canvas;
  canvas.addEventListener('pointerdown', e => {
    if (game.scene !== 'PLAYING' || stick || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    audio.unlock();
    stick = { id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0 };
    ui.joystick(stick.x,stick.y,0,0);
  });
  canvas.addEventListener('pointermove', e => {
    if (!stick || e.pointerId !== stick.id) return;
    const dx = e.clientX-stick.x, dy = e.clientY-stick.y;
    const size = Math.max(45,Math.hypot(dx,dy));
    stick.dx = dx/size;
    stick.dy = dy/size;
    ui.joystick(stick.x,stick.y,stick.dx,stick.dy);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture'] as const) {
    canvas.addEventListener(name, e => { if (stick?.id === e.pointerId) release(); });
  }
  window.addEventListener('blur',release);
  window.addEventListener('resize',() => {
    release();
    const area = arena();
    game.resize(area);
    scene.scale.resize(area.width,area.height);
    render();
  });

  function render() {
    if (game.scene !== 'MENU') renderer.draw(game);
    ui.render(game);
  }

  function transition(previous: string) {
    if (game.scene === previous) return;
    release();
    if (game.scene === 'UPGRADE') {
      audio.playBoing();
      audio.playVoice('vo_poder_nuevo');
    } else if (game.scene === 'LEVEL_CLEAR') {
      audio.playFanfare();
      audio.playVoice(game.level === 3 ? 'vo_ganaste_arturo' : 'vo_nivel_superado',0);
    }
  }

  const loop = new FixedTimestepLoop({
    manualOnly: boot.testMode,
    onRender: render,
    onUpdate(dt) {
      const previous = game.scene;
      const dx = stick?.dx ?? (Number(input.isDown('ArrowRight','KeyD')) - Number(input.isDown('ArrowLeft','KeyA')));
      const dy = stick?.dy ?? (Number(input.isDown('ArrowDown','KeyS')) - Number(input.isDown('ArrowUp','KeyW')));
      game.step(dt,dx,dy);
      transition(previous);
      input.endFrame();
    },
  });

  if (import.meta.env.DEV || boot.testMode) {
    registerGameDebug({
      getState: () => ({ ...game.state(), muted: audio.isMuted() }),
      advanceTime: ms => loop.advanceTime(ms),
      loadLevel: id => start(Number(id)),
      triggerAction(action, payload) {
        const previous = game.scene;
        switch (action) {
          case 'start': return start(Number(payload ?? 1));
          case 'moveRight': input.setVirtualKey('ArrowRight',true); break;
          case 'stopMove': release(); break;
          case 'levelUp': game.levelUp(); break;
          case 'chooseUpgrade': {
            const option = typeof payload === 'number' ? powers[payload] : payload;
            const available = powers.filter(p => game.powers[p] < 3);
            return choose(available.find(p => p === option) ?? available[0]);
          }
          case 'spawnBoss':
            if (game.level !== 3 || game.scene === 'MENU') start(3);
            game.spawnBoss();
            break;
          case 'winPhase': game.win(); break;
          case 'hit': game.hurt(); break;
        }
        transition(previous);
        render();
      },
    });
  }
  if (boot.level) start(Number(boot.level));
  loop.start();
}

async function init() {
  const manifest = await audio.loadFromManifest() ?? await loadAssetManifest();
  const textures = await makeTextures(getAssetPath(manifest,'bg_heroe_pradera'));
  const { width,height } = arena();
  new Phaser.Game({
    type: Phaser.CANVAS, parent: 'game', width, height, banner: false,
    input: { keyboard: false, mouse: false, touch: false },
    audio: { noAudio: true },
    scene: {
      create(this: Phaser.Scene) { run(this,new Renderer(this,textures)); },
    },
  });
}

void init();
