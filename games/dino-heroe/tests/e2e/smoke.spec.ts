import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import type { ViteDevServer } from 'vite';
import {
  advanceGameTime, attachErrorGuards, captureScreenshot, getGameState,
  triggerGameAction, waitForGameReady,
} from '@arturo/qa-harness';
import type { Battle } from '../../src/battle';

const PORT = 4273;
const URL = `http://127.0.0.1:${PORT}/?testMode=true&seed=12345`;
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-heroe-M3', 'screenshots');
let server: ViteDevServer;
test.beforeAll(async () => {
  const { createServer } = await import('vite');
  server = await createServer({
    root: join(process.cwd(), 'games', 'dino-heroe'), configLoader: 'runner', cacheDir: 'node_modules/.vite',
    server: { host: '127.0.0.1', port: PORT, strictPort: true },
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });
test.use({ hasTouch: true });

type State = ReturnType<Battle['state']> & {
  survivalRecord: { seconds: number; score: number };
  backing: string; audioFailed: number; completed: number[]; stickers: number[]; muted: boolean; selected: number;
  screenTargets: { x: number; y: number }[]; screenBalloons: { x: number; y: number }[];
};
const state = async (page: Page) => await getGameState(page) as State;
const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).tap();
const load = (page: Page, n: number) => page.evaluate(level => window.__GAME_DEBUG__!.loadLevel!(level), n);

async function shot(page: Page, name: string) {
  const clipped = await page.evaluate(async () => {
    await Promise.all([...document.images].map(img => img.decode()));
    await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity)
      .map(a => a.finished.catch(() => { })));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const buttons = [...document.querySelectorAll('button:not(:disabled),a')];
    return buttons.filter((el, i) => {
      const r = el.getBoundingClientRect();
      const overlap = buttons.slice(i + 1).some(other => {
        const o = other.getBoundingClientRect();
        return Math.min(r.right, o.right) - Math.max(r.left, o.left) > 2 &&
          Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 2;
      });
      return r.width > 0 && (overlap || r.left < -2 || r.top < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2 || r.width < 71 || r.height < 71);
    }).map(el => el.getAttribute('aria-label') ?? el.textContent);
  });
  await captureScreenshot(page, join(SHOT_DIR, name + '.png'));
  expect(clipped, 'Botones recortados, superpuestos o demasiado pequeños').toEqual([]);
}
async function openGame(page: Page) {
  const guard = attachErrorGuards(page);
  const loaded = new Set<string>();
  page.on('console', msg => {
    if (msg.type() === 'warning' && /WebGL.*(error|invalid|fail)/i.test(msg.text())) guard.errors.push(msg.text());
  });
  page.on('response', r => { if (r.ok()) loaded.add(r.url()); });
  page.on('requestfailed', r => guard.errors.push(r.url() + ' ' + r.failure()?.errorText));
  await page.goto(URL);
  await waitForGameReady(page);
  const manifest = await page.evaluate(async () => (await fetch('./assets/asset-manifest.json')).json());
  const assets = ['spr_paper_crystal', 'spr_paper_egg'];
  for (let i = 0; i < 5; i++) assets.push('bg_paper_world' + i, 'spr_paper_host' + i);
  for (const id of assets) {
    const entry = manifest.assets.find((entry: { id: string }) => entry.id === id);
    expect(entry, id).toBeDefined();
    expect(loaded.has(new globalThis.URL(entry.path, URL).href), id).toBe(true);
  }
  expect((await state(page)).audioFailed).toBe(0);
  return guard;
}

