import * as T from 'three';
import { SeededRng } from '@arturo/game-core';
import { Coins } from '../gameplay/coins';
import type { Race } from '../gameplay/Race';
import { ItemsView } from './ItemsView';
import { Ghost } from '../gameplay/ghost';
import { PodiumStage } from '../gameplay/PodiumStage';
import type { Kart } from '../physics/Kart';
import { GarageStage } from '../models/GarageStage';
import type { Loadout } from '../models/catalog';
import { ChaseCamera } from './Camera';
import { buildCourse } from './Course';
import { Racer } from './Racer';
import { createMaterials, type Materials } from './materials';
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
  private materials: Materials;
  private hemi = new T.HemisphereLight(0xfff9ea, 0x9dbbdd, 1.72);
  private rim = new T.DirectionalLight(0xffd697, 1.06);
  private replay?: Racer;
  private cyan = new T.MeshBasicMaterial({ color: 0x62eeff, vertexColors: true, transparent: true });
  coins: Coins;
  readonly ghost = new Ghost();
  readonly podium: PodiumStage;
  readonly particles: Particles;
  readonly camera: ChaseCamera;
  secondCamera?: ChaseCamera;
  private others: { racer: Racer; particles: Particles }[] = [];
  private items: ItemsView;
  readonly postFx: PostFx;
  inspection: 'track' | 'bridge' | 'flight' | null = null;

  constructor(canvas: HTMLCanvasElement, private kart: Kart, private seed: number, quality: Quality, loadout: Loadout,
    private field: Race) {
    this.renderer = new T.WebGLRenderer({ canvas, alpha: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.key.castShadow = true;
    const shadow = this.key.shadow;
    Object.assign(shadow.camera, { near: 0.1, far: 162, left: -span / 2, right: span / 2, top: span / 2, bottom: -span / 2 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.00024;
    shadow.normalBias = 0.036;
    this.rim.position.set(1, 0.35, 0.54);
    this.scene.add(this.key, this.key.target, this.hemi, this.rim);
    const materials = this.materials = createMaterials(this.renderer);
    this.course = buildCourse(this.track, kart.track, new SeededRng(seed), materials);
    this.coins = new Coins(kart, materials);
    this.track.add(this.coins.mesh);
    this.scene.fog = this.track.fog;
    this.setMagma(kart.track.id === 'crater');
    this.garage = new GarageStage(materials);
    this.podium = new PodiumStage(materials);
    this.scene.add(this.track, this.garage.root, this.podium.root);
    this.racer = new Racer(this.scene, kart, materials, loadout);
    this.items = new ItemsView(this.scene, materials);
    this.particles = new Particles(this.racer.root, this.scene, new SeededRng(seed).range(0, 1000));
    this.cyan.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        outgoingLight = vec3(0.005, 0.14, 0.42) + diffuseColor.rgb * 0.68 +
          vec3(0.025, 0.57, 1.15) * sqrt(vColor.r + vColor.g);
        #include <opaque_fragment>
      `);
    };
    this.camera = new ChaseCamera(kart);
    this.camera.update(0);
    this.postFx = new PostFx(this.renderer, this.scene, this.camera.view, quality);
    this.setQuality(quality);
  }

  reloadCourse() {
    this.course.dispose();
    const track = this.kart.track;
    this.course = buildCourse(this.track, track, new SeededRng(this.seed), this.materials);
    this.coins = new Coins(this.kart, this.materials);
    this.track.add(this.coins.mesh);
    this.scene.fog = this.track.fog;
    this.setMagma(track.id === 'crater');
  }

  startGhost() {
    const equipment = this.ghost.equipment;
    if (!equipment) return;
    this.replay ??= new Racer(this.scene, this.kart, this.materials, equipment);
    this.replay.equip(equipment);
    this.replay.tintGhost(this.cyan);
  }

  syncPack() {
    this.others.forEach(o => {
      o.racer.hide();
      o.particles.hideSpray();
    });
    this.field.pack.slice(1).forEach(({ k, loadout }, i) => {
      if (!this.others[i]) {
        const racer = new Racer(this.scene, k, this.materials, loadout);
        const particles = new Particles(racer.root, this.scene, i + 17);
        this.others.push({ racer, particles });
      }
      const { racer } = this.others[i];
      racer.equip(loadout);
      racer.reset();
    });
    const split = !!this.field.p2;
    const resize = !!this.secondCamera !== split;
    this.secondCamera = split ? new ChaseCamera(this.field.p2!.k) : undefined;
    this.secondCamera?.update(0);
    if (resize) this.resize();
  }

  step(dt: number) {
    this.racer.step(dt);
    this.camera.update(dt);
    this.secondCamera?.update(dt);
    if (this.field.pack.length > 1) this.others.forEach(o => o.racer.step(dt));
  }

  resize() { this.postFx.resize(innerWidth, innerHeight, !!this.secondCamera); }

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

  draw(menu: boolean, garage?: DOMRect, podium?: DOMRect) {
    const shadow = this.key.shadow;
    const edge = garage ? 6 : span / 2;
    if (shadow.camera.top !== edge) {
      Object.assign(shadow.camera, { left: -edge, right: edge, top: edge, bottom: -edge });
      shadow.camera.updateProjectionMatrix();
      shadow.normalBias = garage ? 0.012 : 0.036;
      shadow.bias = garage ? -0.00005 : -0.00024;
    }
    const k = this.kart;
    const cave = !garage && k.track.id === 'cueva', lava = !garage && k.track.id === 'crater';
    this.hemi.color.setHex(cave ? 0xb5c9ff : lava ? 0xffc7ba : 0xfff9ea);
    this.hemi.groundColor.setHex(cave ? 0x998ad2 : lava ? 0xff6733 : 0x9dbbdd);
    this.hemi.intensity = cave ? (menu ? 2.78 : 2.19) : 1.72;
    this.key.intensity = cave ? 2.45 : lava && !podium ? 2.4 : 3.18;
    this.rim.color.setHex(cave ? 0x72ffff : lava ? 0xff9f40 : 0xffd697);
    this.track.visible = !garage;
    this.garage.root.visible = !!garage;
    this.podium.root.visible = !!podium;
    this.coins.mesh.visible = !podium;
    this.racer.root.visible = !podium;
    this.replay?.hide();
    const racing = this.field.pack.length > 1 && !this.field.humansFinished;
    this.items.root.visible = racing;
    this.others.forEach(({ racer }, i) => {
      const other = this.field.pack[i + 1];
      if (!other || other.pilot && (!racing || other.k.finished)) racer.hide();
      else {
        racer.root.visible = true;
        racer.update();
      }
    });
    if (podium) {
      this.racer.hide();
      this.particles.celebrate(this.podium.root, this.podium.time);
      this.podium.compose(this.camera.view, podium);
      this.key.target.position.copy(this.podium.root.position);
      this.key.position.copy(this.key.target.position).add(new T.Vector3(-31, 45, 54));
      this.course.update(k.ticks / 60 + this.podium.time);
      this.postFx.draw(this.camera.view, 'podium');
      return;
    }
    this.racer.update(garage ? this.garage : undefined);
    if (racing) this.items.update(this.field);
    if (this.ghost.active && this.replay && !garage && !menu) {
      this.cyan.opacity = T.MathUtils.smoothstep(k.p.distanceTo(this.ghost.p), 0.15, 2.6) * 0.62;
      if (this.cyan.opacity > 0) this.replay.ghostPose(this.ghost);
    }
    if (garage) {
      this.garage.compose(this.camera.view, garage);
      this.key.target.position.set(0, 0, 0);
      this.key.position.set(-42, 63, -32);
      this.particles.update(k, false);
      this.postFx.draw(this.camera.view, true);
      return;
    }
    const second = this.field.p2;
    this.course.update(Math.max(k.ticks, second?.k.ticks ?? 0) / 60);
    if (second && this.secondCamera) {
      const landscape = innerWidth > innerHeight;
      const w = landscape ? innerWidth / 2 : innerWidth;
      const h = landscape ? innerHeight : innerHeight / 2;
      this.camera.compose(false, w, h);
      this.secondCamera.compose(false, w, h);
      this.drawView(k, this.camera, false, 0);
      this.drawView(second.k, this.secondCamera, false, 1);
      return;
    }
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
    this.drawView(k, this.camera, menu || k.finished || this.inspection === 'track' || this.inspection === 'flight');
  }

  private drawView(k: Kart, camera: ChaseCamera, close: boolean, half?: 0 | 1) {
    this.coins.draw(k);
    const water = !this.magma && k.track.id === 'valle';
    // A finisher keeps their own camera while the other player races.
    // Remove the parked kart from the active player's finish straight.
    if (this.kart.finished && half === 1) this.racer.hide();
    this.particles.update(this.kart, water && k === this.kart, k === this.kart);
    for (const [i, { particles, racer }] of this.others.entries()) {
      const other = this.field.pack[i + 1]?.k;
      if (other) {
        particles.update(other, water && k === other, k === other);
        if (other.finished && other === this.field.p2?.k) {
          if (other === k) { racer.root.visible = true; racer.update(); }
          else racer.hide();
        }
      }
    }
    // Keep the near track inside a small moving shadow frustum.
    const target = this.key.target.position.copy(k.p);
    target.x += 8 * Math.sin(k.yaw);
    target.z -= 8 * Math.cos(k.yaw);
    // Stabilise the projection in the two axes of the light's image plane.
    const spacing = span / this.key.shadow.mapSize.x;
    for (const axis of [across, vertical]) {
      const along = target.dot(axis);
      target.addScaledVector(axis, Math.round(along / spacing) * spacing - along);
    }
    this.key.position.copy(target).addScaledVector(sunlight, 80);
    this.postFx.draw(camera.view, close, half);
  }
}
