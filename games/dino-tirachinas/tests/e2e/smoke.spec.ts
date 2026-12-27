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
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-tirachinas-M2', 'screenshots');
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
  await captureScreenshot(page, join(shots, `m2-${name}.png`));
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

test('portada, mapa y castillos jefe', async ({ page }) => {
  const guard = await boot(page);
  expect((await state(page)).scene).toBe('MENU');
  await shot(page, 'menu-difficulty');
  await page.getByRole('button', { name: 'Silenciar' }).click();
  expect((await state(page)).muted).toBeTruthy();
  await page.locator('#volume').click();
  await page.locator('#castles').click();
  await expect(page.locator('.level')).toHaveCount(24);
  await shot(page, 'selector');
  for (const i of [8, 15, 16, 24]) {
    await page.locator('.level').nth(i - 1).click();
    const before = await state(page);
    expect(before).toMatchObject({ scene: 'PLAYING', level: i, world: Math.ceil(i / 8), panning: true, birdsLeft: 3 });
    expect(before.boss).toBe(i % 8 === 0);
    expect(before.bodies.filter(b => b.boss)).toHaveLength(Number(before.boss));
    expect(before.cameraX).toBeGreaterThan(300);
    await advance(page, 4000);
    expect((await state(page)).cameraX).toBe(0);
    if (i === 15) await shot(page, 'mechanisms-rope-balloon');
    if (i === 24) await shot(page, 'boss-castle');
    await page.locator('#choose').click();
  }
  guard.assertNoErrors();
});

test('24 castillos y 128 semillas sin daño ni deriva al arrancar con gravedad', async ({ page }) => {
  const guard = await boot(page);
  const stats = await page.evaluate(() => {
    const d = window.__GAME_DEBUG__!;
    const read = () => d.getState() as ReturnType<Game['snapshot']>;
    const layouts = new Set<string>();
    const unstable: string[] = [];
    for (let i = 1; i <= 152; i++) {
      if (i <= 24) d.loadLevel!(i);
      else d.triggerAction!('startInfinite', { seed: i });
      const before = read();
      layouts.add(JSON.stringify(before.bodies));
      d.advanceTime(7000);
      const settled = read();
      d.advanceTime(1000);
      const after = read();
      if (before.targetsRemaining < 2 || before.targetsRemaining !== after.targetsRemaining ||
          after.scene !== 'PLAYING' || after.score !== 0 || after.constraints.length !== before.constraints.length ||
          settled.bodies.length !== before.bodies.length || after.bodies.length !== before.bodies.length ||
          after.bodies.some((b, k) =>
            b.life !== before.bodies[k].life || !Number.isFinite(b.x + b.y + b.angle) ||
            Math.hypot(b.x - before.bodies[k].x, b.y - before.bodies[k].y) > 3.5 ||
            Math.abs(b.angle) > .1 || Math.abs(b.angle - settled.bodies[k].angle) > .001 ||
            Math.hypot(b.x - settled.bodies[k].x, b.y - settled.bodies[k].y) > .05))
        unstable.push(i <= 24 ? 'nivel ' + i : 'semilla ' + i);
    }
    return { count: layouts.size, unstable };
  });
  expect(stats).toEqual({ count: 152, unstable: [] });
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
  expect((await state(page)).spring.x).toBeCloseTo(-107);
  await advance(page, 100);
  expect((await state(page)).spring.x).toBeGreaterThan(0);
  await advance(page, 400);
  const mid = await state(page);
  expect(mid.projectiles[0].x).toBeCloseTo(168 + 107 * .163 * 30, 2);
  expect(mid.projectiles[0].y).toBeCloseTo(482 - 64 * .163 * 30 + .2 * 30 ** 2, 2);
  expect(mid.cameraX).toBeGreaterThan(0);
  expect(mid.zoom).toBeLessThan(1);
  expect(Math.abs(mid.spring.x)).toBeLessThan(2);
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
  for (const id of [9, 17, 24]) {
    await load(page, id);
    await act(page, 'pull', id === 9 ? { x: -99, y: 46 } : { x: -100, y: 99 });
    await act(page, 'launch');
    await advance(page, id === 9 ? 350 : 650);
    await act(page, 'activateAbility');
    await act(page, 'activateAbility');
    const air = await state(page);
    expect(air).toMatchObject({ activeHero: id === 9 ? 'raptor' : 'estego', birdsLeft: 2, abilityUsed: true });
    await advance(page, 100);
    const power = await state(page);
    if (id === 9) {
      expect(power.projectiles).toHaveLength(3);
      expect(power.projectiles[2].y - power.projectiles[1].y).toBeGreaterThan(70);
    } else if (id === 17) expect(power.projectiles[0].y - air.projectiles[0].y).toBeGreaterThan(140);
    await advance(page, 5500);
    const result = await state(page);
    expect(result.scene).toBe('LEVEL_CLEAR');
    if (id === 24) {
      expect(result.detonations).toBe(5);
      expect(result.bodies.some(b => b.boss)).toBe(false);
    }
  }
  guard.assertNoErrors();
});

