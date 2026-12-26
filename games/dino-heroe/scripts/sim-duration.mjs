import { build } from 'esbuild';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';
const { outputFiles } = await build({
  entryPoints: [join(import.meta.dirname, '../src/battle.ts')], bundle: true, write: false,
  platform: 'node', format: 'esm',
});
const { Battle, stickRadius } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

// One thumb on a floating joystick. Re-evaluate the closest visible guide at
// 10 Hz. A 48 px throw at 360 px/s allows a complete reversal in ~270 ms.
// No aiming phase: all powers and pickups are automatic.
function run(level, hero, seed) {
  const game = new Battle(level, hero, seed);
  game.start();
  let dx = 0, dy = 0, x = 0, y = 0;
  let maxStuck = 0;
  const chapters = new Set();
  for (let tick = 0; tick < 60 * 360 && game.scene !== 'LEVEL_CLEAR'; tick++) {
    if (game.scene === 'UPGRADE') {
      game.choose(game.choices[0]);
      x = y = 0; // A card tap releases the joystick, just like pointerup.
    }
    assert.equal(game.scene, 'PLAYING');
    chapters.add(game.chapter);
    if (tick % 6 === 0) {
      const p = game.player, t = game.target;
      const d = Math.hypot(t.x - p.x, t.y - p.y) || 1;
      dx = (t.x - p.x) / d;
      dy = (t.y - p.y) / d;
    }
    const delta = Math.hypot(dx - x, dy - y) || 1;
    const k = Math.min(1, 360 / stickRadius / 60 / delta);
    x += (dx - x) * k; y += (dy - y) * k;
    game.step(1 / 60, x, y);
    maxStuck = Math.max(maxStuck, game.stuck);
  }
  assert.equal(game.scene, 'LEVEL_CLEAR', 'Fase ' + level + ' sin terminar');
  assert.equal(chapters.size, 6);
  assert(game.rescues >= 9);
  assert(maxStuck < 3, 'El bot necesitó ayuda');
  if (level % 3 === 0) {
    assert.equal(game.boss.hugs, 3);
    assert(game.boss.turn > 0);
  }
  return { time: game.time, name: game.stage.name, friends: game.friends };
}
const hero = Number(process.argv[2] ?? 0), seed = Number(process.argv[3] ?? 12345);
let total = 0, valid = true;
for (let level = 1; level <= 15; level++) {
  const { time, name, friends } = run(level, hero, seed);
  const ok = time >= 150 && time <= 360;
  console.log(String(level).padStart(2), name.padEnd(27), time.toFixed(2) + ' s', friends + ' amigos', ok ? '✓' : '✗');
  total += time;
  valid &&= ok;
}
console.log('Total', total.toFixed(2) + ' s', Math.floor(total / 60) + ' min ' + (total % 60).toFixed(2) + ' s');
if (!valid || total < 2400) process.exitCode = 1;
