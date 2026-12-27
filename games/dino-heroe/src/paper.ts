import { getAssetPath, SeededRng, type AssetManifest } from '@arturo/game-core';
import { icons, source } from './icons';
import { worlds } from './adventure';
import type { AssetId } from './assets.generated';

const heroHosts = [0, 3, 1, 2]; // Rex, Trini, Pipo and Brisa. The fifth host is the king.
type Surface = HTMLCanvasElement;
export const sheet = (w: number, h: number, readback = false) => {
  const page = document.createElement('canvas');
  page.width = w;
  page.height = h;
  return page.getContext('2d', { willReadFrequently: readback })!;
};
const urls = new Map<string, string>();
const textures: Record<string, Surface> = {};
export function illustration(key: string) {
  return urls.get(key) ?? source(key);
}

// A tile of fibres shared by the DOM paper, leaves and the moving ground.
function fibres() {
  const c = sheet(256, 256), pixels = c.createImageData(256, 256);
  const rng = new SeededRng(79);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data.fill(rng.next() > .5 ? 255 : 0, i, i + 3);
    pixels.data[i + 3] = rng.range(0, 20);
  }
  c.putImageData(pixels, 0, 0);
  for (let i = 0; i < 950; i++) {
    const x = rng.next() * 256, y = rng.next() * 256;
    c.strokeStyle = i % 2 ? '#ffebbd1a' : '#53221216';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + rng.range(-4, 4), y + rng.range(-4, 4)); c.stroke();
  }
  return c.canvas;
}

function silhouette(img: Surface, color: string) {
  const c = sheet(img.width, img.height, true);
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, img.width, img.height);
  return c.canvas;
}

// Preprint bevel, paper layers and the short cast shadow. The wider contact
// shadow is separate so it can soften as the character leaves the ground.
function cutout(img: HTMLImageElement, grain: Surface, photo: boolean, tint = 0, visitor = false) {
  const w = Math.max(img.width, photo ? 256 : 196), h = Math.round(img.height * w / img.width);
  const edge = Math.ceil(w * (visitor ? .036 : photo ? .004 : .013)), pad = Math.ceil(w * .061);
  const face = sheet(w + pad * 2, h + pad * 2, true);
  if (tint) face.filter = 'hue-rotate(' + tint + 'deg) saturate(1.7)';
  else if (!photo && !visitor) face.filter = 'saturate(.74) sepia(.17)';
  face.drawImage(img, pad, pad, w, h);
  face.filter = 'none';
  if (!photo) {
    face.globalCompositeOperation = 'source-atop';
    face.fillStyle = face.createPattern(grain, 'repeat')!;
    face.fillRect(0, 0, face.canvas.width, face.canvas.height);
    face.fillStyle = '#56220614';
    face.beginPath(); face.moveTo(.9 * w, 0); face.lineTo(.36 * w, h + pad);
    face.lineTo(w + pad, h + pad); face.lineTo(w + pad, 0); face.fill();
  }
  const c = sheet(face.canvas.width, face.canvas.height, true);
  const rim = silhouette(face.canvas, '#ffefc1'), side = silhouette(face.canvas, '#855339');
  c.shadowColor = '#1e120caa'; c.shadowBlur = pad * .64; c.shadowOffsetY = pad * .52;
  c.drawImage(side, edge, edge * 2);
  c.shadowColor = 'transparent';
  c.drawImage(side, 0, edge * 2);
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(rim, x * edge, y * edge);
  c.drawImage(face.canvas, 0, 0);
  return c.canvas;
}

