import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { advanceGameTime, attachErrorGuards, captureScreenshot, getGameState, waitForGameReady } from '@arturo/qa-harness';
import type { State } from '../../src/main';
import { worlds } from '../../src/content';
import { saveKey } from '../../src/save';

const url = 'http://127.0.0.1:4271/?testMode=true&seed=12345';
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-bola-3d-M2', 'screenshots');
let server: ViteDevServer;
test.beforeAll(async () => {
  server = await createServer({
    root: join(process.cwd(), 'games', 'dino-bola-3d'),
    server: { host: '127.0.0.1', port: 4271, strictPort: true }
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });
test.setTimeout(100_000);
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
  await expect(page.locator('.world img')).toHaveCount(5);
  expect(await page.locator('.world img').evaluateAll(nodes => nodes.map(n => (n as HTMLImageElement).naturalWidth))).toEqual(Array(5).fill(512));
  expect((await state(page)).music).toBe('off');
  return guard;
}

// Only batch drawing. Every frame runs game.step, collision queries, UI transitions
// and effects with real stick values. No completeLevel action or teleport.
async function drive(page: Page, until?: State['mission'], firstPickup = false) {
  return page.evaluate(({ stop, firstPickup }) => {
    const debug = window.__GAME_DEBUG__!;
    const read = () => debug.getState() as State;
    const visited = new Set<string>();
    const initialCount = read().remaining;
    let x = 0, z = 0;
    debug.triggerAction!('batch', true);
    try {
      for (let i = 0; i < 1800; i++) {
        const s = read(), t = s.next;
        if (!t || s.scene !== 'PLAYING') break;
        visited.add(s.mission!);
        if (stop && s.mission === stop && (!firstPickup || s.remaining !== initialCount)) break;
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
  }, { stop: until, firstPickup });
}

async function settled(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => a.effect?.getTiming().iterations !== Infinity)
    .map(a => a.finished.catch(() => {}))));
}

async function checkBossFrame(page: Page) {
  const { bossScreen } = await state(page);
  const hud = await page.locator('#meter').boundingBox();
  const { width, height } = page.viewportSize()!;
  expect(bossScreen!.top).toBeGreaterThan(hud!.y + hud!.height);
  expect(bossScreen!.bottom).toBeLessThan(height * 0.75);
  expect(bossScreen!.x).toBeGreaterThan(width * 0.16);
  expect(bossScreen!.x).toBeLessThan(width * 0.84);
}

