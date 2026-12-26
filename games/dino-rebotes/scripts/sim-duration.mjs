import assert from 'node:assert/strict';
import engine from './engine.mjs';
const { Game, levels, chapters, powers } = engine;
assert.equal(levels.length, 40);
assert.equal(new Set(levels.map((l) => l.outline)).size, 40);
assert.equal(new Set(levels.map((l) => l.name)).size, 40);
const power = process.argv[2] ?? 'triple';
assert(powers.includes(power));
let total = 0;
const times = [],
  failures = [];

// Greedy one-finger play. Prefer accessible clusters and flowers with multiple targets.
// Track a moving target during the drag. No access to future trajectories or game state setters.
function pick(pegs) {
  const targets = pegs.filter((p) => p.target);
  let best = -Infinity,
    choice;
  for (const p of pegs) {
    if (!p.target && p.kind !== 'flower') continue;
    const neighbors = targets.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) <= 165).length;
    if (!p.target && neighbors < 2) continue;
    const value = neighbors * (p.target ? 1 : 1.6) - p.y / 115;
    if (value > best) {
      best = value;
      choice = p;
    }
  }
  return choice;
}
for (const l of levels) {
  const game = new Game();
  game.start(l.id);
  game.power = power;
  const finger = { x: 400, y: 120 };
  const phases = new Set();
  let frames = 0,
    assisted = 0;
  while (game.scene === 'PLAYING' && frames <= 360 * 60) {
    if (game.ready) {
      const target = pick(game.pegs);
      assert(target);
      phases.add(game.phase);
      for (let i = 0; i < 120; i++) {
        const dx = target.x - finger.x,
          dy = target.y - finger.y;
        const ratio = Math.min(1, 420 / 60 / Math.max(1, Math.hypot(dx, dy)));
        finger.x += dx * ratio;
        finger.y += dy * ratio;
        game.aimAt(finger);
        game.tick();
        frames++;
      }
      if (game.assisted) assisted++;
      game.fire();
    }
    game.tick();
    frames++;
    for (const b of game.balls) assert(Number.isFinite(b.x + b.y + b.vx + b.vy));
  }
  const time = frames / 60;
  const pass =
    game.scene === 'LEVEL_CLEAR' &&
    phases.size === chapters(l.id).length &&
    game.rescued === 8 &&
    game.remaining === 0 &&
    time >= 60 &&
    time <= 360;
  console.log(
    String(l.id).padStart(2),
    l.title.padEnd(27),
    time.toFixed(2),
    's ·',
    game.shots,
    'tiros ·',
    assisted,
    'guiados',
    pass ? '✓' : '✗',
  );
  if (!pass) failures.push(l.id);
  times.push(time);
  total += time;
}
console.log(
  power,
  '· total',
  total.toFixed(2),
  's ·',
  (total / 60).toFixed(2),
  'min · rango',
  Math.min(...times).toFixed(2),
  '–',
  Math.max(...times).toFixed(2),
  's',
);
if (failures.length || total < 2700) {
  console.error('Fuera de los mínimos de V2', failures);
  process.exitCode = 1;
}
