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
import type { Point } from '../../src/content';
import type { Game } from '../../src/game';
import { saveKey } from '../../src/progress';

type State = ReturnType<Game['snapshot']> & {
  unlocked: number;
  stickers: number;
  skin: number;
  gift: number;
  muted: boolean;
  bgmSource: string;
  musicLevel: number;
  background: string;
  guide: Point[];
  firstBounce?: Point;
  stars: number;
  record: number;
};
const url = 'http://127.0.0.1:4272/?testMode=true&seed=12345';
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-rebotes-M4', 'screenshots');
let server: ChildProcess;

// Phaser uses Canvas 2D. Avoid a full software GPU round trip on every
// atlas readback and screenshot on headless Chromium.
test.use({ launchOptions: { args: ['--disable-accelerated-2d-canvas'] } });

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
  await page.evaluate(async () => {
    const prize = document.getElementById('prize')!;
    await Promise.all(prize.getAnimations().map((a) => a.finished));
  });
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
    for (const n of document.querySelectorAll('#prize h2,#prize .stars,#sticker')) {
      const r = n.getBoundingClientRect();
      if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
        errors.push('Premio fuera de pantalla ' + n.tagName);
    }
    if (!document.getElementById('hud')!.hidden) {
      if (document.getElementById('hud')!.classList.contains('duel') && document.getElementById('points')!.offsetWidth)
        errors.push('Marcador de campaña visible durante el duelo');
      for (const n of document.querySelectorAll<HTMLElement>('#home,#hud button,#goal,#points,#supply,#level-title,#callout,#rank,#match')) {
        const r = n.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.right > field.left + 1 && r.left < field.right - 1 &&
            r.bottom > field.top + 1 && r.top < field.bottom - 1) errors.push(n.id || n.outerHTML.slice(0, 40));
      }
    }
    for (const n of document.querySelectorAll<HTMLElement>('#level-title,#goal span,#world-name,#worn,#sticker-name,#turn,#options button')) {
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
    // Sample all 25 locations with a single GPU readback.
    const { width, height, data } = c.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 1; i <= 5; i++) {
      for (let j = 1; j <= 5; j++) {
        const index = (Math.floor(height * j / 6) * width + Math.floor(width * i / 6)) * 4;
        const px = data.subarray(index, index + 4);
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
      if (state.ready) {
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
        if (r.ok()) files.add(r.url());
      });
      const response = page.waitForResponse('**/asset-manifest.json');
      await page.goto(url);
      await waitForGameReady(page);
      const manifest = await response;
      const { assets } = await manifest.json() as { assets: { id: string; path: string }[] };
      const expected = ['spr_paper_cannon', 'spr_paper_bucket', 'spr_paper_egg', 'spr_paper_crystal'];
      for (let i = 0; i < 5; i++) expected.push('bg_paper_world' + i, 'spr_paper_host' + i, 'spr_dinos' + (i + 1));
      for (const id of expected) {
        const path = assets.find(asset => asset.id === id)?.path;
        expect(path, id).toBeTruthy();
        expect(files.has(new URL(path!, url).href), id).toBe(true);
      }
      expect([...files].filter(file => /vo_|bg_rebotes_|bg_vistas/.test(file))).toEqual([]);
      expect(await read(page)).toMatchObject({ scene: 'MENU', unlocked: 1, stickers: 0 });
      await expect(page.locator('[data-world]')).toHaveCount(5);
      await expect(page.locator('[data-level]:enabled')).toHaveCount(1);
      const offsets = await page.locator('#route polyline').first().evaluate(path => {
        const line = path as SVGPolylineElement;
        return Array.from(document.querySelectorAll('[data-level]'), (node, i) => {
          const point = line.points.getItem(i).matrixTransform(line.getScreenCTM()!);
          const box = node.getBoundingClientRect();
          return Math.hypot(point.x - box.x - box.width / 2, point.y - box.y - box.height / 2);
        });
      });
      expect(Math.max(...offsets)).toBeLessThan(1);
      await expect(page.locator('#arcade')).toHaveAttribute('href', '../../index.html');
      await shot(page, width === 1280 ? 'm3-menu' : size + '-mapa');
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
      await shot(page, width === 1024 ? 'm3-tablet' : size + '-rebote');
      await page.locator('#pause').tap();
      const paused = await read(page);
      await shot(page, size + '-pausa');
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
      if (height > width) {
        await load(page, 33);
        await triggerGameAction(page, 'triggerLastTargetDrama');
        await advanceGameTime(page, 1400);
        expect((await read(page)).feverActive).toBe(true);
        await shot(page, size + '-fiesta');
      }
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

test('M3 · guía física, combo, cascada, poderes y cubo elástico', async ({ page }) => {
  const guard = guardPage(page);
  await page.goto(url);
  await waitForGameReady(page);
  await page.locator('#start').click();
  await advanceGameTime(page, 700);
  await shot(page, 'm3-world1-cueva');
  await load(page, 1);
  await triggerGameAction(page, 'aim', 0);
  const preview = await read(page);
  expect(preview.firstBounce).toBeTruthy();
  expect(preview.guide.length).toBeGreaterThan(10);
  expect(preview.guide.at(-1)!.y).toBeLessThan(preview.firstBounce!.y);
  expect(preview).toMatchObject({ bgmSource: 'synth', background: 'bg_paper_world0', mascotMood: 'idle' });
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 100);
  await shot(page, 'm3-disparo');
  await advanceGameTime(page, 150);
  const hit = await read(page);
  expect(hit.activeBalls).toBe(3);
  expect(hit.balls[0]).toMatchObject(preview.guide[7]);
  expect(hit.balls[0].vy).toBeLessThan(0);
  expect(hit.balls[0].contact!.age).toBeLessThan(0.11);
  // The centre egg rebounds head-on. Only the grazing eggs pick up spin.
  expect(hit.balls[0].rotation).toBe(0);
  expect(hit.balls[1].rotation).not.toBe(0);
  expect(hit.litPegsCount).toBeGreaterThan(0);
  expect(hit.targetsRemaining).toBeLessThan(preview.targetsRemaining);
  await advanceGameTime(page, 550);
  expect(await read(page)).toMatchObject({ mascotMood: 'combo', popped: 0 });
  await advanceGameTime(page, 500);
  await shot(page, 'm3-triple');
  await advanceGameTime(page, 3550);
  const cascade = await read(page);
  expect(cascade).toMatchObject({ cascading: true, ready: false });
  expect(cascade.litPegsCount).toBeGreaterThan(3);
  await advanceGameTime(page, 166.67);
  const later = await read(page);
  await shot(page, 'm3-cascada-fichas');
  expect(later.litPegsCount).toBe(cascade.litPegsCount - 3);
  expect(later.score).toBe(cascade.score);
  await advanceGameTime(page, 600);
  expect(await read(page)).toMatchObject({ ready: true, litPegsCount: 0 });

  await load(page, 9);
  await triggerGameAction(page, 'selectPower', 'giant');
  const waterfall = await read(page);
  expect(waterfall).toMatchObject({ world: 2, background: 'bg_paper_world1' });
  expect(waterfall.pegs.some((p) => p.kind === 'spring')).toBe(true);
  await advanceGameTime(page, 900);
  await shot(page, 'm3-world2-cascada');
  await triggerGameAction(page, 'fire');
  expect((await read(page)).balls[0].r).toBe(32);
  for (const [level, world, name] of [[17, 3, 'lago'], [25, 4, 'bosque']] as const) {
    await load(page, level);
    await advanceGameTime(page, 700);
    expect(await read(page)).toMatchObject({ world, background: 'bg_paper_world' + (world - 1) });
    await shot(page, 'm3-world' + world + '-' + name);
  }
  await load(page, 33);
  await triggerGameAction(page, 'selectPower', 'magnet');
  await triggerGameAction(page, 'aim', -0.3);
  expect(await read(page)).toMatchObject({ world: 5, background: 'bg_paper_world4' });
  await shot(page, 'm3-world5-crater');
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 300);
  await shot(page, 'm3-iman');

  await load(page, 1);
  await triggerGameAction(page, 'aim', -1.26);
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 2300);
  const rim = await read(page);
  expect(rim).toMatchObject({ rimHits: 1, catches: 0, ballsLeft: 11 });
  expect(rim.balls[0].vy).toBeLessThan(0);
  await load(page, 1);
  await triggerGameAction(page, 'aim', -1.34);
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 3270);
  expect(await read(page)).toMatchObject({ catches: 1, ballsLeft: 12 });
  await shot(page, 'm3-huevo-gratis');
  guard.assertNoErrors();
});

