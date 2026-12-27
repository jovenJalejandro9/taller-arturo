import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { realpathSync } from 'node:fs';
import { createServer, type ViteDevServer } from 'vite';
import {
  advanceGameTime, attachErrorGuards, captureScreenshot, getGameState,
  triggerGameAction, waitForGameReady,
} from '@arturo/qa-harness';

const PORT = 4274;
const URL = `http://127.0.0.1:${PORT}/?testMode=true&seed=12345`;
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-karts-M2', 'screenshots');
const key = 'arturo_dino_karts_v1';
let server: ViteDevServer;

test.beforeAll(async () => {
  const root = join(process.cwd(), 'games', 'dino-karts');
  server = await createServer({
    root, configFile: false, base: './', cacheDir: join(root, 'node_modules', '.vite'),
    server: {
      host: '127.0.0.1', port: PORT, strictPort: true,
      fs: {
        allow: [process.cwd(), realpathSync('node_modules/@arturo/game-core'),
        realpathSync('node_modules/@arturo/ui-kit')]
      }
    },
  });
  await server.listen();
});

test.afterAll(async () => { await server?.close(); });

async function open(page: Page) {
  const guard = attachErrorGuards(page);
  page.on('requestfailed', r => guard.errors.push('Network: ' + r.url()));
  page.on('console', m => {
    if (m.type() === 'warning' && /webgl.*(error|lost)/i.test(m.text())) guard.errors.push(m.text());
  });
  await page.goto(URL);
  await waitForGameReady(page);
  return guard;
}

const state = async (page: Page) => await getGameState(page) as Awaited<ReturnType<typeof getGameState>> & {
  x: number; y: number; heading: number; velocity: { x: number; y: number }; distance: number; driver: number; lap: number;
  speed: number; boostTimer: number; zHeight: number; collisions: number; zoom: number;
  surface: string; slipAngle: number; marks: number; draft: number; vz: number; compression: number;
  coins: number; topSpeed: number; ghost: { x: number; y: number }; record: number;
  cupStanding: { driver: number; points: number }[];
};
const shot = (page: Page, name: string) => captureScreenshot(page, join(SHOT_DIR, 'm1-' + name + '.png'));
const level = (page: Page, id: number) => page.evaluate(n => window.__GAME_DEBUG__!.loadLevel!(n), id);

test('selección, circuitos de mesa, autoaceleración y salto de rampa', async ({ page }) => {
  const guard = await open(page);
  expect(await state(page)).toMatchObject({ scene: 'MENU', stars: 0 });
  await expect(page.locator('.driver img')).toHaveCount(4);
  await page.locator('.driver img').evaluateAll(imgs => Promise.all(imgs.map(img => (img as HTMLImageElement).decode())));
  await expect(page.getByRole('link', { name: 'Arcade' })).toHaveAttribute('href', '../../index.html');
  await shot(page, 'menu');
  await page.getByRole('button', { name: 'Sonido' }).click();
  expect(await state(page)).toMatchObject({ muted: true });
  await page.getByRole('button', { name: 'Sonido' }).click();
  expect(await state(page)).toMatchObject({ muted: false });
  for (const driver of [1, 2, 3, 0]) {
    await page.getByTestId('driver-' + driver).click();
    expect((await state(page)).driver).toBe(driver);
  }
  for (const [id, name] of ['track1-selva', 'track2-playa', 'track3-volcan'].entries()) {
    await page.getByTestId('driver-' + id).click();
    await page.getByTestId('track-' + id).click();
    await page.getByTestId('game-menu-action').click();
    const start = await state(page);
    expect(start).toMatchObject({ scene: 'PLAYING', driver: id, track: id, lap: 1, totalLaps: 3, bgmSource: 'fallback' });
    await advanceGameTime(page, 800);
    const moving = await state(page);
    expect(moving.speed).toBeGreaterThan(240);
    expect(moving.x).toBeGreaterThan(start.x + 120);
    await shot(page, name);
    if (id === 0) {
      await advanceGameTime(page, 2250);
      expect((await state(page)).zHeight).toBeGreaterThan(.8);
      await shot(page, 'salto');
      await advanceGameTime(page, 300);
      expect((await state(page)).boostTimer).toBeGreaterThan(1.3);
    }
    await page.getByRole('button', { name: 'Pausa' }).click();
    const paused = await state(page);
    await advanceGameTime(page, 1000);
    expect(await state(page)).toEqual(paused);
    await page.getByRole('button', { name: 'Volver al menú' }).click();
  }
  guard.assertNoErrors();
});

