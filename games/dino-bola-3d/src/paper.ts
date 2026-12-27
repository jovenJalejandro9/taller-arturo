import * as T from 'three';
import { getAssetPath, SeededRng, type AssetManifest } from '@arturo/game-core';
import type { AssetId } from './assets.generated';

const sprites = new Map<string, HTMLImageElement>();
export const host = (id: number) => sprites.get('spr_paper_host' + id)!.outerHTML;
export const keepsake = (id: 'egg' | 'crystal') => sprites.get('spr_paper_' + id)!.outerHTML;

export async function preparePaper(manifest: AssetManifest) {
  const ids: AssetId[] = ['spr_paper_host0', 'spr_paper_host1', 'spr_paper_host2', 'spr_paper_host3',
    'spr_paper_host4', 'spr_paper_egg', 'spr_paper_crystal'];
  await Promise.all(ids.map(async id => {
    const image = new Image();
    image.src = getAssetPath(manifest, id);
    image.alt = '';
    image.draggable = false;
    await image.decode();
    sprites.set(id, image);
  }));
  document.documentElement.style.setProperty('--grain', 'url(' + sheet('grain').toDataURL() + ')');
}

// The same fibres run through the book, the card stock and the folded scenery.
function sheet(kind: string) {
  const canvas = document.createElement('canvas');
  const n = canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!, rng = new SeededRng(1647);
  const pixels = c.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const x = i % n, y = Math.floor(i / n);
    const pulp = Math.sin((x + y) * Math.PI / 16) * Math.sin(y * Math.PI / 32);
    let value = 228 + pulp * 8 + rng.range(-28, 28);
    if (kind === 'grain') value = 128 + rng.range(-100, 100);
    if (kind === 'kraft') value -= 24 + 44 * Math.cos(x * Math.PI / 8);
    if (kind === 'fold') value -= (x % 32 < 16 ? 7 : 43) + (x % 16 === 0 ? 31 : 0);
    if (kind === 'foil') value += 26 * Math.sin((x + y) * Math.PI / 32 + pulp * 0.6) + rng.range(-35, 29);
    pixels.data.set([value, value, value, 255], i * 4);
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 1800; i++) {
    const x = rng.next() * n, y = rng.next() * n;
    c.strokeStyle = i % 2 ? '#fff9' : '#361c102b';
    c.lineWidth = rng.range(0.35, 1.15);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + rng.range(-7, 7), y + rng.range(-5, 5));
    c.stroke();
  }
  return canvas;
}

export function paper(kind: 'card' | 'fold' | 'kraft' | 'foil', vertexColors = true) {
  const texture = new T.CanvasTexture(sheet(kind));
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  const gold = kind === 'foil';
  return new T.MeshStandardMaterial({
    vertexColors, map: texture, bumpMap: texture, roughnessMap: kind === 'kraft' ? null : texture,
    bumpScale: gold ? 0.23 : 0.86, roughness: gold ? 0.26 : 1,
    metalness: gold ? 0.66 : 0, emissive: gold ? 0xa65706 : 0,
    flatShading: kind !== 'card',
  });
}

export const card = paper('card');
export const folded = paper('fold');
folded.side = T.DoubleSide;
export const kraft = paper('kraft');
export const foil = paper('foil');
const cellophane = paper('fold');
Object.assign(cellophane, { transparent: true, opacity: 0.64, depthWrite: false, roughness: 0.19 });
cellophane.emissive.set(0x164461);

export function surface(kind: string) {
  switch (kind) {
    case 'gold': case 'spark': return foil;
    case 'palm': case 'fern': case 'bush': case 'tree': case 'pine':
    case 'volcano': case 'shell': return folded;
    case 'crystal': case 'ice': case 'pearl': return cellophane;
    case 'log': case 'nest': case 'stone': case 'drum': case 'totem': case 'chest': return kraft;
    default: return card;
  }
}