const devices = [[1280, 720], [1024, 768], [768, 1024], [390, 844]] as const;
for (const [width, height] of devices) test.describe(width + '×' + height, () => {
  test.use({ hasTouch: true, viewport: { width, height } });
  const shot = async (page: Page, name: string) => {
    await settled(page);
    const bad = await page.locator('button:visible, a:visible, .caption:visible, .banner:visible, .rating:visible, #meter:visible, #mission:visible').evaluateAll(nodes => nodes.filter(node => {
      const r = node.getBoundingClientRect();
      const small = node.matches('button,a') && (r.height < 71.9 || r.width < 71.9);
      return r.left < -2 || r.right > innerWidth + 2 || r.top < -2 || r.bottom > innerHeight + 2 || small;
    }).map(n => n.id || n.textContent));
    expect(bad).toEqual([]);
    const overlaps = await page.locator('#meter:visible, #mission:visible, #pause:visible, .banner:visible, #back:visible, #sound:visible, #home:visible, #restart:visible, #free:visible, .caption:visible')
      .evaluateAll(nodes => nodes.flatMap((n, i) => nodes.slice(i + 1).filter(m => {
        const a = n.getBoundingClientRect(), b = m.getBoundingClientRect();
        return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      }).map(m => [n.id || n.textContent, m.id || m.textContent])));
    expect(overlaps).toEqual([]);

    await captureScreenshot(page, join(shots, (width === 1280 ? '' : width + '-') + name + '.png'));
  };

  test('Archipiélago, gesto, ayuda, victoria, álbum y persistencia', async ({ page }) => {
    test.setTimeout(150_000);
    const guard = await start(page);
    const tap = (id: string) => page.locator('#' + id).tap();
    expect((await state(page)).scene).toBe('MENU');
    await shot(page, 'inicio');
    if (width === 1280) await captureScreenshot(page, join(shots, 'm2-menu.png'));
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
    await shot(page, 'ayuda');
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
    if (width === 1024) await captureScreenshot(page, join(shots, 'm2-tablet.png'));
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('#stick')).toBeHidden();
    await tap('turbo');
    expect((await state(page)).turbo).toBeGreaterThan(1);
    await tap('pause');
    await advanceGameTime(page, 1300);
    expect((await state(page)).elapsedSeconds).toBe(moved.elapsedSeconds);
    const buttons = await page.locator('.pause .actions button').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
    expect(buttons[0]).toBeCloseTo(buttons[1], 0);
    await shot(page, 'pausa');
    await tap('resume');
    const tasks = await drive(page);
    expect(tasks).toEqual(expect.arrayContaining(['baby', 'jump', 'egg', 'gate', 'chest']));
    expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', stars: 3, stickers: [0, 1] });
    expect((await state(page)).rainbows).toBeGreaterThan(0);
    await shot(page, 'victoria');
    if (width === 1280) await captureScreenshot(page, join(shots, 'm2-win.png'));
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
    await page.keyboard.down('ArrowUp');
    await advanceGameTime(page, 980);
    await page.keyboard.up('ArrowUp');
    expect((await state(page)).jumps).toBeGreaterThan(0);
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
    test.setTimeout(240_000);
    const guard = await start(page);
    for (let i = 1; i <= 5; i++) {
      await page.evaluate(id => window.__GAME_DEBUG__!.loadLevel!(id), i * 4);
      expect(await state(page)).toMatchObject({ world: i, befriended: false });
      await advanceGameTime(page, 180);
      await checkBossFrame(page);
      await shot(page, 'jefe-' + i);
      expect(await drive(page, 'boss')).toContain('boss');
      const chase = await state(page);
      expect(chase.boss!.size).toBeLessThan(chase.size!);
      await checkBossFrame(page);
      await expect(page.locator('#feedback')).toBeHidden();
      await shot(page, 'reto-' + i);
      await drive(page);
      expect((await state(page)).elapsedSeconds! - chase.elapsedSeconds!).toBeGreaterThan(1);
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

test('Guarda cada isla antes de cruzar, reanuda y permite repetir desde cero', async ({ page }) => {
  const guard = await start(page);
  for (let island = 0; island < 3; island++) {
    await page.locator('#play').click();
    await page.locator('#world1').click();
    await expect(page.locator('#level2')).toBeDisabled();
    await page.locator('#level1').click();
    expect(await state(page)).toMatchObject({ zone: island, stars: island, stickers: [] });
    if (island === 2) break;
    await drive(page, 'gate');
    const crossing = await state(page);
    expect(crossing.mission).toBe('gate');
    expect(crossing.savedStars[0]).toBe(island + 1);
    await page.reload();
    await waitForGameReady(page);
  }
  await page.locator('#pause').click();
  await page.locator('#restart').click();
  expect(await state(page)).toMatchObject({ zone: 0, stars: 0, size: 1 });
  expect((await state(page)).savedStars[0]).toBe(2);
  guard.assertNoErrors();
});

test('La ayuda cruza las orillas con el dedo fijo o ausente y nunca completa el modo libre', async ({ page }) => {
  const guard = await start(page);
  for (const [level, x] of [[5, 0], [1, 1], [14, 1], [12, 0]]) {
    await page.evaluate(([id, dx]) => {
      const debug = window.__GAME_DEBUG__!;
      debug.loadLevel!(id);
      debug.triggerAction!('stick', [dx, 0]);
    }, [level, x]);
    await advanceGameTime(page, 14000);
    expect((await state(page)).assist).toBeGreaterThan(0);
    await advanceGameTime(page, 346000);
    expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', stars: 3, befriended: level === 12 });
    expect((await state(page)).elapsedSeconds!).toBeLessThan(360);
  }
  await page.locator('#continue').click();
  await advanceGameTime(page, 40000);
  expect(await state(page)).toMatchObject({ scene: 'PLAYING', freeMode: true, assist: 0, befriended: true });
  expect((await state(page)).stickers).toHaveLength(8);
  guard.assertNoErrors();
});

test('Los cinco retos especiales se juegan y el álbum completo sobrevive a una recarga', async ({ page }) => {
  test.setTimeout(240_000);
  const guard = await start(page);
  const specials = new Map<number, State['mission']>([[3, 'herd'], [6, 'palm'], [11, 'build'], [15, 'slalom'], [19, 'tracks']]);
  await page.locator('#play').click();
  await page.locator('#world1').click();
  await page.locator('#level1').click();
  for (let level = 1; level <= 20; level++) {
    expect((await state(page)).level).toBe(level);
    const special = specials.get(level);
    if (special) {
      await drive(page, special);
      expect((await state(page)).mission).toBe(special);
      const before = (await state(page)).remaining!;
      await drive(page, special, true);
      expect((await state(page)).remaining!).toBeLessThan(before);
      await advanceGameTime(page, 300);
      await captureScreenshot(page, join(shots, 'especial-' + level + '.png'));
    }
    await drive(page);
    const result = await state(page);
    expect(result.scene).toBe('LEVEL_CLEAR');
    expect(result.stickers).toHaveLength(2 * level);
    await page.locator('#next').click();
  }
  expect((await state(page)).scene).toBe('MAP');
  await page.reload();
  await waitForGameReady(page);
  expect((await state(page)).stickers).toHaveLength(40);
  await page.locator('#album').click();
  for (let n = 0; n < 5; n++) {
    await expect(page.locator('.sticker.found')).toHaveCount(8);
    await page.locator('#nextPage').click();
  }
  guard.assertNoErrors();
});

test.describe('Móvil horizontal', () => {
  test.use({ hasTouch: true, viewport: { width: 844, height: 390 } });
  test('Un solo arrastre activa el turbo y cancelar el toque suelta la bola', async ({ page }) => {
    const guard = await start(page);
    await page.locator('#play').tap();
    await page.locator('#world1').tap();
    await settled(page);
    await captureScreenshot(page, join(shots, '844-ruta.png'));
    await page.locator('#level1').tap();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 242 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 298, y: 242 }] });
    await advanceGameTime(page, 360);
    expect((await state(page)).turbo).toBeGreaterThan(1);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
    await advanceGameTime(page, 1200);
    await expect(page.locator('#stick')).toBeHidden();
    expect((await state(page)).idle).toBeGreaterThan(1);
    await page.locator('#pause').tap();
    await page.locator('#sound').tap();
    expect(await state(page)).toMatchObject({ muted: true, music: 'off' });
    await page.locator('#resume').tap();
    await page.evaluate(() => window.__GAME_DEBUG__!.loadLevel!(20));
    await advanceGameTime(page, 180);
    await checkBossFrame(page);
    await captureScreenshot(page, join(shots, '844-jefe-5.png'));
    guard.assertNoErrors();
  });
});

