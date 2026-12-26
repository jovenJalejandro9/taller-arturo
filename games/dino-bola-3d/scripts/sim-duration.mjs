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
const { Game, dt, stickRadius } = mod.exports;
await RAPIER.init();
const seed = Number(process.argv[2] ?? 12345);
if (!Number.isSafeInteger(seed)) throw new Error('Semilla no válida');
const maxTicks = Math.round(360 / dt);
const modes = ['turbo', 'normal', 'errático', 'a ratos', 'inactivo', 'derecha'];

function play(level, mode) {
  const g = new Game(level, seed);
  let x = 0, z = 0, aimX = 0, aimZ = 0, ticks = 0, still = 0, longestStop = 0;
  let rng = (seed + level * 197) >>> 0;
  const random = () => ((rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296);
  const radius = mode === 'turbo' ? 2 * stickRadius : stickRadius;
  const greedy = mode === 'turbo' || mode === 'normal';
  try {
    while (!g.done && ticks < maxTicks) {
      // Continuous rolling. No shots, menus, pause commands or artificial delays.
      // Move the same finger at <=360 CSS px/s. Both greedy runs refresh at 5 Hz.
      if ((greedy && ticks % 12 === 0) || (mode === 'a ratos' && ticks % 180 === 0)) {
        const t = g.next;
        if (!t) throw new Error('Objetivo ausente en ' + level);
        const d = Math.max(0.01, Math.hypot(t.x - g.x, t.z - g.z));
        aimX = radius * (t.x - g.x) / d;
        aimZ = radius * (t.z - g.z) / d;
      } else if (mode === 'a ratos' && ticks % 180 === 74) {
        aimX = aimZ = 0;
      } else if (mode === 'errático' && ticks % 54 === 0) {
        const a = random() * Math.PI * 2;
        const r = random() < 0.18 ? 0 : radius * (0.25 + 0.75 * random());
        aimX = Math.cos(a) * r;
        aimZ = Math.sin(a) * r;
      } else if (mode === 'derecha') aimX = radius;
      const change = Math.max(1, Math.hypot(aimX - x, aimZ - z) / (360 * dt));
      x += (aimX - x) / change;
      z += (aimZ - z) / change;
      const before = g.travelled;
      g.step(x / stickRadius, z / stickRadius);
      ticks++;
      const movement = g.travelled - before;
      if (!Number.isFinite(movement) || movement > 0.75) throw new Error('Salto de posición en ' + level + ' (' + mode + ')');
      still = movement < 0.0001 ? still + 1 : 0;
      longestStop = Math.max(longestStop, still);
    }
    const seconds = ticks * dt;
    const ok = g.done && g.stars === 3 && g.befriended === g.finale &&
      (!greedy || (seconds >= 100 && longestStop * dt < 1)) && seconds <= 360;
    if (!ok) console.error({ level, mode, seconds, longestStop: longestStop * dt, zone: g.zone, mission: g.mission, remaining: g.remaining });
    return { seconds, ok, name: g.course[0], distance: Math.round(g.travelled) };
  } finally { g.world.free(); }
}

console.log('Semilla', seed, '· 60 Hz · segundos de juego sin menús ni celebraciones');
console.log('Nivel'.padEnd(28), modes.map(m => m.padStart(9)).join(' '), '· metros con turbo');
let pass = true;
const totals = modes.map(() => 0);
for (let level = 1; level <= 20; level++) {
  const runs = modes.map(mode => play(level, mode));
  const ok = runs.every(r => r.ok);
  pass &&= ok;
  runs.forEach((run, i) => totals[i] += run.seconds);
  console.log(ok ? '✓' : '✗', String(level).padStart(2), runs[0].name.padEnd(23),
    runs.map(r => r.seconds.toFixed(2).padStart(9)).join(' '), '·', runs[0].distance, 'm');
}
pass &&= totals[0] >= 2100 && totals[1] >= 2100;
console.log('Totales (s)'.padEnd(28), totals.map(t => t.toFixed(2).padStart(9)).join(' '));
console.log(pass ? 'VERDE' : 'FALLO', '· Avaricioso con turbo', Math.floor(totals[0] / 60), 'min', (totals[0] % 60).toFixed(2), 's');
if (!pass) process.exitCode = 1;