// Only move the stick and pick available cards. No victory or boss shortcut.
async function play(page: Page, until: 'boss' | 'win' | 'card' | 'chapter') {
  return page.evaluate(stop => {
    const debug = window.__GAME_DEBUG__!;
    for (let i = 0; i < 950; i++) {
      const current = debug.getState() as State;
      if (current.scene === 'LEVEL_CLEAR' || (stop === 'boss' && current.warnings > 0 && current.scene === 'PLAYING') ||
        (stop === 'chapter' && current.chapter >= 1 && current.scene === 'PLAYING') ||
        (stop === 'card' && current.scene === 'UPGRADE')) return current;
      if (current.scene === 'UPGRADE') debug.triggerAction!('chooseUpgrade', current.choices[0]);
      const x = current.target.x - current.player.x, y = current.target.y - current.player.y;
      const d = Math.hypot(x, y) || 1;
      debug.triggerAction!('move', { x: x / d, y: y / d });
      debug.advanceTime(400);
    }
    throw new Error('No se llegó al objetivo ' + stop);
  }, until);
}

for (const [width, height] of [[1280, 720], [1024, 768], [768, 1024], [390, 844]]) {
  const size = width + 'x' + height;
  test(size + ' · tacto, juego, álbum, desbloqueo, guardado y cinco jefes', async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height });
    const guard = await openGame(page);
    expect((await state(page)).scene).toBe('MENU');
    await expect(page.locator('.cast .host')).toHaveCount(4);
    await shot(page, width === 1280 ? 'm2-menu' : size + '-inicio');
    await tap(page, 'Jugar');
    await expect(page.locator('.isle')).toHaveCount(5);
    await expect(page.getByTestId('stage-2')).toBeDisabled();
    await shot(page, size + '-mapa');
    await tap(page, 'Castillo del Rey Rex');
    await expect(page.getByTestId('stage-15')).toBeDisabled();
    await tap(page, 'Pradera Soleada');
    await page.getByTestId('stage-1').tap();
    const start = await state(page);
    expect(start).toMatchObject({ level: 1, scene: 'PLAYING', mission: 'rescue' });
    await shot(page, size + '-rescate');
    const session = await page.context().newCDPSession(page);
    const x = Math.floor(width * .24), y = Math.floor(height * .73);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + 65, y: y + 17 }] });
    await advanceGameTime(page, 920);
    expect((await state(page)).player.x).toBeGreaterThan(start.player.x + 150);
    expect((await state(page)).rescues).toBe(1);
    await shot(page, width === 1024 ? 'm2-tablet' : size + '-joystick');
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await tap(page, 'Pausa');
    const paused = await state(page);
    expect(paused.scene).toBe('PAUSED');
    if (width === 390) await shot(page, 'm2-mobile-pausa');
    await advanceGameTime(page, 3200);
    expect(await state(page)).toEqual(paused);
    await tap(page, 'Seguir');
    await page.touchscreen.tap(x, y);
    await advanceGameTime(page, 950);
    expect((await state(page)).player.x).toBeGreaterThan(paused.player.x + 90);
    const up = await play(page, 'card');
    expect(up.choices).toHaveLength(3);
    await expect(page.locator('.card .medal')).toHaveCount(3);
    await shot(page, width === 1280 ? 'm2-upgrade' : size + '-poderes');
    await page.locator('.card').first().tap();
    expect((await state(page)).powers[up.choices[0]]).toBe(up.powers[up.choices[0]] + 1);
    const won = await play(page, 'win');
    expect(won).toMatchObject({ scene: 'LEVEL_CLEAR', level: 1, completed: [1], stickers: [0, 1, 2] });
    expect(won.friends).toBeGreaterThan(50);
    await shot(page, size + '-cofre');
    await tap(page, 'Abrir cofre');
    await shot(page, size + '-premios');
    await tap(page, 'Mapa');
    await expect(page.getByTestId('stage-2')).toBeEnabled();
    await tap(page, 'Álbum');
    await expect(page.locator('.book button:enabled')).toHaveCount(3);
    await shot(page, size + '-album');
    await tap(page, 'Pipa');
    await tap(page, 'Cerrar');
    await tap(page, 'Volver');
    await tap(page, 'Nido');
    await page.locator('[data-act="hero-1"]').tap();
    await shot(page, size + '-nido');
    await tap(page, 'Silenciar');
    await page.getByRole('button', { name: 'Activar sonido' }).locator('img').evaluate(img => (img as HTMLImageElement).decode());
    await page.reload();
    await waitForGameReady(page);
    expect(await state(page)).toMatchObject({ completed: [1], selected: 1, muted: true, stickers: [0, 1, 2] });
    await tap(page, 'Jugar');
    await expect(page.getByTestId('stage-2')).toBeEnabled();
    const bosses = new Set<string | null>();
    for (const n of [3, 6, 9, 12, 15]) {
      await load(page, n);
      expect((await state(page)).hero).toBe(1);
      const boss = await play(page, 'boss');
      expect(boss).toMatchObject({ scene: 'PLAYING', bossActive: true, level: n, mission: 'boss' });
      const hud = (await page.locator('.hudbody').boundingBox())!;
      for (const gift of boss.screenTargets) {
        expect(gift.x).toBeGreaterThan(22);
        expect(gift.x).toBeLessThan(width - 22);
        expect(gift.y).toBeGreaterThan(hud.y + hud.height + 16);
        expect(gift.y).toBeLessThan(height - 16);
      }
      bosses.add(boss.boss);
      await expect(page.locator('.bossbar')).toBeVisible();
      await shot(page, size + '-jefe-' + n / 3);
      if (width === 1280 && n === 15) {
        const firstHug = await page.evaluate(() => {
          const debug = window.__GAME_DEBUG__!;
          for (let i = 0; i < 1500; i++) {
            const s = debug.getState() as State;
            if (s.hugs === 1) return s;
            if (s.scene === 'UPGRADE') debug.triggerAction!('chooseUpgrade', s.choices[0]);
            debug.triggerAction!('move', { x: s.target.x - s.player.x, y: s.target.y - s.player.y });
            debug.advanceTime(1000 / 60);
          }
          throw new Error('No llegó al primer abrazo');
        });
        expect(firstHug.impacts.find(i => i.boss)).toMatchObject({ frozen: true, flash: true, stop: 7 });
        await advanceGameTime(page, 100);
        expect((await state(page)).impacts.find(i => i.boss)).toMatchObject({ frame: 6, frozen: true, flash: false });
        await advanceGameTime(page, 1000 / 60);
        expect((await state(page)).impacts.find(i => i.boss)).toMatchObject({ frame: 7, frozen: false });
        const next = await state(page);
        await triggerGameAction(page, 'move', { x: next.target.x - next.player.x, y: next.target.y - next.player.y });
        await advanceGameTime(page, 1130);
        await triggerGameAction(page, 'stopMove');
        for (let i = 0; i < 45 && (await state(page)).warnings === firstHug.warnings; i++) await advanceGameTime(page, 100);
        expect((await state(page)).warnings).toBeGreaterThan(firstHug.warnings);
        await shot(page, 'm2-boss');
      }
      expect(await play(page, 'win')).toMatchObject({ scene: 'LEVEL_CLEAR', hugs: 3, bossActive: false });
    }
    expect(bosses.size).toBe(5);
    await shot(page, size + '-final');
    const parade = (await page.locator('.parade').boundingBox())!;
    const controls = (await page.locator('.win > .row').last().boundingBox())!;
    expect(controls.y + controls.height).toBeLessThan(parade.y);
    guard.assertNoErrors();
  });
}

