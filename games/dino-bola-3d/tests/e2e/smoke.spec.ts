import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { advanceGameTime, attachErrorGuards, captureScreenshot, getGameState, waitForGameReady } from '@arturo/qa-harness';
import type { State } from '../../src/main';
import { worlds } from '../../src/content';
import { saveKey } from '../../src/save';

const url = 'http://127.0.0.1:4271/?testMode=true&seed=12345';
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-bola-3d-v2', 'screenshots');
let server: ViteDevServer;
test.beforeAll(async () => {
  server = await createServer({
    root: join(process.cwd(), 'games', 'dino-bola-3d'),
    server: { host: '127.0.0.1', port: 4271, strictPort: true }
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });
const state = async (page: Page) => await getGameState(page) as State;

async function start(page: Page) {
  const guard = attachErrorGuards(page);
  page.on('console', msg => {
    if (/WebGL.*(INVALID|error|CONTEXT_LOST)|shader error/i.test(msg.text())) guard.errors.push(msg.text());
  });
  page.on('requestfailed', req => {
    if (!req.url().includes('favicon')) guard.errors.push('request failed ' + req.url());
  });
  await page.goto(url);
  await waitForGameReady(page);
  await expect.poll(async () => (await state(page)).voices).toBe(27);
  return guard;
}

// Only batch drawing. Every frame runs game.step, collision queries, UI transitions
// and effects with real stick values. No completeLevel action or teleport.
async function drive(page: Page, untilBoss = false) {
  return page.evaluate(stop => {
    const debug = window.__GAME_DEBUG__!;
    const read = () => debug.getState() as State;
    const visited = new Set<string>();
    let x = 0, z = 0;
    debug.triggerAction!('batch', true);
    try {
      for (let i = 0; i < 1800; i++) {
        const s = read(), t = s.next;
        if (!t || s.scene !== 'PLAYING') break;
        visited.add(s.mission!);
        if (stop && s.mission === 'boss') break;
        const dx = t.x - s.player!.x, dz = t.z - s.player!.z;
        const dist = Math.max(0.01, Math.hypot(dx, dz));
        for (let j = 0; j < 12; j++) {
          const change = Math.max(1, Math.hypot(dx / dist - x, dz / dist - z) / 0.125);
          x += (dx / dist - x) / change;
          z += (dz / dist - z) / change;
          debug.triggerAction!('stick', [x, z]);
          debug.advanceTime(1000 / 60);
        }
      }
    } finally {
      debug.triggerAction!('stick', [0, 0]);
      debug.triggerAction!('batch', false);
    }
    return [...visited];
  }, untilBoss);
}

const devices = [[1280, 720], [1024, 768], [768, 1024], [390, 844]] as const;
for (const [width, height] of devices) test.describe(width + '×' + height, () => {
  test.use({ hasTouch: true, viewport: { width, height } });
  const shot = async (page: Page, name: string) => {
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(a => a.effect?.getTiming().iterations !== Infinity)
      .map(a => a.finished.catch(() => { }))));
    const bad = await page.locator('button:visible, a:visible').evaluateAll(nodes => nodes.filter(node => {
      const r = node.getBoundingClientRect();
      return r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2 || r.height < 70 || r.width < 70;
    }).map(n => n.id));
    expect(bad).toEqual([]);
    await captureScreenshot(page, join(shots, (width === 1280 ? '' : width + '-') + name + '.png'));
  };

  test('Archipiélago, gesto, ayuda, victoria, álbum y persistencia', async ({ page }) => {
    test.setTimeout(100_000);
    const guard = await start(page);
    const tap = (id: string) => page.locator('#' + id).tap();
    expect((await state(page)).scene).toBe('MENU');
    await shot(page, 'inicio');
    await tap('sound');
    expect((await state(page)).muted).toBe(true);
    await tap('sound');
    await tap('play');
    await expect(page.locator('.world')).toHaveCount(5);
    await expect(page.locator('#world2')).toBeDisabled();
    await shot(page, 'mapa');
    await tap('world1');
    await expect(page.locator('#level2')).toBeDisabled();
    await shot(page, 'ruta');
    await tap('level1');
    await advanceGameTime(page, 8100);
    await expect(page.locator('#gesture')).toBeVisible();
    const cdp = await page.context().newCDPSession(page);
    const x = Math.floor(width * 0.27), y = Math.floor(height * 0.72);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 73, y }] });
    await expect(page.locator('#stick')).toBeVisible();
    await advanceGameTime(page, 560);
    const moved = await state(page);
    expect(moved.player!.x).toBeGreaterThan(1.3);
    expect(moved.absorbedCount!).toBeGreaterThan(0);
    expect(moved.size!).toBeGreaterThan(1);
    await shot(page, 'jugando');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await tap('turbo');
    expect((await state(page)).turbo).toBeGreaterThan(1);
    await tap('pause');
    await advanceGameTime(page, 1300);
    expect((await state(page)).elapsedSeconds).toBe(moved.elapsedSeconds);
    await shot(page, 'pausa');
    await tap('resume');
    const tasks = await drive(page);
    expect(tasks).toEqual(expect.arrayContaining(['baby', 'jump', 'egg', 'gate', 'chest']));
    expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', stars: 3, stickers: [0, 1] });
    await shot(page, 'victoria');
    await tap('album');
    await expect(page.locator('.found')).toHaveCount(2);
    await shot(page, 'album');
    await tap('nextPage');
    await expect(page.locator('.found')).toHaveCount(0);
    await tap('back');
    await tap('continue');
    expect((await state(page)).freeMode).toBe(true);
    await tap('home');
    await tap('world1');
    await tap('free');
    expect(await state(page)).toMatchObject({ scene: 'PLAYING', freeMode: true });
    await page.reload();
    await waitForGameReady(page);
    await tap('play');
    await tap('world1');
    await expect(page.locator('#level2')).toBeEnabled();
    await expect(page.locator('#level1 .lit')).toHaveCount(3);
    expect((await state(page)).stickers).toEqual([0, 1]);
    guard.assertNoErrors();
  });

  test('Los cinco gigantes se vuelven amigos y se pueden vestir', async ({ page }) => {
    test.setTimeout(150_000);
    const guard = await start(page);
    for (let i = 1; i <= 5; i++) {
      await page.evaluate(id => window.__GAME_DEBUG__!.loadLevel!(id), i * 4);
      expect(await state(page)).toMatchObject({ world: i, befriended: false });
      await advanceGameTime(page, 180);
      await shot(page, 'jefe-' + i);
      expect(await drive(page, true)).toContain('boss');
      const chase = await state(page);
      expect(chase.boss!.size).toBeLessThan(chase.size!);
      await shot(page, 'reto-' + i);
      await drive(page);
      expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', befriended: true, stars: 3 });
      await advanceGameTime(page, 720);
      await shot(page, 'amigo-' + i);
      await page.locator('#skins').tap();
      await shot(page, 'dinos-' + i);
      await page.locator('#skin' + i).tap();
      expect((await state(page)).skin).toBe(i);
      if (i < 5) {
        await page.locator('#home').tap();
        await expect(page.getByRole('button', { name: worlds[i].title })).toBeEnabled();
      }
    }
    await page.reload();
    await waitForGameReady(page);
    expect((await state(page)).skin).toBe(5);
    await page.locator('#skins').tap();
    await page.locator('#reset').tap();
    expect((await state(page)).skin).toBe(5);
    if (width === 1280) {
      const rect = await page.locator('#reset').boundingBox();
      await page.mouse.move(rect!.x + 36, rect!.y + 36);
      await page.mouse.down();
      await expect(page.locator('#play')).toBeVisible();
      await page.mouse.up();
      await page.reload();
      await waitForGameReady(page);
      expect(await state(page)).toMatchObject({ skin: 0, stickers: [] });
    }
    guard.assertNoErrors();
  });
});

test('Tolera un guardado truncado y el teclado controla la partida', async ({ page }) => {
  await page.addInitScript(key => localStorage.setItem(key, '{"cleared":'), saveKey);
  const guard = await start(page);
  expect((await state(page)).stickers).toEqual([]);
  await page.evaluate(() => window.__GAME_DEBUG__!.loadLevel!(14));
  await page.keyboard.down('KeyD');
  await advanceGameTime(page, 1100);
  await page.keyboard.up('KeyD');
  expect((await state(page)).snow).toBeGreaterThan(1);
  guard.assertNoErrors();
});
