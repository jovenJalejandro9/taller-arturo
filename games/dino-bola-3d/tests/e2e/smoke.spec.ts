import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import {
  advanceGameTime, attachErrorGuards, captureScreenshot, getGameState,
  triggerGameAction, waitForGameReady,
} from '@arturo/qa-harness';
import type { Game } from '../../src/game';

const URL = 'http://127.0.0.1:4271/?testMode=true&seed=12345';
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-bola-3d-M1', 'screenshots');
let server: ViteDevServer;
test.beforeAll(async () => {
  server = await createServer({
    root: join(process.cwd(), 'games', 'dino-bola-3d'),
    server: { host: '127.0.0.1', port: 4271, strictPort: true },
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });

async function state(page: Page) {
  return await getGameState(page) as ReturnType<Game['state']>;
}
async function start(page: Page) {
  const guard = attachErrorGuards(page);
  page.on('console', msg => {
    if (/WebGL.*(INVALID|error|CONTEXT_LOST)/i.test(msg.text())) guard.errors.push(msg.text());
  });
  await page.goto(URL);
  await waitForGameReady(page);
  return guard;
}
const shot = (page: Page, name: string) => captureScreenshot(page, join(SHOT_DIR, 'm1-' + name + '.png'));
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('Valle · movimiento, absorción, crecimiento, premio y persistencia', async ({ page }) => {
  const voices = new Set<string>();
  page.on('response', res => {
    if (res.url().endsWith('.mp3') && res.ok()) voices.add(res.url());
  });
  const guard = await start(page);
  expect((await state(page)).scene).toBe('MENU');
  await expect(page.getByRole('navigation').getByRole('button')).toHaveCount(4);
  await expect(page.getByRole('link')).toHaveAttribute('href', '../../index.html');
  await shot(page, 'menu');
  await button(page, 'Valle de Huevos').click();
  expect(await state(page)).toMatchObject({ scene: 'PLAYING', level: 1, size: 1, targetSize: 3.2, absorbedCount: 0 });
  await page.keyboard.down('ArrowRight');
  await advanceGameTime(page, 300);
  await page.keyboard.up('ArrowRight');
  const moved = await state(page);
  expect(moved.player.x).toBeGreaterThan(0.9);
  expect(moved.absorbedCount).toBeGreaterThan(0);
  expect(moved.size).toBeGreaterThan(1);
  await triggerGameAction(page, 'moveRight');
  await advanceGameTime(page, 400);
  await triggerGameAction(page, 'turbo');
  await advanceGameTime(page, 438);
  await triggerGameAction(page, 'stopMove');
  await shot(page, 'gameplay');
  await advanceGameTime(page, 700);
  const earned = new Set([moved.stars]);
  // Exercise collision and growth on real map objects, without forcing a win.
  for (let i = 0; i < 32; i++) {
    await triggerGameAction(page, 'absorbNearby');
    await advanceGameTime(page, 550);
    const current = await state(page);
    earned.add(current.stars);
    if (current.scene === 'LEVEL_CLEAR') break;
  }
  expect(earned).toEqual(new Set([0, 1, 2, 3]));
  expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', size: 3.2, stars: 3 });
  await shot(page, 'growth-win');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('arturo_dino_bola_v1')!));
  expect(saved[1]).toEqual({ stars: 3, bestSize: 3.2 });
  await button(page, 'Seguir en Modo Libre').click();
  await triggerGameAction(page, 'absorbNearby');
  await advanceGameTime(page, 1700);
  expect((await state(page)).size).toBeGreaterThan(3.2);
  expect((await state(page)).freeMode).toBe(true);
  await page.reload();
  await waitForGameReady(page);
  await expect(page.locator('#level0 .lit')).toHaveCount(3);
  expect(voices.size).toBe(5);
  guard.assertNoErrors();
});

