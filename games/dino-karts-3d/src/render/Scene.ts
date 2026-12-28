import * as T from 'three';
import type { SeededRng } from '@arturo/game-core';
import type { Kart } from '../physics/Kart';
import { ChaseCamera } from './Camera';
import { buildCourse } from './Course';
import { Racer } from './Racer';

export class Scene {
  private scene = new T.Scene();
  private renderer: T.WebGLRenderer;
  private racer: Racer;
  private wind: (time: number) => void;
  readonly camera: ChaseCamera;

  constructor(canvas: HTMLCanvasElement, private kart: Kart, rng: SeededRng) {
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    const key = new T.DirectionalLight(0xffefd1, 2.08);
    key.position.set(45, 70, -35);
    this.scene.add(key, new T.HemisphereLight(0xfffdf6, 0xc3b4ba, 1.96));
    this.wind = buildCourse(this.scene, kart.track, rng);
    this.racer = new Racer(this.scene, kart);
    this.camera = new ChaseCamera(kart);
    this.camera.update(0);
    this.resize();
  }

  resize() { this.renderer.setSize(innerWidth, innerHeight, false); }

  draw(menu: boolean) {
    this.racer.update();
    this.wind(this.kart.ticks / 60);
    this.camera.compose(menu);
    this.renderer.render(this.scene, this.camera.view);
  }
}
