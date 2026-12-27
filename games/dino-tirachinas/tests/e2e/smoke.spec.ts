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

const PORT = 4273;
const URL = `http://127.0.0.1:${PORT}/?testMode=true&seed=12345`;
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-tirachinas-smoke', 'screenshots');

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
  server = spawn('npx', ['vite', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: join(process.cwd(), 'games', 'dino-tirachinas'),
    stdio: 'ignore',
  });
  await waitForServer(`http://127.0.0.1:${PORT}/`);
});

test.afterAll(() => {
  server?.kill('SIGTERM');
});

test('dino-tirachinas smoke: menu, gameplay and deterministic movement', async ({ page }) => {
  const guard = attachErrorGuards(page);
  await page.goto(URL);
  await waitForGameReady(page);

  const menuState = await getGameState(page);
  expect(menuState.scene).toBe('MENU');
  await captureScreenshot(page, join(SHOT_DIR, 'm1-menu.png'));

  await page.getByTestId('game-menu-action').click();
  await advanceGameTime(page, 100);

  const startState = await getGameState(page);
  expect(startState.scene).toBe('PLAYING');
  const startX = Number(startState.player?.x ?? 0);

  await triggerGameAction(page, 'moveRight');
  await advanceGameTime(page, 500);
  await triggerGameAction(page, 'stopMove');

  const movedState = await getGameState(page);
  expect(Number(movedState.player?.x ?? 0)).toBeGreaterThan(startX);
  await captureScreenshot(page, join(SHOT_DIR, 'm1-gameplay.png'));

  guard.assertNoErrors();
});
