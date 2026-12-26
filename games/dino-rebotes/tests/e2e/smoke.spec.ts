import { expect, test, type Page } from '@playwright/test';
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
import { saveKey } from '../../src/progress';

type State = ReturnType<Game['snapshot']> & {
  unlocked: number;
  stickers: number;
  skin: number;
  gift: number;
  muted: boolean;
  voices: number;
};
const url = 'http://127.0.0.1:4272/?testMode=true&seed=12345';
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-rebotes-v2', 'screenshots');
let server: ChildProcess;

test.beforeAll(async () => {
  server = spawn(
    process.execPath,
    [
      join(process.cwd(), 'node_modules/vite/bin/vite.js'),
      '--host',
      '127.0.0.1',
      '--port',
      '4272',
      '--strictPort',
    ],
    { cwd: join(process.cwd(), 'games', 'dino-rebotes'), stdio: 'inherit' },
  );
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error('Vite no pudo iniciar en 4272');
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      /* Vite is starting. */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Vite 4272 no responde');
});
test.afterAll(() => {
  server?.kill('SIGTERM');
});

const read = async (page: Page) => (await getGameState(page)) as State;
const load = (page: Page, id: number) => page.evaluate((n) => window.__GAME_DEBUG__!.loadLevel!(n), id);

function guardPage(page: Page) {
  const guard = attachErrorGuards(page);
  page.on('requestfailed', (req) => guard.errors.push('asset: ' + req.url()));
  page.on('console', (m) => {
    if (m.type() !== 'warning' || !/webgl/i.test(m.text())) return;
    // Chromium's screenshot readback. Console errors always go through attachErrorGuards.
    const readback = /^\[\.WebGL-0x[\da-fA-F]+\]GL Driver Message \(OpenGL, Performance, GL_CLOSE_PATH_NV, High\): GPU stall due to ReadPixels(?: \(this message will no longer repeat\))?$/;
    if (!readback.test(m.text())) guard.errors.push(m.text());
  });
  return guard;
}

async function shot(page: Page, name: string) {
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  );
  const clipped = await page.locator('button:visible, a:visible').evaluateAll((nodes) =>
    nodes
      .filter((n) => {
        const r = n.getBoundingClientRect();
        return (
          r.left < -1 ||
          r.right > innerWidth + 1 ||
          r.top < -1 ||
          r.bottom > innerHeight + 1 ||
          (n as HTMLElement).offsetWidth < 72 ||
          (n as HTMLElement).offsetHeight < 72
        );
      })
      .map((n) => n.outerHTML.slice(0, 100)),
  );
  expect(clipped).toEqual([]);
  const crowded = await page.evaluate(() => {
    const field = document.getElementById('field')!.getBoundingClientRect();
    const errors: string[] = [];
    if (!document.getElementById('hud')!.hidden) {
      for (const n of document.querySelectorAll<HTMLElement>('#home,#hud button,#goal,#points,#level-title,#callout')) {
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.right > field.left + 1 && r.left < field.right - 1 &&
            r.bottom > field.top + 1 && r.top < field.bottom - 1) errors.push(n.id || n.outerHTML.slice(0, 40));
      }
    }
    for (const n of document.querySelectorAll<HTMLElement>('#level-title,#goal span,#world-name,#worn,#sticker-name')) {
      if (n.offsetWidth && (n.scrollWidth > n.clientWidth + 2 || n.scrollHeight > n.clientHeight + 2)) {
        errors.push(n.textContent!);
      }
    }
    return errors;
  });
  expect(crowded).toEqual([]);
  const colors = await page.locator('#game-canvas').evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const c = canvas.getContext('2d')!;
    const unique = new Set<string>();
    // Cuadricula completa: en vertical la franja central del fondo puede ser de un solo tono.
    for (let i = 1; i <= 5; i++) {
      for (let j = 1; j <= 5; j++) {
        const px = c.getImageData((canvas.width * i) / 6, (canvas.height * j) / 6, 1, 1).data;
        if (px[3] > 0) unique.add(px.toString());
      }
    }
    return unique.size;
  });
  expect(colors).toBeGreaterThan(1);
  await captureScreenshot(page, join(shots, name + '.png'));
}

// Follow actual targets. All transitions, rewards and progress must come from collisions.
async function playUntil(page: Page, mission = '') {
  return page.evaluate((stop) => {
    const debug = window.__GAME_DEBUG__!;
    for (let i = 0; i < 120; i++) {
      const state = debug.getState() as State;
      if (state.scene === 'LEVEL_CLEAR' || state.mission === stop) break;
      if (!state.activeBalls) {
        const target = state.pegs.filter((p) => p.target).sort((a, b) => a.y - b.y)[0];
        if (!target) throw new Error('Fase sin objetivo');
        debug.triggerAction!('aim', { x: target.x, y: target.y });
        debug.triggerAction!('fire');
      }
      debug.advanceTime(5600);
    }
    debug.advanceTime(650);
    return debug.getState() as State;
  }, mission);
}

