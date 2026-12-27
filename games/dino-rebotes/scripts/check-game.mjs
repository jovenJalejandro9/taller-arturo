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
  assert.equal(new Set(missions).size, missions.length);
  assert(missions.length >= 5 && missions.length <= 6);
  assert.equal(missions.includes('tickle'), l.boss);
  assert(missions.includes('rescue') && missions.includes('sky'));
  for (const [phase, mission] of missions.entries()) {
    const { pegs, shields } = layout(l.id, phase);
    assert.equal(shields.length, phase === 0 && l.id >= 17 ? (l.id < 25 ? 1 : 2) : 0);
    for (const s of shields) {
      const radius = s.half + s.r;
      assert(s.x > radius && s.x + radius < W && s.y > 90 + radius && s.y + radius < catchY);
      assert(pegs.every(p => Math.hypot(s.x - p.x, s.y - p.y) > radius + p.r + 10));
      assert(shields.every(q => q === s || Math.hypot(s.x - q.x, s.y - q.y) > radius + q.half + q.r));
    }
    assert(pegs.some((p) => p.target));
    assert.equal(pegs.filter((p) => p.kind === 'portal').length % 2, 0);
    if (mission === 'rescue') {
      const skins = pegs.filter((p) => p.kind === 'baby').map((p) => p.skin);
      assert.deepEqual(skins, Array.from({ length: 8 }, (_, j) => l.world * 8 + j + 1));
    }
    for (let i = 0; i < 240; i++) {
      for (const p of pegs) {
        animate(p, i / 15);
        assert(
          p.x - p.r > 0 && p.x + p.r < W && p.y - p.r > 90 && p.y + p.r < catchY,
          l.title + ' · ' + mission,
        );
        for (let j = 0; j < p.id; j++) {
          const q = pegs[j];
          assert((p.x - q.x) ** 2 + (p.y - q.y) ** 2 >= (p.r + q.r) ** 2,
            `Solape en ${l.id} · ${mission} · ${p.id}/${j}`);
        }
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
      const dots = g.guide();
      assert.equal(JSON.stringify(g.snapshot()), state);
      g.fire();
      assert.equal(g.balls.length, power === 'triple' ? 3 : 1);
      g.scene = 'PAUSED';
      const paused = JSON.stringify(g.snapshot());
      for (let t = 0; t < 60; t++) g.tick();
      assert.equal(JSON.stringify(g.snapshot()), paused);
      g.scene = 'PLAYING';
      g.tick();
      if (dots.length) assert.deepEqual(dots[0], { x: g.balls[0].x, y: g.balls[0].y });
      for (let i = 0; i < 332 && !g.ready; i++) g.tick();
      assert(g.ready);
    }
    assert(g.phase > 0 || g.remaining < initial);
  }
}
assert.equal(boards, 216);

const demo = new Game();
demo.start(1);
demo.holding = true;
for (let i = 0; i < 900; i++) demo.tick();
assert(!demo.hint && !demo.shots);
demo.holding = false;
for (let i = 0; i < 480; i++) demo.tick();
assert(demo.hint && !demo.shots);
for (let i = 0; i < 180; i++) demo.tick();
assert(demo.demonstrating && demo.shots === 1);
for (let i = 0; i < 332 && !demo.ready; i++) demo.tick();
assert(demo.ready);
demo.aim(0.1);
for (let i = 0; i < 300; i++) demo.tick();
assert(!demo.demonstrating && demo.shots === 1);

