/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import {
  FixedTimestepLoop, loadAssetManifest, readGameBootParams, registerGameDebug, SeededRng,
} from '@arturo/game-core';
import RAPIER from '@dimforge/rapier3d-compat';
import { Kart, type Difficulty } from './physics/Kart';
import { Circuit } from './track/Circuit';
import type { Quality } from './render/postfx';
import { Scene } from './render/Scene';
import { Controller } from './ui/Controls';
import { Interface, levels, type Screen } from './ui/Interface';

const key = 'arturo_dino_karts_3d_v1';
const boot = readGameBootParams();
function readSave() {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') ?? {}; }
  catch { return {}; }
}

function save(patch: { difficulty?: Difficulty; quality?: Quality }) {
  try { localStorage.setItem(key, JSON.stringify({ ...readSave(), ...patch })); }
  catch { /* Private browsing can disable storage. Keep the session playable. */ }
}

async function startGame() {
  const [manifest] = await Promise.all([loadAssetManifest(), RAPIER.init()]);
  let audio: AudioContext | undefined;
  function ringSound() {
    if (!audio || audio.state !== 'running') return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    const t = audio.currentTime;
    oscillator.frequency.setValueAtTime(590, t);
    oscillator.frequency.exponentialRampToValueAtTime(1640, t + 0.16);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.33);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(t + 0.34);
  }

  const track = new Circuit();
  const kart = new Kart(track, ringSound);
  const saved = readSave();
  if (levels.includes(saved.difficulty)) kart.difficulty = saved.difficulty;
  const quality = saved.quality === 'media' || saved.quality === 'alta'
    ? saved.quality : matchMedia('(pointer: coarse)').matches ? 'media' : 'alta';
  const scene = new Scene(document.querySelector('canvas')!, kart, new SeededRng(boot.seed), quality);
  let screen: Screen = 'MENU';
  let fps = 0, frames = 0, last = performance.now();
  const controller = new Controller(toggle, step => {
    if (screen === 'MENU' && !ui.helping) {
      setDifficulty(levels[(levels.indexOf(kart.difficulty) + step + levels.length) % levels.length]);
    }
  });
  const ui = new Interface(manifest, kart, {
    toggle, quality, setQuality, choose: setDifficulty, home: () => change('MENU'),
    press: (key, active) => controller.keys.setVirtualKey(key, active),
  });

  function setDifficulty(difficulty: Difficulty) {
    if (!levels.includes(difficulty)) return;
    kart.difficulty = difficulty;
    save({ difficulty });
    ui.select();
  }

  function setQuality(quality: Quality) {
    if (quality !== 'alta' && quality !== 'media') return;
    scene.setQuality(quality);
    ui.selectQuality(quality);
    save({ quality });
    if (boot.testMode) render();
  }

  function change(next: Screen) {
    if (next === 'MENU' || (next === 'PLAYING' && screen !== 'PAUSED')) {
      kart.reset();
      scene.inspection = null;
      scene.camera.update(0);
    }
    screen = next;
    ui.show(screen);
    if (boot.testMode) render();
  }

  function toggle() {
    if (ui.helping) return;
    if (screen !== 'PLAYING' && window.AudioContext && navigator.userActivation?.hasBeenActive) {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume();
    }
    change(screen === 'PLAYING' ? 'PAUSED' : 'PLAYING');
  }

  function update(dt: number) {
    const input = controller.read(screen === 'MENU' || screen === 'FINISHED');
    if (screen !== 'PLAYING') return;
    kart.step(dt, input);
    scene.camera.update(dt);
    if (kart.finished) change('FINISHED');
  }

  function render() {
    const now = performance.now();
    frames++;
    if (now - last >= 1000) {
      fps = Math.round(frames * 1000 / (now - last));
      frames = 0;
      last = now;
    }
    if (screen === 'PLAYING') ui.update();
    scene.draw(screen === 'MENU');
  }

  window.addEventListener('resize', () => { scene.resize(); render(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'PLAYING' && !boot.testMode) change('PAUSED');
  });
  const loop = new FixedTimestepLoop({ onUpdate: update, onRender: render, manualOnly: boot.testMode, stepSeconds: 1 / 60 });
  function getState() {
    const k = kart, camera = scene.camera;
    return {
      game: 'dino-karts-3d', scene: screen, difficulty: k.difficulty, mode: 'quick', trackIndex: 0,
      lap: k.lap, completed: k.completed, gate: k.gate, position: 1, elapsedSeconds: k.ticks / 60,
      speed: k.speed, slipAngle: k.slip * 180 / Math.PI, driftTier: k.tier, driftTicks: k.driftTicks,
      airborne: k.airborne, gliding: k.gliding, pitch: k.pitch, roll: k.roll, wing: k.wing, yaw: k.yaw,
      suspensionCompression: k.suspension.compression, contacts: k.suspension.contacts,
      wheels: k.suspension.wheels.map(w => ({ compression: w.compression, normal: w.normal.toArray() })),
      surface: k.surface, coins: 0, item: null, postFx: scene.postFx.state, splitScreen: false, fps,
      shadowSize: scene.shadowSize, particleCount: scene.particles.count, particles: { ...scene.particles.counts },
      playerPos: k.p.clone(), velocity: k.v.clone(), rivals: [], ghostActive: false,
      progress: k.s, offset: k.offset, safe: k.safe, rescue: k.rescue, rescues: k.rescues,
      boost: k.boost, boostTime: k.boostTime, thermal: k.thermal, rings: k.rings, landing: k.landing,
      camera: { roll: camera.roll.value, fov: camera.fov.value, anticipation: camera.lookAhead, yaw: camera.yaw.value },
      track: { length: track.length, lip: track.lip, bank: track.bank, ice: track.ice, boosts: track.boosts },
    };
  }
  if (import.meta.env.DEV || boot.testMode) {
    function place(s: number, speed: number, offset = 0) {
      if (screen !== 'PLAYING') change('PLAYING');
      kart.place(track.wrap(s), speed, offset);
      scene.camera.update(0);
      render();
    }
    const teleportToRamp = () => place(track.lip - 12, kart.top);
    const teleportToBank = () => place(track.bank, kart.top);
    const loadLevel = () => change('PLAYING');
    const togglePostFx = (enabled?: boolean) => {
      scene.postFx.toggle(enabled);
      render();
    };
    const bridge = {
      getState, advanceTime: (ms: number) => loop.advanceTime(ms), loadLevel, setTrack: loadLevel,
      setDifficulty, teleportToRamp, teleportToBank, setQuality, togglePostFx,
      triggerAction(action: string, payload?: unknown) {
        switch (action) {
          case 'start': loadLevel(); break;
          case 'setDifficulty': setDifficulty(payload as Difficulty); break;
          case 'teleportToRamp': teleportToRamp(); break;
          case 'teleportToBank': teleportToBank(); break;
          case 'togglePostFx': togglePostFx(typeof payload === 'boolean' ? payload : undefined); break;
          case 'setQuality': setQuality(payload as Quality); break;
          case 'inspect':
            scene.inspection = payload === 'bridge' || payload === 'track' ? payload : null;
            render();
            break;
          case 'magma': scene.setMagma(payload === true); render(); break;
          case 'place': {
            const { s, speed, offset } = payload as { s: number; speed: number; offset?: number };
            place(s, speed, offset);
          }
        }
      },
    };
    registerGameDebug(bridge);
  }
  loop.start();
  return getState;
}

export type State = ReturnType<Awaited<ReturnType<typeof startGame>>>;
void startGame();