test('salto, deslizamiento, tres niveles de chispa, catapulta y muros blandos', async ({ page }) => {
  const guard = await open(page);
  await triggerGameAction(page, 'start');
  await advanceGameTime(page, 450);
  await triggerGameAction(page, 'steerRight');
  await triggerGameAction(page, 'driftStart');
  await advanceGameTime(page, 160);
  const hop = await state(page);
  expect(hop.zHeight).toBeGreaterThan(.9);
  expect(hop).toMatchObject({ drifting: true, driftCharge: 0 });
  await advanceGameTime(page, 320);
  const slide = await state(page);
  expect(slide).toMatchObject({ driftCharge: 1, zHeight: 0 });
  expect(Math.abs(slide.heading - Math.atan2(slide.velocity.y, slide.velocity.x))).toBeGreaterThan(.1);
  await triggerGameAction(page, 'straight');
  await advanceGameTime(page, 500);
  expect(await state(page)).toMatchObject({ driftCharge: 2 });
  await advanceGameTime(page, 620);
  const charged = await state(page);
  expect(charged).toMatchObject({ driftCharge: 3, boostTimer: 0 });
  await triggerGameAction(page, 'driftRelease');
  await advanceGameTime(page, 250);
  const boosted = await state(page);
  expect(boosted).toMatchObject({ drifting: false, driftCharge: 0 });
  expect(boosted.boostTimer).toBeGreaterThan(1);
  expect(boosted.speed).toBeGreaterThan(charged.speed * 1.3);
  expect(boosted.zoom).toBeLessThan(charged.zoom);
  await advanceGameTime(page, 200);
  await shot(page, 'drift-turbo');
  await triggerGameAction(page, 'steerLeft');
  await advanceGameTime(page, 4200);
  const recovered = await state(page);
  expect(recovered.collisions).toBeGreaterThan(0);
  expect(recovered.speed).toBeGreaterThan(200);
  expect(recovered.distance).toBeGreaterThan(boosted.distance + 900);
  guard.assertNoErrors();
});

test('sorpresas por toque y tiempo, teclado, puente de depuración y repetición con semilla', async ({ page }) => {
  const guard = await open(page);
  await level(page, 0);
  await advanceGameTime(page, 2000);
  const first = await state(page);
  expect(first).toMatchObject({ item: 'confetti' });
  await page.getByRole('button', { name: 'Usar sorpresa' }).click();
  expect(await state(page)).toMatchObject({ lastPower: 'confetti', item: null });
  await level(page, 0);
  await advanceGameTime(page, 2000);
  expect(await state(page)).toEqual(first);
  await advanceGameTime(page, 2300);
  expect(await state(page)).toMatchObject({ lastPower: 'confetti', item: null });
  await advanceGameTime(page, 1800);
  expect(await state(page)).toMatchObject({ item: 'star' });
  await triggerGameAction(page, 'useItem');
  expect(await state(page)).toMatchObject({ lastPower: 'star', item: null });
  await advanceGameTime(page, 6100);
  expect(await state(page)).toMatchObject({ item: 'shield' });
  await page.keyboard.press('w');
  await advanceGameTime(page, 50);
  expect(await state(page)).toMatchObject({ lastPower: 'shield' });
  await level(page, 2);
  await page.keyboard.down('a');
  await page.keyboard.down('Space');
  await advanceGameTime(page, 900);
  expect(await state(page)).toMatchObject({ track: 2, driftCharge: 2 });
  await page.keyboard.up('a');
  await page.keyboard.up('Space');
  await advanceGameTime(page, 100);
  expect((await state(page)).boostTimer).toBeGreaterThan(.9);
  await triggerGameAction(page, 'finishRace');
  expect(await state(page)).toMatchObject({ scene: 'PODIUM' });
  guard.assertNoErrors();
});

