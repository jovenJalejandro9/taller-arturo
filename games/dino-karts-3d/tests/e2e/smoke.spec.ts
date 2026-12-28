import { expect, test, type Page } from '@playwright/test';
import { join } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import {
  advanceGameTime as advance, attachErrorGuards, captureScreenshot, getGameState,
  triggerGameAction as action, waitForGameReady,
} from '@arturo/qa-harness';
import type { State } from '../../src/main';
import { testM4 } from './m4';
import { testM5 } from './m5';
import { testM6 } from './m6';
import { Circuit } from '../../src/track/Circuit';

const url = 'http://127.0.0.1:4276/?testMode=true&seed=12345';
const shots = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-karts-3d-M6', 'screenshots');
if (process.platform === 'darwin' && !process.env.CI) {
  test.use({ launchOptions: { args: ['--enable-gpu', '--use-gl=angle', '--use-angle=metal', '--ignore-gpu-blocklist'] } });
}
let server: ViteDevServer;
test.beforeAll(async () => {
  server = await createServer({
    root: join(process.cwd(), 'games', 'dino-karts-3d'), configLoader: 'runner',
    server: { host: '127.0.0.1', port: 4276, strictPort: true },
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });

const state = async (page: Page) => await getGameState(page) as State;
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished)));
  const invalid = await page.locator('button:visible, .arturo-pill:visible, .badge:visible, .status:visible, .race-coins:visible, .timing:visible, .standings:visible, .score-strip:visible, .rank:visible, .pane-status:visible, .arcade:visible, .minimap:visible, .signal:visible, .lamps:visible').evaluateAll(nodes =>
    nodes.filter((n, i) => {
      const r = n.getBoundingClientRect();
      return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight ||
        nodes.slice(i + 1).some(other => {
          if (n.contains(other)) return false;
          const b = other.getBoundingClientRect();
          return b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
        });
    }).map(n => n.textContent));
  expect(invalid).toEqual([]);
  await captureScreenshot(page, join(shots, name + '.png'));
};

let guard: ReturnType<typeof attachErrorGuards>;
test.beforeEach(async ({ page }) => {
  guard = attachErrorGuards(page);
  page.on('console', msg => {
    if (/WebGL.*(INVALID|error|CONTEXT_LOST)|shader error/i.test(msg.text())) guard.errors.push(msg.text());
  });
  page.on('requestfailed', req => guard.errors.push('request failed ' + req.url()));
  await page.goto(url);
  await waitForGameReady(page);
});
test.afterEach(async ({ page }) => {
  expect(await page.locator('canvas').evaluate(canvas => {
    const gl = (canvas as HTMLCanvasElement).getContext('webgl2')!;
    return { lost: gl.isContextLost(), error: gl.getError() };
  })).toEqual({ lost: false, error: 0 });
  guard.assertNoErrors();
});

test('Puente de depuración y repetición con pasos de 1/60 s', async ({ page }) => {
  const [whole, split] = await page.evaluate(() => {
    const debug = window.__GAME_DEBUG__! as NonNullable<typeof window.__GAME_DEBUG__> & {
      setDifficulty(mode: string): void; teleportToBank(): void; teleportToRamp(): void;
    };
    debug.teleportToRamp();
    debug.teleportToBank();
    debug.setDifficulty('peque');
    return [[1800], [300, 500, 1000]].map(chunks => {
      debug.loadLevel!(0);
      chunks.forEach(ms => debug.advanceTime(ms));
      const { playerPos, velocity, wheels, elapsedSeconds } = debug.getState() as State;
      return { playerPos, velocity, wheels, elapsedSeconds };
    });
  });
  expect(whole.elapsedSeconds).toBe(1.8);
  expect(split).toEqual(whole);
});

test('Menú, cilindradas, memoria, conducción y pausa', async ({ page }) => {
  expect((await state(page)).scene).toBe('MENU');
  await shot(page, 'm1-menu');
  await page.getByTestId('difficulty-aventurero').click();
  await page.reload();
  await waitForGameReady(page);
  expect((await state(page)).difficulty).toBe('aventurero');
  await page.getByTestId('game-menu-action').click();
  await action(page, 'skipCountdown');
  await advance(page, 600);
  expect((await state(page)).speed).toBe(0);
  await page.keyboard.down('w');
  await advance(page, 2200);
  const moving = await state(page);
  expect(moving.speed).toBeCloseTo(31);
  expect(moving.playerPos.z).toBeLessThan(30);
  await page.keyboard.up('w');
  await page.keyboard.down('s');
  await advance(page, 250);
  expect((await state(page)).pitch).toBeLessThan(-0.04);
  await page.keyboard.up('s');
  await page.getByRole('button', { name: 'Pausa' }).click();
  const paused = await state(page);
  await advance(page, 300);
  expect((await state(page)).playerPos).toEqual(paused.playerPos);
  await page.getByText('Volver al menú').click();
  await page.getByTestId('difficulty-maestro').click();
  await page.getByTestId('game-menu-action').click();
  await action(page, 'skipCountdown');
  await page.keyboard.down('ArrowUp');
  await advance(page, 2500);
  expect((await state(page)).speed).toBeCloseTo(38);
});

