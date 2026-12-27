import * as T from 'three';
import { SeededRng } from '@arturo/game-core';
import type { Game } from './game';
import { toy } from './models';
import { paper, surface } from './paper';

const tau = Math.PI * 2;
const cloud = new T.Shape();
cloud.moveTo(-1, 0);
cloud.bezierCurveTo(-1.45, 0, -1.32, 0.53, -0.78, 0.49);
cloud.bezierCurveTo(-0.74, 0.88, -0.34, 0.97, -0.12, 0.7);
cloud.bezierCurveTo(0.13, 1.27, 0.89, 0.95, 0.8, 0.49);
cloud.bezierCurveTo(1.47, 0.55, 1.37, 0, 1, 0);
cloud.closePath();
const cloudShape = new T.ExtrudeGeometry(cloud, { depth: 0.08, bevelEnabled: false, curveSegments: 8 });
const vellum = paper('card', false);
Object.assign(vellum, { transparent: true, opacity: 0.73, depthWrite: false });
vellum.color.set(0xfff5df);
vellum.emissive.set(0x48351b);
const string = new T.BoxGeometry();
const cord = new T.MeshBasicMaterial({ color: 0x865235 });
const lamp = new T.SphereGeometry(0.079, 8, 6);
const glow = new T.MeshBasicMaterial({ color: 0xfff5b2 });
const halo = new T.PlaneGeometry(0.96, 0.96);
const light = document.createElement('canvas');
light.width = light.height = 64;
const ctx = light.getContext('2d')!, falloff = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
falloff.addColorStop(0, '#fffac5');
falloff.addColorStop(0.25, '#ffb73396');
falloff.addColorStop(1, '#ff9e1b00');
ctx.fillStyle = falloff;
ctx.fillRect(0, 0, 64, 64);
const shine = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(light), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
});
const scenery = new Map<string, T.BufferGeometry>();
function geometry(kind: string) {
  if (!scenery.has(kind)) scenery.set(kind, toy(kind));
  return scenery.get(kind)!;
}

type Prop = { x: number; y: number; z: number; size: number; yaw: number; slope: number; batch: T.InstancedMesh };
const stamp = new T.Object3D();

// Keep the decorative cut-outs clear of the playable silhouettes and bridge mouths.
export class Scenery extends T.Group {
  private props: Prop[] = [];
  private batches: T.InstancedMesh[] = [];

  build(game: Game) {
    for (const batch of this.batches) batch.dispose();
    this.clear();
    this.batches = [];
    this.props = [];
    const make = (g: T.BufferGeometry, m: T.Material, n: number, casts = false) => {
      const batch = new T.InstancedMesh(g, m, n);
      batch.count = 0;
      batch.castShadow = casts;
      batch.frustumCulled = false;
      this.batches.push(batch);
      this.add(batch);
      return batch;
    };
    const id = game.worldId;
    const trees = ['tree', 'palm', 'palm', 'pine', 'volcano'][id];
    const small = ['fern', 'fern', 'coral', 'crystal', 'stone'][id];
    const canopy = make(geometry(trees), surface(trees), 270, true);
    const trim = make(geometry(small), surface(small), 1500, true);
    const clouds = make(cloudShape, vellum, 72, true);
    const bulbs = make(lamp, glow, 900);
    const halos = make(halo, shine, 900);
    const wire = make(string, cord, 900);
    const rng = new SeededRng(901 + id);
    for (const { radius, scale, center } of game.zones) {
      const add = (batch: T.InstancedMesh, x: number, z: number, size: number, y = 0, yaw = 0, slope = 0) =>
        this.props.push({ batch, x, z: z + center, size: size * scale, y: y * scale + game.floor(x, z + center), yaw, slope });
      const n = Math.round(tau * radius / scale);
      const sag = (i: number) => 1.96 - 0.76 * Math.sin(Math.PI * (i % 8) / 8);
      for (let i = 0; i < n; i++) {
        const a = i * tau / n, x = Math.sin(a) * radius, z = Math.cos(a) * radius;
        if (Math.abs(x) < scale * 4) continue;
        const h = sag(i);
        add(bulbs, x, z, 1, h);
        add(halos, x, z, 1, h);
        if (Math.abs(Math.sin((i + 1) * tau / n) * radius) >= scale * 4) add(wire, x, z, 1, h, a + Math.PI / n, sag(i + 1) - h);
        if (i % 3 === 0) add(canopy, x * 1.043, z * 1.043, rng.range(1.9, 3.8), -0.53, a);
        add(trim, x * 1.005, z * 1.005, rng.range(0.66, 1.23), -0.09, a);
      }
      for (let i = 0; i < 245; i++) {
        const a = rng.range(0, tau), r = Math.sqrt(rng.next()) * radius;
        add(trim, Math.cos(a) * r, Math.sin(a) * r, rng.range(0.14, 0.39), -0.03, a);
      }
      for (let i = 0; i < 24; i++) {
        const a = rng.range(0, tau), r = Math.sqrt(rng.next()) * radius;
        add(clouds, r * Math.cos(a), r * Math.sin(a), rng.range(0.64, 1.6), rng.range(2.9, 4.3));
      }
    }
  }

  update(game: Game) {
    const { x, z, time, size } = game;
    for (const batch of this.batches) batch.count = 0;
    for (const p of this.props) {
      if (Math.abs(p.x - x) > size * 24 || p.z - z > 7 * size || z - p.z > size * 31) continue;
      const { batch, yaw } = p;
      const g = batch.geometry;
      stamp.position.set(p.x, p.y, p.z);
      stamp.rotation.set(0, yaw, 0, 'YXZ');
      stamp.scale.setScalar(p.size);
      if (g === cloudShape) {
        const fade = T.MathUtils.smoothstep((z - p.z) / size, 4.4, 9.4);
        if (!fade) continue;
        stamp.position.x += Math.sin(time * 0.24 + p.z) * p.size * 1.66;
        stamp.scale.multiplyScalar(fade);
      } else if (g === string) {
        const dh = p.slope;
        stamp.scale.set(1.04 * p.size, 0.021 * p.size, 0.021 * p.size);
        stamp.rotation.z = Math.atan(dh);
        stamp.position.x += 0.5 * p.size * Math.cos(yaw);
        stamp.position.z -= 0.5 * p.size * Math.sin(yaw);
        stamp.position.y += 0.5 * p.size * dh;
      } else if (g === halo) {
        stamp.rotation.x = -0.55;
        stamp.scale.multiplyScalar(1 + 0.16 * Math.sin(time * 3 + p.x));
      } else if (g !== lamp) {
        if (p.z > z && Math.abs(p.x - x) < p.size && p.z - z < p.size * 2) continue;
        stamp.rotation.z = Math.sin(time * 1.62 + p.x) * 0.078;
      }
      stamp.updateMatrix();
      batch.setMatrixAt(batch.count++, stamp.matrix);
    }
    for (const batch of this.batches) {
      batch.visible = batch.count > 0;
      if (!batch.visible) continue;
      batch.instanceMatrix.clearUpdateRanges();
      batch.instanceMatrix.addUpdateRange(0, batch.count * 16);
      batch.instanceMatrix.needsUpdate = true;
    }
  }
}
