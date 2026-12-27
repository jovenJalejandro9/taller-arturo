import { strict as assert } from 'node:assert';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: {
    resolveDir: import.meta.dirname,
    contents: `export * from '../src/adventure';
      export * from '../src/battle'; export * from '../src/save'; export * from '../src/icons';`,
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { Battle, heroes, powers, worlds, icons, readSave, store, stages, unlocked, key, stickerNames } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

const data = new Map();
globalThis.localStorage = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) };
const empty = readSave();
assert(unlocked(empty, 1) && !unlocked(empty, 2));
for (const bad of ['{', 'null', '"abc"', '{"hero":41,"checkpoints":{"3":{"chapter":-1}},"completed":{}}']) {
  data.set(key, bad);
  assert.deepEqual(readSave(), empty);
}
assert.equal(stickerNames.length, 45);
assert.equal(new Set(stickerNames.map((_, i) => icons['baby' + i])).size, 45);

function steer(game, preferredDoor = 0) {
  if (game.scene === 'UPGRADE') {
    assert.equal(new Set(game.choices).size, 3);
    const previous = game.time;
    game.step(1 / 60, 1, 1);
    assert.equal(game.time, previous);
    game.choose(game.choices[1]);
  }
  const p = game.goal === 'door' ? game.targets[preferredDoor] : game.target;
  assert(icons[game.goal] || game.goal === 'gem' || game.goal === 'egg');
  game.step(1 / 60, p.x - game.player.x, p.y - game.player.y);
}

const learnt = new Set(), visited = new Set();
let savedCount = 0, midpoints = 0, cards = 0, touched = 0;
for (let level = 1; level <= stages.length; level++) {
  const hero = level % heroes.length;
  let checkpoint;
  const game = new Battle(level, hero, 27, event => {
    if (event === 'chapter' || event === 'boss') checkpoint = game.checkpoint();
  });
  game.start();
  let ch = 0;
  for (let tick = 0; tick < 60 * 360 && game.scene !== 'LEVEL_CLEAR'; tick++) {
    visited.add(game.mission);
    if (game.scene === 'UPGRADE') learnt.add(game.choices[1]);
    const done = game.chapterDone;
    steer(game);
    if (game.scene !== 'LEVEL_CLEAR' && (game.chapterDone !== done || game.scene === 'UPGRADE')) {
      const save = readSave();
      save.completed = Array.from({ length: level - 1 }, (_, i) => i + 1);
      save.checkpoints[level] = game.checkpoint();
      store(save);
      const point = readSave().checkpoints[level];
      assert(point, JSON.stringify(save.checkpoints[level]));
      const restored = new Battle(level, hero, 567);
      restored.start(point);
      assert.deepEqual(restored.checkpoint(), point);
      assert.equal(restored.chapterDone, game.chapterDone);
      assert.equal(restored.goal, game.goal);
      assert.equal(restored.scene, game.scene);
      if (game.scene === 'UPGRADE') cards++;
      midpoints++;
    }
    if (game.boss?.hazards.length && touched < level / 3) {
      const hazards = game.boss.hazards;
      const count = hazards.length;
      const hazard = hazards[0];
      game.tap({ x: hazard.x + (game.world === 1 ? hazard.radius : 0), y: hazard.y });
      assert.equal(hazards.length, count - 1);
      assert(game.shield > 0);
      game.releaseTarget();
      touched++;
    }
    if (ch === game.chapter) continue;
    ch = game.chapter;
    const save = readSave();
    save.completed = Array.from({ length: level - 1 }, (_, i) => i + 1);
    save.checkpoints[level] = checkpoint;
    store(save);
    const point = readSave().checkpoints[level];
    assert(point, JSON.stringify(save.checkpoints[level]));
    const again = new Battle(level, hero, 27);
    again.start(point);
    assert.deepEqual(again.checkpoint(), point);
    const legacy = { ...point };
    delete legacy.progress;
    save.checkpoints[level] = legacy;
    store(save);
    const fromLegacy = new Battle(level, hero, 27);
    fromLegacy.start(readSave().checkpoints[level]);
    assert.equal(fromLegacy.chapter, ch);
    const swapped = new Battle(level, (hero + 1) % 4, 27);
    swapped.start(point);
    assert(swapped.powers[heroes[swapped.hero].power] > 0);
    for (let i = 0; i < 60 * 90 && swapped.scene !== 'LEVEL_CLEAR' && swapped.chapter === ch; i++) steer(swapped, 1);
    assert(swapped.chapter > ch || swapped.scene === 'LEVEL_CLEAR');
    savedCount++;
  }
  assert.equal(game.scene, 'LEVEL_CLEAR');
  assert.equal(ch, 5);
  assert(game.companions.length > 0);
  if (level % 3 === 2) assert(game.pops >= 3);
}
assert.equal(savedCount, 75);
assert.equal(learnt.size, powers.length);
assert.equal(visited.size, 13);
assert.equal(touched, 5);
assert(cards > 90 && midpoints > 1000);