test('Cada carga se activa en su paso exacto y dispara su mini-turbo', async ({ page }) => {
  await action(page, 'setDifficulty', 'aventurero');
  await page.keyboard.down('w');
  for (const [tier, seconds, extra, duration] of [[1, 0.55, 0.22, 0.75], [2, 1.35, 0.32, 1.25], [3, 2.25, 0.42, 1.85]]) {
    await action(page, 'teleportToBank');
    await page.keyboard.down('d');
    await page.keyboard.down('Shift');
    await advance(page, 400);
    await page.keyboard.up('d');
    const start = await state(page);
    expect(start.driftTicks).toBeGreaterThan(0);
    await advance(page, (Math.round(seconds * 60) - 1 - start.driftTicks) * 1000 / 60);
    expect((await state(page)).driftTier).toBe(tier - 1);
    await advance(page, 1000 / 60);
    expect((await state(page)).driftTier).toBe(tier);
    await page.keyboard.up('Shift');
    await advance(page, 1000 / 60);
    const released = await state(page);
    expect(released.speed).toBeCloseTo(31 * (1 + extra));
    expect(released.boostTime).toBeCloseTo(duration);
  }
});

test('Peralte, salto, deriva, contravolante y tres cargas', async ({ page }) => {
  await action(page, 'setDifficulty', 'aventurero');
  await action(page, 'teleportToBank');
  const bank = await state(page);
  expect(bank.contacts).toBe(4);
  expect(bank.wheels.every(w => Math.abs(w.normal[0]) > 0.1)).toBe(true);
  expect(bank.roll).toBeLessThan(-0.18);
  expect(bank.camera.roll).toBeLessThan(-0.06);
  expect(bank.camera.anticipation).toBeGreaterThan(0.08);
  await shot(page, 'm1-greybox-track-bank');
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Space');
  await advance(page, 100);
  const hop = await state(page);
  expect(hop.airborne).toBe(true);
  expect(hop.velocity.y).toBeGreaterThan(2);
  await advance(page, 700);
  await page.keyboard.up('ArrowRight');
  const blue = await state(page);
  expect(blue.airborne).toBe(false);
  expect(blue.driftTier).toBe(1);
  expect(blue.slipAngle).toBeGreaterThan(14);
  expect(new Set(blue.wheels.map(w => w.compression)).size).toBeGreaterThan(1);
  await advance(page, 900);
  expect((await state(page)).driftTier).toBe(2);
  await advance(page, 950);
  const purple = await state(page);
  expect(purple.driftTier).toBe(3);
  expect(purple.slipAngle).toBeLessThan(34);
  await shot(page, 'm1-drift-purple-sparks');
  await page.keyboard.down('ArrowLeft');
  await advance(page, 300);
  expect((await state(page)).slipAngle).toBeLessThan(purple.slipAngle);
  await page.keyboard.up('Space');
  await advance(page, 1000 / 60);
  const boost = await state(page);
  expect(boost.boostTime).toBeCloseTo(1.85);
  expect(boost.speed).toBeCloseTo(31 * 1.42);
  await advance(page, 300);
  expect((await state(page)).camera.fov).toBeGreaterThan(bank.camera.fov + 5);
});

test('Rampa, térmica, aros, vuelo, mandos y aterrizaje', async ({ page }) => {
  await action(page, 'setDifficulty', 'aventurero');
  await action(page, 'teleportToRamp');
  expect((await state(page)).surface).toBe('ramp');
  await shot(page, 'm1-ramp');
  await advance(page, 833);
  const air = await state(page);
  expect(air.gliding).toBe(true);
  expect(air.wing).toBeGreaterThan(0.95);
  expect(air.camera.fov).toBeGreaterThan(60);
  await shot(page, 'm1-glider-flight');
  await advance(page, 250);
  const rising = await state(page);
  expect(rising.thermal).toBe(true);
  await advance(page, 150);
  const ring = await state(page);
  expect(ring.velocity.y).toBeGreaterThan(rising.velocity.y);
  expect(ring.rings).toBe(1);
  expect(ring.boost).toBe(0.35);
  await advance(page, 600);
  expect((await state(page)).rings).toBe(2);
  await advance(page, 1450);
  const landed = await state(page);
  expect(landed.landing).toBeGreaterThan(0);
  expect(landed.suspensionCompression).toBeGreaterThan(0.13);
  await advance(page, 500);
  expect((await state(page)).wing).toBeLessThan(0.01);
  expect((await state(page)).gliding).toBe(false);
  await action(page, 'teleportToRamp');
  await advance(page, 600);
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('ArrowRight');
  await advance(page, 300);
  const climb = await state(page);
  expect(climb.pitch).toBeGreaterThan(0.17);
  expect(climb.roll).toBeLessThan(-0.2);
});