test('tres vueltas naturales, victoria, podio y trofeo persistente', async ({ page }) => {
  const guard = await open(page);
  await page.getByTestId('game-menu-action').click();
  const laps = new Set<number>();
  for (let i = 0; i < 32; i++) {
    await triggerGameAction(page, 'driftStart');
    await advanceGameTime(page, 1000);
    await triggerGameAction(page, 'driftRelease');
    await advanceGameTime(page, 1000);
    const s = await state(page);
    laps.add(Number(s.lap));
    if (s.scene === 'PODIUM') break;
  }
  expect([...laps]).toEqual([1, 2, 3]);
  expect(await state(page)).toMatchObject({ scene: 'PODIUM', position: 1, stars: 3 });
  await page.locator('.place img').evaluateAll(imgs => Promise.all(imgs.map(img => (img as HTMLImageElement).decode())));
  await page.getByTestId('game-podium').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  await shot(page, 'podium');
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!), key))
    .toMatchObject({ stars: 3, best: [3, 0, 0, 0, 0, 0], trophies: [true, false, false, false, false, false] });
  await page.getByRole('button', { name: 'Otra carrera' }).click();
  expect(await state(page)).toMatchObject({ scene: 'PLAYING', lap: 1, stars: 3, distance: 0 });
  await triggerGameAction(page, 'finishRace');
  expect(await state(page)).toMatchObject({ position: 4, stars: 3 });
  await page.reload();
  await waitForGameReady(page);
  expect(await state(page)).toMatchObject({ scene: 'MENU', stars: 3 });
  guard.assertNoErrors();
});

test('playa y volcán completan tres vueltas sin intervención', async ({ page }) => {
  const guard = await open(page);
  for (const id of [1, 2]) {
    await level(page, id);
    await advanceGameTime(page, 22000);
    expect(await state(page)).toMatchObject({ track: id, scene: 'PLAYING', lap: 2 });
    await advanceGameTime(page, 22000);
    expect(await state(page)).toMatchObject({ scene: 'PLAYING', lap: 3 });
    await advanceGameTime(page, 22000);
    expect(await state(page)).toMatchObject({ scene: 'PODIUM', lap: 3 });
  }
  guard.assertNoErrors();
});

test.describe('tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('menú vertical, giro con dos dedos y curva de playa', async ({ page }) => {
    const guard = await open(page);
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.getByTestId('game-menu-action')).toBeInViewport({ ratio: .9999 });
    await shot(page, 'tablet-vertical');
    await page.getByTestId('track-1').tap();
    await page.getByTestId('game-menu-action').tap();
    await advanceGameTime(page, 4300);
    const session = await page.context().newCDPSession(page);
    const fingers = await Promise.all(['ArrowRight', 'Space'].map(async (code, id) => {
      const b = (await page.getByTestId('touch-' + code).boundingBox())!;
      return { id, x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }));
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers });
    await advanceGameTime(page, 1100);
    expect(await state(page)).toMatchObject({ driftCharge: 2 });
    await shot(page, 'curva');
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await advanceGameTime(page, 200);
    expect((await state(page)).boostTimer).toBeGreaterThan(.8);
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(page.getByTestId('touch-Space')).toBeInViewport({ ratio: .9999 });
    guard.assertNoErrors();
  });
  test('selección y conducción táctil', async ({ page }) => {
    const guard = await open(page);
    await page.getByTestId('driver-3').tap();
    await page.getByTestId('track-1').tap();
    await page.getByTestId('game-menu-action').tap();
    await advanceGameTime(page, 600);
    const bolt = page.getByTestId('touch-Space');
    const box = await bolt.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(80);
    await page.mouse.move(box!.x + 40, box!.y + 40);
    await page.mouse.down();
    await advanceGameTime(page, 900);
    expect(await state(page)).toMatchObject({ driver: 3, track: 1, drifting: true, driftCharge: 2 });
    await shot(page, 'tablet');
    await page.mouse.up();
    await advanceGameTime(page, 100);
    expect((await state(page)).boostTimer).toBeGreaterThan(0);
    await page.mouse.move(350, 400);
    await page.mouse.down();
    await page.mouse.move(250, 400);
    await advanceGameTime(page, 300);
    await page.mouse.up();
    expect((await state(page)).heading).toBeLessThan(0);
    guard.assertNoErrors();
  });
});