const current = new Battle(1, 0, 12345);
current.start();
const save = readSave();
for (const corrupt of [{ remaining: [] }, { remaining: [99] }, { mark: -1 }, { choices: ['a','b','c'] }, { extras: [null] }]) {
  const bad = current.checkpoint();
  Object.assign(bad.progress, corrupt);
  save.checkpoints[1] = bad;
  store(save);
  assert.equal(readSave().checkpoints[1], undefined);
}

// An empty arena never costs a life. A lost player gets help even while holding the wrong direction.
for (const dx of [-1, 0]) {
  const g = new Battle(1, 0, 12345);
  g.start();
  for (let i = 0; i < 60 * 40 && !g.rescues; i++) {
    if (g.scene === 'UPGRADE') g.choose(g.choices[0]);
    g.step(1 / 60, dx, 0);
  }
  assert(g.rescues > 0);
}
console.log('OK · 15 fases,', midpoints, 'guardados con', cards, 'cartas pendientes, 75 guardados antiguos, cambio de héroe, globos, 5 patrones táctiles, dos portales, 13 misiones, 8 poderes, 45 ilustraciones únicas, ayuda y guardados corruptos.');

for (const world of worlds) {
  for (const kind of world.creatures) assert(icons['visitor-' + kind], kind);
}
const volley = new Battle(1, 0, 12345);
volley.start();
volley.powers.meteor = 1;
let warning = 0, landed = false;
for (let frame = 0; frame < 300; frame++) {
  volley.step(1 / 60, 1, 0);
  const { effects, impacts } = volley.state();
  if (effects.includes('meteor')) {
    warning++;
    assert(!impacts.some(hit => hit.stop === 7));
  } else if (warning) {
    assert(warning >= 24 && warning <= 25);
    assert(effects.includes('confetti'));
    assert(impacts.some(hit => hit.stop === 7 && hit.frame === 0 && hit.flash));
    landed = true;
    break;
  }
}
assert(landed);
console.log('OK · recortes de los visitantes, anticipación de meteorito, impacto fuerte y confeti.');

const manifest = JSON.parse(await readFile(new URL('../public/assets/asset-manifest.json', import.meta.url)));
const paper = ['crystal', 'egg', ...Array.from({ length: 5 }, (_, i) => 'host' + i)].map(k => 'spr_paper_' + k);
for (let i = 0; i < 5; i++) paper.push('bg_paper_world' + i);
for (const id of paper) {
  const entry = manifest.assets.find(asset => asset.id === id);
  assert(entry, id);
  const bytes = await readFile(new URL('../public/' + entry.path, import.meta.url));
  assert.equal(bytes.length, entry.sizeBytes);
}
console.log('OK · doce recursos de papel en el manifiesto y en disco.');