// Follow the same shots as the E2E boss loop even if localhost cannot be opened.
for (const level of [1, 8, 16, 24, 32, 40]) {
  const stages = new Set();
  const g = new Game((cue) => {
    seen.add(cue);
    if (cue === 'feather') stages.add(g.wake);
  });
  g.start(level);
  g.power = 'triple';
  let tickle = false;
  for (let shot = 0; shot < 120 && g.scene === 'PLAYING'; shot++) {
    tickle ||= g.board.mission === 'tickle';
    const relay = g.board.mission === 'sky';
    const stars = g.remaining;
    if (relay) assert.equal(stars, g.pegs.filter((p) => p.kind === 'star').length);
    g.aimAt(g.suggestion());
    g.fire();
    for (let t = 0; t < 336; t++) g.tick();
    if (relay && g.board.mission === 'sky' && g.remaining < stars && g.ready) assert.equal(g.misses, 0);
  }
  assert.equal(g.scene, 'LEVEL_CLEAR');
  assert.equal(g.stars, 3);
  assert([1000, 2500, 5000].includes(g.bonusScore));
  assert.equal(tickle, level % 8 === 0);
  if (tickle) assert.deepEqual([...stages], [0, 1, 2, 3]);
  assert.equal(g.rescued, 8);
}
let refilled = false;
const rescue = new Game((cue) => {
  seen.add(cue);
  if (cue === 'refill') refilled = true;
});
rescue.start(3);
rescue.power = 'magnet';
for (let n = 0; n < 65 && rescue.ready && !refilled; n++) {
  rescue.aim(1.45);
  rescue.fire();
  for (let i = 0; i < 336; i++) rescue.tick();
}
assert(refilled);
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
  'note',
  'quake',
  'pulse',
  'rim',
  'pop',
  'fever',
  'bonus',
])
  assert(seen.has(cue), cue);
console.log(boards + ' tableros, 120 secuencias de ayuda, pausa y guía, cinco finales y piezas especiales ✓');

// Balance an egg exactly on a previously collected crystal. It stays solid
// until the anti-stall delay expires, then releases without scoring twice.
const rest = new Game();
rest.start(1);
rest.power = 'triple';
rest.fire();
const [egg] = rest.balls;
rest.balls = [egg];
const gold = rest.pegs.find((p) => p.kind === 'gold');
rest.board.pegs = [gold, { ...gold, id: -2, x: 700, y: 680 }];
Object.assign(egg, { x: gold.x, y: gold.y - gold.r - egg.r, vx: 0, vy: 0 });
for (let i = 0; i < 44; i++) rest.tick();
assert.equal(rest.litPegs.length, 1);
assert.equal(rest.score, 250);
for (let i = 0; i < 8; i++) rest.tick();
assert.equal(rest.litPegs.length, 0);
assert.equal(rest.popped, 1);
assert.equal(rest.score, 250);
assert(egg.vy > 0);
console.log('Ficha sólida, antiatasco a 750 ms y puntuación única ✓');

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
const original = new Game();
original.start(1);
while (original.board.mission !== 'sky' && original.time < 180) original.tick();
assert.equal(original.rescued, 8);
profile.checkpoint = original.checkpoint();
profile.save();
const resumed = new Game();
resumed.start(1, new Progress().checkpoint);
assert.deepEqual(resumed.checkpoint(), original.checkpoint());
assert.equal(resumed.rescued, 8);
raw = JSON.stringify({ checkpoint: { ...original.checkpoint(), phase: 10 } });
assert.equal(new Progress().checkpoint, undefined);
for (let id = 1; id <= 40; id++) {
  profile.complete(id, 1, id * 10, 3);
  assert.equal(new Progress().checkpoint, undefined);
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
const ids = new Set(assets.map((a) => a.id));
assert.equal(ids.size, assets.length);
function required(id, kind) {
  assert.equal(assets.find(a => a.id === id)?.kind, kind, id);
}
for (let world = 0; world < 5; world++) {
  required('bg_paper_world' + world, 'background');
  required('spr_paper_host' + world, 'sprite');
  required('spr_dinos' + (world + 1), 'sprite');
}
for (const prop of ['cannon','bucket','egg','crystal']) required('spr_paper_' + prop, 'sprite');
for (const asset of assets) {
  if (asset.kind === 'audio') assert(/^bgm_(world[0-4]|cueva|cascada|lago|bosque|crater|fever)$/.test(asset.id));
  assert(asset.path.startsWith('./'));
  assert.equal(statSync(new URL(asset.path, dir)).size, asset.sizeBytes);
  assert(asset.sizeBytes > 0 && (asset.kind === 'audio' || asset.sizeBytes < 2 * 1024 * 1024));
}
console.log(assets.length + ' recursos del manifiesto con rutas relativas y música opcional ✓');