const evidence = (page: Page, name: string) => captureScreenshot(page, join(SHOT_DIR, 'm2-' + name + '.png'));
const menu = (page: Page) => triggerGameAction(page, 'menu');

test('M2 · álbum anterior, cilindradas, conducción libre, contravolante y uso manual', async ({ page }) => {
  const guard = await open(page);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ best: [3, 1, 2] })), key);
  await page.reload();
  await waitForGameReady(page);
  await page.getByTestId('difficulty-aventurero').click();
  await page.getByTestId('track-3').click();
  await evidence(page, 'menu-modes');
  await page.reload();
  await waitForGameReady(page);
  expect(await state(page)).toMatchObject({ stars: 6, difficulty: 'aventurero' });
  await level(page, 0);
  const start = await state(page);
  await advanceGameTime(page, 1200);
  const coasting = await state(page);
  expect(coasting.heading).toBeCloseTo(start.heading, 6);
  expect(coasting.speed).toBeGreaterThan(390);
  await page.keyboard.down('Space');
  await page.keyboard.down('d');
  await advanceGameTime(page, 480);
  const slide = await state(page);
  expect(slide.slipAngle).toBeLessThan(-.5);
  await page.keyboard.up('d');
  await page.keyboard.down('a');
  await advanceGameTime(page, 300);
  const counter = await state(page);
  expect(counter.heading).toBeLessThan(slide.heading);
  expect(Math.abs(counter.slipAngle)).toBeLessThan(Math.abs(slide.slipAngle));
  expect(counter.marks).toBeGreaterThan(10);
  await evidence(page, 'free-drift-skidmarks');
  await page.keyboard.up('a');
  await page.keyboard.up('Space');
  await advanceGameTime(page, 2700);
  expect((await state(page)).marks).toBeGreaterThanOrEqual(counter.marks);
  for (const cc of ['aventurero', 'maestro']) {
    await menu(page);
    await triggerGameAction(page, 'setDifficulty', cc);
    await level(page, 0);
    await advanceGameTime(page, 1700);
    const fast = await state(page);
    expect(fast.speed).toBeGreaterThan(cc === 'maestro' ? 530 : 450);
    expect(fast.coins).toBeGreaterThan(0);
    await advanceGameTime(page, 3000);
    expect(await state(page)).toMatchObject({ difficulty: cc, surface: 'grass', item: 'confetti', lastPower: null });
    await page.getByRole('button', { name: 'Usar sorpresa' }).click();
    expect(await state(page)).toMatchObject({ item: null, lastPower: 'confetti' });
  }
  guard.assertNoErrors();
});