test('datos corruptos, teclado, mano al dejar de tocar y cambio de orientación', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('arturo_dino_heroe_v2', '{?'));
  const guard = await openGame(page);
  expect((await state(page)).completed).toEqual([]);
  await load(page, 5);
  await advanceGameTime(page, 8050);
  expect((await state(page)).hand).toBe(true);
  await expect(page.locator('.guidance')).toBeVisible();
  await page.keyboard.down('d');
  await advanceGameTime(page, 450);
  await page.keyboard.up('d');
  const moved = await state(page);
  expect(moved.player.x).toBeGreaterThan(50);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.locator('canvas')).toHaveAttribute('width', '768');
  expect((await state(page)).player).toEqual(moved.player);
  await triggerGameAction(page, 'map');
  await tap(page, 'Nido');
  await page.locator('#reset').tap();
  await expect(page.locator('.adult')).toHaveCount(0);
  guard.assertNoErrors();
});

test('la reanudación conserva las mejoras y el borrado exige pulsación larga y confirmación', async ({ page }) => {
  const guard = await openGame(page);
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  const before = await play(page, 'chapter');
  expect(before.chapter).toBe(1);
  await page.locator('.quest > img').evaluate(img => (img as HTMLImageElement).decode());
  await page.reload();
  await waitForGameReady(page);
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  expect(await state(page)).toMatchObject({ chapter: 1, mission: 'garden', rescues: 9, companions: 3 });
  await tap(page, 'Pausa');
  await tap(page, 'Mapa');
  await tap(page, 'Nido');
  const area = (await page.locator('#reset').boundingBox())!;
  await page.mouse.move(area.x + area.width / 2, area.y + area.height / 2);
  await page.mouse.down();
  await expect(page.locator('.adult')).toBeVisible();
  await page.mouse.up();
  await tap(page, 'Borrar todo');
  expect(await state(page)).toMatchObject({ scene: 'MENU', completed: [], stickers: [] });
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  expect(await state(page)).toMatchObject({ chapter: 0, mission: 'rescue', rescues: 0 });
  guard.assertNoErrors();
});

