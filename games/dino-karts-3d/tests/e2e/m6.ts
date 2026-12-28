import { expect, test, type Page } from '@playwright/test';
import { advanceGameTime as advance, triggerGameAction as action, waitForGameReady } from '@arturo/qa-harness';
import type { State } from '../../src/main';

const start = (page: Page) => page.getByTestId('game-menu-action').click();
const ticks = (page: Page, n: number) => advance(page, n * 1000 / 60);

// Small stereo PCM test tone. No recording or external asset is needed.
function stereo() {
  const size = 8000 * 4, wav = Buffer.alloc(44 + size);
  wav.write('RIFF');
  wav.writeUInt32LE(size + 36, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(2, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(4, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(size, 40);
  for (let i = 0; i < size / 4; i++) {
    wav.writeInt16LE(3000 * Math.sin(i * 0.2), 44 + i * 4);
    wav.writeInt16LE(3000 * Math.sin(i * 0.3), 46 + i * 4);
  }
  return wav;
}

export function testM6(state: (p: Page) => Promise<State>, shot: (p: Page, name: string) => Promise<void>) {
  if (process.env.M6_PROFILE) test('Rendimiento con audio, cuatro pilotos y HUD', async ({ page }) => {
    await start(page);
    await expect.poll(async () => (await state(page)).audioActive).toBe(true);
    for (const [width, height] of [[1280, 720], [1024, 768], [768, 1024], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await action(page, 'setQuality', width === 1280 ? 'alta' : 'media');
      await action(page, 'start');
      const sample = await page.evaluate(async () => {
        const times: number[] = [];
        for (let frame = 0; frame < 211; frame++) {
          const now = await new Promise<number>(done => requestAnimationFrame(done));
          if (frame >= 30) times.push(now);
          window.__GAME_DEBUG__!.advanceTime(1000 / 60);
        }
        const intervals = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
        return { fps: 180000 / (times[180] - times[0]), p95: intervals[170] };
      });
      console.log(width, height, sample);
      expect(sample.fps).toBeGreaterThan(55);
      expect(sample.p95).toBeLessThan(25);
    }
  });

  test('Menú, desbloqueo por teclado, señal de audio real y silencio persistente', async ({ page }) => {
    await expect(page.getByRole('link', { name: '← Arcade' })).toHaveAttribute('href', '../../index.html');
    expect(await state(page)).toMatchObject({ muted: false, audioActive: false, minimapVisible: false });
    await shot(page, 'm6-menu-final');
    // Tap the master bus without attaching another output.
    await page.evaluate(() => {
      const create = AudioContext.prototype.createDynamicsCompressor;
      AudioContext.prototype.createDynamicsCompressor = function () {
        const node = create.call(this), meter = this.createAnalyser();
        node.connect(meter);
        Object.assign(window, { peak: () => {
          const samples = new Float32Array(meter.fftSize);
          meter.getFloatTimeDomainData(samples);
          return Math.max(...samples.map(Math.abs));
        } });
        return node;
      };
    });
    const peak = () => page.evaluate(() => (window as Window & typeof globalThis & { peak(): number }).peak());
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await state(page)).audioActive).toBe(true);
    await expect.poll(peak).toBeGreaterThan(0.005);
    await page.getByTestId('mute').click();
    await expect.poll(peak).toBeLessThan(0.0001);
    await page.reload();
    await waitForGameReady(page);
    expect(await state(page)).toMatchObject({ muted: true, audioActive: false, difficulty: 'aventurero' });
    await start(page);
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Activar sonido' }).click();
    expect((await state(page)).muted).toBe(false);
    await shot(page, 'm6-pause');
    await page.keyboard.press('p');
    await expect.poll(async () => (await state(page)).audioActive).toBe(true);
    await action(page, 'toggleMute');
    expect(await state(page)).toMatchObject({ muted: true, audioActive: false });
  });

  test('El manifiesto selecciona la pista estéreo y conserva la música procedural en los otros circuitos', async ({ page }) => {
    await page.route('**/asset-manifest.json', async route => {
      const response = await route.fetch(), data = await response.json();
      for (const id of ['bgm_menu', 'bgm_playa']) {
        data.assets.push({ kind: 'audio', id, path: './' + id + '.wav', sizeBytes: 32044 });
      }
      await route.fulfill({ json: data });
    });
    await page.route('**/bgm_*.wav', route => route.fulfill({ body: stereo(), contentType: 'audio/wav' }));
    await page.reload();
    await waitForGameReady(page);
    await page.keyboard.press('ArrowRight');
    const music = async () => (await state(page)).audio.music;
    await expect.poll(music).toBe('bgm_menu');
    await action(page, 'setTrack', 'playa');
    await start(page);
    await expect.poll(music).toBe('bgm_playa');
    await action(page, 'setTrack', 'crater');
    expect(await music()).toBe('procedural');
  });

  test('Semáforo a 60 Hz, pausa en el 2, arranque turbo y mapa con cuatro pilotos', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await start(page);
    const grid = await state(page);
    expect(grid).toMatchObject({ countdown: 3, audio: { light: 3 }, ticks: 0, minimapVisible: true });
    const markers = page.locator('.minimap [data-driver]');
    await expect(markers).toHaveCount(4);
    const positions = () => markers.evaluateAll(nodes => nodes.map(n => n.getAttribute('transform')));
    const initial = await positions();
    await ticks(page, 59);
    expect((await state(page)).countdown).toBe(3);
    await ticks(page, 1);
    expect(await state(page)).toMatchObject({ countdown: 2, audio: { light: 2 }, ticks: 0 });
    await shot(page, 'm6-countdown');
    await page.keyboard.press('Escape');
    await advance(page, 3000);
    expect(await state(page)).toMatchObject({ countdown: 2, ticks: 0, minimapVisible: false });
    await page.keyboard.press('Escape');
    await ticks(page, 59);
    await page.keyboard.down('w');
    await ticks(page, 1);
    expect(await state(page)).toMatchObject({ countdown: 1, rocketArmed: true, audio: { light: 1 } });
    await ticks(page, 59);
    const before = await state(page);
    expect(before.rivals).toEqual(grid.rivals);
    expect(before.playerPos).toEqual(grid.playerPos);
    await ticks(page, 1);
    expect(await state(page)).toMatchObject({ countdown: 0, audio: { light: 0 }, ticks: 0, rocketStart: true, go: true });
    await ticks(page, 14);
    const launch = await state(page);
    expect(launch.speed).toBeGreaterThan(launch.topSpeed);
    expect(launch.particles.rainbow).toBeGreaterThan(0);
    expect(launch.particles.sparks).toBeGreaterThan(0);
    expect(await positions()).not.toEqual(initial);
    await shot(page, 'm6-rocket-start');
    await ticks(page, 32);
    await expect(page.locator('.signal')).toHaveText('¡Salida turbo!');
    await ticks(page, 45);
    expect((await state(page)).rocketStart).toBe(false);
  });

  test('Maestro bufando, salida tardía y retrovisores independientes en 2P', async ({ page }) => {
    await action(page, 'setMode', 'split');
    await action(page, 'setDifficulty', 'maestro');
    await start(page);
    await page.keyboard.down('w');
    await advance(page, 1300);
    await page.keyboard.down('ArrowUp');
    await advance(page, 1950);
    expect(await state(page)).toMatchObject({ minimapVisible: false, rocketStart: false, sputter: true,
      p2: { rocketStart: true, sputter: false } });
    expect((await state(page)).particles.puff).toBeGreaterThan(0);
    await shot(page, 'm6-split');
    await page.keyboard.down('l');
    await advance(page, 600);
    expect(await state(page)).toMatchObject({ sputter: false, rearView: false, p2: { rearView: true } });
    await page.keyboard.up('l');
    await page.keyboard.up('w');
    await page.keyboard.up('ArrowUp');
    await page.keyboard.press('p');
    await page.getByText('Volver al menú').click();
    await action(page, 'setMode', 'mirror');
    await start(page);
    await advance(page, 2100);
    await page.keyboard.down('w');
    await advance(page, 1000);
    expect(await state(page)).toMatchObject({ mirror: true, rocketStart: false, sputter: false, ticks: 6 });
  });

  test('Retrovisor sin alterar la conducción y dirección errónea tras 72 pasos', async ({ page }) => {
    await action(page, 'setDifficulty', 'aventurero');
    await action(page, 'start');
    await page.keyboard.down('w');
    await advance(page, 1900);
    await page.keyboard.down('r');
    await ticks(page, 1);
    const rear = await state(page);
    expect(rear.rearView).toBe(true);
    await shot(page, 'm6-rear');
    await page.keyboard.up('r');
    await ticks(page, 1);
    expect((await state(page)).rearView).toBe(false);
    await action(page, 'setRearView', true);
    const pose = await state(page);
    expect(pose.rearView).toBe(true);
    await action(page, 'setRearView', false);
    expect((await state(page)).playerPos).toEqual(pose.playerPos);
    await page.keyboard.up('w');
    await action(page, 'place', { s: 68, speed: 0 });
    await page.keyboard.down('s');
    // The first three ticks of braking are still below 0.5 u/s.
    await ticks(page, 3);
    expect((await state(page)).speed).toBeLessThan(0.5);
    await ticks(page, 72);
    expect((await state(page)).wrongWay).toBe(false);
    await ticks(page, 1);
    expect((await state(page)).wrongWay).toBe(true);
    await expect(page.locator('.signal')).toHaveText('¡Al revés!');
    await shot(page, 'm6-wrong-way');
    await page.keyboard.up('s');
    await page.keyboard.down('w');
    await advance(page, 450);
    expect((await state(page)).wrongWay).toBe(false);
  });

  test('Música de vuelta final, mapa de Copa, fanfarria y segunda parrilla', async ({ page }) => {
    await action(page, 'setMode', 'cup');
    await start(page);
    await advance(page, 3000);
    const initial = await state(page);
    expect(initial).toMatchObject({ countdown: 0, audio: { tempo: 132, music: 'procedural' } });
    await advance(page, 86000);
    for (let i = 0; i < 10 && (await state(page)).lap < 3; i++) await advance(page, 500);
    const final = await state(page);
    expect(final).toMatchObject({ lap: 3, finalLapNotice: true, audio: { tempo: 144 } });
    await expect(page.locator('.signal')).toHaveText('¡Vuelta final!');
    await shot(page, 'm6-minimap-race-final');
    await advance(page, 55000);
    expect(await state(page)).toMatchObject({ scene: 'FINISHED', audio: { cue: 'finish' }, minimapVisible: false });
    await page.getByText('Siguiente carrera').click();
    expect(await state(page)).toMatchObject({ countdown: 3, ticks: 0, trackId: 'cueva', audio: { tempo: 132 } });
  });

  test('Contrarreloj congela el fantasma en parrilla y actualiza su icono al salir', async ({ page }) => {
    await action(page, 'setMode', 'timeTrial');
    await action(page, 'start');
    await advance(page, 145000);
    await page.getByText('Otra carrera').click();
    const grid = await state(page);
    expect(grid).toMatchObject({ ghostActive: true, countdown: 3 });
    const ghost = page.locator('[data-driver=ghost]');
    await expect(ghost).toBeVisible();
    const at = await ghost.getAttribute('transform');
    await advance(page, 2800);
    expect((await state(page)).ghostPos).toEqual(grid.ghostPos);
    await advance(page, 4200);
    expect(await ghost.getAttribute('transform')).not.toBe(at);
    await shot(page, 'm6-ghost');
  });

  test('Motor, fricción en tres niveles, vuelo y efectos por objeto', async ({ page }) => {
    await page.keyboard.press('ArrowRight');
    await action(page, 'start');
    const idle = (await state(page)).audio.engine!;
    await action(page, 'teleportToBank');
    const top = (await state(page)).audio.engine!;
    expect(top.pitch).toBeGreaterThan(idle.pitch);
    await page.keyboard.down('w');
    await page.keyboard.down('d');
    await page.keyboard.down('Shift');
    await advance(page, 180);
    expect((await state(page)).audio.engine!.pitch).toBeLessThan(top.pitch);
    await advance(page, 220);
    for (const [ms, skid] of [[550, 930], [800, 1240], [900, 1860]]) {
      await advance(page, ms);
      expect((await state(page)).audio.engine?.skid).toBe(skid);
    }
    await page.keyboard.up('Shift');
    await page.keyboard.up('d');
    await ticks(page, 1);
    expect((await state(page)).audio.engine?.boost).toBe(true);
    await action(page, 'teleportToRamp');
    await advance(page, 750);
    expect((await state(page)).audio.engine?.wind).toBe(true);
    await action(page, 'place', { s: 10, speed: 15 });
    for (const item of ['conchaRoja', 'conchaVerde', 'huevo', 'confeti', 'estrella', 'pluma']) {
      await action(page, 'giveItem', item);
      await action(page, 'useItem');
      expect((await state(page)).audio.cue).toBe(item);
    }
  });

  test.describe('Táctil', () => {
    test.use({ hasTouch: true, viewport: { width: 1024, height: 768 } });
    test('Salida de J2 en Peque y pedal manual en vertical', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await action(page, 'setMode', 'split');
      await page.getByTestId('game-menu-action').tap();
      await advance(page, 1200);
      await page.touchscreen.tap(159, 630);
      await advance(page, 300);
      await shot(page, 'm6-mobile-split');
      await advance(page, 1700);
      expect(await state(page)).toMatchObject({ rocketStart: false, sputter: false, p2: { rocketStart: true } });
      await page.getByRole('button', { name: 'Pausa' }).tap();
      await page.getByText('Volver al menú').tap();
      await action(page, 'setMode', 'quick');
      await page.getByTestId('difficulty-aventurero').tap();
      await page.getByTestId('game-menu-action').tap();
      await advance(page, 1000);
      await page.getByTestId('touch-ArrowUp').tap();
      await advance(page, 2100);
      expect((await state(page)).rocketStart).toBe(true);
      await shot(page, 'm6-mobile-launch');
    });

    test('Podio de Copa en las dos orientaciones del móvil', async ({ page }) => {
      await action(page, 'setMode', 'cup');
      for (let i = 0; i < 4; i++) {
        await action(page, 'start');
        await advance(page, 250000);
      }
      expect(await state(page)).toMatchObject({ scene: 'PODIUM' });
      await page.setViewportSize({ width: 390, height: 844 });
      await advance(page, 250);
      await shot(page, 'm6-mobile-podium');
      await page.setViewportSize({ width: 844, height: 390 });
      await advance(page, 250);
      await shot(page, 'm6-landscape-podium');
    });

    test('Peque con un toque, tablet en dos orientaciones y móvil compacto', async ({ page }) => {
      await shot(page, 'm6-tablet-menu');
      await page.getByTestId('game-menu-action').tap();
      await advance(page, 1250);
      await page.touchscreen.tap(540, 433);
      await advance(page, 2020);
      expect(await state(page)).toMatchObject({ audioActive: true, rocketStart: true, minimapVisible: true });
      await shot(page, 'm6-tablet');
      await page.setViewportSize({ width: 768, height: 1024 });
      await advance(page, 1370);
      await shot(page, 'm6-tablet-portrait');
      await page.setViewportSize({ width: 390, height: 844 });
      await advance(page, 800);
      expect((await state(page)).minimapVisible).toBe(false);
      await shot(page, 'm6-mobile');
      await page.getByRole('button', { name: 'Pausa' }).tap();
      await shot(page, 'm6-mobile-pause');
      await page.getByText('Volver al menú').tap();
      await shot(page, 'm6-mobile-menu');
      await page.setViewportSize({ width: 844, height: 390 });
      await shot(page, 'm6-mobile-landscape-menu');
      await page.getByTestId('game-menu-action').tap();
      await advance(page, 1750);
      await shot(page, 'm6-mobile-landscape');
    });
  });
}