// Exercise late loading, switching, mute and fallback without shipping fake audio files.
const audio = await build({
  stdin: { resolveDir: import.meta.dirname, contents: "export { Sound } from '../src/sound'; export { clips } from 'howler';" },
  bundle: true, write: false, platform: 'node', format: 'esm',
  plugins: [{
    name: 'fake-playback',
    setup(builder) {
      builder.onResolve({ filter: /^howler$/ }, () => ({ path: 'howler', namespace: 'stub' }));
      builder.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: `
        export const clips = [], Howler = { mute() {} };
        export class Howl {
          plays = 0;
          constructor(events) { this.events = events; clips.push(this); }
          state() { return this.ready ? 'loaded' : 'loading'; }
          play() { return ++this.plays; }
          stop() { this.stopped = true; }
        }` }));
    },
  }],
});
const { Sound, clips } = await import('data:text/javascript;base64,' + Buffer.from(audio.outputFiles[0].contents).toString('base64'));
globalThis.document = { hidden: false };
const tracks = ['bgm_world0', 'bgm_boss', 'bgm_win', 'ignored'];
const sound = new Sound({ assets: tracks.map(id => ({ id, kind: 'audio', path: id + '.mp3' })) }, false, 27);
const [world, boss, win] = clips;
assert.equal(clips.length, 3);
sound.ctx = { currentTime: 1, createGain: () => ({ gain: {}, connect() {}, disconnect() {} }) };
sound.bell = sound.tone = () => {};
sound.music(0, false);
assert.equal(sound.backing, 'music-box');
world.ready = boss.ready = win.ready = true;
sound.music(0, false);
sound.music(0, false);
assert.equal(world.plays, 1);
sound.music(0, true);
assert.equal(world.stopped, true);
assert.equal(boss.plays, 1);
boss.events.onloaderror();
assert.equal(sound.backing, 'music-box');
sound.music(0, false, true);
assert.equal(win.events.loop, false);
assert.equal(win.plays, 1);
sound.mute(true);
assert.equal(win.stopped, true);
console.log('OK · pistas opcionales de isla, jefe y victoria, carga tardía, respaldo y silencio.');

// Revisit a wounded campaign without taking an Arena record into the level.
const challenge = new Battle(1, 0, 12345, undefined, 'aventurero');
challenge.start();
for (let i = 0; i < 120; i++) challenge.step(1 / 60, 0, 0);
assert.equal(challenge.hp, 4);
const wounded = readSave();
wounded.difficulty = 'aventurero';
wounded.checkpoints[1] = challenge.checkpoint();
store(wounded);
const restored = new Battle(1, 0, 12345, undefined, readSave().difficulty);
restored.start(readSave().checkpoints[1]);
assert.equal(restored.hp, 4);
const harder = new Battle(1, 0, 12345, undefined, 'maestro');
harder.start(readSave().checkpoints[1]);
assert.equal(harder.hp, 3);

// Six minutes of active play. No level, weapon, kill or spawn shortcuts.
for (const difficulty of ['peque', 'aventurero', 'maestro']) {
  const arena = new Battle(1, 0, 12345, undefined, difficulty, 'survival');
  arena.start();
  for (let tick = 1; tick <= 360 * 60; tick++) {
    if (arena.scene === 'UPGRADE') arena.choose(arena.choices[0]);
    const angle = (tick - 1) / 60 * .53;
    if (arena.gentle) arena.step(1 / 60, 0, 0);
    else arena.step(1 / 60, Math.cos(angle), Math.sin(angle));
    assert.equal(arena.miniBosses, Math.floor(tick / 3600));
    assert.equal(arena.wave, Math.floor(tick / 900) + 1);
    assert.equal(arena.survivalTime, tick / 60);
    assert.equal(arena.assistance, 0);
    if (arena.scene === 'GAME_OVER') {
      assert(!arena.gentle && arena.hp === 0);
      break;
    }
  }
  if (arena.gentle) {
    assert.equal(arena.chests, 5);
    assert.deepEqual(arena.state().evolutions, ['cyclone', 'glacier', 'nova', 'chorus']);
  }
  console.log('OK · Arena', difficulty, arena.survivalTime, 's ·', arena.wave, 'oleadas ·',
    arena.miniBosses, 'minijefes ·', arena.chests, 'cofres ·', arena.evolutions.length, 'evoluciones.');
}
