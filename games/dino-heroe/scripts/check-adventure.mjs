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
let savedCount = 0;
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
    steer(game);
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
}
assert.equal(savedCount, 75);
assert.equal(learnt.size, powers.length);
assert.equal(visited.size, 13);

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
console.log('OK · 15 fases, 75 puntos de reanudación, cambio de héroe, dos portales, 13 misiones, 8 poderes, 45 ilustraciones únicas, ayuda y guardados corruptos.');
