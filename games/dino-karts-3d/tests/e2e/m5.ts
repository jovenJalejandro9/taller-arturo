import { expect, test, type Page } from '@playwright/test';
import { advanceGameTime as advance, triggerGameAction as action } from '@arturo/qa-harness';
import type { State } from '../../src/main';
import type { Item } from '../../src/gameplay/items';

const place = (p: Page, player: number, s: number, speed = 0, offset = 0, yaw = 0) =>
  action(p, 'place', { player, s, speed, offset, yaw });
const give = (p: Page, item: Item, player = 1) => action(p, 'giveItem', { item, player });
const use = (p: Page, player = 1, back = false) => action(p, 'useItem', { player, back });
const ticks = (p: Page, n: number) => advance(p, n * 1000 / 60);

async function start(p: Page, difficulty = 'aventurero', split = true) {
  await action(p, 'setDifficulty', difficulty);
  await action(p, 'setSplitScreen', split);
  await action(p, 'start');
}

// Sample both halves synchronously with a render. Compare actual GPU pixels
// so a duplicated camera, a cleared half or a collapsed viewport fails.
async function halves(page: Page) {
  const values = await page.evaluate(() => {
    window.__GAME_DEBUG__!.advanceTime(1000 / 60);
    const gl = document.querySelector('canvas')!.getContext('webgl2')!;
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const dx = w > h ? w / 2 : 0, dy = w > h ? 0 : h / 2;
    const read = (x: number, y: number) => {
      const data = new Uint8Array((w - dx) * (h - dy) * 4);
      gl.readPixels(x, y, w - dx, h - dy, gl.RGBA, gl.UNSIGNED_BYTE, data);
      return data;
    };
    const a = read(0, dy), b = read(dx, 0);
    let diff = 0, litA = 0, litB = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (Math.abs(a[i] - b[i]) > 25) diff++;
      if (a[i] + a[i + 1] + a[i + 2] > 120) litA++;
      if (b[i] + b[i + 1] + b[i + 2] > 120) litB++;
    }
    return [diff, litA, litB].map(x => x / (a.length / 4));
  });
  expect(values[0]).toBeGreaterThan(0.13);
  expect(Math.min(values[1], values[2])).toBeGreaterThan(0.36);
}