test('Rebote, turbo, niveles y modo libre', async ({ page }) => {
  const guard = await start(page);
  await button(page, 'Sonido').click();
  expect((await state(page)).muted).toBe(true);
  await triggerGameAction(page, 'start');
  await page.evaluate(() => window.__GAME_DEBUG__!.teleport!(-2.85, 0, -1.7));
  await advanceGameTime(page, 17);
  const hit = await state(page);
  expect(hit.bounce).toBeGreaterThan(0);
  expect(hit.player.x).not.toEqual(-2.85);
  expect(hit.size).toBe(1);
  await triggerGameAction(page, 'completeLevel');
  await button(page, 'Siguiente nivel').click();
  expect(await state(page)).toMatchObject({ level: 2, targetSize: 4.2 });
  await page.keyboard.down('KeyD');
  await page.keyboard.press('Space');
  await advanceGameTime(page, 420);
  await page.keyboard.up('KeyD');
  expect((await state(page)).player.x).toBeGreaterThan(2.5);
  await shot(page, 'selva');
  await advanceGameTime(page, 1500);
  expect((await state(page)).turbo).toBe(0);
  await page.evaluate(() => window.__GAME_DEBUG__!.loadLevel!(3));
  await page.evaluate(() => window.__GAME_DEBUG__!.teleport!(4.8, 0, 0));
  await advanceGameTime(page, 50);
  expect(await state(page)).toMatchObject({ level: 3, targetSize: 5.2, turbo: 1.5 });
  await shot(page, 'volcan');
  await button(page, 'Menú').click();
  await button(page, 'Modo Libre').click();
  expect(await state(page)).toMatchObject({ freeMode: true, scene: 'PLAYING' });
  guard.assertNoErrors();
});

test.describe('Táctil', () => {
  test.use({ hasTouch: true, viewport: { width: 768, height: 1024 } });
  test('Joystick flotante de un dedo, turbo y rotación', async ({ page }) => {
    const guard = await start(page);
    await shot(page, 'tablet-menu');
    await button(page, 'Valle de Huevos').tap();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 135, y: 705 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 212, y: 704 }] });
    await expect(page.locator('#stick')).toBeVisible();
    await advanceGameTime(page, 520);
    expect((await state(page)).player.x).toBeGreaterThan(1.7);
    await shot(page, 'tablet-gameplay');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('#stick')).toBeHidden();
    await button(page, 'Turbo').tap();
    await advanceGameTime(page, 100);
    expect((await state(page)).turbo).toBeGreaterThan(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await advanceGameTime(page, 100);
    await shot(page, 'mobile-gameplay');
    await button(page, 'Menú').tap();
    await shot(page, 'mobile-menu');
    await button(page, 'Volcán de Gigantes').tap();
    await triggerGameAction(page, 'completeLevel');
    await shot(page, 'mobile-win');
    await button(page, 'Seguir en Modo Libre').tap();
    expect(await state(page)).toMatchObject({ level: 3, freeMode: true, size: 5.2 });
    guard.assertNoErrors();
  });
});

test('Los tres mundos se pueden ganar solo rodando con teclado', async ({ page }) => {
  const guard = await start(page);
  await button(page, 'Valle de Huevos').click();
  for (let level = 1; level <= 3; level++) {
    for (const [key, ms] of [
      ['d', 1700], ['w', 950], ['a', 2350], ['s', 1500], ['d', 1800],
      ['s', 1200], ['a', 2600], ['w', 2700], ['d', 1800], ['s', 1700],
      ['a', 1850], ['w', 1800], ['d', 2300], ['s', 2600], ['a', 2000],
    ] as const) {
      await page.keyboard.down(key);
      await advanceGameTime(page, ms);
      await page.keyboard.up(key);
      const current = await state(page);
      if (current.scene === 'LEVEL_CLEAR') break;
    }
    expect(await state(page)).toMatchObject({ level, scene: 'LEVEL_CLEAR', stars: 3 });
    if (level < 3) await button(page, 'Siguiente nivel').click();
  }
  await button(page, 'Volver a jugar').click();
  expect(await state(page)).toMatchObject({ level: 1, scene: 'PLAYING', size: 1 });
  guard.assertNoErrors();
});