test('sin tocar el juego elige cartas y termina la fase completa, sin saltarse misiones', async ({ page }) => {
  const guard = await openGame(page);
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  await advanceGameTime(page, 14000);
  const card = await state(page);
  expect(card.scene).toBe('UPGRADE');
  await advanceGameTime(page, 8100 - card.choiceTime * 1000);
  await expect(page.locator('.card .hint')).toBeVisible();
  expect((await state(page)).elapsedSeconds).toBe(card.elapsedSeconds);
  await advanceGameTime(page, 2200);
  expect((await state(page)).autoChoices).toBe(1);
  await advanceGameTime(page, 330000);
  const final = await state(page);
  expect(final).toMatchObject({ scene: 'LEVEL_CLEAR', chapter: 5, completed: [1], stickers: [0, 1, 2], rescues: 9 });
  expect(final.autoChoices).toBe(final.xpLevel - 1);
  expect(final.elapsedSeconds).toBeLessThan(360);
  guard.assertNoErrors();
});

test('la carta pendiente y el progreso de la siguiente fase sobreviven al recargar y repetir', async ({ page }) => {
  const guard = await openGame(page);
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  const card = await play(page, 'card');
  await page.locator('.choices img').evaluateAll(imgs => Promise.all(imgs.map(img => (img as HTMLImageElement).decode())));
  await page.reload();
  await waitForGameReady(page);
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  expect(await state(page)).toMatchObject({ scene: 'UPGRADE', choices: card.choices, chapterDone: card.chapterDone, powers: card.powers });
  await page.locator('.card').last().tap();
  await play(page, 'win');
  await tap(page, 'Siguiente fase');
  const partial = await play(page, 'chapter');
  await tap(page, 'Pausa');
  await tap(page, 'Mapa');
  await page.getByTestId('stage-1').tap();
  await play(page, 'win');
  await tap(page, 'Siguiente fase');
  expect(await state(page)).toMatchObject({ level: 2, chapter: partial.chapter, chapterDone: partial.chapterDone, powers: partial.powers, player: partial.player });
  guard.assertNoErrors();
});

test('móvil apaisado, globos musicales y regreso al mapa', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  const guard = await openGame(page);
  await tap(page, 'Jugar');
  await shot(page, '844x390-mapa');
  await load(page, 2);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 125, y: 295 }] });
  const reachable = (p: { x: number; y: number }) => p.x > 40 && p.x < 804 && p.y > 136 && p.y < 365;
  for (let i = 0; i < 40 && !(await state(page)).screenBalloons.some(reachable); i++) await advanceGameTime(page, 100);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const before = await state(page);
  const point = before.screenBalloons.find(reachable);
  expect(point).toBeDefined();
  await shot(page, '844x390-globos');
  await page.touchscreen.tap(Math.round(point!.x), Math.round(point!.y));
  expect((await state(page)).pops).toBe(before.pops + 1);
  await tap(page, 'Pausa');
  await tap(page, 'Mapa');
  await tap(page, 'Nido');
  await shot(page, '844x390-nido');
  guard.assertNoErrors();
});