test('Peque recorre tres vueltas completas con autoaceleración, sin teletransportes', async ({ page }) => {
  await action(page, 'start');
  await advance(page, 2000);
  expect((await state(page)).speed).toBeCloseTo(24);
  for (const lap of [1, 2, 3]) {
    await advance(page, 44000);
    const race = await state(page);
    expect(race.completed).toBe(lap);
    expect(race.rings).toBe(2 * lap);
    expect(race.rescues).toBe(0);
  }
  expect((await state(page)).scene).toBe('FINISHED');
  await page.getByText('Otra carrera').click();
  expect((await state(page)).lap).toBe(1);
});

test.describe('Tablet', () => {
  test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
  test('Botones táctiles y acelerador manual', async ({ page }) => {
    await page.getByTestId('difficulty-aventurero').tap();
    await page.getByTestId('game-menu-action').tap();
    await action(page, 'skipCountdown');
    const pedal = page.getByTestId('touch-ArrowUp');
    await pedal.dispatchEvent('pointerdown', { pointerType: 'touch' });
    await advance(page, 1600);
    expect((await state(page)).speed).toBeGreaterThan(20);
    await pedal.dispatchEvent('pointerup');
    await shot(page, 'm1-tablet');
    await page.getByTestId('touch-ArrowLeft').dispatchEvent('pointerdown');
    await advance(page, 350);
    expect((await state(page)).offset).toBeLessThan(-0.3);
  });
});

test('Hierba, pista, hielo, tres bandas y rescate bajo el umbral de vuelo', async ({ page }) => {
  const { track } = await state(page);
  await action(page, 'setDifficulty', 'aventurero');
  const place = (s: number, speed: number, offset = 0) => action(page, 'place', { s, speed, offset });
  await place(20, 31, 12);
  await advance(page, 500);
  const grass = await state(page);
  expect(grass.surface).toBe('grass');
  await place(20, 31);
  await advance(page, 500);
  expect((await state(page)).speed).toBeGreaterThan(grass.speed + 6);
  await page.keyboard.down('ArrowLeft');
  await place(20, 28);
  await advance(page, 350);
  const road = await state(page);
  await place(track.ice, 28);
  await advance(page, 350);
  const ice = await state(page);
  expect(ice.surface).toBe('ice');
  expect(Math.abs(ice.slipAngle)).toBeGreaterThan(Math.abs(road.slipAngle) * 2);
  await page.keyboard.up('ArrowLeft');
  expect(track.boosts).toHaveLength(3);
  for (const index of track.boosts) {
    await place(index - 1, 25);
    await advance(page, 100);
    const boost = await state(page);
    expect(boost.surface).toBe('boost');
    expect(boost.speed).toBeCloseTo(31 * 1.38);
    expect(boost.boostTime).toBeCloseTo(1.1, 1);
  }
  await place(track.lip - 26, 22);
  await advance(page, 1700);
  const fall = await state(page);
  expect(fall.gliding).toBe(false);
  expect(fall.rescues).toBe(1);
  expect(fall.rescue).toBeGreaterThan(0);
  await advance(page, 1000);
  const safe = await state(page);
  expect(safe.rescue).toBe(0);
  expect(safe.progress).toBeLessThan(fall.safe + 5);
  expect(safe.surface).toBe('road');
  await place(20, 25, 14);
  await page.keyboard.down('ArrowRight');
  await advance(page, 700);
  expect((await state(page)).rescues).toBe(2);
});

test('Mando con stick, gatillo, salto y desconexión', async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true, value: () => [null, { connected: true, axes: [0.62, 0],
        buttons: Array.from({ length: 10 }, (_, i) => ({ value: Number(i === 7) })) }],
    });
  });
  await action(page, 'setDifficulty', 'aventurero');
  await action(page, 'start');
  await advance(page, 900);
  const drive = await state(page);
  expect(drive.speed).toBeGreaterThan(13);
  expect(drive.offset).toBeGreaterThan(0.5);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [
      { connected: true, axes: [0, 0], buttons: [{}, {}, {}, {}, {}, { value: 1 }] },
    ] });
  });
  await advance(page, 100);
  expect((await state(page)).airborne).toBe(true);
  await page.evaluate(() => Reflect.deleteProperty(navigator, 'getGamepads'));
  await advance(page, 600);
  expect((await state(page)).speed).toBeLessThan(drive.speed);
});