test('M2 · hielo, salto balístico, suspensión, charco y trazado espejo', async ({ page }) => {
  const guard = await open(page);
  await level(page, 3);
  await advanceGameTime(page, 2700);
  const ice = await state(page);
  expect(ice.surface).toBe('ice');
  expect(Math.abs(ice.slipAngle)).toBeGreaterThan(.12);
  await evidence(page, 'ice-cave-track');
  await menu(page);
  await triggerGameAction(page, 'setMode', 'timeTrial');
  await level(page, 0);
  await advanceGameTime(page, 2850);
  const rise = await state(page);
  expect(rise.vz).toBeGreaterThan(0);
  await advanceGameTime(page, 300);
  expect((await state(page)).vz).toBeCloseTo(rise.vz - 540);
  await advanceGameTime(page, 240);
  expect((await state(page)).compression).toBeGreaterThan(.12);
  await advanceGameTime(page, 1000);
  expect((await state(page)).surface).toBe('water');
  await level(page, 4);
  await advanceGameTime(page, 12400);
  const below = await state(page);
  expect(below).toMatchObject({ onBridge: false, lap: 1 });
  expect(below.distance).toBeGreaterThan(4400);
  expect(below.distance).toBeLessThan(5040);
  await evidence(page, 'underpass');
  await menu(page);
  await triggerGameAction(page, 'setMode', 'quick');
  await level(page, 5);
  await advanceGameTime(page, 1200);
  const normal = await state(page);
  await menu(page);
  await page.getByTestId('mode-mirror').click();
  await level(page, 5);
  await advanceGameTime(page, 1200);
  const mirror = await state(page);
  expect(mirror.x).toBeCloseTo(-normal.x, 3);
  expect(mirror.y).toBeCloseTo(normal.y, 3);
  await advanceGameTime(page, 3000);
  await evidence(page, 'night-shortcut');
  await advanceGameTime(page, 90000);
  expect(await state(page)).toMatchObject({ mode: 'mirror', lap: 3, scene: 'PODIUM' });
  guard.assertNoErrors();
});

test('M2 · copa completa por puntos, monedas, compra y persistencia', async ({ page }) => {
  const guard = await open(page);
  await page.getByTestId('mode-cup').click();
  await page.getByTestId('track-3').click();
  await page.getByTestId('game-menu-action').click();
  for (let round = 1; round <= 3; round++) {
    expect(await state(page)).toMatchObject({ scene: 'PLAYING', mode: 'cup', round, track: 2 + round });
    if (round === 2) {
      await advanceGameTime(page, 2400);
      expect(await state(page)).toMatchObject({ onBridge: true });
      await evidence(page, 'grand-prix-hud');
    }
    await advanceGameTime(page, 90000);
    const result = await state(page);
    expect(result).toMatchObject({ scene: 'PODIUM', coins: 10, bank: 10 * round, lap: 3 });
    expect(result.topSpeed).toBeGreaterThan(380);
    const scores = result.cupStanding.map(row => row.points);
    expect(scores.reduce((sum, n) => sum + n, 0)).toEqual(22 * round);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    if (round < 3) await page.getByRole('button', { name: 'Siguiente' }).click();
  }
  await page.getByTestId('game-podium').evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  await evidence(page, 'podium-cup');
  await page.getByRole('button', { name: 'Elegir' }).click();
  await page.getByRole('button', { name: 'Garaje' }).click();
  await expect(page.getByTestId('chassis-3')).toBeDisabled();
  await page.getByTestId('chassis-1').click();
  await page.locator('.model img').evaluateAll(imgs => Promise.all(imgs.map(img => (img as HTMLImageElement).decode())));
  await evidence(page, 'garage');
  await page.getByRole('button', { name: 'Listo' }).click();
  await triggerGameAction(page, 'selectChassis', 3);
  await page.reload();
  await waitForGameReady(page);
  expect(await state(page)).toMatchObject({ bank: 20, chassis: 1, unlockedChassis: [0, 1], cups: { 'peque-3': expect.any(Number) } });
  guard.assertNoErrors();
});