test('inercia, resorte, impacto local de dos fotogramas blancos y succión de cristales', async ({ page }) => {
  const guard = await openGame(page);
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  const frames = async (n: number) => {
    await advanceGameTime(page, n * 1000 / 60);
    return state(page);
  };
  await page.keyboard.down('ArrowRight');
  const first = await frames(1), running = await frames(24);
  expect(first.velocity.x).toBeGreaterThan(0);
  expect(running.velocity.x).toBeGreaterThan(3 * first.velocity.x);
  expect(running.lookAhead.x).toBeGreaterThan(30);
  expect(running.cape).not.toEqual(first.cape);
  expect(running.lift).toBeGreaterThan(0);
  await page.keyboard.up('ArrowRight');
  const braking = await frames(1);
  expect(braking.player.x).toBeGreaterThan(running.player.x);
  expect(braking.velocity.x).toBeLessThan(running.velocity.x);
  expect(braking.dust).toBe(true);
  expect(Math.abs((await frames(24)).velocity.x)).toBeLessThan(1);

  await load(page, 1);
  await triggerGameAction(page, 'moveRight');
  const before = await frames(93);
  expect(before.impacts).toHaveLength(0);
  const hit = await frames(1);
  expect(hit.effects).toContain('bolt');
  expect(hit.trauma).toBeGreaterThan(0);
  expect(hit.impacts[0]).toMatchObject({ frame: 0, flash: true, frozen: true, scale: 1.12, stop: 3 });
  const held = await frames(1);
  expect(held.player.x).toBeGreaterThan(hit.player.x);
  expect(held.impacts[0]).toMatchObject({ flash: true, frozen: true });
  expect(Math.hypot(held.impacts[0].offset.x, held.impacts[0].offset.y)).toBe(0);
  expect((await frames(1)).impacts[0]).toMatchObject({ flash: false, frozen: true });
  const bounce = await frames(1);
  const { offset, angle, frozen, stretch } = bounce.impacts[0];
  expect(frozen).toBe(false);
  expect(offset.x * Math.cos(angle) + offset.y * Math.sin(angle)).toBeGreaterThan(0);
  expect(stretch).toBeGreaterThan(0);
  expect(bounce.drops[0].x).toBeLessThan(hit.drops[0].x);
  await triggerGameAction(page, 'stopMove');
  const action = await frames(10);
  expect(action.effects).toContain('bolt');
  await shot(page, 'm2-world1-pradera');
  const suction = await frames(16);
  expect(suction.drops[0].x).toBeGreaterThan(action.drops[0].x);
  expect((await frames(26)).xp).toBeGreaterThan(hit.xp);
  expect((await state(page)).audioFailed).toBe(0);
  guard.assertNoErrors();
});