test('victoria, siguiente y estrellas persistentes', async ({ page }) => {
  const guard = await boot(page);
  await page.locator('#castles').click();
  await page.locator('.level').nth(10).click();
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
  expect((await state(page)).level).toBe(12);
  await page.reload();
  await waitForGameReady(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.arturo_dino_tirachinas_v1).stars[10])).toBe(3);
  await expect(page.locator('#total')).toHaveText('3/72');
  guard.assertNoErrors();
});

test.describe('tablet táctil', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('un dedo permite apuntar y activar el poder', async ({ page }) => {
    const guard = await boot(page);
    await page.locator('#cover [data-difficulty=aventurero]').tap();
    await page.locator('#play-now').tap();
    await page.locator('[data-hero=trini]').tap();
    await advance(page, 2100);
    await shot(page, 'tablet');
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 238, y: 450 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 504 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await advance(page, 300);
    await page.touchscreen.tap(540, 300);
    const dash = await state(page);
    expect(dash).toMatchObject({ activeHero: 'trini', abilityUsed: true, birdsLeft: 4 });
    expect(dash.bodies.find(b => b.kind === 'hero')).toMatchObject({ vx: 33, vy: 0 });
    guard.assertNoErrors();
  });
});

function playLevels(campaign: boolean) {
  const d = window.__GAME_DEBUG__!;
  const read = () => d.getState() as ReturnType<Game['snapshot']>;
  const levels = [];
  for (let id = 1; id <= (campaign ? 24 : 1); id++) {
    if (campaign) d.loadLevel!(id);
    d.advanceTime(2200);
    // In the cavern, cut the cord above the powder room first.
    type Shot = [string, number, number, number];
    const first: Shot = id === 15 ? ['rex', -100, 104, 0] : ['raptor', -99, 46, 350];
    const second: Shot = id === 15 ? ['raptor', -99, 46, 350] : ['rex', -111, 51, 630];
    const volley: Shot[] = [first, second, ['huevo', -104, 95, 850]];
    for (const [hero, x, y, ms] of volley) {
      if (read().scene !== 'PLAYING') break;
      d.triggerAction!('selectHero', hero);
      d.triggerAction!('pull', { x, y });
      d.triggerAction!('launch');
      if (ms > 0) {
        d.advanceTime(ms);
        d.triggerAction!('activateAbility');
      }
      d.advanceTime(6000);
    }
    const { level, scene, shots, targetsRemaining, stars } = read();
    levels.push({ level, scene, shots, targetsRemaining, stars });
  }
  return levels;
}

test('campaña completa sin atajos en Peque y Maestro', async ({ page }) => {
  const guard = await boot(page);
  for (const difficulty of ['peque', 'maestro']) {
    await act(page, 'setDifficulty', difficulty);
    const results = await page.evaluate(playLevels, true);

    for (const result of results) {
      expect(result, difficulty + ' · ' + result.level).toMatchObject({ scene: 'LEVEL_CLEAR', targetsRemaining: 0 });
      expect(result.shots).toBeGreaterThan(0);
      expect(result.stars).toBe(difficulty === 'peque' ? 3 : 4 - result.shots);
    }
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
  expect(rescue).toMatchObject({ scene: 'PLAYING', birdsLeft: 3, ready: true, activeHero: 'huevo' });
  expect(rescue.cameraX).toBe(0);
  expect(rescue.bodies.map(b => b.life)).toEqual(before.bodies.map(b => b.life));
  await act(page, 'clearLevel');
  await advance(page, 1400);
  expect((await state(page)).scene).toBe('LEVEL_CLEAR');
  guard.assertNoErrors();
});

test('tablet vertical y cambio de orientación', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  const guard = await boot(page);
  await shot(page, 'portrait-menu');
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
  await load(page, 9);
  await advance(page, 100);
  await expect.poll(async () => (await state(page)).bgmSource).toBe('bgm_world1');
  await act(page, 'clearLevel');
  await advance(page, 1400);
  await expect.poll(async () => (await state(page)).bgmSource).toBe('bgm_win');
  await load(page, 17);
  await advance(page, 100);
  expect((await state(page)).bgmSource).toBe('synth');
  guard.assertNoErrors();
});

async function fire(page: Page, x: number, y: number, frames: number) {
  await act(page, 'pull', { x, y });
  await act(page, 'launch');
  await advance(page, frames * 1000 / 60);
  return state(page);
}

