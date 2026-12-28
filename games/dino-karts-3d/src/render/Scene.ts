import * as T from 'three';
import type { SeededRng } from '@arturo/game-core';
import type { Kart } from '../physics/Kart';
import { GarageStage } from '../models/GarageStage';
import type { Loadout } from '../models/catalog';
import { ChaseCamera } from './Camera';
import { buildCourse } from './Course';
import { Racer } from './Racer';
import { createMaterials } from './materials';
import { sunlight } from './shaders';
import { PostFx, type Quality } from './postfx';
import { Particles } from './particles';

const span = 64;
const across = new T.Vector3(0, 1, 0).cross(sunlight).normalize();
const vertical = new T.Vector3().crossVectors(sunlight, across);
export class Scene {
  private scene = new T.Scene();
  private renderer: T.WebGLRenderer;
  private key = new T.DirectionalLight(0xffedcc, 3.18);
  readonly racer: Racer;
  readonly garage: GarageStage;
  private track = new T.Scene();
  private course: ReturnType<typeof buildCourse>;
  private magma = false;
  readonly particles: Particles;
  readonly camera: ChaseCamera;
  readonly postFx: PostFx;
  inspection: 'track' | 'bridge' | 'flight' | null = null;

  constructor(canvas: HTMLCanvasElement, private kart: Kart, rng: SeededRng, quality: Quality, loadout: Loadout) {
    this.renderer = new T.WebGLRenderer({ canvas, alpha: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.key.castShadow = true;
    const shadow = this.key.shadow;
    Object.assign(shadow.camera, { near: 0.1, far: 162, left: -span / 2, right: span / 2, top: span / 2, bottom: -span / 2 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.00024;
    shadow.normalBias = 0.036;
    const rim = new T.DirectionalLight(0xffd697, 1.06);
    rim.position.set(1, 0.35, 0.54);
    this.scene.add(this.key, this.key.target, new T.HemisphereLight(0xfff9ea, 0x9dbbdd, 1.72), rim);
    const materials = createMaterials(this.renderer);
    this.course = buildCourse(this.track, kart.track, rng, materials);
    this.scene.fog = this.track.fog;
    this.garage = new GarageStage(materials);
    this.scene.add(this.track, this.garage.root);
    this.racer = new Racer(this.scene, kart, materials, loadout);
    this.particles = new Particles(this.racer.root, this.track, rng.range(0, 1000));
    this.camera = new ChaseCamera(kart);
    this.camera.update(0);
    this.postFx = new PostFx(this.renderer, this.scene, this.camera.view, quality);
    this.setQuality(quality);
  }

  resize() { this.postFx.resize(innerWidth, innerHeight); }

  get shadowSize() { return this.key.shadow.map?.width ?? 0; }

  setQuality(quality: Quality) {
    this.postFx.quality = quality;
    const size = quality === 'alta' ? 2048 : 1024;
    const shadow = this.key.shadow;
    if (size !== shadow.mapSize.width) {
      shadow.mapSize.set(size, size);
      shadow.map?.dispose();
      shadow.map = null;
    }
    this.resize();
  }

  setMagma(active: boolean) {
    this.magma = active;
    this.course.setMagma(active);
  }

  draw(menu: boolean, garage?: DOMRect) {
    const shadow = this.key.shadow;
    const edge = garage ? 6 : span / 2;
    if (shadow.camera.top !== edge) {
      Object.assign(shadow.camera, { left: -edge, right: edge, top: edge, bottom: -edge });
      shadow.camera.updateProjectionMatrix();
      shadow.normalBias = garage ? 0.012 : 0.036;
      shadow.bias = garage ? -0.00005 : -0.00024;
    }
    this.track.visible = !garage;
    this.garage.root.visible = !!garage;
    this.racer.update(garage ? this.garage : undefined);
    this.particles.update(this.kart, !garage && !this.magma);
    if (garage) {
      this.garage.compose(this.camera.view, garage);
      this.key.target.position.set(0, 0, 0);
      this.key.position.set(-42, 63, -32);
      this.postFx.draw(true);
      return;
    }
    this.course.update(this.kart.ticks / 60);
    this.camera.compose(menu);
    const view = this.camera.view;
    if (this.kart.finished) {
      const portrait = innerWidth <= innerHeight;
      view.position.set(-3.24, 2.118, 6.672).applyQuaternion(this.racer.root.quaternion).add(this.kart.p);
      view.lookAt(this.kart.p.x, this.kart.p.y + 0.768, this.kart.p.z);
      view.fov = portrait ? Math.max(56, 36 / view.aspect) : Math.max(33, 54 / view.aspect);
      view.setViewOffset(innerWidth, innerHeight, portrait ? 0 : innerWidth * 0.218,
        portrait ? innerHeight * 0.206 : 0, innerWidth, innerHeight);
      view.updateProjectionMatrix();
    } else if (this.inspection && !menu) {
      if (this.inspection === 'bridge') {
        view.position.set(-31, 16, 44);
        view.lookAt(-18, 3, 5);
        view.fov = 47;
      } else if (this.inspection === 'flight') {
        view.position.set(-3.2, 5.34, 8.127).applyQuaternion(this.racer.root.quaternion).add(this.kart.p);
        view.lookAt(this.kart.p.x, this.kart.p.y + 1.63, this.kart.p.z);
        view.fov = 41;
      } else {
        view.position.set(-3.45, 2.45, -5.3).applyQuaternion(this.racer.root.quaternion).add(this.kart.p);
        view.lookAt(this.kart.p.x, this.kart.p.y + 0.65, this.kart.p.z);
        view.fov = 44;
      }
      view.updateProjectionMatrix();
    }
    // Keep the near track inside a small moving shadow frustum.
    const target = this.key.target.position.copy(this.kart.p);
    target.x += 8 * Math.sin(this.kart.yaw);
    target.z -= 8 * Math.cos(this.kart.yaw);
    // Stabilise the projection in the two axes of the light's image plane.
    const spacing = span / this.key.shadow.mapSize.x;
    for (const axis of [across, vertical]) {
      const along = target.dot(axis);
      target.addScaledVector(axis, Math.round(along / spacing) * spacing - along);
    }
    this.key.position.copy(target).addScaledVector(sunlight, 80);
    this.postFx.draw(menu || this.kart.finished || this.inspection === 'track' || this.inspection === 'flight');
  }
}
