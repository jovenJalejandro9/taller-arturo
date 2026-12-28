import { test, expect, type Page } from '@playwright/test';
import { advanceGameTime as advance, triggerGameAction as action, waitForGameReady } from '@arturo/qa-harness';
import { Circuit, EDGE } from '../../src/track/Circuit';
import { trackIds, tracks } from '../../src/track/tracks';
import type { State } from '../../src/main';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
async function start(page: Page) {
  await page.getByTestId('game-menu-action').click();
  await action(page, 'skipCountdown');
}

// At unit spacing, nonlocal cross sections whose centres are more than
// 2 * EDGE + 2 apart cannot touch. Otherwise require vertical clearance
// even at the lowest/highest points of the two banked shoulders.
function geometry(track: Circuit) {
  let clearance = Infinity, forward = Infinity;
  for (const [i, f] of track.frames.entries()) {
    const next = track.frame(i + 1);
    const delta = next.center.clone().sub(f.center);
    for (const x of [-EDGE, EDGE]) {
      forward = Math.min(forward, next.at(x).sub(f.at(x)).dot(delta));
    }
    for (let j = i + 42; j < Math.min(track.length, track.length + i - 42); j++) {
      const g = track.frames[j], dx = f.center.x - g.center.x, dz = f.center.z - g.center.z;
      if (dx * dx + dz * dz > (2 * EDGE + 2) ** 2) continue;
      clearance = Math.min(clearance, Math.abs(f.center.y - g.center.y) -
        EDGE * (Math.abs(f.right.y) + Math.abs(g.right.y)));
    }
  }
  expect(forward).toBeGreaterThan(0.25);
  expect(clearance).toBeGreaterThan(7);
  expect(track.indices.length).toBe((track.length - track.spec.gap) * 8 * 6);
}