test('M3 · último objetivo, pausa de impacto, cestas físicas y fiesta de tres estrellas', async ({ page }) => {
  const guard = guardPage(page);
  await page.goto(url);
  await waitForGameReady(page);
  await page.locator('#start').click();
  await triggerGameAction(page, 'triggerLastTargetDrama');
  await advanceGameTime(page, 400);
  const close = await read(page);
  expect(close).toMatchObject({
    targetsRemaining: 1, bulletTimeActive: true, cameraZoom: 1.42,
    timeScale: 0.24, mascotMood: 'surprised', musicLevel: 0.22,
  });
  await shot(page, 'm3-ultimo-objetivo');
  await advanceGameTime(page, 300);
  const impact = await read(page);
  expect(impact).toMatchObject({ targetsRemaining: 0, feverActive: true, hitStop: 0.065, timeScale: 0 });
  await advanceGameTime(page, 50);
  expect((await read(page)).balls[0]).toEqual(impact.balls[0]);
  await advanceGameTime(page, 600);
  expect(await read(page)).toMatchObject({
    cameraZoom: 1, bulletTimeActive: false, feverActive: true, mascotMood: 'celebrate', musicLevel: 1,
  });
  await shot(page, 'm3-fever');
  await advanceGameTime(page, 850);
  const prize = await read(page);
  expect([1000, 2500, 5000]).toContain(prize.bonusScore);
  expect(prize.score - impact.score).toBe(prize.bonusScore);
  await advanceGameTime(page, 1100);
  expect(await read(page)).toMatchObject({ scene: 'LEVEL_CLEAR', stars: 3, stickers: 1 });
  await expect(page.locator('#prize .star')).toHaveCount(3);
  await load(page, 2);
  await triggerGameAction(page, 'clearLevel');
  expect(await read(page)).toMatchObject({ scene: 'LEVEL_CLEAR', rescued: 8, stars: 3, stickers: 2 });
  guard.assertNoErrors();
});

