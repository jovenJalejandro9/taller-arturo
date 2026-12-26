import { build } from 'esbuild';
import { join } from 'node:path';
import { strict as assert } from 'node:assert';
const { outputFiles } = await build({
  entryPoints: [join(import.meta.dirname, '../src/battle.ts')], bundle: true, write: false,
  platform: 'node', format: 'esm',
});
const { Battle, stickRadius, joystick, dragThreshold } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

// One thumb on a floating joystick. Re-evaluate the closest visible guide at
// 10 Hz. A 48 px throw at 360 px/s allows a complete reversal in ~270 ms.
// No aiming phase: all powers and pickups are automatic.
function run(level, hero, seed, profile = 'greedy') {
  const game = new Battle(level, hero, seed);
  game.start();
  let dx = 0, dy = 0, x = 0, y = 0;
  let maxStuck = 0, maxAssist = 0, dragging = false, cardTicks = 0, next = 0;
  let pressed = false, activeTicks = 0;
  let randomSeed = (seed + level) >>> 0;
  const random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const chapters = new Set();
  for (let tick = 0; tick < 60 * 360 && game.scene !== 'LEVEL_CLEAR'; tick++) {
    if (game.scene === 'UPGRADE') {
      x = y = 0; // A card tap releases the joystick, just like pointerup.
      pressed = dragging = false;
      game.releaseTarget();
      if (profile === 'greedy' || profile === 'hold') game.choose(game.choices[0]);
      else {
        cardTicks++;
        game.step(1 / 60, 0, 0); // No click, even on the first card.
        continue;
      }
    }
    assert.equal(game.scene, 'PLAYING');
    chapters.add(game.chapter);
    if (!pressed && profile !== 'idle') {
      game.tap(game.player);
      pressed = true;
    }
    if (profile === 'greedy' && (tick % 6 === 0 || !dragging)) {
      const p = game.player, t = game.target;
      const d = Math.hypot(t.x - p.x, t.y - p.y) || 1;
      dx = stickRadius * (t.x - p.x) / d;
      dy = stickRadius * (t.y - p.y) / d;
    } else if (profile === 'erratic' && tick >= next) {
      const angle = random() * Math.PI * 2;
      const radius = random() < .32 ? 0 : stickRadius * (.25 + random());
      dx = Math.cos(angle) * radius; dy = Math.sin(angle) * radius;
      next = tick + 12 + Math.floor(random() * 83);
    } else if (profile === 'wrong') {
      dx = -stickRadius;
    } else if (profile === 'slow' && tick % 6 === 0) {
      const angle = Math.atan2(game.target.y - game.player.y, game.target.x - game.player.x);
      dx = Math.cos(angle) * stickRadius * .47;
      dy = Math.sin(angle) * stickRadius * .47;
    } else if (profile === 'right') {
      dx = stickRadius;
    }
    const delta = Math.hypot(dx - x, dy - y) || 1;
    const k = Math.min(1, 360 / 60 / delta);
    x += (dx - x) * k; y += (dy - y) * k;
    if (!dragging && Math.hypot(x, y) > dragThreshold) {
      game.releaseTarget();
      dragging = true;
    }
    const stick = joystick(x, y);
    if (pressed && !dragging) {
      // On pointerdown, the hero already follows the trail before crossing the drag threshold.
      game.step(1 / 60, game.target.x - game.player.x, game.target.y - game.player.y);
    } else game.step(1 / 60, stick.x, stick.y);
    activeTicks++;
    maxStuck = Math.max(maxStuck, game.stuck);
    maxAssist = Math.max(maxAssist, game.assistance);
  }
  assert.equal(game.scene, 'LEVEL_CLEAR', profile + ' · fase ' + level + ' sin terminar en 360 s');
  assert.equal(chapters.size, 6);
  assert(Math.abs(activeTicks / 60 - game.time) < .00001);
  assert(game.rescues >= 9);
  if (profile === 'greedy' || profile === 'hold') {
    assert(maxStuck < 3 && !maxAssist && !game.autoChoices, profile + ' necesitó ayuda en fase ' + level);
  } else {
    assert.equal(game.autoChoices, game.xpLevel - 1);
    assert.equal(maxAssist, 1);
  }
  if (level % 3 === 0) {
    assert.equal(game.boss.hugs, 3);
    assert(game.boss.turn > 0);
  }
  return { time: game.time, wall: game.time + cardTicks / 60, name: game.stage.name, friends: game.friends };
}
const hero = Number(process.argv[2] ?? 0), seed = Number(process.argv[3] ?? 12345);
let total = 0, held = 0, valid = true;
console.log('Fase · juego activo con joystick y dedo quieto · rescate con cartas incluidas (errático, inactivo, izquierda, lento, derecha)');
for (let level = 1; level <= 15; level++) {
  const { time, name, friends } = run(level, hero, seed);
  const hold = run(level, hero, seed, 'hold').time;
  const rescue = ['erratic', 'idle', 'wrong', 'slow', 'right'].map(profile => run(level, hero, seed, profile).wall);
  const ok = time >= 150 && hold >= 150 && [time, hold, ...rescue].every(t => t <= 360);
  console.log(String(level).padStart(2), name.padEnd(27), time.toFixed(2) + ' s', hold.toFixed(2) + ' s',
    '|', rescue.map(t => t.toFixed(2) + ' s').join(' '), '|', friends + ' amigos', ok ? '✓' : '✗');
  total += time; held += hold;
  valid &&= ok;
}
console.log('Total', total.toFixed(2) + ' s', Math.floor(total / 60) + ' min ' + (total % 60).toFixed(2) + ' s');
console.log('Manteniendo el dedo', held.toFixed(2) + ' s');
if (!valid || total < 2400 || held < 2400) process.exitCode = 1;