test('rotura en dos cuerpos, inercia, pausa de impacto y expresiones', async ({ page }) => {
  const guard = await boot(page);
  await load(page, 1);
  expect((await state(page)).bodies.filter(b => b.kind === 'target').every(b => b.mood === 'tease')).toBe(true);
  const contact = await fire(page, -107, 64, 39);
  expect(contact).toMatchObject({ hitstop: 2, fragments: 2, destroyed: 1 });
  expect(contact.bodies.some(b => b.mood === 'panic')).toBe(true);
  const halves = contact.bodies.filter(b => b.fragment);
  expect(halves.map(b => [b.kind, b.w])).toEqual([['wood', 97], ['wood', 97]]);
  expect(halves[0].spin).not.toEqual(halves[1].spin);
  await advance(page, 33);
  expect((await state(page)).bodies).toEqual(contact.bodies);
  await advance(page, 250);
  const falling = await state(page);
  expect(falling.bodies.some(b => b.mood === 'dizzy')).toBe(true);
  expect(falling.bodies.some(b => b.fragment && Math.abs(b.angle) > .1)).toBe(true);
  await shot(page, 'fracture-impact');
  guard.assertNoErrors();
});

test('eficacia por material, tres grados de grieta y fractura de piedra', async ({ page }) => {
  const guard = await boot(page);
  for (const [level, frame, hero, other] of [
    [1, 39, 'rex', 'raptor'], [9, 40, 'raptor', 'rex'], [19, 38, 'estego', 'raptor'],
  ] as const) {
    await act(page, 'setDifficulty', level === 9 ? 'maestro' : 'peque');
    for (const name of [hero, other]) {
      await load(page, level);
      await advance(page, 2200);
      await act(page, 'selectHero', { hero: name });
      const hit = await fire(page, -100, 37, frame);
      expect(hit.hitstop).toBe(2);
      if (name === hero) {
        expect(hit.destroyed).toBeGreaterThan(0);
        if (hero === 'estego') expect(hit.bodies.filter(b => b.fragment && b.kind === 'stone')).toHaveLength(2);
      } else {
        expect(hit.destroyed).toBe(0);
        expect(hit.bodies.some(b => b.cracks === (level === 19 ? 1 : 3))).toBe(true);
      }
    }
  }
  await load(page, 19);
  await act(page, 'selectHero', 'trini');
  expect((await fire(page, -100, 37, 38)).bodies.some(b => b.cracks === 2)).toBe(true);
  guard.assertNoErrors();
});

test('un tiro corta la cuerda, pincha los globos y deja caer la plataforma', async ({ page }) => {
  const guard = await boot(page);
  await load(page, 15);
  await act(page, 'selectHero', 'rex');
  const before = await state(page);
  expect(before.constraints.map(link => link.type)).toEqual(['rope', 'pin', 'lift', 'lift']);
  const cut = await fire(page, -100, 104, 40);
  expect(cut.constraints.some(link => link.type === 'rope')).toBe(false);
  expect(cut.bodies.find(b => b.shape === 'wheel')!.vy).toBeGreaterThan(0);
  await advance(page, 200);
  expect((await state(page)).constraints.filter(link => link.type === 'lift')).toHaveLength(1);
  await advance(page, 333);
  const drop = await state(page);
  expect(drop.detonations).toBe(1);
  expect(drop.bodies.some(b => b.kind === 'balloon')).toBe(false);
  expect(drop.bodies.find(b => b.w === 186 && b.kind === 'wood')!.y).toBeGreaterThan(362);
  guard.assertNoErrors();
});

test('balancín anclado, plataforma de goma y Bomba Huevo', async ({ page }) => {
  const guard = await boot(page);
  await load(page, 12);
  await act(page, 'selectHero', 'rex');
  const swing = await fire(page, -102, 72, 88);
  const pivot = swing.constraints.find(link => link.type === 'pivot')!;
  expect(pivot.b.x).toBeCloseTo(pivot.a.x, 1);
  expect(pivot.b.y).toBeCloseTo(pivot.a.y, 1);
  expect(Math.abs(swing.bodies.find(b => b.kind === 'stone')!.angle)).toBeGreaterThan(.07);
  await load(page, 19);
  await act(page, 'selectHero', 'rex');
  const bounce = await fire(page, -90, 26, 34);
  expect(bounce.bodies.find(b => b.kind === 'hero')!.vy).toBeLessThan(-8);
  await load(page, 17);
  await page.getByRole('button', { name: 'Bomba Huevo' }).click();
  const armed = await fire(page, -100, 99, 39);
  await act(page, 'selectHero', 'rex');
  await act(page, 'activateAbility');
  await advance(page, 100);
  const dive = await state(page);
  expect(dive).toMatchObject({ activeHero: 'huevo', abilityUsed: true });
  expect(dive.projectiles[0].y - armed.projectiles[0].y).toBeGreaterThan(120);
  await advance(page, 300);
  const blast = await state(page);
  expect(blast.bodies.find(b => b.kind === 'hero')!.life).toBe(0);
  expect(blast.destroyed).toBeGreaterThan(2);
  guard.assertNoErrors();
});