test('M3 · pistas estéreo opcionales por alias, mundo y fiesta con vuelta a síntesis', async ({ page }) => {
  const guard = guardPage(page);
  // A short, silent stereo PCM fixture exercises the real Web Audio decoder
  // without depending on optional music files or shipping any test audio.
  const bytes = 8000 * 4;
  const wav = Buffer.alloc(44 + bytes);
  wav.write('RIFF');
  wav.writeUInt32LE(36 + bytes, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(bytes, 40);
  await page.route('**/asset-manifest.json', async (route) => {
    const response = await route.fetch();
    const manifest = await response.json();
    manifest.assets = manifest.assets.filter((entry: { kind: string }) => entry.kind !== 'audio');
    for (const id of ['bgm_cueva', 'bgm_world1', 'bgm_fever'])
      manifest.assets.push({ id, path: './' + id + '.wav', kind: 'audio', sizeBytes: wav.length });
    await route.fulfill({ json: manifest });
  });
  await page.route('**/bgm_*.wav', (route) => route.fulfill({ body: wav, contentType: 'audio/wav' }));
  await page.goto(url);
  await waitForGameReady(page);
  await page.locator('#start').click();
  const source = async () => {
    await advanceGameTime(page, 17);
    return (await read(page)).bgmSource;
  };
  await expect.poll(source).toBe('bgm_cueva');
  await load(page, 9);
  await expect.poll(source).toBe('bgm_world1');
  await triggerGameAction(page, 'triggerLastTargetDrama');
  await advanceGameTime(page, 800);
  await expect.poll(source).toBe('bgm_fever');
  await load(page, 33);
  expect(await source()).toBe('synth');
  guard.assertNoErrors();
});

test('M3 · el papel suena al disparar y en la cascada, y respeta el silencio', async ({ page }) => {
  const guard = guardPage(page);
  // Observe real buffer starts, leaving the stereo musical sources out.
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.numberOfChannels === 1 && this.buffer.getChannelData(0).some(sample => sample !== 0))
        performance.mark('foley');
      start.apply(this, args);
    };
  });
  const starts = () => page.evaluate(() => performance.getEntriesByName('foley').length);
  await page.goto(url);
  await waitForGameReady(page);
  await page.locator('#sound').click();
  await page.locator('#start').click();
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 5600);
  expect(await starts()).toBe(0);
  await triggerGameAction(page, 'home');
  await page.locator('#sound').click();
  await load(page, 1);
  await triggerGameAction(page, 'aim', 0);
  await triggerGameAction(page, 'fire');
  expect(await starts()).toBe(1);
  await advanceGameTime(page, 4850);
  expect((await read(page)).cascading).toBe(true);
  const hits = await starts();
  await advanceGameTime(page, 167);
  expect(await starts()).toBeGreaterThan(hits);
  guard.assertNoErrors();
});