test.describe('Tablet vertical', () => {
  test.use({ hasTouch: true, viewport: { width: 768, height: 1024 } });
  test('Selector y conducción asistida sin pedal', async ({ page }) => {
    await shot(page, 'm1-tablet-portrait-menu');
    await page.getByTestId('game-menu-action').tap();
    await action(page, 'skipCountdown');
    await expect(page.getByTestId('touch-ArrowUp')).toBeHidden();
    await advance(page, 2850);
    await shot(page, 'm1-tablet-portrait');
  });
});

// Follow the course using only the stock Gamepad API. Neither the simulation
// nor the debug bridge receives a target, a position, or a lap number.
for (const mode of ['aventurero', 'maestro']) {
  test('Vuelta libre con mando a ' + mode, async ({ page }) => {
    await page.getByTestId('difficulty-' + mode).click();
    await page.getByTestId('game-menu-action').click();
    await action(page, 'skipCountdown');
    const path = new Circuit().frames.map(({ center: { x, z } }) => ({ x, z }));
    const race = await page.evaluate(points => {
      const debug = window.__GAME_DEBUG__!;
      const pad = { connected: true, axes: [0, 0],
        buttons: Array.from({ length: 10 }, (_, index) => ({ value: Number(index === 7) })) };
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
      const seen = new Set<string>();
      for (let frame = 0; frame < 175; frame++) {
        const s = debug.getState() as State;
        if (s.completed) break;
        seen.add(s.surface);
        const point = points[Math.round(s.progress + Math.max(14, s.speed * 0.78)) % points.length];
        const turn = Math.atan2(point.x - s.playerPos.x, s.playerPos.z - point.z) - s.yaw;
        const stick = Math.atan2(Math.sin(turn), Math.cos(turn)) * 2.4;
        pad.axes[0] = Math.sign(stick) * Math.min(1, 0.13 + Math.abs(stick) * 0.87);
        debug.advanceTime(250);
      }
      return { result: debug.getState() as State, seen: [...seen] };
    }, path);
    expect(race.seen).toEqual(expect.arrayContaining(['road', 'ramp', 'void', 'ice']));
    expect(race.result.completed).toBe(1);
    expect(race.result.rings).toBe(2);
    expect(race.result.rescues).toBe(0);
  });
}

