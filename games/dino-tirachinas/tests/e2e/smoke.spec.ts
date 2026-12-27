import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import {
  advanceGameTime as advance, attachErrorGuards, captureScreenshot, getGameState,
  triggerGameAction as act, waitForGameReady,
} from '@arturo/qa-harness';
import type { Game } from '../../src/game';

const port = 4275;
const url = `http://127.0.0.1:${port}/?testMode=true&seed=12345`;
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-tirachinas-M1', 'screenshots');
let server: ViteDevServer;

test.beforeAll(async () => {
  server = await createServer({
    root: join(process.cwd(), 'games', 'dino-tirachinas'),
    server: { host: '127.0.0.1', port, strictPort: true },
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });

const state = (page: Page) => getGameState(page) as Promise<ReturnType<Game['snapshot']> & { bgmSource: string; muted: boolean }>;
const load = (page: Page, id: number) => page.evaluate(i => window.__GAME_DEBUG__!.loadLevel!(i), id);

async function shot(page: Page, name: string) {
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.then(() => undefined))));
  await captureScreenshot(page, join(shots, `m1-${name}.png`));
}

async function boot(page: Page) {
  const guard = attachErrorGuards(page);
  page.on('requestfailed', r => guard.errors.push('Network: ' + r.url()));
  page.on('console', m => {
    if (m.type() === 'warning' && /webgl.*(error|invalid|lost|fail)/i.test(m.text())) guard.errors.push(m.text());
  });
  await page.goto(url);
  await waitForGameReady(page);
  return guard;
}

test('portada, nueve castillos en reposo y selector', async ({ page }) => {
  const guard = await boot(page);
  expect((await state(page)).scene).toBe('MENU');
  await shot(page, 'menu');
  await page.getByRole('button', { name: 'Silenciar' }).click();
  expect((await state(page)).muted).toBeTruthy();
  await page.locator('#volume').click();
  await page.locator('#castles').click();
  await expect(page.locator('.level')).toHaveCount(9);
  await shot(page, 'selector');
  const arrangements = new Set<string>();
  for (let i = 1; i <= 9; i++) {
    await page.locator('.level').nth(i - 1).click();
    const before = await state(page);
    expect(before).toMatchObject({ scene: 'PLAYING', level: i, world: Math.ceil(i / 3), panning: true, birdsLeft: 3 });
    expect(before.targetsRemaining).toBeGreaterThan(1);
    expect(before.cameraX).toBeGreaterThan(300);
    await advance(page, 4000);
    const after = await state(page);
    expect(after.cameraX).toBe(0);
    expect(after.bodies).toEqual(before.bodies);
    expect(after.bodies.every(b => b.sleeping)).toBe(true);
    arrangements.add(JSON.stringify(after.bodies));
    if (i === 6) await shot(page, 'world2-cueva');
    if (i === 9) await shot(page, 'world3-volcan');
    await page.locator('#choose').click();
  }
  expect(arrangements.size).toBe(9);
  guard.assertNoErrors();
});

test('arrastre, trayectoria, choque y poder de Rex', async ({ page }) => {
  const guard = await boot(page);
  await page.getByTestId('game-menu-action').click();
  await page.mouse.move(275, 418);
  await page.mouse.down();
  expect((await state(page)).cameraX).toBe(0);
  await page.mouse.move(168, 482, { steps: 4 });
  await shot(page, 'world1-aim');
  await page.mouse.up();
  await advance(page, 500);
  const mid = await state(page);
  expect(mid.projectiles[0].x).toBeCloseTo(168 + 107 * .163 * 30, 2);
  expect(mid.projectiles[0].y).toBeCloseTo(482 - 64 * .163 * 30 + .2 * 30 ** 2, 2);
  expect(mid.cameraX).toBeGreaterThan(0);
  expect(mid.zoom).toBeLessThan(1);
  await advance(page, 200);
  const impact = await state(page);
  expect(impact.bulletTimeActive).toBe(true);
  expect(impact.destroyed).toBeGreaterThan(0);
  await page.mouse.click(800, 360);
  const active = await state(page);
  expect(active.abilityUsed).toBe(true);
  expect(active.destroyed).toBeGreaterThan(impact.destroyed);
  await advance(page, 205);
  expect((await state(page)).bulletTimeActive).toBe(false);
  await advance(page, 145);
  await shot(page, 'world1-impact');
  await advance(page, 5000);
  expect(await state(page)).toMatchObject({ cameraX: 0, activeHero: 'raptor', ready: true, targetsRemaining: 1 });
  guard.assertNoErrors();
});

