import { expect, test } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';
import {
  advanceGameTime,
  attachErrorGuards,
  captureScreenshot,
  getGameState,
  triggerGameAction,
  waitForGameReady,
} from '@arturo/qa-harness';

import type { Game } from '../../src/game';

type State = ReturnType<Game['snapshot']>;
const PORT = 4272;
const URL = `http://127.0.0.1:${PORT}/?testMode=true&seed=12345`;
const SHOT_DIR =
  process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-rebotes-smoke', 'screenshots');

let server: ChildProcess | null = null;

async function waitForServer(url: string, timeoutMs = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Vite server did not respond at ${url}`);
}

test.beforeAll(async () => {
  server = spawn(
    process.execPath,
    [
      join(process.cwd(), 'node_modules/vite/bin/vite.js'),
      '--host',
      '127.0.0.1',
      '--port',
      String(PORT),
      '--strictPort',
    ],
    {
      cwd: join(process.cwd(), 'games', 'dino-rebotes'),
      stdio: 'inherit',
    },
  );
  await waitForServer(`http://127.0.0.1:${PORT}/`);
});

test.afterAll(() => {
  server?.kill('SIGTERM');
});

test('menú, rebote, victoria y progreso', async ({ page }) => {
  const media = new Set<string>();
  page.on('response', (response) => {
    if (response.ok() && /\.(mp3|jpg)$/.test(response.url())) media.add(response.url());
  });
  const guard = attachErrorGuards(page);
  await page.goto(URL);
  await waitForGameReady(page);
  await expect.poll(() => media.size).toBe(8);
  expect((await getGameState(page)).scene).toBe('MENU');
  await expect(page.locator('#arcade')).toHaveAttribute('href', '../../index.html');
  await captureScreenshot(page, join(SHOT_DIR, 'm1-menu.png'));
  await page.getByTestId('game-menu-action').click();
  expect(await getGameState(page)).toMatchObject({ scene: 'PLAYING', goldenRemaining: 10, ballsLeft: 12 });
  await page.locator('#fire').click();
  await advanceGameTime(page, 400);
  const state = (await getGameState(page)) as State;
  await captureScreenshot(page, join(SHOT_DIR, 'm1-gameplay.png'));
  expect(state).toMatchObject({ activeBalls: 1, ballsLeft: 11, goldenRemaining: 9 });
  expect(state.score).toBeGreaterThan(0);
  expect(state).toMatchObject({ balls: [{ r: 32 }] });
  expect(state.balls[0].vy).toBeLessThan(0);
  await triggerGameAction(page, 'clearLevel');
  await advanceGameTime(page, 1000);
  await expect(page.locator('#next')).toBeVisible();
  expect(await getGameState(page)).toMatchObject({ scene: 'LEVEL_CLEAR', stars: 3, goldenRemaining: 0 });
  await page.locator('#next').click();
  expect(await getGameState(page)).toMatchObject({ scene: 'PLAYING', level: 2, goldenRemaining: 12 });
  guard.assertNoErrors();
});

test('teclado, semilla, gemas, cubo y rescate', async ({ page }) => {
  const guard = attachErrorGuards(page);
  await page.goto(URL);
  await waitForGameReady(page);
  await triggerGameAction(page, 'start');
  await page.keyboard.press('ArrowLeft');
  await advanceGameTime(page, 50);
  expect(await getGameState(page)).not.toMatchObject({ angle: 0.18 });
  await page.keyboard.press('Space');
  expect(await getGameState(page)).toMatchObject({ activeBalls: 1, ballsLeft: 11 });
  async function replay() {
    await page.evaluate(() => window.__GAME_DEBUG__!.loadLevel!(1));
    await triggerGameAction(page, 'selectPower', 'triple');
    await triggerGameAction(page, 'aim', { angle: 0 });
    await triggerGameAction(page, 'fire');
    expect(await getGameState(page)).toMatchObject({ activeBalls: 3, ballsLeft: 11 });
    await advanceGameTime(page, 1100);
    return getGameState(page);
  }
  expect(await replay()).toEqual(await replay());
  await triggerGameAction(page, 'start');
  await triggerGameAction(page, 'selectPower', 'giant');
  const result = await page.evaluate(() => {
    const debug = window.__GAME_DEBUG__!;
    for (let i = 0; i < 32; i++) {
      if (!(debug.getState() as State).ballsLeft) break;
      debug.triggerAction!('aim', 0.78);
      debug.triggerAction!('fire');
      debug.advanceTime(5100);
    }
    return debug.getState();
  });
  expect(result).toMatchObject({ ballsLeft: 0, activeBalls: 0, scene: 'PLAYING', catches: 4, boosts: 2 });
  await captureScreenshot(page, join(SHOT_DIR, 'm1-rescue.png'));
  await page.getByText('+5 Huevos de Dino').click();
  expect(await getGameState(page)).toMatchObject({ ballsLeft: 5, score: result.score });
  guard.assertNoErrors();
});

