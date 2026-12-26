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
const SHOT_DIR = process.env.SHOT_DIR ?? join(process.cwd(), '.codex-runs', 'dino-heroe-smoke', 'screenshots');
let server: ViteDevServer;
test.beforeAll(async () => {
  const { createServer } = await import('vite');
  server = await createServer({
    root: join(process.cwd(),'games','dino-heroe'),
    configLoader: 'runner',
    cacheDir: 'node_modules/.vite',
    server: { host: '127.0.0.1', port: PORT, strictPort: true },
  });
  await server.listen();
});
test.afterAll(async () => { await server?.close(); });

async function state(page: Page) {
  return await getGameState(page) as ReturnType<Battle['state']> & { muted: boolean };
}
async function shot(page: Page, name: string) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map(img => img.decode()));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await captureScreenshot(page,join(SHOT_DIR,`m1-${name}.png`));
}
async function openGame(page: Page) {
  const guard = attachErrorGuards(page);
  const resources = new Set<string>();
  page.on('response', response => {
    if (response.ok()) resources.add(response.url());
  });
  await page.goto(URL);
  await waitForGameReady(page);
  const manifest = await page.evaluate(async () => (await fetch('./assets/asset-manifest.json')).json());
  for (const asset of manifest.assets) {
    await expect.poll(() => resources.has(new globalThis.URL(asset.path,URL).href)).toBe(true);
  }
  return guard;
}
const load = (page: Page, level: number) => page.evaluate(id=>window.__GAME_DEBUG__!.loadLevel!(id),level);

test('menú, teclado, ataque automático, gemas, pausa y tres poderes', async ({page})=>{
  const guard = await openGame(page);
  expect((await state(page)).scene).toBe('MENU');
  await expect(page.getByRole('link')).toHaveAttribute('href','../../index.html');
  await expect(page.locator('.stage')).toHaveCount(3);
  await shot(page,'menu');
  await page.getByTestId('game-menu-action').click();
  const start = await state(page);
  expect(start).toMatchObject({ scene:'PLAYING',level:1,hearts:5,eggs:2 });
  await page.keyboard.down('d');
  await advanceGameTime(page,300);
  await page.keyboard.up('d');
  expect((await state(page)).player.x).toBeGreaterThan(start.player.x);
  await advanceGameTime(page,800);
  const attack = await state(page);
  expect(attack.boltActive).toBe(true);
  expect(attack.enemiesCount).toBeGreaterThan(0);
  expect(attack.gems).toBeGreaterThan(0);
  await advanceGameTime(page,1320);
  expect((await state(page)).meteorActive).toBe(true);
  await shot(page,'gameplay');
  await advanceGameTime(page,200);
  expect((await state(page)).meteorActive).toBe(false);
  await advanceGameTime(page,9000);
  const pause = await state(page);
  expect(pause).toMatchObject({ scene:'UPGRADE',xpLevel:2 });
  await advanceGameTime(page,5000);
  expect(await state(page)).toEqual(pause);
  await expect(page.locator('.power:visible')).toHaveCount(3);
  await shot(page,'upgrade-or-boss');
  await page.getByTestId('upgrade-eggs').click();
  expect((await state(page)).eggs).toBe(3);
  for (const p of ['bolt','meteor','eggs','bolt','meteor']) {
    await triggerGameAction(page,'levelUp');
    await triggerGameAction(page,'chooseUpgrade',p);
  }
  expect((await state(page)).powers).toEqual({ bolt:3,eggs:3,meteor:3 });
  guard.assertNoErrors();
});

test('joystick táctil en tablet, giro del dispositivo y sonido persistente',async ({page})=>{
  await page.setViewportSize({width:1024,height:768});
  const guard = await openGame(page);
  await shot(page,'tablet-menu');
  await page.getByRole('button',{name:'Silenciar'}).click();
  await page.getByTestId('stage-2').click();
  const start = await state(page);
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:216,y:600}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:298,y:525}]});
  await advanceGameTime(page,600);
  const moved = await state(page);
  expect(moved.player.x).toBeGreaterThan(start.player.x);
  expect(moved.player.y).toBeLessThan(start.player.y);
  await advanceGameTime(page,500);
  await shot(page,'tablet');
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const stopped = await state(page);
  await advanceGameTime(page,100);
  expect((await state(page)).player).toEqual(stopped.player);
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('canvas')).toHaveAttribute('width','720');
  await shot(page,'mobile');
  await triggerGameAction(page,'levelUp');
  await shot(page,'mobile-upgrade');
  await page.getByRole('button',{name:'Volver al menú'}).click();
  await shot(page,'mobile-menu');
  await page.reload();
  await waitForGameReady(page);
  expect((await state(page)).muted).toBe(true);
  await page.getByRole('button',{name:'Activar sonido'}).click();
  expect((await state(page)).muted).toBe(false);
  guard.assertNoErrors();
});

