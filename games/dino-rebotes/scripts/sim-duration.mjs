import assert from 'node:assert/strict';
import engine from './engine.mjs';
const { Game, levels, chapters, powers } = engine;
assert.equal(levels.length, 40);
assert.equal(new Set(levels.map((l) => l.outline)).size, 40);
assert.equal(new Set(levels.map((l) => l.name)).size, 40);

// Greedy one-finger play. Prefer accessible clusters and flowers with multiple targets.
// Track a moving target during the drag. No access to future trajectories or game state setters.
function pick(pegs, power) {
  const targets = pegs.filter((p) => p.target);
  let best = -Infinity,
    choice;
  for (const p of pegs) {
    if (!p.target && p.kind !== 'flower') continue;
    const neighbors = targets.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) <= (power === 'giant' && p.target ? 212 : 165)).length;
    if (!p.target && neighbors < 2) continue;
    const value = neighbors * (p.target ? 1 : 1.6) - p.y / 115;
    if (value > best) {
      best = value;
      choice = p;
    }
  }
  return choice;
}

function play(level, power, mode) {
  const phases = new Set();
  const game = new Game();
  game.power = power;
  game.start(level.id);
  const finger = { x: 400, y: 120 };
  let seed = 12345 + level.id;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  let frames = 0, guided = 0, misses = 0, maxMisses = 0;
  let shotStarted = 0;
  const step = () => {
    phases.add(game.board.mission);
    if (game.ready) shotStarted = frames;
    game.tick();
    frames++;
    assert(frames - shotStarted <= 332, 'Huevo atascado');
    for (const b of game.balls) assert(Number.isFinite(b.x + b.y + b.vx + b.vy));
    if (game.ready && game.misses) maxMisses = Math.max(maxMisses, game.misses);
  };
  while (game.scene === 'PLAYING' && frames < 360 * 60) {
    if (mode === 'idle') {
      step(); // No input. Only the game's own demonstration may fire.
      if (frames === 480) assert(game.hint && !game.shots);
      continue;
    }
    assert(game.ready && !game.demonstrating);
    const target = mode === 'greedy' ? pick(game.pegs, power)
      : mode === 'edge' ? { x: 10, y: 107 }
      : { x: random() * 800, y: 100 + random() * 700 };
    assert(target);
    const aimFrames = mode === 'erratic' ? 120 + Math.floor(random() * 121) : 120;
    for (let i = 0; i < aimFrames; i++) {
      const dx = target.x - finger.x, dy = target.y - finger.y;
      const ratio = Math.min(1, 420 / 60 / Math.max(1, Math.hypot(dx, dy)));
      finger.x += dx * ratio;
      finger.y += dy * ratio;
      game.aimAt(finger);
      step();
    }
    if (game.assisted) guided++;
    shotStarted = frames;
    game.fire();
    while (game.balls.length) step();
    if (game.ready && game.misses) misses++;
  }
  assert.equal(game.scene, 'LEVEL_CLEAR', 'Atasco en ' + level.id);
  assert.deepEqual(phases, new Set(chapters(level.id)));
  assert.equal(game.rescued, 8);
  assert.equal(game.remaining, 0);
  assert.equal(game.victoryTime, 0);
  assert(maxMisses <= 2);
  if (mode !== 'idle') assert(!game.demonstrating);
  // Frame time includes the fractional last frame of each shot, exactly as the fixed loop does.
  assert(Math.abs(frames / 60 - game.time) <= game.shots / 60 + 1e-6);
  return { frames, shots: game.shots, guided, misses };
}

function campaign(power, mode) {
  const runs = levels.map((level) => play(level, power, mode));
  const seconds = runs.map((r) => r.frames / 60);
  const total = runs.reduce((n, r) => n + r.frames, 0) / 60;
  const failures = [];
  for (const [i, r] of runs.entries()) {
    // The idle run is a rescue test. Its idle time never contributes to the minimum.
    const ok = mode === 'greedy' ? seconds[i] >= 60 && seconds[i] <= 360 : seconds[i] <= 180;
    if (!ok) failures.push(i + 1);
    if (mode === 'greedy' || !ok) console.log(
      String(i + 1).padStart(2), levels[i].title.padEnd(27), seconds[i].toFixed(2),
      's ·', r.shots, 'tiros ·', r.guided, r.guided === 1 ? 'guiado ·' : 'guiados ·',
      r.misses, r.misses === 1 ? 'fallo' : 'fallos', ok ? '✓' : '✗',
    );
  }
  console.log(power, mode, '·', (total / 60).toFixed(2), 'min · rango',
    Math.min(...seconds).toFixed(2), '–', Math.max(...seconds).toFixed(2), 's ·',
    runs.reduce((n, r) => n + r.shots, 0), 'tiros');
  if (failures.length || (mode === 'greedy' && total < 2700)) {
    console.error('Fuera de los límites', power, mode, failures);
    process.exitCode = 1;
  }
}

const selected = process.argv[2];
if (selected) assert(powers.includes(selected));
for (const power of selected ? [selected] : powers) {
  for (const mode of ['greedy', 'erratic', 'edge', 'idle']) campaign(power, mode);
}
