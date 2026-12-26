#!/usr/bin/env node
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import RAPIER from '@dimforge/rapier3d-compat';
import { createRequire } from 'node:module';

// Run the game's actual TS with the same WASM module as the browser.
const result = await build({
  entryPoints: [fileURLToPath(new URL('../src/game.ts', import.meta.url))],
  bundle: true, format: 'cjs', platform: 'node', write: false,
  external: ['@dimforge/rapier3d-compat'],
});
const mod = { exports: {} };
new Function('module', 'require', result.outputFiles[0].text)(mod, createRequire(import.meta.url));
const { Game } = mod.exports;
await RAPIER.init();
const seed = Number(process.argv[2] ?? 12345);
let total = 0, pass = true;
console.log('Semilla', seed, '· joystick a 60 Hz · sin menús ni celebraciones');
for (let level = 1; level <= 20; level++) {
  const game = new Game(level, seed);
  let x = 0, z = 0, aimX = 0, aimZ = 0;
  // Continuous steering, no aiming/shooting action. Update the chosen direction
  // five times a second and drag the stick at up to 360 CSS pixels/s (48 px radius).
  for (let tick = 0; !game.done && tick <= 360 * 60; tick++) {
    if (tick % 12 === 0) {
      const t = game.next;
      if (!t) throw new Error('Objetivo ausente en ' + level);
      const d = Math.max(0.01, Math.hypot(t.x - game.x, t.z - game.z));
      aimX = (t.x - game.x) / d;
      aimZ = (t.z - game.z) / d;
    }
    const change = Math.max(1, Math.hypot(aimX - x, aimZ - z) / 0.125);
    x += (aimX - x) / change;
    z += (aimZ - z) / change;
    game.step(x, z);
  }
  const ok = game.done && game.stars === 3 && game.befriended === game.finale &&
    game.time >= 100 && game.time <= 360;
  console.log(ok ? '✓' : '✗', String(level).padStart(2), game.course[0].padEnd(24),
    game.time.toFixed(2), 's ·', Math.round(game.travelled), 'm ·', game.count, 'objetos');
  if (!ok) {
    pass = false;
    console.log({ zone: game.zone, task: game.mission, x: game.x, z: game.z, next: game.next });
  }
  total += game.time;
  game.world.free();
}
pass &&= total >= 2100;
console.log(pass ? 'VERDE' : 'FALLO', '· Total', total.toFixed(2), 's ·', Math.floor(total / 60), 'min', (total % 60).toFixed(2), 's');
if (!pass) process.exitCode = 1;