export function testM4(state: (page: Page) => Promise<State>, shot: (page: Page, name: string) => Promise<void>) {
  test('Cuatro trazados sin solapes, tres vueltas de cada copa y ceremonia', async ({ page }) => {
    await button(page, 'Modo siguiente').click();
    await expect(page.locator('[aria-label="Circuito siguiente"]')).toBeDisabled();
    await start(page);
    for (const [i, id] of trackIds.entries()) {
      const circuit = new Circuit(id);
      geometry(circuit);
      expect(await state(page)).toMatchObject({ scene: 'PLAYING', mode: 'cup', cupRound: i + 1,
        trackIndex: i, trackId: id, mirror: false, completed: 0, coinsInRace: 0 });
      await advance(page, 1600);
      if (i === 0) await shot(page, 'm4-track1-valle');
      if (i === 3) {
        await advance(page, 219150);
        await shot(page, 'm4-castle');
      }
      await advance(page, 250000);
      const end = await state(page);
      expect(end).toMatchObject({ scene: i === 3 ? 'PODIUM' : 'FINISHED', completed: 3, rescues: 0,
        rings: tracks[id].hoops.length * 3, lap: 3, cupRound: i + 1 });
      expect(end.cupStanding).toHaveLength(4);
      expect(end.cupStanding.reduce((sum, r) => sum + r.points, 0)).toEqual((i + 1) * 25);
      expect(end.cupStanding[0]).toMatchObject({ driver: 'rex', last: 10, points: 10 * (i + 1) });
      await expect(page.getByRole('row')).toHaveCount(5);
      if (i === 0) await shot(page, 'm4-standings');
      if (i < 3) {
        await button(page, 'Siguiente carrera').click();
        await action(page, 'skipCountdown');
      }
    }
    expect((await state(page)).winner).toBe('rex');
    expect((await state(page)).particles.confetti).toBeGreaterThan(0);
    await shot(page, 'm4-podium-3d');
    await page.setViewportSize({ width: 768, height: 1024 });
    await advance(page, 300);
    await shot(page, 'm4-podium-tablet');
    await button(page, 'Otra copa').click();
    const restart = await state(page);
    expect(restart).toMatchObject({ scene: 'PLAYING', cupRound: 1, trackId: 'valle', coins: 180 });
    expect(restart.cupStanding.every(row => row.points === 0)).toBe(true);
  });

  for (const mode of ['aventurero', 'maestro']) {
    test('Vuelta libre con mando en los tres circuitos nuevos · ' + mode, async ({ page }) => {
      await action(page, 'setDifficulty', mode);
      await start(page);
      for (const id of trackIds.slice(1)) {
        await action(page, 'setTrack', id);
        const path = new Circuit(id).frames.map(f => [f.center.x, f.center.z]);
        const end = await page.evaluate(points => {
          const d = window.__GAME_DEBUG__!;
          const pad = { connected: true, axes: [0, 0],
            buttons: Array.from({ length: 10 }, (_, n) => ({ value: Number(n === 7) })) };
          Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
          for (let i = 0; i < 300; i++) {
            const s = d.getState() as State;
            if (s.completed || s.rescues) break;
            const [x, z] = points[Math.round(s.progress + Math.max(14, s.speed * 0.78)) % points.length];
            const turn = Math.atan2(x - s.playerPos.x, s.playerPos.z - z) - s.yaw;
            const correction = Math.atan2(Math.sin(turn), Math.cos(turn)) * 2.4;
            pad.axes[0] = Math.sign(correction) * Math.min(1, 0.13 + Math.abs(correction) * 0.87);
            d.advanceTime(250);
          }
          return d.getState() as State;
        }, path);
        expect(end).toMatchObject({ trackId: id, completed: 1, rescues: 0, rings: tracks[id].hoops.length });
      }
    });
  }

  test('Tiempos de referencia, desempate y ganador rival con finishRace', async ({ page }) => {
    await action(page, 'setMode', 'cup');
    await action(page, 'setDifficulty', 'aventurero');
    await start(page);
    for (let i = 0; i < 4; i++) {
      if (i) await action(page, 'start');
      await advance(page, 240000);
      await action(page, 'finishRace');
      const s = await state(page);
      expect(s.cupStanding[3]).toMatchObject({ driver: 'rex', points: 3 * (i + 1) });
      if (i === 2) {
        const [first, second] = s.cupStanding;
        expect(first.points).toBe(second.points);
        expect(first.totalTicks).toBeLessThanOrEqual(second.totalTicks);
      }
    }
    const final = await state(page);
    expect(final.winner).toBe(final.cupStanding[0].driver);
    expect(final.winner).not.toBe('rex');
    await expect(page.locator('.standings .player')).toContainText('4º');
    await button(page, 'Volver al menú').click();
    expect(await state(page)).toMatchObject({ scene: 'MENU', cupRound: 1, trackId: 'valle' });
  });

  test('Carrera rápida, hielo, faro, magma y térmicas encadenadas', async ({ page }) => {
    await button(page, 'Circuito siguiente').click();
    await start(page);
    const { track } = await state(page);
    await action(page, 'place', { s: track.ice + 16, speed: 24 });
    await advance(page, 480);
    expect((await state(page)).surface).toBe('ice');
    await shot(page, 'm4-track2-cueva-hielo');
    for (const id of ['cueva', 'playa', 'crater'] as const) {
      await action(page, 'setTrack', id);
      if (id === 'playa') {
        const { track } = await state(page);
        await action(page, 'place', { s: track.bridge! - 62, speed: 24 });
        await shot(page, 'm4-coastal-bridge');
        await action(page, 'place', { s: track.lip - 50, speed: 24 });
        await shot(page, 'm4-lighthouse');
      }
      await action(page, 'teleportToRamp');
      await advance(page, 960);
      expect(await state(page)).toMatchObject({ gliding: true, trackId: id, mode: 'quick' });
      await shot(page, id === 'cueva' ? 'm4-underground' : id === 'playa' ? 'm4-track3-playa-glider' : 'm4-track4-crater-lava');
    }
    const currents = new Set<number>();
    for (let i = 0; i < 27; i++) {
      await advance(page, 110);
      const flight = await state(page);
      if (flight.thermal) currents.add(flight.rings);
    }
    expect(currents.size).toBeGreaterThanOrEqual(3);
    expect((await state(page)).rings).toBe(4);
    await action(page, 'teleportToBank');
    await advance(page, 1550);
    await shot(page, 'm4-volcano');
  });

  test('Monedas reales, 1,2 % por unidad, límite de diez y saldo persistente', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await start(page);
    await page.keyboard.down('w');
    await action(page, 'place', { s: 14, offset: 3.6, speed: 31 });
    await advance(page, 190);
    expect(await state(page)).toMatchObject({ coins: 1, coinsInRace: 1 });
    expect((await state(page)).topSpeed).toBeCloseTo(31 * 1.012);
    await advance(page, 1020);
    expect((await state(page)).coinsInRace).toBe(5);
    await action(page, 'place', { s: 14, offset: 3.6, speed: 31 });
    await advance(page, 1140);
    expect((await state(page)).coins).toBe(5);
    await action(page, 'teleportToRamp');
    const { track } = await state(page);
    await action(page, 'place', { s: track.lip - 11, offset: -8.6, speed: 32 });
    await advance(page, 1820);
    const air = await state(page);
    expect(air).toMatchObject({ shortcuts: 1, gliding: true, coinsInRace: 10, coins: 10 });
    expect(air.topSpeed).toBeCloseTo(31 * 1.12);
    expect(air.boostTime).toBeGreaterThan(1.8);
    await action(page, 'place', { s: 0, speed: 31 });
    await advance(page, 1150);
    expect((await state(page)).speed).toBeCloseTo(31 * 1.12);
    await page.reload();
    await waitForGameReady(page);
    expect(await state(page)).toMatchObject({ coins: 10, coinsInRace: 0, topSpeed: 31 });
  });

  test('Cuatro atajos por el interior, vuelo libre sobre el borde y reincorporación', async ({ page }) => {
    await start(page);
    for (const id of trackIds) {
      await action(page, 'setTrack', id);
      const { track: { cut } } = await state(page);
      await action(page, 'place', { s: cut.start - 4, offset: cut.side * 6.7, speed: 24 });
      expect((await state(page)).surface).toBe('ramp');
      if (id === 'playa') {
        await advance(page, 1680);
        await shot(page, 'm4-shortcut');
        await action(page, 'start');
        await action(page, 'place', { s: cut.start - 4, offset: cut.side * 6.7, speed: 24 });
      }
      const distance = await page.evaluate(() => {
        const d = window.__GAME_DEBUG__!;
        let before = d.getState() as State, length = 0, excursion = 0, glider = false;
        for (let i = 0; i < 60; i++) {
          d.advanceTime(100);
          const now = d.getState() as State;
          const p = now.playerPos, q = before.playerPos;
          length += Math.hypot(p.x - q.x, p.z - q.z);
          if (now.cutting && now.gliding) {
            excursion = Math.max(excursion, Math.abs(now.offset));
            glider = true;
          }
          if (glider && !now.cutting) break;
          before = now;
        }
        return { length, excursion };
      });
      const landing = await state(page);
      expect(landing).toMatchObject({ shortcuts: 1, gliding: false, rescues: 0 });
      expect(landing.coinsInRace).toBeGreaterThan(0);
      expect(distance.excursion).toBeGreaterThan(EDGE);
      expect(distance.length).toBeLessThan(landing.progress - cut.start);
      for (const ms of [250, 300, 450]) {
        await advance(page, ms);
        const grounded = await state(page);
        expect(grounded).toMatchObject({ rescues: 0, contacts: 4 });
        expect(Math.abs(grounded.offset)).toBeLessThan(6);
      }
    }
  });

  test('Espejo en los cuatro circuitos, normales, dirección y tres vueltas', async ({ page }) => {
    for (const [i, id] of trackIds.entries()) {
      await action(page, 'setMode', 'quick');
      await action(page, 'setTrack', i);
      await action(page, 'teleportToBank');
      await advance(page, 340);
      const normal = await state(page);
      await action(page, 'setMode', 'mirror');
      await action(page, 'teleportToBank');
      await advance(page, 340);
      const flipped = await state(page);
      expect(flipped).toMatchObject({ mode: 'mirror', mirror: true, trackId: id });
      expect(flipped.playerPos.x).toBeCloseTo(-normal.playerPos.x, 3);
      expect(flipped.playerPos.z).toBeCloseTo(normal.playerPos.z, 3);
      expect(flipped.roll).toBeCloseTo(-normal.roll, 2);
      expect(flipped.yaw).toBeCloseTo(-normal.yaw, 3);
      expect(flipped.wheels[0].normal[0]).toBeCloseTo(-normal.wheels[1].normal[0], 2);
      if (i === 0) await shot(page, 'm4-mirror');
      await action(page, 'start');
      await advance(page, 250000);
      expect(await state(page)).toMatchObject({ completed: 3, rescues: 0, rings: 3 * tracks[id].hoops.length });
    }
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'start');
    await page.keyboard.down('w');
    await page.keyboard.down('d');
    await advance(page, 760);
    expect((await state(page)).offset).toBeGreaterThan(0.6);
  });

  test('Récord, recarga, fantasma 3D con ala, pausa y aislamiento por pista y cilindrada', async ({ page }) => {
    await button(page, 'Modo anterior').click();
    await action(page, 'selectDriver', 'ola');
    await start(page);
    await advance(page, 2000);
    const original = await state(page);
    expect(original.ghostActive).toBe(false);
    await expect(page.locator('.timing strong')).toHaveText('0:02.00');
    await advance(page, 17000);
    const glider = await state(page);
    expect(glider.gliding).toBe(true);
    await advance(page, 130000);
    const first = await state(page);
    expect(first.ghostRecord).toBe(first.elapsedSeconds);
    await expect(page.getByText('¡Nuevo récord!')).toBeVisible();
    await page.reload();
    await waitForGameReady(page);
    expect(await state(page)).toMatchObject({ mode: 'timeTrial', ghostRecord: first.elapsedSeconds });
    await button(page, 'Circuito siguiente').click();
    expect((await state(page)).ghostRecord).toBeNull();
    await button(page, 'Circuito anterior').click();
    await page.getByTestId('difficulty-maestro').click();
    expect((await state(page)).ghostRecord).toBeNull();
    await page.getByTestId('difficulty-peque').click();
    await action(page, 'selectDriver', 'rex');
    await start(page);
    const grid = await state(page);
    expect(grid.playerPos.x - grid.ghostPos!.x).toBeGreaterThan(3);
    await shot(page, 'm4-time-trial-grid');
    await page.keyboard.down('s');
    await advance(page, 200);
    await page.keyboard.up('s');
    await page.keyboard.down('d');
    await advance(page, 1800);
    await page.keyboard.up('d');
    const next = await state(page);
    expect(next).toMatchObject({ driver: 'rex', ghostActive: true, ghostEquipment: { driver: 'ola' } });
    expect(next.ghostPos!.z).toBeCloseTo(original.playerPos.z, 1);
    expect(next.playerPos.z - next.ghostPos!.z).toBeGreaterThan(2);
    await shot(page, 'm4-time-trial-ghost');
    await button(page, 'Pausa').click();
    await advance(page, 666);
    expect((await state(page)).ghostPos).toEqual(next.ghostPos);
    await button(page, 'Continuar').click();
    await advance(page, 17000);
    const replay = await state(page);
    expect(replay.ghostWing).toBeGreaterThan(0.9);
    expect(replay.ghostPos!.x).toBeCloseTo(glider.playerPos.x, 1);
    await advance(page, 130000);
    const faster = await state(page);
    expect(faster.ghostRecord).toBe(faster.elapsedSeconds);
    expect(faster.elapsedSeconds).toBeLessThan(first.elapsedSeconds);
    expect(faster.coinsInRace).toBeGreaterThan(0);
    await button(page, 'Otra carrera').click();
    await advance(page, 140000);
    const slower = await state(page);
    expect(slower).toMatchObject({ scene: 'FINISHED', ghostRecord: faster.ghostRecord });
    expect(slower.elapsedSeconds).toBeGreaterThan(faster.elapsedSeconds);
  });

  test.describe('Pantalla estrecha', () => {
    test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
    test('Selector y cronómetro táctiles sin recortes', async ({ page }) => {
      await button(page, 'Modo anterior').tap();
      await button(page, 'Circuito siguiente').tap();
      await shot(page, 'm4-mobile-menu');
      await page.getByTestId('game-menu-action').tap();
      await advance(page, 5000);
      await shot(page, 'm4-mobile');
    });
  });
}
