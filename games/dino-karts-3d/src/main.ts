/// <reference types="vite/client" />
import '@arturo/ui-kit/styles.css';
import {
  FixedTimestepLoop, loadAssetManifest, readGameBootParams, registerGameDebug,
} from '@arturo/game-core';
import RAPIER from '@dimforge/rapier3d-compat';
import { Garage, finishBonus, lapPrize, type Inventory, type Slot } from './models/catalog';
import { Kart, type Difficulty } from './physics/Kart';
import { Championship, modes, type Mode } from './gameplay/championship';
import { Race } from './gameplay/Race';
import { SoundEngine } from './audio/SoundEngine';
import { items, type Item } from './gameplay/items';
import { trackIds, type TrackId } from './track/tracks';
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

function save(patch: Partial<Inventory & { quality: Quality; difficulty: Difficulty; mode: Mode; track: TrackId; muted: boolean }>) {
  try { localStorage.setItem(key, JSON.stringify({ ...readSave(), ...patch })); }
  catch { /* Private browsing can disable storage. Keep the session playable. */ }
}

async function startGame() {
  const [manifest] = await Promise.all([loadAssetManifest(), RAPIER.init()]);
  const saved = readSave();
  const sound = new SoundEngine(manifest, saved.muted === true);
  let mode: Mode = Object.hasOwn(modes, saved.mode) ? saved.mode : 'quick';
  const cup = new Championship();
  let selected: TrackId = trackIds.includes(saved.track) ? saved.track : 'valle';
  let track = new Circuit(mode === 'cup' ? 'valle' : selected, mode === 'mirror');
  const kart = new Kart(track);
  if (levels.includes(saved.difficulty)) kart.difficulty = saved.difficulty;
  const quality = saved.quality === 'media' || saved.quality === 'alta'
    ? saved.quality : matchMedia('(pointer: coarse)').matches ? 'media' : 'alta';
  const garage = new Garage(saved, save);
  kart.equip(garage.equipped);
  const field: Race = new Race(kart, boot.seed, (id, source) => sound.cue(id, field, source));
  const scene = new Scene(document.querySelector('canvas')!, kart, boot.seed, quality, garage.equipped, field);
  field.reset(garage.equipped, scene.coins);
  const { ghost } = scene;
  loadRecord();
  let screen: Screen = 'MENU';
  let rearOverride: boolean | undefined;
  let fps = 0, frames = 0, last = performance.now();
  const controller = new Controller(toggle, () => screen === 'PLAYING', (step, row) => {
    if (screen === 'MENU' && !ui.helping) {
      if (row === 'mode') return ui.race.cycleMode(step);
      if (row === 'track') return ui.race.cycleTrack(step);
      setDifficulty(levels[(levels.indexOf(kart.difficulty) + step + levels.length) % levels.length]);
    }
  });
  const ui = new Interface(manifest, kart, {
    mode: () => mode, cup, ghost, field, chooseMode: setMode, chooseTrack: setTrack,
    garage, openGarage, refresh, rotate: delta => {
      scene.garage.drag(delta);
      if (boot.testMode) render();
    },
    toggle, toggleMute, muted: () => sound.muted, quality, setQuality, choose: setDifficulty, home: () => change('MENU'),
    press: (key, active) => controller.keys.setVirtualKey(key, active),
  });

  function toggleMute() {
    sound.muted = !sound.muted;
    if (!sound.muted && navigator.userActivation?.isActive !== false) sound.unlock(field);
    sound.sync(screen, field);
    save({ muted: sound.muted });
    ui.updateMute();
  }

  for (const event of ['pointerdown', 'pointerup', 'touchend', 'keydown']) {
    window.addEventListener(event, e => {
      if (e instanceof PointerEvent && e.type === 'pointerdown' && e.pointerType !== 'mouse') return;
      if (e.isTrusted) sound.unlock(field);
    }, { capture: true, passive: true });
  }
  window.addEventListener('pointerdown', e => {
    if (screen !== 'PLAYING' || kart.difficulty !== 'peque' || field.countdown !== 2 ||
        e.target instanceof Element && e.target.closest('.pause')) return;
    const second = field.p2 && (innerWidth > innerHeight ? e.clientX > innerWidth / 2 : e.clientY > innerHeight / 2);
    field.pack[second ? 1 : 0].armed = true;
  });

  function loadRecord() {
    ghost.load(mode === 'timeTrial' ? [key, 'ghost', track.id, kart.difficulty].join('.') : '');
  }

  function switchCourse(id: TrackId) {
    if (track.id === id && track.mirror === (mode === 'mirror')) return;
    track = new Circuit(id, mode === 'mirror');
    kart.setTrack(track);
    scene.reloadCourse();
  }

  function setMode(value: unknown) {
    if (typeof value !== 'string' || !Object.hasOwn(modes, value)) return;
    mode = value as Mode;
    cup.reset();
    switchCourse(mode === 'cup' ? 'valle' : selected);
    save({ mode });
    change(screen === 'PLAYING' ? 'PLAYING' : 'MENU');
  }

  function setTrack(value: unknown) {
    const id = typeof value === 'number' ? trackIds[value] : value as TrackId;
    if (!trackIds.includes(id) || mode === 'cup') return;
    selected = id;
    switchCourse(id);
    save({ track: id });
    change(screen === 'PLAYING' ? 'PLAYING' : 'MENU');
  }

  function openGarage() {
    if (screen === 'MENU' || screen === 'FINISHED') change('GARAGE');
  }

  function refresh() {
    kart.equip(garage.equipped);
    scene.racer.equip(screen === 'GARAGE' ? garage.preview : garage.equipped);
    scene.garage.displayWing = garage.showWing;
    ui.garage.update();
    if (boot.testMode) render();
  }

  function setDifficulty(difficulty: Difficulty) {
    if (!levels.includes(difficulty)) return;
    kart.difficulty = difficulty;
    save({ difficulty });
    if (screen === 'MENU') loadRecord();
    else if (mode === 'timeTrial' && screen === 'PLAYING') change('PLAYING');
    ui.select();
  }

  function setQuality(quality: Quality) {
    if (quality !== 'alta' && quality !== 'media') return;
    scene.setQuality(quality);
    ui.selectQuality(quality);
    save({ quality });
    if (boot.testMode) render();
  }

  function change(next: Screen, countdown = false) {
    const newRace = next === 'PLAYING' && screen !== 'PAUSED';
    if (next === 'MENU' || next === 'GARAGE' || newRace) {
      if (mode === 'cup') {
        if (next === 'PLAYING' && screen === 'FINISHED') cup.round++;
        else if (next !== 'PLAYING' || screen === 'PODIUM') cup.reset();
        switchCourse(trackIds[cup.round - 1]);
      }
      garage.resetPreview();
      scene.garage.reset();
      scene.garage.displayWing = false;
      scene.racer.equip(garage.equipped);
      scene.racer.reset();
      field.reset(garage.equipped, scene.coins, next === 'PLAYING' ? mode : undefined, cup.round);
      field.grid(newRace && countdown);
      rearOverride = undefined;
      scene.syncPack();
      loadRecord();
      if (mode === 'timeTrial' && next === 'PLAYING') {
        ghost.start(kart);
        scene.startGhost();
      }
      scene.inspection = null;
      scene.camera.update(0);
    }
    screen = next;
    sound.sync(screen, field);
    if (newRace && field.countdown) sound.cue('light', field);
    if (screen === 'PODIUM' || screen === 'FINISHED') sound.cue('finish', field);
    ui.show(screen);
    if (boot.testMode) render();
  }

  function toggle() {
    if (ui.helping) return;
    if (screen === 'GARAGE') return change('MENU');
    change(screen === 'PLAYING' ? 'PAUSED' : 'PLAYING', true);
  }

  function finishRace() {
    if (mode === 'timeTrial') ghost.finish(kart, garage.equipped);
    if (mode === 'cup') {
      cup.score(field.pack.map(({ loadout, k }) => ({ driver: loadout.driver, ticks: k.ticks })));
      if (cup.final) {
        scene.podium.show(cup.standing.map(row => row.driver), track.frame(7).center);
        return change('PODIUM');
      }
    }
    change('FINISHED');
  }

  function update(dt: number) {
    const input = controller.read(screen === 'MENU' || screen === 'FINISHED' || screen === 'PODIUM', mode === 'split');
    if (screen === 'PODIUM') scene.podium.time += dt;
    if (screen === 'GARAGE') scene.garage.step(dt);
    if (screen !== 'PLAYING') {
      if (screen !== 'PAUSED') scene.racer.step(dt);
      return;
    }
    const light = field.countdown;
    if (light) {
      field.count(input);
      if (field.countdown !== light) sound.cue('light', field);
      return;
    }
    kart.rearView = !kart.finished && (rearOverride ?? !!input[0].rear);
    if (field.p2) field.p2.k.rearView = !field.p2.k.finished && !!input[1].rear;
    const before = kart.completed;
    const collected = field.step(dt, input, scene.coins);
    if (collected) garage.earn(collected);
    if (mode === 'timeTrial') ghost.sample(kart);
    if (kart.completed > before) {
      garage.earn(lapPrize + (kart.finished ? finishBonus : 0));
      ui.lapReward();
    }
    scene.step(dt);
    if (!field.humansFinished) return;
    if (mode === 'cup') {
      // Resolve the remaining finish times with the same 60 Hz simulation.
      // Bound the work per frame so even a long gap cannot block input.
      for (let i = 0; i < 80 && !field.allFinished; ++i) field.step(dt, input, scene.coins);
      if (!field.allFinished) return;
    }
    finishRace();
  }

  function render() {
    const now = performance.now();
    frames++;
    if (now - last >= 1000) {
      fps = Math.round(frames * 1000 / (now - last));
      frames = 0;
      last = now;
    }
    if (screen === 'PLAYING') {
      sound.sync(screen, field);
      ui.update(scene.coins.flash > 0);
    }
    scene.draw(screen === 'MENU', screen === 'GARAGE' ? ui.garage.viewport.getBoundingClientRect() : undefined,
      screen === 'PODIUM' ? ui.race.podium.getBoundingClientRect() : undefined);
  }

  window.addEventListener('resize', () => { scene.resize(); render(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'PLAYING' && !boot.testMode) change('PAUSED');
    sound.sync(screen, field);
  });
  const loop = new FixedTimestepLoop({ onUpdate: update, onRender: render, manualOnly: boot.testMode, stepSeconds: 1 / 60 });
  function getState() {
    const k = kart, camera = scene.camera;
    return {
      game: 'dino-karts-3d', scene: screen, difficulty: k.difficulty, mode, trackIndex: trackIds.indexOf(track.id),
      trackId: track.id, mirror: track.mirror, cutting: k.cutting,
      cupRound: mode === 'cup' ? cup.round : 0, cupStanding: mode === 'cup' ? cup.standing.map(row => ({ ...row })) : [],
      winner: screen === 'PODIUM' ? cup.standing[0].driver : null,
      ...field.pack[0].state,
      countdown: field.countdown, go: field.go, muted: sound.muted, audioActive: sound.active, audio: sound.state,
      minimapVisible: ui.minimapVisible,
      elapsedSeconds: k.ticks / 60, gate: k.gate,
      slipAngle: k.slip * 180 / Math.PI, driftTicks: k.driftTicks,
      pitch: k.pitch, roll: k.roll, suspensionCompression: k.suspension.compression,
      wheels: k.suspension.wheels.map(w => ({ compression: w.compression, normal: w.normal.toArray() })),
      surface: k.surface, ...garage.equipped, coins: garage.coins, unlocked: [...garage.unlocked],
      garageOpen: screen === 'GARAGE', preview: { ...garage.preview }, garageAngle: scene.garage.angle,
      stats: { ...k.ratings }, pose: scene.racer.pose, postFx: scene.postFx.state, splitScreen: mode === 'split', fps,
      shadowSize: scene.shadowSize, particleCount: scene.particles.count, particles: { ...scene.particles.counts },
      rivals: field.pack.filter(e => e.pilot).map(e => e.state), ghostActive: ghost.active,
      p2: field.p2 ? { ...field.p2.state, camera: scene.secondCamera?.view.position.clone() } : null,
      activeProjectiles: field.items.shots.map(o => ({ kind: o.kind, p: o.p.clone(), s: o.s, bounces: o.bounces,
        target: field.pack.find(e => e.k === o.target)?.loadout.driver ?? null, velocity: o.velocity.clone() })),
      boxes: field.items.boxes.map(b => ({ s: b.s, lane: b.lane, cooldown: b.cooldown / 60 })),
      waves: field.items.waves.length,
      ghostRecord: ghost.record, ghostPos: ghost.active ? ghost.p.clone() : null, ghostWing: ghost.wing,
      ghostEquipment: ghost.equipment ? { ...ghost.equipment } : null,
      safe: k.safe, rescue: k.rescue,
      boost: k.boost, boostTime: k.boostTime, thermal: k.thermal, landing: k.landing,
      camera: { roll: camera.roll.value, fov: camera.fov.value, anticipation: camera.lookAhead, yaw: camera.yaw.value },
      track: { length: track.length, lip: track.lip, bank: track.bank, ice: track.ice, boosts: [...track.boosts],
        gap: track.spec.gap, bridge: track.bridge,
        cut: { start: track.cut.start, end: track.cut.end, side: track.cut.side } },
    };
  }
  if (import.meta.env.DEV || boot.testMode) {
    function skipCountdown() {
      field.grid(false);
      render();
    }
    function setRearView(value: unknown) {
      if (screen !== 'PLAYING') return;
      kart.rearView = value === true;
      rearOverride = kart.rearView || undefined;
      render();
    }
    function place(s: number, speed: number, offset = 0, player = 1, yaw = 0) {
      if (screen !== 'PLAYING') change('PLAYING');
      field.grid(false);
      const k = field.pack[player - 1]?.k;
      if (!k) return;
      k.place(track.wrap(s), speed, offset);
      k.yaw += yaw;
      k.gate = Math.floor(k.s * 8 / track.length) + 1;
      field.rank();
      if (player === 1) {
        scene.racer.reset();
        scene.camera.update(0);
      } else if (player === 2) scene.secondCamera?.update(0);
      render();
    }
    const teleportToRamp = () => place(track.lip - 12, kart.top);
    const teleportToBank = () => place(track.bank, kart.top);
    const loadLevel = (id?: string | number) => {
      if (id !== undefined) setTrack(id);
      change('PLAYING');
    };
    const finish = () => {
      if (screen !== 'PLAYING' || field.humansFinished) return;
      if (!kart.finished) garage.earn((3 - kart.completed) * lapPrize + finishBonus);
      kart.completed = 3;
      if (field.p2) field.p2.k.completed = 3;
      field.rank();
      if (mode !== 'cup' || field.allFinished) finishRace();
    };
    const setSplitScreen = (enabled: unknown = true) => setMode(enabled ? 'split' : 'quick');
    const giveItem = (value: unknown, player = 1) => {
      const data = value as { item?: Item; player?: number };
      const item = typeof value === 'string' ? value as Item : data?.item;
      if (screen !== 'PLAYING' || !item || !items.includes(item) || mode === 'timeTrial') return;
      field.pack[(data?.player ?? player) - 1]?.slot.give(item);
      render();
    };
    const useItem = (value?: unknown) => {
      const data = value as { player?: number; back?: boolean };
      const actor = field.pack[(typeof value === 'number' ? value : data?.player ?? 1) - 1];
      if (!actor || screen !== 'PLAYING') return;
      field.items.use(actor, field.pack, value === 'back' || data?.back);
      render();
    };
    const togglePostFx = (enabled?: boolean) => {
      scene.postFx.toggle(enabled);
      render();
    };
    function select(slot: Slot, id: unknown) {
      if (screen !== 'MENU' && screen !== 'GARAGE') return;
      if (typeof id !== 'string') return;
      garage.select(slot, id);
      refresh();
    }
    const selectDriver = (id: unknown) => select('driver', id);
    const selectChassis = (id: unknown) => select('chassis', id);
    const selectGlider = (id: unknown) => select('glider', id);
    const grantCoins = (amount: unknown) => {
      if (typeof amount === 'number') garage.earn(amount);
      ui.garage.update();
    };
    const bridge = {
      skipCountdown, setRearView, toggleMute,
      giveItem, useItem, setSplitScreen,
      openGarage, selectDriver, selectChassis, selectGlider, grantCoins,
      getState, advanceTime: (ms: number) => loop.advanceTime(ms), loadLevel, setTrack, setMode, finishRace: finish,
      setDifficulty, teleportToRamp, teleportToBank, setQuality, togglePostFx,
      triggerAction(action: string, payload?: unknown) {
        switch (action) {
          case 'skipCountdown': skipCountdown(); break;
          case 'setRearView': setRearView(payload); break;
          case 'toggleMute': toggleMute(); break;
          case 'giveItem': giveItem(payload); break;
          case 'useItem': useItem(payload); break;
          case 'setSplitScreen': setSplitScreen(payload); break;
          case 'openGarage': openGarage(); break;
          case 'selectDriver': selectDriver(payload); break;
          case 'selectChassis': selectChassis(payload); break;
          case 'selectGlider': selectGlider(payload); break;
          case 'grantCoins': grantCoins(payload); break;
          case 'start': loadLevel(); break;
          case 'setTrack': setTrack(payload); break;
          case 'setMode': setMode(payload); break;
          case 'finishRace': finish(); break;
          case 'setDifficulty': setDifficulty(payload as Difficulty); break;
          case 'teleportToRamp': teleportToRamp(); break;
          case 'teleportToBank': teleportToBank(); break;
          case 'togglePostFx': togglePostFx(typeof payload === 'boolean' ? payload : undefined); break;
          case 'setQuality': setQuality(payload as Quality); break;
          case 'inspect':
            scene.inspection = payload === 'bridge' || payload === 'track' || payload === 'flight' ? payload : null;
            render();
            break;
          case 'magma': scene.setMagma(payload === true); render(); break;
          case 'place': {
            const { s, speed, offset, player, yaw } = payload as {
              s: number; speed: number; offset?: number; player?: number; yaw?: number;
            };
            place(s, speed, offset, player, yaw);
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