test('M2 · giro, salto magnético, inercia, turbo y choque elástico', async ({ page }) => {
  const guard = await start(page);
  await page.locator('#play').click();
  await page.locator('#world1').click();
  await page.locator('#free').click();
  expect((await state(page)).music).toBe('synth');
  await page.keyboard.down('ArrowRight');
  await advanceGameTime(page, 100);
  const a = await state(page);
  expect(a.player!.x).toBeGreaterThan(0);
  expect(a.motion.roll[2]).toBeCloseTo(-Math.sin(a.player!.x), 5);
  expect(a.motion.roll[3]).toBeCloseTo(Math.cos(a.player!.x), 5);
  await advanceGameTime(page, 100);
  const hop = await state(page);
  expect(hop.motion.airborne).toBe(1);
  expect(hop.velocity!.x).toBeGreaterThan(a.velocity!.x);
  await advanceGameTime(page, 280);
  await page.keyboard.up('ArrowRight');
  const released = await state(page);
  expect(released.size!).toBeGreaterThan(1);
  expect(released.motion.attached).toBeGreaterThan(0);
  expect(released.motion.focus[0]).toBeGreaterThan(released.player!.x);
  await advanceGameTime(page, 120);
  const coast = await state(page);
  expect(coast.player!.x).toBeGreaterThan(released.player!.x + 0.2);
  expect(coast.velocity!.x).toBeLessThan(released.velocity!.x);
  expect(coast.velocity!.x).toBeGreaterThan(0);
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowRight');
  await advanceGameTime(page, 570);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Space');
  expect((await state(page)).motion.fov).toBeGreaterThan(51);
  await captureScreenshot(page, join(shots, 'm2-turbo.png'));
  await advanceGameTime(page, 1800);
  const before = await state(page);
  expect(before.motion.fov).toBeCloseTo(48, 0);
  expect(before.motion.airborne).toBe(0);
  expect(before.motion.attached).toBe(before.absorbedCount);
  await page.evaluate(() => window.__GAME_DEBUG__!.teleport!(-1.72, 0, -1.7));
  await page.keyboard.down('ArrowLeft');
  await advanceGameTime(page, 100);
  await page.keyboard.up('ArrowLeft');
  const hit = await state(page);
  expect(hit.bounce).toBeGreaterThan(0);
  expect(hit.velocity!.x).toBeGreaterThan(0);
  await advanceGameTime(page, 83);
  const rebound = await state(page);
  expect(rebound.player!.x).toBeGreaterThan(hit.player!.x);
  expect(rebound.size!).toBeGreaterThanOrEqual(before.size!);
  expect(rebound.absorbedCount).toBe(before.absorbedCount);
  expect(rebound.motion.attached).toBe(before.motion.attached);
  await captureScreenshot(page, join(shots, 'm2-rebote.png'));
  guard.assertNoErrors();
});