test('M3 · los 40 cromos y el compañero elegido en los cinco mapas', async ({ page }) => {
  const guard = guardPage(page);
  // A complete save lets us inspect every atlas cell. The campaign tests
  // above earn their own stickers through real shots and guardian rescues.
  await page.addInitScript(key => {
    const records = Object.fromEntries(Array.from({ length: 40 }, (_, i) =>
      [i + 1, { stars: 3, score: 8000, gift: 2 }]));
    localStorage.setItem(key, JSON.stringify({ records, skin: 1 }));
  }, saveKey);
  await page.goto(url);
  await waitForGameReady(page);
  expect(await read(page)).toMatchObject({ unlocked: 40, stickers: 40 });
  const hosts = new Set<number>();
  for (let world = 1; world <= 5; world++) {
    await page.locator('[data-world="' + world + '"]').click();
    await expect(page.locator('#friend')).toBeVisible();
    hosts.add(await page.locator('#host').evaluate(node => {
      const canvas = node as HTMLCanvasElement;
      const frame = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      return frame.data.reduce((sum, channel) => sum + channel, 0);
    }));
    await expect(page.locator('[data-level]:enabled')).toHaveCount(8);
    if (world === 4) await shot(page, 'm3-mapa-completo');
    await page.locator('#book').click();
    await expect(page.locator('[data-skin]:enabled')).toHaveCount(8);
    await page.locator('[data-skin="' + world * 8 + '"]').click();
    expect((await read(page)).skin).toBe(world * 8);
    await shot(page, 'm3-album-' + world);
    await page.locator('#home').click();
  }
  expect(hosts.size).toBe(5);
  guard.assertNoErrors();
});

test('M4 · tres guías, reserva por nivel, derrota, reintento y persistencia', async ({ page }) => {
  const guard = guardPage(page);
  await page.goto(url);
  await waitForGameReady(page);
  await expect(page.locator('[data-difficulty="peque"]')).toHaveAttribute('aria-pressed', 'true');
  await shot(page, 'm4-menu-difficulty-duel');
  const guides: number[] = [];
  for (const [difficulty, ballsLeft] of [['peque', 12], ['aventurero', 40], ['maestro', 25]] as const) {
    await page.locator('[data-difficulty="' + difficulty + '"]').click();
    await page.reload();
    await waitForGameReady(page);
    expect(await read(page)).toMatchObject({ scene: 'MENU', difficulty });
    await page.locator('#start').click();
    await triggerGameAction(page, 'aim', 0);
    const start = await read(page);
    guides.push(start.guide.length);
    expect(start).toMatchObject({ mode: 'campaign', ballsLeft, ready: true });
    await expect(page.locator('#rank')).toContainText(new RegExp(difficulty, 'i'));
    if (difficulty !== 'peque') {
      await advanceGameTime(page, 15000);
      expect(await read(page)).toMatchObject({ shots: 0, hint: false });
      const spent = await page.evaluate((count) => {
        const d = window.__GAME_DEBUG__!;
        for (let shot = 1; shot <= count; shot++) {
          d.triggerAction!('aim', 0);
          d.triggerAction!('fire');
          d.advanceTime(5600);
          const s = d.getState() as State;
          if (s.assisted || s.demonstrating || s.ballsLeft !== count - shot) throw Error('Ayuda en tiro ' + shot);
        }
        return d.getState() as State;
      }, ballsLeft);
      expect(spent).toMatchObject({ scene: 'GAME_OVER', ready: false, ballsLeft: 0, unlocked: 1, stickers: 0 });
      expect(spent.catches).toBeGreaterThan(0);
      await page.keyboard.press('Space');
      expect((await read(page)).shots).toBe(ballsLeft);
      if (difficulty === 'maestro') await shot(page, 'm4-maestro-reintentar');
      await page.getByRole('button', { name: 'Reintentar' }).click();
      expect(await read(page)).toMatchObject({ difficulty, scene: 'PLAYING', shots: 0, ballsLeft, phase: 1, score: 0 });
    }
    await page.locator('#home').click();
  }
  expect(guides[0]).toBeGreaterThan(guides[1]);
  expect(guides[1]).toBeGreaterThan(guides[2]);
  await triggerGameAction(page, 'setDifficulty', 'peque');
  await load(page, 3);
  const refill = await page.evaluate(() => {
    const d = window.__GAME_DEBUG__!;
    d.triggerAction!('selectPower', 'magnet');
    for (let i = 0; i < 65; i++) {
      const prev = d.getState() as State;
      d.triggerAction!('aim', 1.45);
      d.triggerAction!('fire');
      d.advanceTime(5600);
      const next = d.getState() as State;
      if (prev.ballsLeft === 1 && next.ballsLeft === 5) return next;
    }
  });
  expect(refill).toMatchObject({ difficulty: 'peque', ready: true, ballsLeft: 5 });
  guard.assertNoErrors();
});

