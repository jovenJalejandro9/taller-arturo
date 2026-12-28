import * as T from 'three';
import { makeDriver } from '../models/drivers';
import { cream, gold, ink, sides } from '../models/paper';
import { bake, box, group, solid } from '../render/geometry';
import type { Materials } from '../render/materials';
import type { Driver } from './championship';

function cup(parent: T.Group, m: Materials) {
  const foil = group(parent);
  const profile = [[0, 0], [0.43, 0], [0.43, 0.13], [0.23, 0.18], [0.12, 0.3],
    [0.12, 0.59], [0.36, 0.7], [0.6, 1], [0.67, 1.53], [0.72, 1.57],
    [0.72, 1.66], [0.61, 1.66], [0.54, 1.07], [0, 0.81]];
  solid(foil, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24), 0xffc42c);
  for (const sign of sides) {
    solid(foil, new T.TorusGeometry(0.35, 0.064, 6, 20), gold, 0.64 * sign, 1.23).scale.y = 1.12;
  }
  solid(foil, new T.OctahedronGeometry(0.22), cream, 0, 1.2, 0.65).scale.set(0.72, 1.3, 0.3);
  bake(foil, m.hoop, 1);
  return foil;
}

export class PodiumStage {
  readonly root = new T.Group();
  private drivers = new Map<Driver, ReturnType<typeof makeDriver>>();
  private winners: ReturnType<typeof makeDriver>[] = [];
  private trophy;
  private wheel = new T.Group();
  time = 0;

  constructor(private m: Materials) {
    const paper = group(this.root), metal = group(this.root);
    solid(paper, new T.CylinderGeometry(5.85, 6.05, 0.38, 48), ink, 0, 0.19).scale.z = 0.57;
    solid(metal, new T.CylinderGeometry(5.86, 5.91, 0.08, 48), gold, 0, 0.29).scale.z = 0.57;
    for (const [place, x, height, color] of [[1, 0, 2.19, gold], [2, -3.08, 1.53, 0xc3deed], [3, 3.08, 1.12, 0xdf8146]]) {
      const w = place === 1 ? 3.24 : 2.82;
      box(paper, ink, x, height * 0.5 + 0.36, 0, w, height, 2.86, 0.11);
      box(place === 1 ? metal : paper, color, x, height * 0.5 + 0.425, 0, w - 0.1, height - 0.13, 2.92, 0.08);
      box(paper, cream, x, height + 0.38, 0, w, 0.1, 2.96, 0.04);
      const n = group(paper, x, 0.425 + height / 2, 1.495);
      n.scale.setScalar(place === 1 ? 1.42 : place === 2 ? 0.94 : 0.76);
      if (place === 1) {
        box(n, ink, 0, 0, 0, 0.23, 0.89, 0.05);
        box(n, ink, -0.12, 0.29, 0, 0.36, 0.19, 0.047).rotation.z = 0.62;
      } else {
        for (const y of [-0.38, 0, 0.38]) box(n, ink, 0, y, 0, 0.63, 0.17, 0.06);
        box(n, ink, 0.23, 0.19, 0, 0.17, 0.38, 0.05);
        box(n, ink, place === 2 ? -0.23 : 0.23, -0.19, 0, 0.17, 0.38, 0.05);
      }
    }
    bake(paper, m.card);
    bake(metal, m.gold);
    this.trophy = cup(this.root, m);
    this.root.visible = false;
  }

  show(ranking: Driver[], position: T.Vector3) {
    this.time = 0;
    this.root.position.copy(position);
    for (const d of this.winners) d.root.removeFromParent();
    this.winners = ranking.slice(0, 3).map((id, i) => {
      if (!this.drivers.has(id)) {
        const d = makeDriver(id, this.m);
        const feet = group(d.root);
        for (const side of sides) {
          box(feet, ink, side * 0.264, 0.215, 0, 0.38, 0.37, 0.38, 0.09);
          box(feet, cream, side * 0.275, 0.12, -0.11, 0.47, 0.24, 0.72, 0.11);
        }
        bake(feet, this.m.card, 1);
        this.drivers.set(id, d);
      }
      const d = this.drivers.get(id)!;
      this.root.add(d.root);
      d.root.rotation.y = Math.PI + [0.12, -0.32, 0.32][i];
      d.root.position.x = [0, -3.08, 3.08][i];
      return d;
    });
  }

  compose(camera: T.PerspectiveCamera, bounds: DOMRect) {
    const t = this.time;
    this.winners.forEach((d, i) => {
      const wave = Math.sin(t * 6 + 2.1 * i);
      d.root.position.y = [2.62, 1.96, 1.55][i] + (i ? 0 : 0.24 * Math.max(0, wave));
      d.torso.rotation.z = wave * 0.093;
      d.head.rotation.set(0.09 + 0.08 * wave, 0.18 * Math.sin(t * 3 + i), 0);
      d.jaw.rotation.x = -0.39 + 0.12 * wave;
      d.tail.rotation.y = wave * 0.42;
      d.grip(this.wheel, i ? 0.68 + wave * 0.15 : 0.97);
    });
    this.trophy.position.copy(this.winners[0].arms[0].fist.position)
      .applyQuaternion(this.winners[0].root.quaternion).add(this.winners[0].root.position);
    this.trophy.position.y += 0.08;
    this.trophy.rotation.z = -0.28 + Math.sin(t * 5) * 0.12;
    this.trophy.scale.setScalar(0.76);
    const target = this.root.position.clone().add(new T.Vector3(0, 3.03, 0));
    const distance = 15, w = innerWidth, h = innerHeight;
    const height = Math.max(11.9 * h / bounds.width, 7.7 * h / bounds.height);
    camera.position.copy(target).add(new T.Vector3(0, 2.36, distance));
    camera.lookAt(target);
    camera.fov = 2 * Math.atan(0.5 * height / distance) * 180 / Math.PI;
    camera.setViewOffset(w, h, w / 2 - bounds.x - bounds.width / 2, h / 2 - bounds.y - bounds.height / 2, w, h);
    camera.updateProjectionMatrix();
  }
}