test('M3 · dificultad persistente, aviso, invulnerabilidad, derrota y reintento', async ({ page }) => {
  test.setTimeout(120000);
  const guard = await openGame(page);
  await tap(page, 'Aventurero');
  await shot(page, 'm3-menu-modes');
  await page.reload();
  await waitForGameReady(page);
  expect(await state(page)).toMatchObject({ difficulty: 'aventurero', hp: 5, maxHp: 5 });
  await tap(page, 'Arena');
  await advanceGameTime(page, 1600);
  const warning = await state(page);
  expect(warning.mode).toBe('survival');
  expect(warning.hp).toBe(5);
  expect(warning.danger.length).toBeGreaterThan(0);
  await advanceGameTime(page, 200);
  expect((await state(page)).hp).toBe(4);
  await expect(page.locator('.hearts .empty')).toHaveCount(1);

  // Replay up to a single frame before the first damaging overlap.
  await triggerGameAction(page, 'startSurvival');
  const soon = Math.min(...warning.danger.map(z => z.left));
  await advanceGameTime(page, 1600 + soon * 1000 - 1000 / 60);
  await page.keyboard.press('Space');
  await advanceGameTime(page, 34);
  const dodged = await state(page);
  expect(dodged.hp).toBe(5);
  expect(dodged.dashInvulnerable).toBeGreaterThan(0);
  expect(dodged.player.x).toBeLessThan(82);
  await advanceGameTime(page, 117);
  const dash = await state(page);
  expect(dash.dashing).toBeTruthy();
  expect(dash.player.x).toBeGreaterThan(150);
  expect(dash.lift).toBeGreaterThan(20);
  expect(dash.enemies.length).toBeGreaterThan(10);
  for (const [i, a] of dash.enemies.entries()) for (const b of dash.enemies.slice(i + 1)) {
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.radius + b.radius - 3);
  }
  await shot(page, 'm3-dash-combat-boids');
  await triggerGameAction(page, 'triggerDash');
  expect((await state(page)).dashCooldown).toBe(dash.dashCooldown);
  await advanceGameTime(page, 2500);
  expect((await state(page)).dashCooldown).toBe(0);
  await triggerGameAction(page, 'setDifficulty', 'maestro');
  await load(page, 1);
  expect(await state(page)).toMatchObject({ difficulty: 'maestro', hp: 3, maxHp: 3, mode: 'campaign' });
  await triggerGameAction(page, 'levelUp');
  await advanceGameTime(page, 22000);
  expect(await state(page)).toMatchObject({ scene: 'UPGRADE', autoChoices: 0, elapsedSeconds: 0 });
  await expect(page.locator('.card .hint')).toHaveCount(0);
  await load(page, 1);
  await advanceGameTime(page, 8000);
  expect(await state(page)).toMatchObject({ scene: 'GAME_OVER', hp: 0, completed: [] });
  await shot(page, 'm3-defeat');
  await tap(page, 'Reintentar');
  expect(await state(page)).toMatchObject({ scene: 'PLAYING', hp: 3, score: 0, elapsedSeconds: 0 });
  guard.assertNoErrors();
});

async function survive(page: Page, seconds: number) {
  return page.evaluate(end => {
    const debug = window.__GAME_DEBUG__!;
    for (let i = 0; i < 160; i++) {
      const current = debug.getState() as State;
      if (current.scene === 'UPGRADE') debug.triggerAction!('chooseUpgrade', current.choices[0]);
      else if (current.survivalTime >= end) return current;
      else debug.advanceTime(Math.min(2000, (end - current.survivalTime) * 1000));
    }
    throw new Error('La Arena se detuvo');
  }, seconds);
}