export function testM5(state: (p: Page) => Promise<State>, shot: (p: Page, name: string) => Promise<void>) {
  if (process.env.M5_PROFILE) test('Rendimiento de las dos cámaras', async ({ page }) => {
    for (const [width, height, quality] of [[1280, 720, 'alta'], [1024, 768, 'media']] as const) {
      await page.setViewportSize({ width, height });
      await action(page, 'setQuality', quality);
      await start(page, 'peque');
      const sample = await page.evaluate(async () => {
        const times: number[] = [];
        for (let frame = 0; frame < 211; frame++) {
          const now = await new Promise<number>(resolve => requestAnimationFrame(resolve));
          if (frame >= 30) times.push(now);
          window.__GAME_DEBUG__!.advanceTime(1000 / 60);
        }
        const intervals = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
        return { fps: 180000 / (times[180] - times[0]), p95: intervals[170] };
      });
      console.log(quality, width, height, sample);
      await halves(page);
    }
  });

  test('Pelotón, monedas y clasificación física a tres vueltas por cilindrada', async ({ page }) => {
    const times: number[] = [];
    for (const difficulty of ['peque', 'aventurero', 'maestro']) {
      await action(page, 'setMode', 'cup');
      await action(page, 'setDifficulty', difficulty);
      await action(page, 'start');
      const grid = await state(page);
      expect(grid.rivals).toHaveLength(3);
      expect(grid.position).toBe(4);
      await advance(page, 1460);
      if (difficulty === 'aventurero') {
        await action(page, 'start');
        await page.keyboard.down('w');
        await advance(page, 1550);
        await shot(page, 'm5-ai-pack-race');
        await page.keyboard.up('w');
        await action(page, 'start');
      }
      await advance(page, 180000);
      if (difficulty !== 'peque') await action(page, 'finishRace');
      const result = await state(page);
      const pack = [result, ...result.rivals];
      expect(new Set(pack.map(k => k.driver)).size).toBe(4);
      expect(pack.map(k => k.position).sort()).toEqual([1, 2, 3, 4]);
      for (const e of pack) {
        expect(result.cupStanding.find(r => r.driver === e.driver)).toMatchObject({
          ticks: e.ticks, points: [10, 7, 5, 3][e.position - 1],
        });
      }
      expect(result.position).toBe(difficulty === 'peque' ? 1 : 4);
      for (const cpu of result.rivals) {
        expect(cpu.completed).toBe(3);
        expect(cpu.lapTicks[2]).toBe(cpu.ticks);
        expect(cpu.flights).toBeGreaterThanOrEqual(3);
        expect(cpu.rings).toBeGreaterThanOrEqual(4);
        expect(cpu.itemsUsed).toBeGreaterThan(0);
        if (difficulty !== 'peque') {
          expect(cpu.turbos).toBeGreaterThan(0);
          expect(cpu.coinsInRace).toBeGreaterThan(0);
          expect(cpu.ticks - cpu.lapTicks[1]).toBeLessThan(cpu.lapTicks[0] * 1.24);
        }
      }
      if (difficulty === 'maestro') expect(result.rivals.some(e => e.shortcuts > 0)).toBe(true);
      times.push(Math.min(...result.rivals.map(e => e.ticks)));
    }
    expect(times[0]).toBeGreaterThan(times[1]);
    expect(times[1]).toBeGreaterThan(times[2]);
    await action(page, 'setMode', 'timeTrial');
    await action(page, 'start');
    await give(page, 'estrella');
    expect(await state(page)).toMatchObject({ rivals: [], boxes: [], item: null, p2: null });
  });

  test('Los pilotos de Maestro toman atajos en los cuatro circuitos y sus espejos', async ({ page }) => {
    await action(page, 'setDifficulty', 'maestro');
    for (const mode of ['quick', 'mirror']) {
      await action(page, 'setMode', mode);
      await action(page, 'start');
      for (const id of ['valle', 'cueva', 'playa', 'crater']) {
        await action(page, 'setTrack', id);
        await advance(page, 180000);
        const { rivals } = await state(page);
        expect(rivals).toHaveLength(3);
        expect(rivals.every(r => r.completed === 3 && r.itemsUsed > 0 && r.rings > 0)).toBe(true);
        expect(rivals.some(r => r.shortcuts > 0), mode + ' · ' + id).toBe(true);
      }
    }
  });

  test('Cajas compartidas, ruleta, reaparición a los 240 pasos y uso manual o asistido', async ({ page }) => {
    await start(page);
    await place(page, 1, 55, 0, 8);
    await ticks(page, 1);
    const roll = await state(page);
    expect(roll.roulette).toBeGreaterThan(0);
    expect(roll.boxes[4].cooldown).toBe(4);
    await use(page);
    expect((await state(page)).itemsUsed).toBe(0);
    await place(page, 1, 130);
    await place(page, 2, 55, 0, 8);
    await ticks(page, 239);
    const wait = await state(page);
    expect(wait.p2?.item).toBeNull();
    expect(wait.roulette).toBe(0);
    expect(wait.boxes[4].cooldown).toBeCloseTo(1 / 60);
    await ticks(page, 1);
    expect((await state(page)).p2?.roulette).toBeGreaterThan(0);
    await ticks(page, 60);
    expect((await state(page)).item).toBe(roll.item);
    await page.keyboard.press('e');
    await ticks(page, 1);
    expect((await state(page)).itemsUsed).toBe(1);
    await start(page, 'peque', false);
    await give(page, 'estrella');
    await ticks(page, 209);
    expect((await state(page)).star).toBe(0);
    await ticks(page, 1);
    expect((await state(page)).star).toBe(5.5);
    await start(page, 'maestro', false);
    await give(page, 'estrella');
    await advance(page, 4000);
    expect((await state(page)).item).toBe('estrella');
    await page.keyboard.press('Enter');
    await ticks(page, 1);
    expect((await state(page)).star).toBeGreaterThan(5);
  });

  test('Concha verde, reflexión, lanzamiento inverso y concha roja siguiendo el peralte', async ({ page }) => {
    await start(page);
    await place(page, 1, 30, 0, 7, Math.PI / 4);
    await give(page, 'conchaVerde');
    await use(page);
    await advance(page, 160);
    const shell = (await state(page)).activeProjectiles[0];
    expect(shell.bounces).toBe(1);
    expect(shell.velocity.x).toBeLessThan(-40);
    await action(page, 'start');
    await place(page, 1, 45);
    await place(page, 2, 33);
    await give(page, 'conchaVerde');
    await page.keyboard.press('q');
    await advance(page, 180);
    const back = await state(page);
    expect(back.activeProjectiles).toHaveLength(0);
    expect(back.p2!.spinout).toBeGreaterThan(0.72);
    await action(page, 'start');
    await place(page, 1, 120);
    await place(page, 2, 178, 0, -4);
    await give(page, 'conchaRoja');
    await use(page);
    await advance(page, 370);
    const chase = await state(page);
    const red = chase.activeProjectiles[0];
    expect(red.target).toBe(chase.p2!.driver);
    expect(red.s).toBeGreaterThan(140);
    expect(red.p.x).toBeGreaterThan(chase.playerPos.x + 5);
    expect(red.p.y).toBeGreaterThan(chase.playerPos.y + 1);
    await advance(page, 580);
    expect((await state(page)).p2!.spinout).toBeGreaterThan(0.6);
  });

  test('Huevo, trompo de 51 pasos, inmunidad, impacto y duración de Estrella', async ({ page }) => {
    await start(page);
    await place(page, 1, 51);
    await place(page, 2, 48);
    await give(page, 'huevo');
    await use(page);
    await ticks(page, 1);
    expect((await state(page)).p2?.spinout).toBe(0.85);
    await ticks(page, 50);
    expect((await state(page)).p2!.spinout).toBeGreaterThan(0);
    await ticks(page, 1);
    expect((await state(page)).p2?.spinout).toBe(0);
    await action(page, 'start');
    await place(page, 1, 31, 26);
    await place(page, 2, 36);
    await give(page, 'huevo', 2);
    await use(page, 2);
    await give(page, 'estrella');
    await use(page);
    expect((await state(page)).topSpeed).toBeCloseTo(31 * 1.24);
    await ticks(page, 7);
    const impact = await state(page);
    expect(impact.p2!.spinout).toBeGreaterThan(0);
    expect(impact.hits).toBe(0);
    await ticks(page, 322);
    expect((await state(page)).star).toBeCloseTo(1 / 60);
    await ticks(page, 1);
    expect((await state(page)).star).toBe(0);
  });

  test('Onda radial intercepta un disparo y la Pluma permite volar sobre un huevo', async ({ page }) => {
    await start(page);
    await place(page, 1, 38);
    await place(page, 2, 49);
    await give(page, 'conchaVerde', 2);
    await use(page, 2, true);
    await give(page, 'confeti');
    await use(page);
    await advance(page, 150);
    expect(await state(page)).toMatchObject({ waves: 1, activeProjectiles: [], hits: 0 });
    await advance(page, 240);
    expect((await state(page)).p2!.speed).toBeGreaterThan(9);
    await action(page, 'start');
    await place(page, 1, 29, 22);
    await place(page, 2, 47);
    await give(page, 'huevo', 2);
    await use(page, 2);
    await place(page, 2, 100);
    await give(page, 'pluma');
    await use(page);
    await advance(page, 750);
    const glider = await state(page);
    expect(glider).toMatchObject({ gliding: true, hits: 0 });
    expect(glider.wing).toBeGreaterThan(0.9);
    expect(glider.progress).toBeGreaterThan(46);
    expect(glider.activeProjectiles[0].kind).toBe('huevo');
    await advance(page, 1500);
    expect((await state(page)).gliding).toBe(false);
  });

  test('Impulso según la masa, conservación de momento y rebufo', async ({ page }) => {
    await start(page);
    await place(page, 1, 30, 24);
    await place(page, 2, 46);
    await ticks(page, 1);
    const free = await state(page);
    await place(page, 1, 30, 24);
    await place(page, 2, 33);
    await ticks(page, 1);
    const bump = await state(page);
    expect(bump.bumps).toBe(1);
    expect(bump.mass).toBeGreaterThan(bump.p2!.mass);
    expect(bump.p2!.speed).toBeGreaterThan(free.speed - bump.speed);
    expect(bump.speed * bump.mass + bump.p2!.speed * bump.p2!.mass).toBeCloseTo(free.speed * free.mass, 3);
    await place(page, 1, 31, 24);
    await place(page, 2, 40, 24);
    await ticks(page, 35);
    const draft = await state(page);
    expect(draft.drafting).toBe(true);
    expect(draft.p2!.drafting).toBe(false);
    expect(draft.topSpeed).toBeCloseTo(31 * 1.09);
  });

  test('Acción 3D con brillo arcoíris y confeti en el pelotón', async ({ page }) => {
    await start(page, 'aventurero', false);
    await page.keyboard.down('w');
    await advance(page, 1400);
    await give(page, 'estrella');
    await page.keyboard.press('f');
    await advance(page, 130);
    await give(page, 'confeti', 2);
    await use(page, 2);
    await advance(page, 200);
    await give(page, 'conchaVerde');
    expect((await state(page)).particles.rainbow).toBeGreaterThan(0);
    await shot(page, 'm5-items-action');
  });

  test('Proyectiles en pista y movimiento determinista de la carrera', async ({ page }) => {
    await start(page, 'aventurero', false);
    const runs = [];
    for (const chunks of [[2340], [1000, 1340]]) {
      await action(page, 'start');
      await page.keyboard.down('w');
      for (const ms of chunks) await advance(page, ms);
      const { rivals, playerPos, boxes, activeProjectiles } = await state(page);
      runs.push({ rivals, playerPos, boxes, activeProjectiles });
    }
    expect(runs[0]).toEqual(runs[1]);
    await page.keyboard.up('w');
    await place(page, 1, 150, 25);
    await place(page, 2, 163, 26, -3);
    await place(page, 3, 161, 25, 5);
    await give(page, 'huevo', 2);
    await use(page, 2);
    await give(page, 'conchaVerde', 3);
    await use(page, 3, true);
    await give(page, 'conchaRoja');
    await use(page);
    await ticks(page, 6);
    const projectiles = (await state(page)).activeProjectiles;
    expect(projectiles.map(o => o.kind).sort()).toEqual(['conchaRoja', 'conchaVerde', 'huevo']);
    await shot(page, 'm5-projectiles');
  });

  test('Modo 2 Jugadores, dos cámaras y teclado independiente, pausa y vuelta al menú', async ({ page }) => {
    for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Modo anterior' }).click();
    await expect(page.locator('.selector.mode')).toContainText('2 Jugadores');
    await page.getByTestId('difficulty-aventurero').click();
    await page.getByTestId('game-menu-action').click();
    await action(page, 'skipCountdown');
    await page.keyboard.down('w');
    await advance(page, 850);
    const first = await state(page);
    expect(first).toMatchObject({ splitScreen: true, p2: { speed: 0 } });
    expect(first.rivals).toHaveLength(2);
    expect(first.speed).toBeGreaterThan(12);
    await page.keyboard.down('ArrowUp');
    await advance(page, 900);
    await page.keyboard.down('Enter');
    await advance(page, 150);
    const jump = await state(page);
    expect(jump.p2?.airborne).toBe(true);
    expect(jump.airborne).toBe(false);
    await page.keyboard.up('Enter');
    await give(page, 'pluma', 2);
    await page.keyboard.press('k');
    await advance(page, 350);
    expect((await state(page)).p2?.gliding).toBe(true);
    await give(page, 'conchaRoja');
    await give(page, 'estrella', 2);
    await halves(page);
    await shot(page, 'm5-split-screen-2p');
    await page.keyboard.press('Escape');
    const paused = await state(page);
    await advance(page, 600);
    expect((await state(page)).p2).toEqual(paused.p2);
    await page.getByRole('button', { name: 'Volver al menú' }).click();
    await action(page, 'setSplitScreen', false);
    await action(page, 'start');
    expect(await state(page)).toMatchObject({ splitScreen: false, p2: null });
  });

  test('Dos mandos con gatillos y objetos separados incluso al desconectar J1', async ({ page }) => {
    await start(page);
    await give(page, 'estrella');
    await give(page, 'huevo', 2);
    const drive = await page.evaluate(() => {
      const pad = (axis: number, trigger: number) => ({
        connected: true, axes: [axis, 0], buttons: Array.from({ length: 10 }, (_, n) =>
          ({ value: n === 7 ? trigger : Number(n === 2 && axis < 0) })),
      });
      const pads = [pad(-0.41, 1), pad(0.61, 0.6)];
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => pads });
      const d = window.__GAME_DEBUG__!;
      d.advanceTime(800);
      const start = d.getState() as State;
      pads[0].connected = false;
      pads[1].buttons[2].value = 1;
      d.advanceTime(200);
      return { start, end: d.getState() as State };
    });
    expect(drive.start.yaw).toBeLessThan(-0.1);
    expect(drive.start.p2!.yaw).toBeGreaterThan(0.1);
    expect(drive.start.speed).toBeGreaterThan(drive.start.p2!.speed);
    expect(drive.start.p2!.item).toBe('huevo');
    expect(drive.start.star).toBeGreaterThan(4);
    expect(drive.end.p2!.item).toBeNull();
    expect(drive.end.p2!.speed).toBeGreaterThan(drive.start.p2!.speed);
  });

  test('Dos llegadas reales, tiempos congelados y revancha sin arrastrar efectos', async ({ page }) => {
    await start(page, 'peque');
    await action(page, 'setTrack', 'cueva');
    await advance(page, 157000);
    const waiting = await state(page);
    expect(waiting).toMatchObject({ scene: 'PLAYING', completed: 2, p2: { completed: 3 } });
    await advance(page, 27000);
    const done = await state(page);
    expect(done).toMatchObject({ scene: 'FINISHED', completed: 3, p2: { completed: 3, ticks: waiting.p2!.ticks } });
    expect(done.p2!.position).toBeLessThan(done.position);
    expect(done.coins).toBe(45 + done.coinsInRace + done.p2!.coinsInRace);
    await shot(page, 'm5-duel-finish');
    await page.getByRole('button', { name: 'Otra carrera' }).click();
    expect(await state(page)).toMatchObject({ completed: 0, ticks: 0, item: null, activeProjectiles: [],
      p2: { ticks: 0, completed: 0, item: null, spinout: 0, coinsInRace: 0 } });
  });

  test('Dos vistas en móvil estrecho en ambas orientaciones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page);
    await give(page, 'conchaVerde', 2);
    await advance(page, 1000);
    await shot(page, 'm5-mobile-portrait');
    await page.setViewportSize({ width: 844, height: 390 });
    await advance(page, 300);
    await shot(page, 'm5-mobile-landscape');
  });

  test.describe('Tablet 2P', () => {
    test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
    test('Multitáctil simultáneo, objetos separados y rotación de pantalla', async ({ page }) => {
      await start(page);
      await give(page, 'huevo', 1);
      await give(page, 'estrella', 2);
      const session = await page.context().newCDPSession(page);
      const points = await Promise.all(['j1-KeyW', 'j2-ArrowUp', 'j2-ArrowRight', 'item-j1'].map(async (key, id) => {
        const rect = (await page.getByTestId(key).boundingBox())!;
        return { id, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
      }));
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points });
      await advance(page, 550);
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const drive = await state(page);
      expect(drive).toMatchObject({ item: null, itemsUsed: 1, p2: { item: 'estrella', itemsUsed: 0 } });
      expect(drive.speed).toBeGreaterThan(9);
      expect(drive.p2!.speed).toBeGreaterThan(9);
      expect(Math.abs(drive.yaw)).toBeLessThan(0.1);
      expect(drive.p2!.yaw).toBeGreaterThan(0.25);
      await page.getByTestId('j2-ArrowLeft').dispatchEvent('pointerdown');
      await advance(page, 520);
      await page.getByTestId('j2-ArrowLeft').dispatchEvent('pointerup');
      await give(page, 'conchaVerde');
      await page.getByTestId('item-j2').tap();
      await advance(page, 140);
      expect(await state(page)).toMatchObject({ item: 'conchaVerde', p2: { item: null } });
      await halves(page);
      await shot(page, 'm5-tablet-2p');
      await page.setViewportSize({ width: 768, height: 1024 });
      await place(page, 1, drive.track.lip - 12, 31);
      await advance(page, 790);
      await halves(page);
      await shot(page, 'm5-tablet-portrait-2p');
    });
  });
}
