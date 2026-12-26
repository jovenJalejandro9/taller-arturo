import { strict as assert } from 'node:assert';
import { build } from 'esbuild';

const { outputFiles } = await build({
  stdin: {
    resolveDir: import.meta.dirname,
    contents: `export * from '../src/adventure';
      export * from '../src/battle'; export * from '../src/save'; export * from '../src/icons';`,
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
});
const { Battle, heroes, powers, icons, readSave, store, stages, unlocked, key, stickerNames } =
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
  assert(icons[game.goal]);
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

// Drive the real voice queue with delayed Howler callbacks, including an old
// playback ending just after the same line was restarted on a different screen.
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
          stop(id) { this.stopped = id; }
        }` }));
    },
  }],
});
const { Sound, clips } = await import('data:text/javascript;base64,' + Buffer.from(audio.outputFiles[0].contents).toString('base64'));
const sound = new Sound({ assets: ['vo_como', 'vo_genial', 'vo_guau'].map(id => ({ id, kind: 'audio' })) }, false, 27);
const [how, praise, missing] = clips;
sound.say('vo_como');
sound.clear();
for (const clip of [how, praise]) { clip.ready = true; clip.events.onload(); }
assert.equal(how.plays, 0);
missing.events.onloaderror();
sound.say('vo_como');
sound.clear();
assert.equal(how.stopped, 1);
sound.say('vo_como', 'vo_guau', 'vo_genial');
how.events.onend(1);
assert.equal(praise.plays, 0);
how.events.onend(2);
assert.equal(praise.plays, 1);
sound.mute(true);
assert.equal(praise.stopped, 1);
console.log('OK · cola de voces con carga tardía, error, repetición, fin obsoleto y silencio.');