for (const [width, height] of [
  [1280, 720],
  [1024, 768],
  [768, 1024],
  [390, 844],
]) {
  const size = width + 'x' + height;
  test.describe(size, () => {
    test.use({ hasTouch: true, viewport: { width, height } });
    test('mapa, dedo, pausa, rescate, pegatina, persistencia y cinco guardianes', async ({ page }) => {
      test.setTimeout(110_000);
      const guard = guardPage(page);
      const files = new Set<string>();
      page.on('response', (r) => {
        if (r.ok() && /\.(webp|mp3|jpg)$/.test(r.url())) files.add(r.url());
      });
      await page.goto(url);
      await waitForGameReady(page);
      await expect.poll(async () => (await read(page)).voices).toBe(28);
      expect(files.size).toBe(35);
      expect(await read(page)).toMatchObject({ scene: 'MENU', unlocked: 1, stickers: 0 });
      await expect(page.locator('[data-world]')).toHaveCount(5);
      await expect(page.locator('[data-level]:enabled')).toHaveCount(1);
      await expect(page.locator('#arcade')).toHaveAttribute('href', '../../index.html');
      await shot(page, size + '-mapa');
      await page.locator('#sound').tap();
      expect((await read(page)).muted).toBe(true);
      await page.locator('#sound').tap();
      await page.locator('[data-world="3"]').tap();
      await expect(page.locator('[data-level]:enabled')).toHaveCount(0);
      await page.locator('#start').tap();
      await page.locator('[data-level="1"]').tap();
      expect(await read(page)).toMatchObject({ scene: 'PLAYING', level: 1, phase: 1 });
      await advanceGameTime(page, 8100);
      await expect(page.locator('#hand')).toBeVisible();
      await shot(page, size + '-ayuda');
      const area = (await page.locator('#field').boundingBox())!;
      if (width === 390) expect(area.height).toBeGreaterThan(560);
      const overlap = await page.locator('#hud button,#home').evaluateAll(
        (buttons, f) =>
          buttons.some((b) => {
            const r = b.getBoundingClientRect();
            return r.right > f.x && r.left < f.x + f.width && r.bottom > f.y && r.top < f.y + f.height;
          }),
        area,
      );
      expect(overlap).toBe(false);
      await page.locator('[data-power="giant"]').tap();
      const session = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints:
            type === 'touchEnd' ? [] : [{ x: area.x + area.width * x, y: area.y + area.height * 0.43 }],
        });
      await touch('touchStart', 0.76);
      await advanceGameTime(page, 11_500);
      const before = await read(page);
      expect(before).toMatchObject({ shots: 0, hint: false, demonstrating: false });
      await touch('touchMove', 0.32);
      expect((await read(page)).angle).toBeLessThan(before.angle);
      await touch('touchEnd', 0.32);
      await session.detach();
      expect(await read(page)).toMatchObject({ activeBalls: 1, ballsLeft: 11, hint: false });
      await advanceGameTime(page, 450);
      await shot(page, size + '-rebote');
      await page.locator('#pause').tap();
      const paused = await read(page);
      await advanceGameTime(page, 1000);
      expect((await read(page)).elapsedSeconds).toBe(paused.elapsedSeconds);
      await page.locator('#reset').tap();
      await expect(page.locator('#confirm')).toBeHidden();
      await page.locator('#resume').tap();
      await advanceGameTime(page, 5500);
      await page.locator('[data-power="triple"]').tap();
      await page.touchscreen.tap(area.x + area.width * 0.55, area.y + area.height * 0.5);
      expect((await read(page)).activeBalls).toBe(3);
      const won = await playUntil(page);
      expect(won).toMatchObject({ scene: 'LEVEL_CLEAR', unlocked: 2, stickers: 1, rescued: 8, phase: 5 });
      await shot(page, size + '-premio');
      await page.locator('#home').tap();
      await expect(page.locator('[data-level="2"]')).toBeEnabled();
      await page.locator('#book').tap();
      await page.locator('[data-skin="1"]').tap();
      expect((await read(page)).skin).toBe(1);
      await shot(page, size + '-album');
      await page.reload();
      await waitForGameReady(page);
      expect(await read(page)).toMatchObject({ skin: 1, unlocked: 2, stickers: 1 });
      await page.locator('#start').tap();
      expect((await read(page)).level).toBe(2);
      const duet = await playUntil(page, 'duet');
      expect(duet).toMatchObject({ phase: 2, mission: 'duet', goldenRemaining: 20 });
      await shot(page, size + '-dueto');
      await page.locator('#home').tap();
      await expect.poll(async () => (await read(page)).voices).toBe(28);
      await page.reload();
      await waitForGameReady(page);
      await page.locator('#start').tap();
      expect(await read(page)).toMatchObject({
        phase: 2, level: 2, score: duet.score, ballsLeft: duet.ballsLeft, stickers: 1, unlocked: 2,
      });
      expect(await playUntil(page, 'rescue')).toMatchObject({ mission: 'rescue', goldenRemaining: 8 });
      await shot(page, size + '-rescate');
      const sky = await playUntil(page, 'sky');
      expect(sky).toMatchObject({ mission: 'sky', rescued: 8, goldenRemaining: 7 });
      expect(sky.pegs.filter((p) => p.target)).toHaveLength(1);
      await shot(page, size + '-cielo');
      for (const id of [8, 16, 24, 32, 40]) {
        await load(page, id);
        await advanceGameTime(page, 750);
        await shot(page, size + '-mundo-' + id / 8);
        const boss = await playUntil(page, 'tickle');
        expect(boss).toMatchObject({
          boss: true,
          phase: 6,
          mission: 'tickle',
          level: id,
          scene: 'PLAYING',
          rescued: 8,
        });
        await shot(page, size + '-jefe-' + id);
        expect(await playUntil(page)).toMatchObject({ scene: 'LEVEL_CLEAR', level: id, wake: 3 });
        await page.locator('#open').tap();
        await page.locator('#wear').tap();
        const reward = await read(page);
        expect(reward.skin).toBe(id);
        expect(reward.gift).toBeGreaterThan(0);
        if (id === 40) await shot(page, size + '-final');
      }
      await page.locator('#next').tap();
      expect(await read(page)).toMatchObject({ scene: 'ALBUM', stickers: 6 });
      guard.assertNoErrors();
    });
  });
}

