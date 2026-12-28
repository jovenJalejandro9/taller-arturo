import * as T from 'three';
import type { Circuit } from '../track/Circuit';
import type { Kart } from '../physics/Kart';
import { bake, solid } from '../render/geometry';
import type { Materials } from '../render/materials';

export const coinLimit = 10;

function placements(track: Circuit, speed: number) {
  const { length, bank, lip, spec, mirror } = track;
  const rows = [
    [18, 3.6], [bank + (track.id === 'valle' ? 100 : 10), 4.7],
    [lip - 76, 3.8], [lip + spec.gap + 110, 4.1], [length - 101, 4.2],
  ];
  const coins = rows.flatMap(([start, x], row) => {
    const sign = Math.sign(track.frame(start + 14).bank) || (row % 2 ? -1 : 1) * (mirror ? -1 : 1);
    return Array.from({ length: 5 }, (_, i) => {
      const index = start + i * 7;
      const frame = track.frame(index);
      return { index, p: frame.at(x * sign, 1.48), yaw: -frame.yaw, taken: false };
    });
  });
  for (let distance = 10; distance < spec.gap; distance += 8) {
    const index = lip + distance, frame = track.frame(index);
    const y = 2.2 + distance * (spec.gap > 80 ? 0.109 : 0.13);
    coins.push({ index, p: frame.at(track.shortcutLane * 0.88, y), yaw: -frame.yaw, taken: false });
  }
  const { start, end, launch, landing } = track.cut;
  const delta = landing.clone().sub(launch);
  const duration = Math.hypot(delta.x, delta.z) / speed;
  for (let j = 1; j <= 7; j++) {
    const t = j / 8;
    const p = launch.clone().lerp(landing, t);
    p.y += 1.65 + 3 * duration ** 2 * t * (1 - t);
    coins.push({ index: start + (end - start) * t, p, yaw: -Math.atan2(delta.x, -delta.z), taken: false });
  }
  return coins;
}

export class Coins {
  private fields = new Map<Kart, ReturnType<typeof placements>>();
  readonly mesh;
  private transform = new T.Object3D();
  flash = 0;

  constructor(k: Kart, m: Materials) {
    const all = placements(k.track, k.top);
    this.fields.set(k, all);
    const die = new T.Group();
    solid(die, new T.CylinderGeometry(0.82, 0.82, 0.22, 24), 0xffae12).rotation.x = Math.PI / 2;
    const star = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.235 : 0.5, a = i * Math.PI / 5;
      const x = r * Math.sin(a), y = r * Math.cos(a);
      if (i) star.lineTo(x, y);
      else star.moveTo(x, y);
    }
    for (const sign of [-1, 1]) {
      solid(die, new T.TorusGeometry(0.73, 0.086, 6, 24), 0xffeb68, 0, 0, sign * 0.117);
      solid(die, new T.TorusGeometry(0.592, 0.028, 5, 24), 0xb9650e, 0, 0, sign * 0.115);
      solid(die, new T.ExtrudeGeometry(star, { depth: 0.04, bevelSegments: 1, bevelSize: 0.028,
        bevelThickness: 0.019 }), 0xfff091, 0, 0, sign * 0.14 - 0.02);
    }
    bake(die, m.hoop, 1);
    this.mesh = new T.InstancedMesh((die.children[0] as T.Mesh).geometry, m.hoop, all.length);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
  }

  reset(k: Kart, main = false) {
    if (main) this.flash = 0;
    this.fields.set(k, placements(k.track, k.top));
  }

  nextLane(k: Kart) {
    if (k.coinsInRace >= coinLimit) return;
    const coin = this.fields.get(k)!.find(c => !c.taken && c.index > k.s && c.index < k.s + 43);
    if (coin) return coin.p.clone().sub(k.track.frame(coin.index).center).dot(k.track.frame(coin.index).right);
  }

  collect(k: Kart, dt: number, main: boolean) {
    if (main) this.flash = Math.max(0, this.flash - dt);
    if (k.rescue || k.coinsInRace >= coinLimit) return false;
    for (const coin of this.fields.get(k)!) {
      if (coin.taken || Math.abs(coin.index - k.s) > (k.cutting ? 10 : 3)) continue;
      const dx = k.p.x - coin.p.x, dz = k.p.z - coin.p.z;
      if (dx * dx + dz * dz > 1.86 ** 2 || Math.abs(k.p.y + 0.83 - coin.p.y) > 2.4) continue;
      coin.taken = true;
      k.coinsInRace++;
      if (main) this.flash = 0.52;
      return true;
    }
    return false;
  }

  draw(k: Kart) {
    const o = this.transform, time = k.ticks / 60;
    let n = 0;
    if (k.coinsInRace < coinLimit) for (const coin of this.fields.get(k)!) {
      if (coin.taken || coin.p.distanceToSquared(k.p) > 160 ** 2) continue;
      o.position.copy(coin.p);
      o.position.y += 0.12 * Math.sin(time * 4 + coin.index * 0.14);
      o.rotation.set(0, coin.yaw + time * 3.4 + coin.index * 0.039, 0.063);
      o.updateMatrix();
      this.mesh.setMatrixAt(n++, o.matrix);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