test('Trío Raptor y Estego Meteorito en vuelo', async ({ page }) => {
  const guard = await boot(page);
  for (const id of [4, 9]) {
    await load(page, id);
    await act(page, 'pull', id === 4 ? { x: -99, y: 46 } : { x: -100, y: 99 });
    await act(page, 'launch');
    await advance(page, id === 4 ? 350 : 650);
    await act(page, 'activateAbility');
    await act(page, 'activateAbility');
    const air = await state(page);
    expect(air).toMatchObject({ activeHero: id === 4 ? 'raptor' : 'estego', birdsLeft: 2, abilityUsed: true });
    await advance(page, 100);
    const power = await state(page);
    if (id === 4) {
      expect(power.projectiles).toHaveLength(3);
      expect(power.projectiles[2].y - power.projectiles[1].y).toBeGreaterThan(70);
    } else expect(power.projectiles[0].y - air.projectiles[0].y).toBeGreaterThan(140);
    await advance(page, 5500);
    const result = await state(page);
    expect(result.scene).toBe('LEVEL_CLEAR');
    if (id === 9) {
      expect(result.detonations).toBe(5);
      expect(result.bodies.some(b => b.kind === 'stone')).toBe(false);
    }
  }
  guard.assertNoErrors();
});

test('victoria, siguiente y estrellas persistentes', async ({ page }) => {
  const guard = await boot(page);
  await page.locator('#castles').click();
  await page.locator('.level').nth(5).click();
  await act(page, 'skipPan');
  await act(page, 'pull', { dx: -99, dy: 46 });
  await act(page, 'launch');
  await advance(page, 350);
  await page.mouse.click(640, 200);
  await page.evaluate(() => {
    const debug = window.__GAME_DEBUG__!;
    for (let i = 0; i < 80 && debug.getState().scene === 'PLAYING'; i++) debug.advanceTime(50);
    debug.advanceTime(530);
  });
  expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', stars: 3, targetsRemaining: 0 });
  await shot(page, 'victory');
  await page.locator('#continue').click();
  expect((await state(page)).level).toBe(7);
  await page.reload();
  await waitForGameReady(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.arturo_dino_tirachinas_v1).stars[5])).toBe(3);
  await expect(page.locator('#total')).toHaveText('3/27');
  guard.assertNoErrors();
});

test.describe('tablet táctil', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('un dedo permite apuntar y activar el poder', async ({ page }) => {
    const guard = await boot(page);
    await page.locator('#play-now').tap();
    await advance(page, 2100);
    await shot(page, 'tablet');
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 238, y: 450 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 504 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await advance(page, 300);
    await page.touchscreen.tap(540, 300);
    expect(await state(page)).toMatchObject({ abilityUsed: true, birdsLeft: 2 });
    guard.assertNoErrors();
  });
});

test('campaña completa con tiros físicos', async ({ page }) => {
  const guard = await boot(page);
  for (let id = 1; id <= 9; id++) {
    await load(page, id);
    const result = await page.evaluate(() => {
      const debug = window.__GAME_DEBUG__!;
      const read = () => debug.getState() as ReturnType<Game['snapshot']>;
      for (let turn = 0; turn < 6 && read().scene !== 'LEVEL_CLEAR'; turn++) {
        if (read().scene === 'EXTRA') {
          debug.triggerAction!('grantExtraBirds');
          debug.advanceTime(800);
        }
        const hero = read().activeHero;
        const [x, y] = hero === 'estego' ? [-100, 99] : hero === 'raptor' ? [-99, 46] : [-107, 64];
        debug.triggerAction!('pull', { x, y });
        debug.triggerAction!('launch');
        debug.advanceTime(hero === 'raptor' ? 350 : hero === 'estego' ? 650 : 620);
        debug.triggerAction!('activateAbility');
        debug.advanceTime(6200);
      }
      return read();
    });
    expect(result, `castillo ${id}`).toMatchObject({ scene: 'LEVEL_CLEAR', targetsRemaining: 0 });
    expect(result.shots).toBeGreaterThan(0);
    expect(result.destroyed).toBeGreaterThan(3);
  }
  guard.assertNoErrors();
});