test('teclado, repetición, ayuda progresiva y guardado corrupto', async ({ page }) => {
  const guard = guardPage(page);
  await page.addInitScript((key) => localStorage.setItem(key, '{dañado'), saveKey);
  await page.goto(url);
  await waitForGameReady(page);
  expect(await read(page)).toMatchObject({ unlocked: 1, stickers: 0 });
  await page.locator('#start').click();
  const a = (await read(page)).angle;
  await page.keyboard.press('ArrowRight');
  await advanceGameTime(page, 25);
  expect((await read(page)).angle).toBeGreaterThan(a);
  await page.keyboard.press('Space');
  expect((await read(page)).activeBalls).toBe(3);
  const replay = async () => {
    await load(page, 19);
    await triggerGameAction(page, 'selectPower', 'magnet');
    await triggerGameAction(page, 'aim', 0.7);
    await triggerGameAction(page, 'fire');
    await advanceGameTime(page, 1100);
    const s = await read(page);
    return { hits: s.hits, score: s.score, pegs: s.pegs, balls: s.balls };
  };
  expect(await replay()).toEqual(await replay());
  await load(page, 3);
  const result = await page.evaluate(() => {
    const d = window.__GAME_DEBUG__!;
    let helped = false;
    for (let i = 0; i < 100; i++) {
      const s = d.getState() as State;
      helped ||= s.misses >= 2 && s.assisted;
      if (s.scene === 'LEVEL_CLEAR') break;
      d.triggerAction!('aim', 1.45);
      d.triggerAction!('fire');
      d.advanceTime(5600);
    }
    return { helped, state: d.getState() as State };
  });
  expect(result.helped).toBe(true);
  expect(result.state.phase).toBeGreaterThan(1);
  expect(result.state.ballsLeft).toBeGreaterThan(0);
  await load(page, 1);
  await advanceGameTime(page, 8_000);
  expect(await read(page)).toMatchObject({ hint: true, shots: 0 });
  await advanceGameTime(page, 3_000);
  expect(await read(page)).toMatchObject({ demonstrating: true, shots: 1, activeBalls: 1 });
  await advanceGameTime(page, 180_000);
  expect(await read(page)).toMatchObject({ scene: 'LEVEL_CLEAR', level: 1, rescued: 8, unlocked: 2 });
  await advanceGameTime(page, 12_000);
  expect(await read(page)).toMatchObject({ scene: 'LEVEL_CLEAR', level: 1 });
  guard.assertNoErrors();
});
