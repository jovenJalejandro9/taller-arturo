import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import engine from './engine.mjs';
const { Game, Progress, saveKey, layout, chapters, levels, powers, animate, W, catchY } = engine;

// The first eight bad shots must still make progress, including on moving pieces.
let boards = 0;
const seen = new Set();
for (const l of levels) {
  assert.equal(l.id % 8 === 0, l.boss);
  const missions = chapters(l.id);
  assert.equal(new Set(missions).size, l.boss ? 6 : 5);
  for (const [phase, mission] of missions.entries()) {
    const { pegs } = layout(l.id, phase);
    assert(pegs.some((p) => p.target));
    assert.equal(pegs.filter((p) => p.kind === 'portal').length % 2, 0);
    for (let i = 0; i < 240; i++) {
      for (const p of pegs) {
        animate(p, i / 15);
        assert(
          p.x - p.r > 0 && p.x + p.r < W && p.y - p.r > 90 && p.y + p.r < catchY,
          l.title + ' · ' + mission,
        );
      }
    }
    boards++;
  }
  for (const power of powers) {
    const g = new Game((cue) => seen.add(cue));
    g.start(l.id);
    g.power = power;
    const initial = g.remaining;
    for (let shot = 0; shot < 8; shot++) {
      assert(g.ready && g.ballsLeft > 0);
      g.aim(1.46);
      const state = JSON.stringify(g.snapshot());
      g.guide();
      assert.equal(JSON.stringify(g.snapshot()), state);
      g.fire();
      assert.equal(g.balls.length, power === 'triple' ? 3 : 1);
      g.scene = 'PAUSED';
      const paused = JSON.stringify(g.snapshot());
      for (let t = 0; t < 60; t++) g.tick();
      assert.equal(JSON.stringify(g.snapshot()), paused);
      g.scene = 'PLAYING';
      for (let i = 0; i < 332 && !g.ready; i++) g.tick();
      assert(g.ready);
    }
    assert(g.phase > 0 || g.remaining < initial);
  }
}
assert.equal(boards, 205);

// Follow the same shots as the E2E boss loop even if localhost cannot be opened.
for (const level of [1, 8, 16, 24, 32, 40]) {
  const g = new Game((cue) => seen.add(cue));
  g.start(level);
  g.power = 'triple';
  let tickle = false;
  for (let shot = 0; shot < 120 && g.scene === 'PLAYING'; shot++) {
    tickle ||= g.board.mission === 'tickle';
    g.aimAt(g.suggestion());
    g.fire();
    for (let t = 0; t < 336; t++) g.tick();
  }
  assert.equal(g.scene, 'LEVEL_CLEAR');
  assert.equal(tickle, level % 8 === 0);
  assert.equal(g.rescued, 8);
}
const rescue = new Game((cue) => seen.add(cue));
rescue.start(3);
rescue.power = 'magnet';
for (let n = 0; n < 65 && rescue.ready && !seen.has('refill'); n++) {
  rescue.aim(1.45);
  rescue.fire();
  for (let i = 0; i < 336; i++) rescue.tick();
}
assert.equal(rescue.ballsLeft, 5);
assert(rescue.ready);
for (const cue of [
  'refill',
  'catch',
  'star',
  'portal',
  'ice',
  'light',
  'flower',
  'bubble',
  'spring',
  'feather',
  'baby',
  'green',
])
  assert(seen.has(cue), cue);
console.log(boards + ' tableros, 120 secuencias de ayuda, pausa y guía, cinco finales y piezas especiales ✓');

let raw = '{roto';
globalThis.localStorage = {
  getItem(key) {
    assert.equal(key, saveKey);
    return raw;
  },
  setItem(key, value) {
    assert.equal(key, saveKey);
    raw = value;
  },
};
assert.equal(new Progress().unlocked, 1);
raw = JSON.stringify({
  records: { 1: { stars: 5, score: 20 }, 2: { stars: 1, score: 'no' } },
  skin: 2,
  power: 'broken',
});
const profile = new Progress();
assert.equal(profile.count, 0);
assert.equal(profile.skin, 0);
for (let id = 1; id <= 40; id++) {
  profile.complete(id, 1, id * 10, 3);
  assert.equal(new Progress().unlocked, Math.min(40, id + 1));
}
profile.complete(8, 3, 7, 5);
profile.skin = 8;
profile.save();
const restored = new Progress();
assert.deepEqual(restored.records[8], { stars: 3, score: 80, gift: 3 });
assert.equal(restored.gift, 3);
assert.equal(restored.count, 40);
restored.reset();
assert.equal(new Progress().count, 0);
globalThis.localStorage.getItem = globalThis.localStorage.setItem = () => {
  throw new Error('disabled');
};
const memory = new Progress();
memory.complete(1, 1, 100, 0);
assert.equal(memory.unlocked, 2);
console.log('Guardado ausente, corrupto y bloqueado, 40 desbloqueos con una estrella, selección y borrado ✓');

const dir = new URL('../public/', import.meta.url);
const { assets } = JSON.parse(readFileSync(new URL('assets/asset-manifest.json', dir)));
assert.equal(assets.filter((a) => a.kind === 'audio').length, 28);
assert.equal(new Set(assets.map((a) => a.id)).size, 35);
for (const asset of assets) {
  assert(asset.path.startsWith('./'));
  assert.equal(statSync(new URL(asset.path, dir)).size, asset.sizeBytes);
  assert(asset.sizeBytes > 0 && asset.sizeBytes < 2 * 1024 * 1024);
}
console.log('35 recursos del manifiesto con rutas relativas, incluidos 28 MP3 ✓');