test('límite, salto rápido y rescate conservando el castillo', async ({ page }) => {
  const guard = await boot(page);
  await act(page, 'start');
  await act(page, 'pull', { dx: -250, dy: 0 });
  expect((await state(page)).pull).toEqual({ x: -144, y: 0 });
  const before = await state(page);
  for (let n = 0; n < 3; n++) {
    await act(page, 'pull', { dx: -20, dy: 8 });
    await act(page, 'launch');
    await advance(page, 940);
    await page.locator('#skip-turn').click();
    await advance(page, 800);
  }
  expect(await state(page)).toMatchObject({ scene: 'EXTRA', birdsLeft: 0, score: 0 });
  await shot(page, 'extra');
  await page.locator('#continue').click();
  await advance(page, 800);
  const rescue = await state(page);
  expect(rescue).toMatchObject({ scene: 'PLAYING', birdsLeft: 3, ready: true, activeHero: 'rex' });
  expect(rescue.bodies).toEqual(before.bodies);
  await act(page, 'clearLevel');
  await advance(page, 1400);
  expect((await state(page)).scene).toBe('LEVEL_CLEAR');
  guard.assertNoErrors();
});

test('tablet vertical y cambio de orientación', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  const guard = await boot(page);
  await page.locator('#castles').click();
  await shot(page, 'portrait-selector');
  await page.locator('.level').nth(6).click();
  await advance(page, 2500);
  await shot(page, 'portrait');
  await page.setViewportSize({ width: 1024, height: 768 });
  await act(page, 'launch');
  await advance(page, 350);
  expect((await state(page)).projectiles).toHaveLength(1);
  guard.assertNoErrors();
});

test('acompañamiento de respaldo y conmutación de pistas por manifiesto', async ({ page }) => {
  // A silent PCM fixture exercises real browser decoding without shipping music.
  const wave = Buffer.alloc(8044);
  wave.write('RIFF');
  wave.writeUInt32LE(wave.length - 8, 4);
  wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16);
  wave.writeUInt16LE(1, 20);
  wave.writeUInt16LE(1, 22);
  wave.writeUInt32LE(8000, 24);
  wave.writeUInt32LE(8000, 28);
  wave.writeUInt16LE(1, 32);
  wave.writeUInt16LE(8, 34);
  wave.write('data', 36);
  wave.writeUInt32LE(8000, 40);
  wave.fill(128, 44);
  await page.route('**/asset-manifest.json', async route => {
    const response = await route.fetch();
    const json = await response.json();
    for (const id of ['bgm_world1', 'bgm_win']) json.assets.push({ kind: 'audio', id, path: `./${id}.wav` });
    await route.fulfill({ json });
  });
  await page.route('**/*.wav', route => route.fulfill({ body: wave, contentType: 'audio/wav' }));
  const guard = await boot(page);
  await page.locator('#play-now').click();
  await advance(page, 100);
  expect((await state(page)).bgmSource).toBe('synth');
  await load(page, 4);
  await advance(page, 100);
  await expect.poll(async () => (await state(page)).bgmSource).toBe('bgm_world1');
  await act(page, 'clearLevel');
  await advance(page, 1400);
  await expect.poll(async () => (await state(page)).bgmSource).toBe('bgm_win');
  await load(page, 7);
  await advance(page, 100);
  expect((await state(page)).bgmSource).toBe('synth');
  guard.assertNoErrors();
});