test('M2 · contrarreloj natural, fantasma interpolado tras recargar y récord por cilindrada', async ({ page }) => {
  const guard = await open(page);
  await page.getByTestId('mode-timeTrial').click();
  await level(page, 1);
  expect(await state(page)).toMatchObject({ ghostActive: false, rivals: [] });
  await advanceGameTime(page, 3600);
  const recorded = await state(page);
  await advanceGameTime(page, 90000);
  expect(await state(page)).toMatchObject({ scene: 'PODIUM', lap: 3, stars: 0 });
  const best = (await state(page)).record;
  expect(best).toBeGreaterThan(2000);
  await page.reload();
  await waitForGameReady(page);
  await triggerGameAction(page, 'setMode', 'timeTrial');
  await level(page, 1);
  await advanceGameTime(page, 2640);
  await triggerGameAction(page, 'steerLeft');
  await advanceGameTime(page, 960);
  const repeat = await state(page);
  expect(repeat).toMatchObject({ ghostActive: true, item: null, record: best });
  expect(Math.abs(repeat.ghost.x - recorded.x)).toBeLessThan(1);
  expect(Math.abs(repeat.ghost.y - recorded.y)).toBeLessThan(1);
  expect(Math.hypot(repeat.x - repeat.ghost.x, repeat.y - repeat.ghost.y)).toBeGreaterThan(90);
  await evidence(page, 'time-trial-ghost');
  await menu(page);
  await triggerGameAction(page, 'setDifficulty', 'maestro');
  await level(page, 1);
  expect(await state(page)).toMatchObject({ ghostActive: false, rivals: [] });
  guard.assertNoErrors();
});

test.describe('M2 · tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('dirección libre y sorpresa táctil', async ({ page }) => {
    const guard = await open(page);
    await page.getByTestId('difficulty-maestro').tap();
    await page.getByTestId('track-4').tap();
    await page.getByTestId('game-menu-action').tap();
    await advanceGameTime(page, 1450);
    await expect(page.getByRole('button', { name: 'Usar sorpresa' })).toBeInViewport({ ratio: 1 });
    const cash = (await page.locator('.cash').boundingBox())!;
    const message = (await page.locator('.message').boundingBox())!;
    expect(message.x).toBeGreaterThan(cash.x + cash.width);
    await evidence(page, 'tablet');
    await page.getByRole('button', { name: 'Usar sorpresa' }).tap();
    expect(await state(page)).toMatchObject({ difficulty: 'maestro', lastPower: 'confetti', item: null });
    guard.assertNoErrors();
  });
});

// Exercise the exact Vite modules used by the game. This driver lives only in
// Playwright and sends steering input to the simulation without moving the kart.
test('M2 · tres vueltas en las 72 combinaciones de circuito, motor y modo', async ({ page }) => {
  const guard = await open(page);
  const runs = await page.evaluate(async () => {
    const source = '/src/race.ts';
    const { Race }: typeof import('../../src/race') = await import(source);
    const results = [];
    for (const difficulty of ['peque', 'aventurero', 'maestro'] as const) {
      for (const mode of ['quick', 'mirror', 'cup', 'timeTrial'] as const) {
        for (let id = 0; id < 6; id++) {
          const r = new Race(id, 0, 12345, () => {}, { difficulty, mode, chassis: 0 });
          const p = r.player;
          for (let tick = 0; tick < 6000 && !r.finished; tick++) {
            const target = r.course.at(p.distance + 220);
            const error = Math.atan2(target.y - p.y, target.x - p.x) - p.heading;
            const steer = Math.atan2(Math.sin(error), Math.cos(error)) * 3.5;
            r.step(1 / 60, {
              steer: difficulty === 'peque' ? 0 : Math.max(-1, Math.min(1, steer)),
              drift: false, use: false,
            });
          }
          results.push({ difficulty, mode, id, lap: r.lap, time: r.time, coins: r.coins,
            crossed: p.distance >= r.course.length * 3, rivals: r.karts.length - 1 });
        }
      }
    }
    return results;
  });
  expect(runs).toHaveLength(72);
  for (const run of runs) {
    expect(run).toMatchObject({ lap: 3, crossed: true, rivals: run.mode === 'timeTrial' ? 0 : 3 });
    expect(run.coins).toBeLessThanOrEqual(10);
    expect(run.time).toBeGreaterThan(20);
  }
  guard.assertNoErrors();
});

