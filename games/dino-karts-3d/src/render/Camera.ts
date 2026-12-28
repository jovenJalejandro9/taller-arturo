import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Kart } from '../physics/Kart';
import { angle } from '../track/Circuit';

class Spring {
  value = 0;
  velocity = 0;

  move(target: number, frequency: number, dt: number) {
    if (!dt) {
      this.value = target;
      this.velocity = 0;
    } else {
      this.velocity += ((target - this.value) * frequency ** 2 - 1.85 * frequency * this.velocity) * dt;
      this.value += this.velocity * dt;
    }
    return this.value;
  }
}

export class ChaseCamera {
  readonly view = new PerspectiveCamera(55, 1, 0.12, 680);
  readonly yaw = new Spring();
  readonly roll = new Spring();
  readonly fov = new Spring();
  private elevation = new Spring();
  private distance = new Spring();
  private slope = new Spring();
  private position = new Vector3();
  private target = new Vector3();
  lookAhead = 0;

  constructor(private kart: Kart) {}

  update(dt: number) {
    const k = this.kart;
    const here = k.track.frame(k.s);
    const ahead = k.track.frame(k.s + 12 + k.speed * 0.45);
    const travel = k.yaw - MathUtils.clamp(Math.sin(k.slip), -0.72, 0.72) * 0.78;
    this.lookAhead = MathUtils.clamp(angle(ahead.yaw - here.yaw), -0.7, 0.7) * 0.26;
    const yaw = this.yaw.move(this.yaw.value + angle(travel + this.lookAhead - this.yaw.value), 15, dt);
    const back = this.distance.move(k.gliding ? 10.7 : 8.55 + k.speed * 0.013, 8, dt);
    const up = this.elevation.move(k.p.y + (k.gliding ? 6.25 : 4.15), 18, dt);
    const grade = this.slope.move(k.gliding ? -0.08 : (ahead.center.y - here.center.y) / (12 + k.speed * 0.45), 10, dt);
    this.roll.move(-here.bank * 0.35 + (k.gliding ? k.roll * 0.2 : 0), 9, dt);
    this.fov.move(52 + Math.min(k.speed / 8, 4) + (k.boost ? 9 : 0) + (k.gliding ? 7 : 0), 8, dt);
    this.position.set(k.p.x - back * Math.sin(yaw), up, k.p.z + back * Math.cos(yaw));
    this.target.set(k.p.x + 8 * Math.sin(yaw), k.p.y + (k.gliding ? 0.5 : -0.68) + grade * 9, k.p.z - 8 * Math.cos(yaw));
  }

  compose(menu: boolean, w = innerWidth, h = innerHeight) {
    const camera = this.view;
    camera.aspect = w / h;
    if (menu) {
      const narrow = w / h < 1;
      camera.position.set(-4.3, 2.45, -5.85).add(this.kart.p);
      camera.fov = narrow ? Math.max(79, 35 / camera.aspect) : Math.max(36, 57 / camera.aspect);
      camera.lookAt(this.kart.p.x, this.kart.p.y + 0.58, this.kart.p.z);
      camera.setViewOffset(w, h, narrow ? 0 : -0.226 * w, narrow ? 0.122 * h : -0.053 * h, w, h);
    } else if (this.kart.rearView && !this.kart.finished) {
      // Compose from the nose, leaving the forward camera springs running.
      const k = this.kart, dir = new Vector3(Math.sin(k.yaw), 0, -Math.cos(k.yaw));
      camera.clearViewOffset();
      camera.fov = 63 + Math.max(0, 1 - camera.aspect) * 18;
      camera.position.copy(k.p).addScaledVector(dir, 7.8);
      camera.position.y += k.gliding ? 5.9 : 4.2;
      const target = k.p.clone().addScaledVector(dir, -9);
      target.y += k.gliding ? 0 : k.track.frame(k.s - 9).center.y - k.track.frame(k.s).center.y - 0.8;
      camera.lookAt(target);
    } else {
      camera.clearViewOffset();
      camera.fov = this.fov.value + Math.max(0, 1 - camera.aspect) * 18;
      camera.position.copy(this.position);
      camera.lookAt(this.target);
      camera.rotateZ(this.roll.value);
    }
    camera.updateProjectionMatrix();
  }
}