async function decode(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

export async function makeTextures(manifest: AssetManifest) {
  const grain = fibres();
  textures.grain = grain;
  const load = (id: AssetId) => decode(getAssetPath(manifest, id));
  const backgrounds = await Promise.all(worlds.map((_, i) => load(`bg_paper_world${i}` as AssetId)));
  const inputs = await Promise.all([
    ...worlds.map((_, i) => load(`spr_paper_host${i}` as AssetId)),
    load('spr_paper_egg'), load('spr_paper_crystal'),
  ]);
  const [egg, gem] = inputs.slice(worlds.length);
  for (const i of heroHosts.keys()) textures['hero' + i] = cutout(inputs[heroHosts[i]], grain, true);
  textures.hero4 = cutout(inputs[4], grain, true);
  textures.egg = textures.eggs = cutout(egg, grain, true);
  textures.gem = textures.gem0 = cutout(gem, grain, true);
  textures.gem1 = cutout(gem, grain, true, -150);
  textures.gem2 = cutout(gem, grain, true, 155);
  await Promise.all(Object.keys(icons).map(async key => {
    if (textures[key]) return;
    const img = await decode(source(key));
    if (key === 'bubble' || key === 'cloud') {
      const c = sheet(220, 220 * img.height / img.width);
      c.drawImage(img, 0, 0, c.canvas.width, c.canvas.height);
      textures[key] = c.canvas;
    } else textures[key] = cutout(img, grain, false, 0, key.startsWith('visitor-'));
  }));
  // The UI can swap goals mid-step. Keep PNG encoding off the input/render path.
  await Promise.all(Object.entries(textures).filter(([key]) => !key.startsWith('visitor-')).map(([key, img]) =>
    new Promise<void>((resolve, reject) => img.toBlob(blob => {
      if (!blob) return reject(new Error('No se pudo preparar el recorte ' + key));
      urls.set(key, URL.createObjectURL(blob));
      resolve();
    }))));
  document.documentElement.style.setProperty('--grain', 'url(' + illustration('grain') + ')');
  for (const key of new Set([...worlds.flatMap(w => w.creatures.map(name => 'visitor-' + name)), ...worlds.map((_, i) => 'hero' + i)])) {
    textures['white-' + key] = silhouette(textures[key], '#fff');
  }
  return { textures, grain, backgrounds };
}

// Layered folded fronds, cached once and mirrored at the edges of the stage.
export function fern(grain: Surface) {
  const c = sheet(480, 360);
  for (const [angle, size, color] of [
    [.15, .95, '#56723c'], [1.32, 1.28, '#315447'], [.83, 1.18, '#84994e'],
    [.45, .73, '#356453'], [1.14, .88, '#607f43'],
  ] as const) {
    c.save(); c.translate(25, 341); c.rotate(angle); c.scale(size, size);
    const leaf = new Path2D();
    leaf.moveTo(0, 0);
    for (const side of [-1, 1]) {
      leaf.moveTo(0, 0);
      for (let i = 0; i < 10; i++) {
        const y = -25 * i, r = (17 + 27 * Math.sin(i * .37 + .48)) * side;
        leaf.lineTo(r * .82, y - 16); leaf.lineTo(r, y - 42); leaf.lineTo(3 * side, y - 25);
      }
      leaf.lineTo(0, -297);
    }
    c.fillStyle = color; c.shadowColor = '#100a08a6'; c.shadowBlur = 12; c.shadowOffsetY = 9;
    c.fill(leaf); c.shadowColor = 'transparent';
    c.clip(leaf);
    c.fillStyle = '#faffc734'; c.fillRect(-60, -300, 60, 300);
    c.fillStyle = '#152c1b33'; c.fillRect(0, -300, 60, 300);
    c.fillStyle = c.createPattern(grain, 'repeat')!; c.fillRect(-60, -300, 120, 310);
    c.fillStyle = '#fffcc940'; c.fillRect(-2, -300, 2, 300);
    c.restore();
  }
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = '#072d2c67'; c.fillRect(0, 0, 480, 360);
  return c.canvas;
}

// Slide the route underneath the edge of the photographed theatre. Only the
// centre of the frame is transparent, so the stitching vanishes into the wings.
export function stage(image: HTMLImageElement, w: number, h: number, grain: Surface) {
  const c = sheet(w, h);
  const extra = Math.max(0, 1 - w / h) * .17 * w;
  c.drawImage(image, -extra, 0, w + extra * 2, h);
  c.fillStyle = c.createPattern(grain, 'repeat')!;
  c.globalAlpha = .54;
  c.fillRect(0, 0, w, h);
  const front = sheet(w, h);
  front.drawImage(c.canvas, 0, 0);
  front.translate(w / 2, h * .53);
  front.scale(w * .35 + extra, h * .48);
  front.globalCompositeOperation = 'destination-out';
  const mask = front.createRadialGradient(0, 0, .49, 0, 0, 1);
  mask.addColorStop(0, '#000'); mask.addColorStop(.47, '#000c'); mask.addColorStop(1, '#0000');
  front.fillStyle = mask; front.fillRect(-2, -2, 4, 4);
  return { image, back: c.canvas, front: front.canvas };
}