test('M4 · la última bola de Maestro puede ganar y el récord se guarda por dificultad', async ({ page }) => {
  const guard = guardPage(page);
  await page.goto(url);
  await waitForGameReady(page);
  await triggerGameAction(page, 'setDifficulty', { difficulty: 'maestro' });
  await page.locator('#start').click();
  await triggerGameAction(page, 'aim', -1.1);
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 5600);
  const victory = await playUntil(page);
  expect(victory).toMatchObject({ scene: 'LEVEL_CLEAR', shots: 25, ballsLeft: 0, unlocked: 2, stickers: 1 });
  expect(victory.record).toEqual(victory.score);
  expect(victory.bonusScore).toBeGreaterThan(0);
  await page.reload();
  await waitForGameReady(page);
  await page.locator('[data-level="1"]').click();
  await expect(page.locator('#rank')).toContainText('Récord · ' + victory.score);
  await triggerGameAction(page, 'setDifficulty', 'aventurero');
  expect(await read(page)).toMatchObject({ record: 0, unlocked: 2, stickers: 1 });
  guard.assertNoErrors();
});

test('M4 · aceleración Magnus, muelles amortiguados, escudos y combos por mundo', async ({ page }) => {
  const guard = guardPage(page);
  await page.goto(url);
  await waitForGameReady(page);
  await load(page, 1);
  await triggerGameAction(page, 'aim', 0);
  await triggerGameAction(page, 'fire');
  await advanceGameTime(page, 250);
  const hit = await read(page);
  const mount = hit.springDisplacements.find(s => s.id === 1)!;
  const peg = hit.litPegs.find(p => p.id === mount.id)!;
  expect(mount.dy).toBeGreaterThan(3);
  expect(peg.y - peg.cy).toBeCloseTo(mount.dy, 5);
  await advanceGameTime(page, 100);
  const bounce = await read(page);
  const rebound = bounce.springDisplacements.find(s => s.id === mount.id)!;
  expect(rebound.dy).toBeLessThan(0);
  expect(Math.abs(rebound.dy)).toBeLessThan(mount.dy);
  const a = hit.balls[1], b = bounce.balls[1];
  expect(b.impacts).toBe(a.impacts);
  expect(b.spin).toBeGreaterThan(0);
  expect(b.spin).toBeLessThan(a.spin);
  expect(b.vx - a.vx).toBeCloseTo(-0.021 * a.spin * (a.vy + b.vy) * 0.05, 1);
  for (const level of [1, 9, 17, 25, 33]) {
    await load(page, level);
    await triggerGameAction(page, 'aim', level === 33 ? -1.38 : 0.14);
    await triggerGameAction(page, 'fire');
    await advanceGameTime(page, level === 33 ? 1184 : 800);
    const s = await read(page);
    expect(s.hits).toBeGreaterThan(1);
    if (level === 33) {
      expect(s.shields).toHaveLength(2);
      expect(Math.abs(s.shieldHit!.surfaceTangent)).toBeGreaterThan(10);
      expect(Math.abs(s.shieldHit!.impulse)).toBeGreaterThan(1);
      expect(Math.abs(s.magnusSpin)).toBeGreaterThan(3);
      expect(s.springDisplacements.some(m => Math.hypot(m.dx, m.dy) > 2)).toBe(true);
    }
    await shot(page, level === 33 ? 'm4-magnus-spring-board' : 'm4-combo-' + s.world);
  }
  guard.assertNoErrors();
});