test.describe('M2 · Maqueta WebGL2', () => {
  test('Calidad de pausa, mapa de sombras y persistencia sin mover el kart', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'teleportToBank');
    const before = await state(page);
    expect(before.postFx).toEqual({ enabled: true, quality: 'alta', bloom: true, tiltShift: true });
    expect(before.shadowSize).toBe(2048);
    await page.getByRole('button', { name: 'Pausa' }).click();
    await page.getByRole('button', { name: 'Media' }).click();
    await expect(page.getByRole('button', { name: 'Media' })).toHaveAttribute('aria-pressed', 'true');
    await shot(page, 'm2-pause');
    await page.getByRole('button', { name: 'Continuar' }).click();
    const medium = await state(page);
    expect(medium.shadowSize).toBe(1024);
    expect(medium.playerPos).toEqual(before.playerPos);
    expect(medium.velocity).toEqual(before.velocity);
    await page.reload();
    await waitForGameReady(page);
    expect((await state(page)).postFx.quality).toBe('media');
    expect((await state(page)).difficulty).toBe('aventurero');
    await page.evaluate(() => {
      const debug = window.__GAME_DEBUG__! as NonNullable<typeof window.__GAME_DEBUG__> & {
        setQuality(q: string): void; togglePostFx(): void;
      };
      debug.setQuality('alta');
      debug.togglePostFx();
    });
    const direct = await state(page);
    expect(direct.postFx).toEqual({ enabled: false, quality: 'alta', bloom: false, tiltShift: false });
    expect(direct.shadowSize).toBe(2048);
    await action(page, 'togglePostFx', true);
    expect((await state(page)).postFx).toEqual(before.postFx);
  });

  test('Relieve kraft, costuras y partículas de cada superficie', async ({ page }) => {
    const { track } = await state(page);
    const drive = async (s: number, offset = 0) => {
      await action(page, 'place', { s, speed: 22, offset });
      await advance(page, 150);
      const frame = await state(page);
      expect(frame.particleCount).toBe(Object.values(frame.particles).reduce((a, b) => a + b, 0));
      return frame;
    };
    const road = await drive(track.bank, -7);
    expect(road.particles.dust).toBeGreaterThan(0);
    await action(page, 'inspect', 'track');
    await shot(page, 'm2-pbr-track-closeup');
    await action(page, 'inspect', null);
    const grass = await drive(15, 12);
    expect(grass.particles.grass).toBeGreaterThan(0);
    expect(grass.particles.dust).toBe(0);
    const ice = await drive(track.ice);
    expect(ice.particles.ice).toBeGreaterThan(0);
    expect(ice.particles.grass).toBe(0);
    await shot(page, 'm2-ice');
    const boost = await drive(track.boosts[0]);
    expect(boost.particles.ice).toBe(0);
    expect(boost.particles.rainbow).toBeGreaterThan(0);
    expect(boost.particles.core).toBeGreaterThan(0);
    expect(boost.particles.lines).toBeGreaterThan(0);
    await advance(page, 350);
    await shot(page, 'm2-turbo');
  });

  test('Derrape luminoso en tres colores y efecto óptico real en pantalla', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'teleportToBank');
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('Space');
    for (const [tier, ms] of [[1, 800], [2, 900], [3, 950]]) {
      await advance(page, ms);
      await page.keyboard.up('ArrowRight');
      const drift = await state(page);
      expect(drift.driftTier).toBe(tier);
      expect(drift.particles.sparks).toBeGreaterThan(0);
    }
    await shot(page, 'm2-bloom-drift-sparks');
    // Read the same GPU frame synchronously with/without the passes. The
    // focused middle band receives bloom, the distant skyline also blurs.
    const delta = await page.evaluate(() => {
      const gl = document.querySelector('canvas')!.getContext('webgl2')!;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      function pixels(enabled: boolean) {
        window.__GAME_DEBUG__!.triggerAction!('togglePostFx', enabled);
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
      }
      const raw = pixels(false), fx = pixels(true);
      let halo = 0, blur = 0;
      for (let i = 0; i < fx.length; i += 4) {
        const y = i / fx.length, x = (i / 4 % w) / w;
        if (y > 0.22 && y < 0.42 && x > 0.25 && x < 0.75 && fx[i + 2] > raw[i + 2] + 8) halo++;
        if (y > 0.78 && Math.abs(fx[i] - raw[i]) > 18) blur++;
      }
      return { halo, blur };
    });
    expect(delta.halo).toBeGreaterThan(400);
    expect(delta.blur).toBeGreaterThan(400);
    await page.keyboard.up('Space');
    await advance(page, 180);
    const release = await state(page);
    expect(release.particles.sparks).toBe(0);
    expect(release.particles.rainbow).toBeGreaterThan(0);
  });

  test('Agua con espuma, pilares y variante de magma animada', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'place', { s: 44, speed: 0, offset: -6 });
    await action(page, 'inspect', 'bridge');
    // Keep the inspection camera fixed. Check that the channel is visible
    // and that each shader changes pixels as the simulation advances.
    const sample = (magma: boolean) => page.evaluate(active => {
      const debug = window.__GAME_DEBUG__!;
      const gl = document.querySelector('canvas')!.getContext('webgl2')!;
      const w = 240, h = 200;
      function read() {
        const data = new Uint8Array(w * h * 4);
        gl.readPixels(290, 90, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
      }
      debug.triggerAction!('magma', active);
      const before = read();
      debug.advanceTime(700);
      const after = read();
      let cyan = 0, hot = 0, motion = 0;
      for (let i = 0; i < before.length; i += 4) {
        if (after[i + 2] - after[i] > 45) cyan++;
        if (after[i] > 230 && after[i] - after[i + 2] > 48) hot++;
        if (Math.abs(after[i] - before[i]) > 12) motion++;
      }
      return { cyan, hot, motion };
    }, magma);
    const water = await sample(false);
    expect(water.cyan).toBeGreaterThan(9000);
    expect(water.motion).toBeGreaterThan(800);
    expect((await state(page)).particles.spray).toBeGreaterThan(0);
    await shot(page, 'm2-water-bridge-shader');
    const lava = await sample(true);
    expect(lava.hot).toBeGreaterThan(900);
    expect(lava.motion).toBeGreaterThan(800);
    expect((await state(page)).particles.spray).toBe(0);
    await shot(page, 'm2-magma');
    await action(page, 'magma', false);
    expect((await state(page)).particles.spray).toBeGreaterThan(0);
  });

  test('Planeador en foco y confeti al atravesar el aro', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'teleportToRamp');
    await advance(page, 780);
    const flight = await state(page);
    expect(flight.gliding).toBe(true);
    expect(flight.particles.dust + flight.particles.confetti).toBe(0);
    await shot(page, 'm2-tiltshift-glider-vista');
    await advance(page, 500);
    const ring = await state(page);
    expect(ring.rings).toBe(1);
    expect(ring.particles.confetti).toBeGreaterThan(0);
    await shot(page, 'm2-confetti');
    await advance(page, 2000);
    expect((await state(page)).particles.confetti).toBe(0);
  });

  test.describe('Calidad táctil', () => {
    test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
    test('Tablet en Media con controles en carrera', async ({ page }) => {
      await page.getByTestId('game-menu-action').tap();
      await action(page, 'skipCountdown');
      await page.getByRole('button', { name: 'Pausa' }).tap();
      await page.getByRole('button', { name: 'Media' }).tap();
      await page.getByRole('button', { name: 'Continuar' }).tap();
      await advance(page, 5800);
      expect((await state(page)).shadowSize).toBe(1024);
      await expect(page.getByTestId('touch-Space')).toBeVisible();
      await shot(page, 'm2-tablet');
    });
  });
});