test('M2 · impulso de masas, superficies, atajo, rebufo y efectos de los seis objetos', async ({ page }) => {
  const guard = await open(page);
  const result = await page.evaluate(async () => {
    const source = '/src/race.ts';
    const { Race, collide }: typeof import('../../src/race') = await import(source);
    const race = (id = 0) => new Race(id, 0, 12345, () => {}, { difficulty: 'aventurero', mode: 'quick', chassis: 0 });
    const advance = (r: InstanceType<typeof Race>, n = 1) => {
      for (let i = 0; i < n; i++) r.step(1 / 60, { steer: 0, drift: false, use: false });
    };
    const [a, b] = race().karts;
    Object.assign(b, { x: 80, y: 0 });
    a.velocity = { x: 350, y: 55 };
    b.velocity = { x: 60, y: -77 };
    const momentum = () => a.mass * a.velocity.x + b.mass * b.velocity.x;
    const before = momentum();
    collide(a, b);

    const ground = race().course, beach = race(1).course, forest = race(5).course;
    const surfaces = [ground.surface(200, 0), ground.surface(200, 250), beach.surface(200, 250),
      forest.surface(1810, 263), forest.surface(1810, 330), forest.surface(1560, 146)];
    const wind = race();
    advance(wind, 55);
    const fire = (item: import('../../src/race').Item) => {
      const r = race();
      r.item = item;
      r.useItem();
      return r;
    };
    const egg = fire('egg');
    const obstacle = egg.eggs[0];
    Object.assign(egg.karts[1], { x: obstacle.x, y: obstacle.y, distance: -79, lane: 0 });
    advance(egg);
    const shell = fire('shell');
    const pursues = shell.shell!.target.driver;
    advance(shell, 16);
    const magnet = fire('magnet'), plain = race();
    advance(magnet, 89);
    advance(plain, 89);
    const shield = fire('shield');
    advance(shield);
    return {
      before, after: momentum(), lighterDelta: b.velocity.x - 60, heavierDelta: 350 - a.velocity.x,
      tangents: [a.velocity.y, b.velocity.y], surfaces, draft: wind.player.draft,
      boost: fire('star').player.boostTimer, protected: shield.player.shield,
      confetti: fire('confetti').karts[1].speed, behind: obstacle.x, skid: egg.karts[1].skid,
      pursues, hit: shell.karts[1].skid, attracted: magnet.coins - plain.coins,
    };
  });
  expect(result.after).toBeCloseTo(result.before, 8);
  expect(result.lighterDelta).toBeGreaterThan(result.heavierDelta);
  expect(result.tangents).toEqual([55, -77]);
  expect(result.surfaces).toEqual(['cardboard', 'grass', 'sand', 'cardboard', 'grass', 'water']);
  expect(result.draft).toBeGreaterThan(.8);
  expect(result.boost).toBeGreaterThan(2);
  expect(result.protected).toBeGreaterThan(4);
  expect(result.confetti).toBeGreaterThan(150);
  expect(result.behind).toBeLessThan(0);
  expect(result.skid).toBeGreaterThan(.5);
  expect(result.pursues).toBe(1);
  expect(result.hit).toBeGreaterThan(0);
  expect(result.attracted).toBeGreaterThan(0);
  guard.assertNoErrors();
});

test('M2 · cuatro chasis comprables, garaje vertical y selección sin segundo cobro', async ({ page }) => {
  const guard = await open(page);
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ coins: 144 })), key);
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.reload();
  await waitForGameReady(page);
  await page.getByRole('button', { name: 'Garaje' }).click();
  for (const id of [1, 2, 3, 4]) {
    const model = page.getByTestId('chassis-' + id);
    await expect(model).toBeInViewport({ ratio: .999 });
    await model.click();
    expect(await state(page)).toMatchObject({ chassis: id });
  }
  await expect(page.getByRole('button', { name: 'Listo' })).toBeInViewport({ ratio: .999 });
  await evidence(page, 'garage-vertical');
  await page.getByRole('button', { name: 'Listo' }).click();
  await triggerGameAction(page, 'selectChassis', 3);
  await page.reload();
  await waitForGameReady(page);
  expect(await state(page)).toMatchObject({ bank: 0, chassis: 3, unlockedChassis: [0, 1, 2, 3, 4] });
  await level(page, 0);
  await advanceGameTime(page, 200);
  expect((await state(page)).topSpeed).toBeGreaterThan(420);
  guard.assertNoErrors();
});
