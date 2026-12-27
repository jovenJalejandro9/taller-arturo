/// <reference types="vite/client" />
import Phaser from 'phaser';
import '@arturo/ui-kit/styles.css';
import './style.css';
import {
  FixedTimestepLoop, InputController, loadAssetManifest, readGameBootParams, registerGameDebug,
} from '@arturo/game-core';
import { type Art, light, star, tau } from './paper';
import { Cup, type Difficulty, type Mode, Replay } from './championship';
import { Race, rainbow, totalLaps } from './race';
import { RaceView } from './render';
import { Sound } from './sound';
import { clamp, tracks } from './track';
import { Interface, type Scene } from './ui';

const boot = readGameBootParams();
const input = new InputController();
const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas')!;
const ctx = canvas.getContext('2d', { alpha: false })!;

async function bootGame() {
  const manifest = await loadAssetManifest();
  const sound = new Sound(manifest);
  const images = manifest.assets.filter(a => a.kind === 'sprite' || a.kind === 'background');

  class Book extends Phaser.Scene {
    preload() {
      images.forEach(({ id, path }) => this.load.image(id, path));
    }

    create() {
      const art = Object.fromEntries(images.map(({ id }) => [id, this.textures.get(id).getSourceImage()])) as Art;
      const background = this.add.image(0, 0, 'bg_paper_world1').setOrigin(.5);
      const ui = new Interface(art, action, (code, pressed) => input.setVirtualKey(code, pressed));
      let scene: Scene = 'MENU';
      let race: Race | undefined;
      let view: RaceView | undefined;
      let drag: { id: number; x: number; steer: number } | undefined;
      let time = 0;

      function clearInput() {
        drag = undefined;
        for (const code of ['ArrowLeft', 'ArrowRight', 'Space']) input.setVirtualKey(code, false);
        input.endFrame();
      }

      function start(next = false) {
        if (next && ui.cup) {
          ui.cup.round++;
          ui.track = ui.cup.track;
        } else {
          ui.cup = ui.mode === 'cup' ? new Cup(ui.track) : undefined;
        }
        const { difficulty, chassis, ghosts } = ui.profile;
        const record = ghosts[ui.profile.key(ui.track)];
        clearInput();
        view?.dispose();
        race = new Race(ui.track, ui.driver, boot.seed, (name, level) => sound.cue(name, level),
          { difficulty, chassis, mode: ui.mode }, ui.mode === 'timeTrial' && record ? new Replay(record) : undefined);
        view = new RaceView(race, art);
        background.setVisible(false);
        ui.show(scene = 'PLAYING');
        sound.play('bgm_track' + ui.track);
      }

      function finish() {
        if (scene !== 'PLAYING' || !race) return;
        ui.cup?.score(race.order);
        if (race.player.finishTick) ui.profile.result(race, ui.cup);
        race.finish();
        clearInput();
        scene = 'PODIUM';
        view?.dispose();
        view = undefined;
        background.setTexture(tracks[ui.track].bg).setVisible(true);
        resize();
        sound.play('bgm_win');
        ui.podium(race, art);
      }

      function action(name: string, value?: unknown) {
        switch (name) {
          case 'start':
            if (ui.cup && scene === 'PODIUM') ui.track = ui.cup.start;
            start();
            break;
          case 'next':
            if (scene === 'PODIUM' && ui.cup && !ui.cup.final) start(true);
            break;
          case 'selectChassis': case 'setMode': case 'setDifficulty':
            if (scene === 'MENU') {
              ui.configure(name, value);
              sound.cue('hop');
            }
            break;
          case 'pick': sound.cue('hop'); break;
          case 'pause':
            if (scene !== 'PLAYING') return;
            clearInput();
            ui.show(scene = 'PAUSED');
            sound.pause(true);
            break;
          case 'resume':
            if (scene !== 'PAUSED') return;
            ui.show(scene = 'PLAYING');
            sound.pause(false);
            break;
          case 'menu':
            sound.stop();
            view?.dispose();
            race = undefined;
            view = undefined;
            if (ui.cup) ui.track = ui.cup.start;
            ui.cup = undefined;
            ui.select();
            ui.show(scene = 'MENU');
            background.setTexture('bg_paper_world1').setVisible(true);
            resize();
            break;
          case 'mute': sound.toggle(); ui.sound(sound.muted); break;
          case 'useItem': if (scene === 'PLAYING') race?.useItem(); break;
          case 'finishRace': finish(); break;
          case 'steerLeft': case 'steerRight': case 'straight':
            input.setVirtualKey('ArrowLeft', name === 'steerLeft');
            input.setVirtualKey('ArrowRight', name === 'steerRight');
            break;
          case 'driftStart': case 'driftRelease':
            input.setVirtualKey('Space', name === 'driftStart');
            break;
        }
        render();
      }

      const resize = () => {
        ui.resize();
        const ratio = Math.min(devicePixelRatio, 1.5, 1920 / innerWidth, 1440 / innerHeight);
        this.scale.resize(Math.round(innerWidth * ratio), Math.round(innerHeight * ratio));
        background.setPosition(canvas.width / 2, canvas.height / 2);
        // Keep both wings of the paper theatre visible on tablets.
        background.setDisplaySize(Math.max(canvas.width, canvas.height * 1.23), canvas.height);
      };
      const render = () => {
        if (race && scene === 'PLAYING') {
          ui.update(race);
          sound.update(race.player.speed, race.player.boostTimer > 0);
        }
        this.game.step(time * 1000, 0);
      };
      const loop = new FixedTimestepLoop({
        manualOnly: boot.testMode, stepSeconds: 1 / 60,
        onUpdate(dt) {
          if (scene !== 'PAUSED') time += dt;
          if (scene === 'PLAYING' && race) {
            const left = input.isDown('ArrowLeft', 'KeyA'), right = input.isDown('ArrowRight', 'KeyD');
            race.step(dt, {
              steer: left || right ? Number(right) - Number(left) : drag?.steer ?? 0,
              drift: input.isDown('Space') || input.wasJustPressed('Space'),
              use: input.wasJustPressed('ArrowUp', 'KeyW', 'ArrowDown', 'KeyS', 'Enter'),
            });
            if (race.finished) finish();
          }
          input.endFrame();
        },
        onRender: render,
      });

      this.game.events.on(Phaser.Core.Events.POST_RENDER, () => {
        ctx.save();
        ctx.resetTransform();
        if (view) view.draw(ctx);
        else {
          const podium = scene === 'PODIUM';
          for (let i = 0; i < (podium ? 105 : 26); i++) {
            const x = ((i * .618) % 1) * canvas.width;
            const y = ((i * .283 + (podium ? time * .12 : 0)) % 1) * canvas.height;
            if (podium) {
              ctx.save();
              ctx.translate(x, y);
              ctx.rotate(i + time * 3);
              ctx.fillStyle = rainbow[i % 6];
              ctx.fillRect(-4, -7, 8 * Math.cos(time * 4 + i), 14);
              ctx.restore();
            } else {
              const size = 4 + 3 * Math.sin(time * 2 + i * tau / 9);
              light(ctx, x, y, size * 4, '#ffb61a75');
              star(ctx, x, y, size, '#ffe9a8', 4, .3);
            }
          }
        }
        ctx.restore();
      });

      input.attach();
      window.addEventListener('pointerdown', () => sound.unlock(), { capture: true });
      window.addEventListener('keydown', e => {
        sound.unlock();
        if (e.repeat) return;
        if (e.code === 'Escape') action(scene === 'PAUSED' ? 'resume' : 'pause');
        if (e.code === 'Enter' && scene === 'MENU' && document.activeElement === document.body) action('start');
        if (scene === 'PLAYING' && e.code === 'Space') e.preventDefault();
      });
      window.addEventListener('resize', () => { resize(); render(); });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && scene === 'PLAYING') action('pause');
      });
      canvas.addEventListener('pointerdown', e => {
        if (scene !== 'PLAYING' || drag) return;
        canvas.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, steer: 0 };
      });
      canvas.addEventListener('pointermove', e => {
        if (drag?.id === e.pointerId) drag.steer = clamp((e.clientX - drag.x) / 78, -1, 1);
      });
      canvas.addEventListener('lostpointercapture', e => { if (drag?.id === e.pointerId) drag = undefined; });

      function loadLevel(id: string | number) {
        const index = Number(id);
        if (Number.isInteger(index) && tracks[index]) {
          ui.track = index;
          ui.select();
          action('start');
        }
      }
      // Phaser owns assets, display list and canvas. Use only one RAF clock
      // and render synchronously after a manual step, including in Playwright.
      queueMicrotask(() => {
        this.game.loop.sleep();
        resize();
        if (boot.level !== null) loadLevel(boot.level);
        loop.start();
        if (!(import.meta.env.DEV || boot.testMode)) return;
        const debug = {
          setDifficulty: (value: Difficulty) => action('setDifficulty', value),
          setMode: (value: Mode) => action('setMode', value),
          selectChassis: (value: number) => action('selectChassis', value),
          getState: () => {
            const k = race?.player;
            return {
              game: 'dino-karts', scene, track: ui.track, driver: ui.driver,
              lap: race?.lap ?? 1, totalLaps, position: race?.position ?? 1,
              speed: k?.speed ?? 0, drifting: !!k?.driftTime, driftCharge: k?.driftCharge ?? 0,
              boostTimer: k?.boostTimer ?? 0, item: race?.item ?? null, x: k?.x ?? 0, y: k?.y ?? 0,
              heading: k?.heading ?? 0, stars: ui.stars, bgmSource: sound.bgmSource,
              elapsedSeconds: race?.time ?? 0, velocity: k?.velocity, zHeight: k?.zHeight,
              distance: k?.distance, collisions: k?.collisions, lastPower: race?.lastPower,
              difficulty: ui.profile.difficulty, mode: ui.mode, chassis: ui.profile.chassis,
              bank: ui.profile.coins, unlockedChassis: ui.profile.unlockedChassis, cups: ui.profile.cups,
              coins: race?.coins ?? 0, topSpeed: k?.topSpeed, slipAngle: k?.slipAngle ?? 0,
              surface: k?.surface ?? 'cardboard', vz: k?.vz ?? 0, compression: k?.compression,
              draft: k?.draft, contacts: k?.contacts, lane: k?.lane, length: race?.course.length,
              marks: race?.marks.length, onBridge: race && k && race.course.deck(k.distance),
              cupStanding: ui.cup?.standings ?? [], round: ui.cup ? ui.cup.round + 1 : 0,
              ghostActive: !!race?.ghost, ghost: race?.ghost && { x: race.ghost.x, y: race.ghost.y },
              record: ui.profile.ghosts[ui.profile.key(ui.track)]?.ticks,
              rivals: race?.karts.slice(1).map(a => ({ driver: a.driver, distance: a.distance, speed: a.speed,
                mass: a.mass, skid: a.skid, finishTick: a.finishTick })),
              magnet: race?.magnet, eggs: race?.eggs.length, shell: !!race?.shell,
              shield: k?.shield, zoom: race?.camera.zoom, muted: sound.muted,
            };
          },
          advanceTime: (ms: number) => loop.advanceTime(ms), loadLevel, triggerAction: action,
        };
        registerGameDebug(debug);
      });
    }
  }

  new Phaser.Game({
    type: Phaser.CANVAS, canvas, width: innerWidth, height: innerHeight,
    banner: false, scene: Book, backgroundColor: '#155751',
    loader: { imageLoadType: 'HTMLImageElement' },
    audio: { noAudio: true }, input: { keyboard: false, mouse: false, touch: false },
  });
}

void bootGame();