test('una fruta cura al acercarse con las flechas',async ({page})=>{
  const guard = await openGame(page);
  await load(page,1);
  const { player,fruit } = await state(page);
  await triggerGameAction(page,'hit');
  for (const axis of ['x','y'] as const) {
    const delta = fruit[0][axis] - player[axis];
    const key = axis === 'x' ? (delta > 0 ? 'ArrowRight' : 'ArrowLeft') : (delta > 0 ? 'ArrowDown' : 'ArrowUp');
    await page.keyboard.down(key);
    await advanceGameTime(page,Math.abs(delta)*1000/295);
    await page.keyboard.up(key);
  }
  expect(await state(page)).toMatchObject({ hearts:5,fruit:[] });
  guard.assertNoErrors();
});

test('invulnerabilidad, rescate, jefe con onda y guardado',async ({page})=>{
  const guard = await openGame(page);
  await page.getByTestId('stage-3').click();
  await triggerGameAction(page,'moveRight');
  await advanceGameTime(page,500);
  await triggerGameAction(page,'stopMove');
  await triggerGameAction(page,'spawnBoss');
  await advanceGameTime(page,2400);
  const boss = await state(page);
  expect(boss).toMatchObject({ bossActive:true,level:3 });
  expect(boss.waveRadius).toBeGreaterThan(215);
  await expect(page.getByText('Mega-Spino')).toBeVisible();
  await shot(page,'boss');
  await load(page,1);
  await triggerGameAction(page,'hit');
  await triggerGameAction(page,'hit');
  expect(await state(page)).toMatchObject({hearts:4,invulnerable:1.5});
  for (let i=0;i<12;i++) {
    const current = await state(page);
    if (current.rescues > 0) break;
    if (current.scene === 'UPGRADE') await triggerGameAction(page,'chooseUpgrade');
    else if (current.invulnerable > 0) await advanceGameTime(page,current.invulnerable*1000 + 17);
    else await triggerGameAction(page,'hit');
  }
  expect(await state(page)).toMatchObject({rescues:1,hearts:5,scene:'PLAYING'});
  const score = (await state(page)).score;
  expect(score).toBeGreaterThan(0);
  await triggerGameAction(page,'winPhase');
  await page.reload();
  await waitForGameReady(page);
  await expect(page.locator('.medal:visible')).toHaveCount(1);
  const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('arturo_dino_heroe_v1')!));
  expect(saved).toMatchObject({stars:1,completed:[1],records:[score,0,0]});
  guard.assertNoErrors();
});

test('las tres fases se ganan jugando y la vida de Mega-Spino baja hasta cero',async ({page})=>{
  const guard = await openGame(page);
  await triggerGameAction(page,'start');
  for (const level of [1,2,3]) {
    expect((await state(page)).level).toBe(level);
    let hp = 0, damaged = false;
    for (let step=0;step<90;step++) {
      await advanceGameTime(page,1000);
      const current = await state(page);
      if (current.bossActive) {
        if (hp > current.bossHp) damaged = true;
        hp = current.bossHp;
      }
      if (current.scene==='UPGRADE') await triggerGameAction(page,'chooseUpgrade');
      if (current.scene==='LEVEL_CLEAR') break;
    }
    expect(await state(page)).toMatchObject({ scene:'LEVEL_CLEAR',bossHp:0,bossActive:false });
    if (level===3) {
      expect(damaged).toBe(true);
      await shot(page,'victory');
    }
    await page.locator('.next').click();
  }
  await expect(page.locator('.medal:visible')).toHaveCount(3);
  guard.assertNoErrors();
});