test('M2 · dioramas con el mismo reloj y semilla', async ({ page }) => {
  const guard = await start(page);
  for (const [level, file] of [[1, 'm2-world1-valle'], [5, 'm2-world2-selva'], [17, 'm2-world5-volcan']] as const) {
    await page.evaluate(id => window.__GAME_DEBUG__!.loadLevel!(id), level);
    await page.keyboard.down('ArrowUp');
    await advanceGameTime(page, 300);
    await page.keyboard.up('ArrowUp');
    expect((await state(page)).player!.z).toBeLessThan(0);
    await captureScreenshot(page, join(shots, file + '.png'));
  }
  guard.assertNoErrors();
});

test('M2 · los cierres de las tarjetas dejan visibles los nombres de cada mundo', async ({ page }) => {
  const guard = await start(page);
  for (const screen of ['inicio', 'mapa']) {
    await settled(page);
    for (const [width, height] of [...devices, [844, 390]]) {
      await page.setViewportSize({ width, height });
      const covered = await page.locator('.world').evaluateAll(cards => cards.filter(card => {
        const label = document.createRange();
        label.selectNodeContents(card.querySelector('.caption')!);
        const pin = card.querySelector('.pin')!.getBoundingClientRect();
        return Array.from(label.getClientRects()).some(r => pin.left < r.right && pin.bottom > r.top);
      }).map(card => card.id));
      expect(covered, screen + ' ' + width).toEqual([]);
      if (width === 390 || width === 844) await captureScreenshot(page, join(shots, width + '-' + screen + '.png'));
    }
    if (screen === 'inicio') await page.locator('#play').click();
  }
  guard.assertNoErrors();
});
