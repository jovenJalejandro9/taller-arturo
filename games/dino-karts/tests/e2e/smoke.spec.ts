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
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-karts-M1', 'screenshots');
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
      await advanceGameTime(page, 400);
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
  await advanceGameTime(page, 5200);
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
    .toMatchObject({ stars: 3, best: [3, 0, 0], trophies: [true, false, false] });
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
    await advanceGameTime(page, 20000);
    expect(await state(page)).toMatchObject({ track: id, scene: 'PLAYING', lap: 2 });
    await advanceGameTime(page, 20000);
    expect(await state(page)).toMatchObject({ scene: 'PLAYING', lap: 3 });
    await advanceGameTime(page, 20000);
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