test.describe('M3 · Garaje y articulación', () => {
  const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
  const buy = (page: Page) => page.getByRole('button', { name: /Comprar/ });

  test('Peana con ratón, cuatro pilotos y cinco chasis en la misma escena', async ({ page }) => {
    await button(page, 'Garaje').click();
    const initial = await state(page);
    expect(initial).toMatchObject({ garageOpen: true, driver: 'rex', chassis: 'clasico', glider: 'sol', coins: 0 });
    await shot(page, 'm3-garage-3d-turntable');
    await advance(page, 500);
    expect((await state(page)).garageAngle).toBeLessThan(initial.garageAngle);
    await page.mouse.move(400, 300);
    await page.mouse.down();
    await page.mouse.move(620, 340, { steps: 4 });
    await page.mouse.up();
    const rotated = await state(page);
    expect(rotated.garageAngle).toBeGreaterThan(initial.garageAngle + 1);
    await advance(page, 200);
    expect((await state(page)).garageAngle).toBe(rotated.garageAngle);
    await button(page, 'Menú').click();
    await page.evaluate(() => {
      const debug = window.__GAME_DEBUG__! as NonNullable<typeof window.__GAME_DEBUG__> & {
        openGarage(): void; grantCoins(n: number): void;
        selectChassis(id: string): void; selectGlider(id: string): void; selectDriver(id: string): void;
      };
      debug.openGarage();
      debug.selectDriver('rex');
      debug.selectChassis('clasico');
      debug.selectGlider('sol');
      debug.grantCoins(250);
    });
    await button(page, 'Plegar ala').click();
    const views: string[] = [];
    for (const [driver, chassis] of [['rex', 'clasico'], ['chispa', 'libelula'], ['ola', 'cometa'], ['trini', 'meteoro']]) {
      if (driver !== 'rex') {
        await button(page, 'Piloto siguiente').click();
        await button(page, 'Chasis siguiente').click();
        await buy(page).click();
      }
      const racer = await state(page);
      expect(racer).toMatchObject({ driver, chassis });
      expect(await page.getByRole('meter').evaluateAll(nodes => nodes.map(n => Number(n.getAttribute('aria-valuenow')))))
        .toEqual(Object.values(racer.stats));
      views.push((await page.screenshot()).toString('base64'));
    }
    // A contact sheet of the four unmodified full viewports, at native size.
    const sheet = await page.context().newPage();
    await sheet.setViewportSize({ width: 2560, height: 1440 });
    await sheet.setContent('<body style="margin:0;display:grid;grid-template-columns:1fr 1fr">' +
      views.map(view => '<img src="data:image/png;base64,' + view + '">').join(''));
    await captureScreenshot(sheet, join(shots, 'm3-drivers-showcase.png'));
    await sheet.close();
    await button(page, 'Chasis siguiente').click();
    await buy(page).click();
    await expect(buy(page)).toBeHidden();
    expect((await state(page)).coins).toBe(25);
    await shot(page, 'm3-avispa');
    await button(page, '¡Listo!').click();
    expect(await state(page)).toMatchObject({ garageOpen: false, chassis: 'avispa', scene: 'MENU' });
  });

  test('De tres vueltas reales a una compra, guardado y vuelta a la pista', async ({ page }) => {
    await action(page, 'openGarage');
    await button(page, 'Chasis siguiente').click();
    await expect(buy(page)).toBeDisabled();
    expect(await state(page)).toMatchObject({ preview: { chassis: 'libelula' }, chassis: 'clasico' });
    await action(page, 'grantCoins', -500);
    await action(page, 'selectChassis', 'inventado');
    await page.keyboard.press('Escape');
    await page.getByTestId('game-menu-action').click();
    await action(page, 'skipCountdown');
    await advance(page, 46000);
    expect(await state(page)).toMatchObject({ completed: 1, coins: 10, chassis: 'clasico' });
    await advance(page, 44000);
    expect(await state(page)).toMatchObject({ completed: 2, coins: 20 });
    await advance(page, 47000);
    expect(await state(page)).toMatchObject({ scene: 'FINISHED', coins: 45 });
    await advance(page, 5000);
    const finish = await state(page);
    expect(finish.coins).toBe(45);
    expect(finish.pose.hands.every(y => y > 1.8)).toBe(true);
    expect(finish.pose.head).toBeGreaterThan(1.7);
    await shot(page, 'm3-finish');
    await button(page, 'Volver al menú').click();
    await button(page, 'Garaje').click();
    await button(page, 'Piloto siguiente').click();
    await button(page, 'Chasis siguiente').click();
    await buy(page).click();
    await button(page, 'Planeador siguiente').click();
    await expect(buy(page)).toBeDisabled();
    await shot(page, 'm3-hoja');
    await button(page, 'Menú').click();
    await action(page, 'setQuality', 'media');
    await page.reload();
    await waitForGameReady(page);
    const saved = await state(page);
    expect(saved).toMatchObject({ driver: 'chispa', chassis: 'libelula', glider: 'sol', coins: 15, postFx: { quality: 'media' } });
    expect(saved.unlocked).toContain('libelula');
    expect(saved.unlocked).not.toContain('hoja');
    await action(page, 'start');
    await advance(page, 147000);
    expect(await state(page)).toMatchObject({ completed: 3, rescues: 0, coins: 60 });
  });

  test('Derrape de Rex, dirección, suspensión, muelles y celebración de mini-turbo', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'teleportToBank');
    const before = (await state(page)).pose;
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('Space');
    await advance(page, 150);
    const hop = (await state(page)).pose;
    expect(hop.scarf).not.toEqual(before.scarf);
    expect(hop.crest).not.toEqual(before.crest);
    await advance(page, 650);
    const drift = await state(page);
    expect(drift.pose.head).toBeLessThan(-0.2);
    expect(drift.pose.eyes).toBeGreaterThan(before.eyes);
    expect(drift.pose.torso).toBeLessThan(-0.1);
    expect(drift.pose.steering).toBeLessThan(-0.5);
    expect(drift.pose.hands[0] - drift.pose.hands[1]).toBeGreaterThan(0.5);
    expect(drift.pose.tail).not.toEqual(hop.tail);
    drift.pose.wheels.forEach((wheel, i) => {
      expect(wheel.spin).toBeLessThan(-40);
      expect(wheel.arm).not.toEqual(hop.wheels[i].arm);
      expect(wheel.y).not.toEqual(hop.wheels[i].y);
      if (i < 2) expect(wheel.angle).toBeLessThan(-0.2);
      else expect(wheel.angle).toBe(0);
    });
    await page.keyboard.up('ArrowRight');
    await advance(page, 1850);
    await action(page, 'inspect', 'track');
    await shot(page, 'm3-articulated-rex-drift');
    await page.keyboard.up('Space');
    await action(page, 'inspect', null);
    await advance(page, 100);
    const cheer = (await state(page)).pose;
    expect(cheer.cheer).toBeGreaterThan(0.6);
    expect(cheer.jaw).toBeLessThan(-0.32);
    expect(cheer.exhaust).toBeLessThan(before.exhaust - 0.045);
    await advance(page, 230);
    await shot(page, 'm3-rex-turbo');
    await advance(page, 680);
    expect((await state(page)).pose.cheer).toBeLessThan(0.02);
  });

  test('Ala dorada, animación elástica, aros y plegado al aterrizar', async ({ page }) => {
    await action(page, 'grantCoins', 50);
    await action(page, 'openGarage');
    await action(page, 'selectGlider', 'estrella');
    await shot(page, 'm3-estrella');
    await buy(page).click();
    await page.reload();
    await waitForGameReady(page);
    expect(await state(page)).toMatchObject({ coins: 0, glider: 'estrella' });
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'teleportToRamp');
    await advance(page, 500);
    const air = await state(page);
    expect(air.pose.deployed).toBe(true);
    expect(air.pose.wingAngle).toBeGreaterThan(0.2);
    await advance(page, 180);
    const open = await state(page);
    expect(open.pose.wingAngle).toBeLessThan(0);
    expect(open.pose.cheer).toBeGreaterThan(0.8);
    await action(page, 'start');
    await action(page, 'teleportToRamp');
    await advance(page, 680);
    expect((await state(page)).pose).toEqual(open.pose);
    await action(page, 'inspect', 'flight');
    await shot(page, 'm3-glider-deploy-closeup');
    await advance(page, 680);
    const ring = await state(page);
    expect(ring.rings).toBe(1);
    expect(ring.pose.cheer).toBeGreaterThan(0.75);
    expect(Math.abs(ring.pose.wingAngle)).toBeLessThan(0.01);
    await advance(page, 2480);
    expect((await state(page)).pose.deployed).toBe(false);
  });

  test('Partida de M2 y piezas bloqueadas en pantalla estrecha', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('arturo_dino_karts_3d_v1',
      JSON.stringify({ difficulty: 'maestro', quality: 'media' })));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await waitForGameReady(page);
    await button(page, 'Garaje').click();
    await button(page, 'Planeador anterior').click();
    await expect(buy(page)).toBeDisabled();
    await shot(page, 'm3-mobile');
    await button(page, 'Piloto anterior').click();
    await page.reload();
    await waitForGameReady(page);
    expect(await state(page)).toMatchObject({ driver: 'trini', chassis: 'clasico', glider: 'sol',
      coins: 0, difficulty: 'maestro', postFx: { quality: 'media' } });
  });

  test('Las cuatro barras afectan a las prestaciones reales del kart', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'grantCoins', 300);
    async function measure(chassis: string) {
      await action(page, 'openGarage');
      await action(page, 'selectChassis', chassis);
      if (chassis !== 'clasico') await buy(page).click();
      await action(page, 'start');
      await page.keyboard.down('w');
      await advance(page, 600);
      const accelerating = await state(page);
      await advance(page, 2100);
      const top = (await state(page)).speed;
      await page.keyboard.up('w');
      await action(page, 'place', { s: 20, speed: 20 });
      await page.keyboard.down('d');
      await advance(page, 350);
      const turn = (await state(page)).yaw;
      await page.keyboard.up('d');
      await action(page, 'place', { s: accelerating.track.boosts[0] - 1, speed: 25 });
      await advance(page, 100);
      const boost = (await state(page)).boostTime;
      await page.keyboard.press('Escape');
      await button(page, 'Volver al menú').click();
      return { top, boost, turn, speed: accelerating.speed, suspension: accelerating.suspensionCompression };
    }
    const classic = await measure('clasico'), agile = await measure('libelula');
    const turbo = await measure('cometa'), heavy = await measure('meteoro');
    expect(heavy.top).toBeGreaterThan(classic.top + 1);
    expect(agile.turn).toBeGreaterThan(classic.turn);
    expect(turbo.boost).toBeGreaterThan(classic.boost + 0.1);
    // Equal top speed isolates mass from the change in engine power.
    expect(turbo.top).toBeCloseTo(classic.top);
    expect(turbo.speed).toBeGreaterThan(classic.speed);
    expect(turbo.suspension).toBeLessThan(classic.suspension);
  });

  test('Las veinte combinaciones de conducción completan una vuelta asistida', async ({ page }) => {
    await action(page, 'grantCoins', 225);
    await action(page, 'openGarage');
    const chassis = ['clasico', 'libelula', 'cometa', 'meteoro', 'avispa'];
    for (const id of chassis.slice(1)) {
      await action(page, 'selectChassis', id);
      await buy(page).click();
    }
    for (const driver of ['rex', 'chispa', 'ola', 'trini']) {
      await action(page, 'selectDriver', driver);
      for (const id of chassis) {
        await action(page, 'selectChassis', id);
        await action(page, 'start');
        await advance(page, 47000);
        const race = await state(page);
        expect(race).toMatchObject({ driver, chassis: id, completed: 1, rescues: 0, rings: 2 });
        await page.keyboard.press('Escape');
        await button(page, 'Volver al menú').click();
      }
    }
  });

  test.describe('Tablet táctil', () => {
    test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
    test('Arrastrar con el dedo, seleccionar y comprar en horizontal y vertical', async ({ page }) => {
      await button(page, 'Garaje').tap();
      const session = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number) =>
        session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: 380 }] });
      const angle = (await state(page)).garageAngle;
      await touch('touchStart', 285);
      await touch('touchMove', 429);
      await touch('touchEnd', 429);
      expect((await state(page)).garageAngle).toBeGreaterThan(angle + 1);
      await button(page, 'Piloto anterior').tap();
      await button(page, 'Chasis anterior').tap();
      await action(page, 'grantCoins', 110);
      await buy(page).tap();
      await shot(page, 'm3-tablet');
      await page.setViewportSize({ width: 768, height: 1024 });
      await button(page, 'Planeador siguiente').tap();
      await buy(page).tap();
      expect(await state(page)).toMatchObject({ driver: 'trini', chassis: 'avispa', glider: 'hoja', coins: 0 });
      await shot(page, 'm3-tablet-portrait');
      await button(page, '¡Listo!').tap();
      await shot(page, 'm3-tablet-portrait-menu');
      await page.getByTestId('game-menu-action').tap();
      await action(page, 'skipCountdown');
      await advance(page, 2400);
      expect((await state(page)).speed).toBeCloseTo(24.96);
      await advance(page, 138000);
      expect((await state(page)).completed).toBe(3);
      await shot(page, 'm3-tablet-portrait-finish');
    });
  });
});

test.describe('M4 · Circuitos y campeonato', () => testM4(state, shot));
test.describe('M5 · Objetos, rivales y 2P', () => testM5(state, shot));
test.describe('M6 · Audio, salida y Libro Pop-Up', () => testM6(state, shot));