test('M3 · búmeran, rebotes, bolos, evolución, dos minijefes y récords separados', async ({ page }) => {
  test.setTimeout(120000);
  const guard = await openGame(page);
  await load(page, 1);
  await triggerGameAction(page, 'moveRight');
  await advanceGameTime(page, 920);
  const saved = await state(page);
  await triggerGameAction(page, 'pause');
  await triggerGameAction(page, 'startSurvival');
  expect(await state(page)).toMatchObject({ difficulty: 'peque', mode: 'survival', wave: 1 });
  const out = (await survive(page, 2.6)).projectiles[0];
  const back = (await survive(page, 3)).projectiles[0];
  expect(out).toMatchObject({ kind: 'boomerang', returning: false });
  expect(out.vx * out.x + out.vy * out.y).toBeGreaterThan(0);
  expect(back.returning).toBeTruthy();
  expect(back.vx * back.x + back.vy * back.y).toBeLessThan(0);
  const incoming = (await survive(page, 4)).projectiles[0];
  const bounce = await survive(page, 4.4);
  expect(bounce.projectiles[0]).toMatchObject({ kind: 'ricochet', bounces: 1 });
  expect(bounce.projectiles[0].vx * incoming.vx + bounce.projectiles[0].vy * incoming.vy).toBeLessThan(0);
  expect(bounce.chains).toBeGreaterThan(0);

  await advanceGameTime(page, 4000);
  expect((await state(page)).scene).toBe('UPGRADE');
  await page.getByTestId('upgrade-wind').tap();
  await advanceGameTime(page, 15000);
  await expect(page.getByTestId('upgrade-wind')).toHaveClass(/fusion/);
  await shot(page, 'm3-evolution-upgrade');
  await page.getByTestId('upgrade-wind').tap();
  await advanceGameTime(page, 600);
  expect(await state(page)).toMatchObject({ evolutions: ['cyclone'], powers: { bolt: 2, wind: 2 } });
  await shot(page, 'm3-evolution-aura');
  const before = await survive(page, 59.9);
  expect(before).toMatchObject({ miniBosses: 0, wave: 4, chests: 0 });
  const boss = await survive(page, 60.6);
  expect(boss).toMatchObject({ bossActive: true, miniBosses: 1, wave: 5 });
  expect(boss.danger.filter(z => z.boss && z.left > 0)).toHaveLength(3);
  await shot(page, 'm3-survival-boss-telegraph');
  const reward = await survive(page, 74);
  expect(reward.chests).toBe(1);
  expect(reward.evolutions.length).toBeGreaterThan(boss.evolutions.length);
  const next = await survive(page, 120);
  expect(next).toMatchObject({ miniBosses: 2, wave: 9, survivalTime: 120, scene: 'PLAYING', completed: [], stickers: [] });
  await tap(page, 'Pausa');
  await tap(page, 'Inicio');
  await page.locator('.arena img').evaluate(img => (img as HTMLImageElement).decode());
  await page.reload();
  await waitForGameReady(page);
  expect((await state(page)).survivalRecord).toEqual({ seconds: 120, score: next.score });
  await tap(page, 'Maestro');
  expect((await state(page)).survivalRecord).toEqual({ seconds: 0, score: 0 });
  await tap(page, 'Peque');
  await tap(page, 'Jugar');
  await page.getByTestId('stage-1').tap();
  expect(await state(page)).toMatchObject({ mode: 'campaign', player: saved.player, chapterDone: saved.chapterDone, powers: saved.powers });
  guard.assertNoErrors();
});

test('M3 · joystick y dash simultáneos, doble toque y HUD en vertical y apaisado', async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width: 1024, height: 768 });
  const guard = await openGame(page);
  await tap(page, 'Maestro');
  await tap(page, 'Arena');
  const session = await page.context().newCDPSession(page);
  const stick = { x: 200, y: 536, id: 1 };
  const button = (await page.getByRole('button', { name: 'Dash' }).boundingBox())!;
  const finger = { x: button.x + button.width / 2, y: button.y + button.height / 2, id: 2 };
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [stick] });
  stick.x += 64;
  stick.y -= 32;
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [stick] });
  await advanceGameTime(page, 650);
  const start = await state(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [stick, finger] });
  await advanceGameTime(page, 150);
  const moved = await state(page);
  expect(moved.player.x - start.player.x).toBeGreaterThan(125);
  expect(moved.player.y - start.player.y).toBeLessThan(-55);
  expect(moved.dashing).toBe(true);
  await expect(page.locator('#stick')).toBeVisible();
  await shot(page, 'm3-tablet');
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await advanceGameTime(page, 2400);
  await page.touchscreen.tap(345, 375);
  await page.touchscreen.tap(345, 375);
  expect((await state(page)).dashing).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await triggerGameAction(page, 'setDifficulty', 'aventurero');
  await shot(page, 'm3-mobile-menu');
  await tap(page, 'Arena');
  await advanceGameTime(page, 1300);
  await shot(page, 'm3-mobile-arena');
  await page.setViewportSize({ width: 844, height: 390 });
  await shot(page, 'm3-landscape-arena');
  await tap(page, 'Pausa');
  await tap(page, 'Inicio');
  await shot(page, 'm3-landscape-menu');
  guard.assertNoErrors();
});