test('completa los tres niveles disparando y conserva las estrellas', async ({ page }) => {
  const guard = attachErrorGuards(page);
  await page.goto(URL);
  await waitForGameReady(page);
  await page.getByRole('button', { name: 'Imán Arcoíris' }).click();
  await page.locator('#start').click();
  for (const level of [1, 2, 3]) {
    const result = await page.evaluate(() => {
      const debug = window.__GAME_DEBUG__!;
      for (let i = 0; i < 40; i++) {
        const state = debug.getState() as State;
        const gold = state.pegs.filter((p) => p.kind === 'gold').sort((a, b) => a.y - b.y)[0];
        if (!gold) break;
        debug.triggerAction!('grantExtraBalls');
        debug.triggerAction!('aim', { x: gold.x, y: gold.y });
        debug.triggerAction!('fire');
        for (let tick = 0; tick < 150; tick++) {
          debug.advanceTime(100);
          const current = debug.getState() as State;
          if (current.scene === 'LEVEL_CLEAR' || !current.activeBalls) break;
        }
      }
      return debug.getState();
    });

    expect(result).toMatchObject({ level, scene: 'LEVEL_CLEAR', goldenRemaining: 0, stars: 3 });
    await advanceGameTime(page, 950);
    if (level === 1) await captureScreenshot(page, join(SHOT_DIR, 'm1-victory.png'));
    const record = await page.evaluate(
      (id) => JSON.parse(localStorage.getItem('arturo_dino_rebotes_v1')!)[id],
      level,
    );
    expect(record).toEqual({ stars: 3, score: result.score });
    await page.locator('#next').click();
  }
  await page.reload();
  await waitForGameReady(page);
  expect(await getGameState(page)).toMatchObject({ stars: 3 });
  await expect(page.locator('[data-level] .star')).toHaveCount(9);
  guard.assertNoErrors();
});

test.describe('pantallas táctiles', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('apunta y lanza con un dedo en tablet y móvil', async ({ page }) => {
    const guard = attachErrorGuards(page);
    await page.goto(URL);
    await waitForGameReady(page);
    await page.locator('#sound').tap();
    expect(await getGameState(page)).toMatchObject({ muted: true });
    await page.locator('[data-level="2"]').tap();
    await page.getByRole('button', { name: 'Lluvia Triple' }).tap();
    await page.locator('#start').tap();
    await captureScreenshot(page, join(SHOT_DIR, 'm1-tablet.png'));
    const session = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: 420 }],
      });
    await touch('touchStart', 580);
    const initial = (await getGameState(page)) as State;
    await touch('touchMove', 420);
    const aimed = (await getGameState(page)) as State;
    expect(aimed.angle).toBeLessThan(initial.angle);
    expect(aimed.activeBalls).toBe(0);
    await touch('touchEnd', 420);
    await session.detach();
    expect(await getGameState(page)).toMatchObject({ level: 2, goldenRemaining: 12, activeBalls: 3 });
    await page.locator('#home').tap();
    await page.setViewportSize({ width: 768, height: 1024 });
    await captureScreenshot(page, join(SHOT_DIR, 'm1-tablet-menu.png'));
    await page.setViewportSize({ width: 390, height: 844 });
    await captureScreenshot(page, join(SHOT_DIR, 'm1-mobile-menu.png'));
    await page.locator('[data-level="3"]').tap();
    await page.locator('#start').tap();
    const before = (await getGameState(page)) as State;
    expect(before).toMatchObject({ goldenRemaining: 14 });
    await advanceGameTime(page, 900);
    expect(((await getGameState(page)) as State).pegs[0].x).not.toBe(before.pegs[0].x);
    await captureScreenshot(page, join(SHOT_DIR, 'm1-mobile.png'));
    const bounds = await page
      .locator('#hud [data-power]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect()).every((r) => r.left >= 0 && r.right <= innerWidth),
      );
    expect(bounds).toBe(true);
    await page.touchscreen.tap(270, 400);
    expect(await getGameState(page)).toMatchObject({ level: 3, activeBalls: 3, ballsLeft: 11 });
    guard.assertNoErrors();
  });
});