test('migración, ajustes persistentes, tiros limitados y reintento', async ({ page }) => {
  const guard = await boot(page);
  await page.evaluate(() => localStorage.setItem('arturo_dino_tirachinas_v1',
    JSON.stringify({ stars: [3, 0, 0, 2, 0, 0, 0, 0, 1] })));
  await page.reload();
  await waitForGameReady(page);
  await expect(page.locator('#total')).toHaveText('6/72');
  expect((await state(page)).gilded).toBe(true);
  await page.locator('#cover [data-difficulty=aventurero]').click();
  await expect(page.locator('#total')).toHaveText('0/72');
  await page.locator('#play-now').click();
  const adventure = await state(page);
  expect(adventure).toMatchObject({ difficulty: 'aventurero', birdsLeft: 5 });
  expect(adventure.bodies.find(b => b.kind === 'target')!.life).toBe(4);
  await page.locator('#choose').click();
  await page.locator('#atlas [data-difficulty=maestro]').click();
  await page.reload();
  await waitForGameReady(page);
  const save = await page.evaluate(() => JSON.parse(localStorage.arturo_dino_tirachinas_v1));
  expect(save.stars).toHaveLength(24);
  expect([save.stars[0], save.stars[8], save.stars[23]]).toEqual([3, 2, 1]);
  await page.locator('#play-now').click();
  const master = await state(page);
  expect(master).toMatchObject({ difficulty: 'maestro', birdsLeft: 3 });
  expect(master.bodies.find(b => b.kind === 'target')!.life).toBe(6);
  for (let i = 0; i < 3; i++) await fire(page, -20, 8, 360);
  await act(page, 'grantExtraBirds');
  expect(await state(page)).toMatchObject({ scene: 'GAME_OVER', birdsLeft: 0, shots: 3 });
  await shot(page, 'retry');
  await page.getByRole('button', { name: 'Reintentar' }).click();
  expect(await state(page)).toMatchObject({ scene: 'PLAYING', level: 1, shots: 0, birdsLeft: 3 });
  guard.assertNoErrors();
});

test('Castillos Infinitos reproducibles, avance, racha y récord independiente', async ({ page }) => {
  const guard = await boot(page);
  await page.locator('#infinite').click();
  const initial = await state(page);
  expect(initial).toMatchObject({ mode: 'infinite', infiniteStreak: 0, seed: 12345 });
  await act(page, 'startInfinite', { seed: 12346 });
  expect((await state(page)).bodies).not.toEqual(initial.bodies);
  await act(page, 'startInfinite');
  expect((await state(page)).bodies).toEqual(initial.bodies);
  for (let i = 1; i <= 2; i++) {
    const [result] = await page.evaluate(playLevels, false);
    expect(result.shots).toBeGreaterThan(0);
    expect(await state(page)).toMatchObject({ scene: 'LEVEL_CLEAR', infiniteStreak: i, infiniteBest: i });
    await page.locator('#continue').click();
    await advance(page, 2500);
    expect((await state(page)).seed).not.toBe(initial.seed);
  }
  await shot(page, 'infinite-mode');
  await page.locator('#restart').click();
  expect(await state(page)).toMatchObject({ infiniteStreak: 0, infiniteBest: 2 });
  await expect(page.locator('#chapter')).toContainText('Racha 0');
  await page.reload();
  await waitForGameReady(page);
  await expect(page.locator('#total')).toHaveText('0/72');
  await page.locator('#infinite').click();
  expect(await state(page)).toMatchObject({ infiniteStreak: 0, infiniteBest: 2 });
  guard.assertNoErrors();
});

test('controles en móvil horizontal y consejo de selección', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const guard = await boot(page);
  await page.locator('#cover [data-difficulty=aventurero]').click();
  await load(page, 16);
  await advance(page, 2300);
  await page.locator('[data-hero=estego]').click();
  await expect(page.locator('#prompt')).toHaveText('Estego rompe piedra');
  await shot(page, 'mobile');
  for (const [left, right] of [['#chapter', '#turns'], ['#roster', '#prompt']]) {
    const a = (await page.locator(left).boundingBox())!;
    const b = (await page.locator(right).boundingBox())!;
    expect(a.x + a.width).toBeLessThan(b.x);
  }
  guard.assertNoErrors();
});