test.describe('M4 · tablet compartida', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('Duelo 2P conserva tablero, alterna tras la cascada y suma seis tiros sin tocar el álbum', async ({ page }) => {
    const guard = guardPage(page);
    await page.goto(url);
    await waitForGameReady(page);
    await page.locator('[data-difficulty="aventurero"]').tap();
    await shot(page, 'm4-tablet-menu');
    await page.locator('[data-duel="2p"]').tap();
    const start = await read(page);
    expect(start).toMatchObject({ duelTurn: 1, duelScores: [0, 0], mode: '2p', ballsLeft: 6 });
    await page.locator('#fire').tap();
    await advanceGameTime(page, 4850);
    expect(await read(page)).toMatchObject({ duelTurn: 1, cascading: true, ready: false });
    await advanceGameTime(page, 750);
    const p2 = await read(page);
    expect(p2).toMatchObject({ ready: true, duelTurn: 2, duelScores: [p2.score, 0], lastTurnScore: p2.score });
    expect(p2.score).toBeGreaterThan(0);
    expect(p2.targetsRemaining).toBeLessThan(start.targetsRemaining);
    await expect(page.locator('#turn')).toHaveText('Turno de Jugador 2');
    await shot(page, 'm4-duel-2p');
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.locator('[data-power="giant"]').tap();
    await page.locator('#field').tap();
    await advanceGameTime(page, 450);
    await shot(page, 'm4-tablet');
    await advanceGameTime(page, 5200);
    const p1 = await read(page);
    expect(p1.duelTurn).toBe(1);
    expect(p1.duelScores[0]).toBe(p2.score);
    expect(p1.duelScores[1]).toBeGreaterThan(0);
    for (let n = 0; n < 4; n++) {
      await page.locator('#fire').tap();
      await advanceGameTime(page, 5600);
    }
    const end = await read(page);
    expect(end).toMatchObject({ scene: 'DUEL_OVER', ballsLeft: 0, shots: 6, unlocked: 1, stickers: 0 });
    expect(end.score).toEqual(end.duelScores[0] + end.duelScores[1]);
    await shot(page, 'm4-duel-final');
    await page.getByRole('button', { name: 'Revancha' }).tap();
    expect(await read(page)).toMatchObject({ mode: '2p', shots: 0, duelScores: [0, 0], duelTurn: 1 });
    await page.locator('#home').tap();
    await page.setViewportSize({ width: 390, height: 844 });
    await shot(page, 'm4-mobile-menu');
    await page.locator('[data-duel="2p"]').tap();
    await page.locator('#fire').tap();
    await advanceGameTime(page, 5600);
    await shot(page, 'm4-mobile-duel');
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#supply')).toBeVisible();
    await shot(page, 'm4-mobile-landscape');
    guard.assertNoErrors();
  });
});

test('M4 · Dino CPU ensaya ángulos, apunta a la vista, respeta la pausa y juega hasta el final', async ({ page }) => {
  const guard = guardPage(page);
  await page.goto(url);
  await waitForGameReady(page);
  await page.locator('[data-difficulty="maestro"]').click();
  await page.locator('[data-duel="cpu"]').click();
  await page.keyboard.press('Space');
  await advanceGameTime(page, 5600);
  const early = await read(page);
  expect(early).toMatchObject({ mode: 'cpu', duelTurn: 2, cpuAiming: true, ready: false, shots: 1 });
  await page.locator('#pause').click();
  await advanceGameTime(page, 3000);
  expect((await read(page)).angle).toBe(early.angle);
  await page.locator('#resume').click();
  await advanceGameTime(page, 1050);
  const plan = await read(page);
  expect(plan.cpuTrials).toBe(32);
  expect(plan.angle).not.toBeCloseTo(early.angle);
  await expect(page.locator('#fire')).toBeDisabled();
  await expect(page.locator('#turn')).toContainText('Dino CPU');
  await page.keyboard.press('Space');
  await triggerGameAction(page, 'aim', 1.23);
  await triggerGameAction(page, 'fire');
  expect(await read(page)).toMatchObject({ shots: 1, angle: plan.angle, duelScores: early.duelScores });
  await shot(page, 'm4-duel-cpu');
  await advanceGameTime(page, 550);
  expect(await read(page)).toMatchObject({ shots: 2, angle: plan.cpuAngle });
  await advanceGameTime(page, 5600);
  const next = await read(page);
  expect(next).toMatchObject({ duelTurn: 1, ready: true });
  expect(next.duelScores[1]).toBeGreaterThan(0);
  expect(next.duelScores[1]).toBe(plan.cpuExpectedScore);
  for (let i = 0; i < 2; i++) {
    await page.locator('#fire').click();
    await advanceGameTime(page, 13000);
  }
  expect(await read(page)).toMatchObject({ scene: 'DUEL_OVER', shots: 6, stickers: 0, unlocked: 1 });
  await triggerGameAction(page, 'startDuel', { mode: 'cpu', level: 33 });
  expect(await read(page)).toMatchObject({ mode: 'cpu', level: 33, duelTurn: 1, shots: 0 });
  guard.assertNoErrors();
});
