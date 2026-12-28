import * as T from 'three';
import type { Ghost } from '../gameplay/ghost';
import type { Kart } from '../physics/Kart';
import type { Materials } from './materials';
import { HEIGHT, WHEEL_RADIUS } from '../physics/Suspension';
import { bake, box, group, solid } from './geometry';
import { type Loadout } from '../models/catalog';
import { makeChassis } from '../models/chassis';
import { makeDriver } from '../models/drivers';
import { makeGlider } from '../models/gliders';
import { gold } from '../models/paper';

class Spring {
  value = 0;
  rate = 0;

  move(target: number, frequency: number, damping: number, dt: number) {
    this.rate += ((target - this.value) * frequency ** 2 - this.rate * damping * frequency) * dt;
    this.value += this.rate * dt;
  }
}

// All springs and transient events run on the simulation clock. Drawing a
// second viewport or skipping intermediate renders cannot change a pose.
class Motion {
  tail = new Spring();
  flutter = new Spring();
  recoil = new Spring();
  time = 0;
  turn = 0;
  lean = 0;
  cheer = 0;
  private air = false;
  private impulse = 0;
  private flash = 0;
  private remaining = 0;

  step(k: Kart, dt: number) {
    this.time += dt;
    const wind = Math.min(1.6, k.speed / 28);
    const launch = k.gliding && !this.air;
    const burst = k.boostTime > this.impulse;
    if (launch || burst || k.ringFlash > this.flash) this.remaining = 0.59;
    this.air = k.gliding;
    this.flash = k.ringFlash;
    this.impulse = k.boostTime;
    this.remaining -= dt;
    this.cheer = T.MathUtils.damp(this.cheer, this.remaining > 0 || k.finished ? 1 : 0, 12, dt);
    const drift = k.drift * 0.63 + k.steering * (k.drift ? 0.37 : 1);
    this.turn = T.MathUtils.damp(this.turn, drift, 10, dt);
    this.lean = T.MathUtils.damp(this.lean, drift * (k.drift ? 0.315 : 0.165), 8, dt);
    const bounce = T.MathUtils.clamp(k.v.y * 0.048, -0.5, 0.5) - k.landing * 0.47;
    this.tail.move(0.27 * Math.sin(this.time * 5) * (0.32 + wind) - drift * 0.49 + bounce, 10, 0.78, dt);
    this.flutter.move((0.032 + wind * 0.19) * Math.sin(this.time * 14) + bounce, 17, 0.64, dt);
    this.recoil.move(burst ? 1.22 : 0, 22, 0.73, dt);
  }
}

// Cache by component, not by combination, so trying every part builds just
// four drivers, five chassis and three wings per racer.
function parts<K extends string, P extends { root: T.Group }>(make: (key: K, m: Materials) => P, m: Materials) {
  const cache = new Map<K, P>();
  return (key: K) => {
    if (!cache.has(key)) cache.set(key, make(key, m));
    return cache.get(key)!;
  };
}

export class Racer {
  readonly root: T.Group;
  private shadow: T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>;
  private hook: T.Group;
  private motion = new Motion();
  private drivers;
  private chassis;
  private gliders;
  private driver!: ReturnType<typeof makeDriver>;
  private frame!: ReturnType<typeof makeChassis>;
  private glider!: ReturnType<typeof makeGlider>;

  constructor(scene: T.Scene, private kart: Kart, m: Materials, loadout: Loadout) {
    this.root = group(scene);
    this.drivers = parts(makeDriver, m);
    this.chassis = parts(makeChassis, m);
    this.gliders = parts(makeGlider, m);
    this.equip(loadout);
    this.hook = group(this.root, 0, 2.67);
    solid(this.hook, new T.TorusGeometry(0.41, 0.12, 6, 12, Math.PI * 1.5), gold).rotation.z = 1.54;
    box(this.hook, gold, 0.41, 1.02, 0, 0.22, 2, 0.19);
    bake(this.hook, m.gold, 1);
    this.shadow = new T.Mesh(new T.CircleGeometry(1, 32),
      new T.MeshBasicMaterial({ color: 0x172236, transparent: true, opacity: 0.36, depthWrite: false }));
    this.shadow.material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        diffuseColor.a *= 1.0 - smoothstep(0.18, 0.5, distance(vUv, vec2(0.5)));
        #include <opaque_fragment>
      `);
    };
    this.shadow.material.defines = { USE_UV: '' };
    scene.add(this.shadow);
  }

  equip(loadout: Loadout) {
    this.frame?.root.removeFromParent();
    this.driver?.root.removeFromParent();
    this.glider?.root.removeFromParent();
    this.frame = this.chassis(loadout.chassis);
    this.driver = this.drivers(loadout.driver);
    this.glider = this.gliders(loadout.glider);
    this.root.add(this.frame.root);
    this.frame.body.add(this.driver.root, this.glider.root);
  }

  hide() { this.root.visible = this.shadow.visible = false; }

  // This racer owns its meshes. Replacing material references leaves the
  // shared PBR stocks and the player's model untouched.
  tintGhost(material: T.Material) {
    this.root.traverse(node => {
      if (node instanceof T.Mesh) {
        node.material = material;
        node.castShadow = node.receiveShadow = false;
      }
    });
  }

  ghostPose(g: Ghost) {
    this.root.visible = true;
    this.shadow.visible = this.hook.visible = false;
    this.root.position.copy(g.p);
    this.root.rotation.y = -g.yaw;
    this.frame.body.rotation.set(g.pitch, 0, g.roll);
    this.frame.steering.rotation.z = -g.steering * 0.86;
    this.driver.head.rotation.y = -g.steering * 0.5;
    this.driver.grip(this.frame.steering, 0);
    this.glider.deploy(g.wing);
    this.frame.wheels.forEach((wheel, i) => {
      const { x, z } = this.kart.suspension.wheels[i];
      wheel.update(x, x * Math.sin(g.roll) - z * Math.sin(g.pitch) + WHEEL_RADIUS - HEIGHT, z);
      wheel.pivot.rotation.set(0, z < 0 ? -g.steering * 0.44 : 0, g.roll);
      wheel.wheel.rotation.x = g.spin;
    });
  }

  reset() { this.motion = new Motion(); }
  step(dt: number) { this.motion.step(this.kart, dt); }

  get pose() {
    const { head, torso, tail, jaw, scarf, eyes, crest } = this.driver;
    return {
      head: head.rotation.y, eyes: eyes[0].pupil.position.x, torso: torso.rotation.z,
      tail: tail.rotation.y, scarf: scarf.rotation.x, crest: crest.rotation.x, jaw: jaw.rotation.x,
      hands: this.driver.arms.map(arm => arm.fist.position.y),
      cheer: this.motion.cheer, steering: this.frame.steering.rotation.z, exhaust: this.frame.pipes.position.z,
      wingAngle: this.glider.wings[1].panel.rotation.z, deployed: this.glider.root.visible,
      wheels: this.frame.wheels.map(w => ({ y: w.pivot.position.y, spin: w.wheel.rotation.x,
        angle: w.pivot.rotation.y, arm: w.arms.rotation.z })),
    };
  }

  update(stage?: { angle: number; displayWing: boolean }) {
    const k = this.kart, motion = this.motion;
    const { body, steering, pipes } = this.frame;
    const { head, torso, tail, jaw, scarf, eyes, crest } = this.driver;
    this.root.position.copy(k.p);
    this.root.rotation.y = -k.yaw + k.spinTicks * Math.PI * 2 / 51;
    if (stage) {
      this.root.position.set(0, HEIGHT, 0);
      this.root.rotation.y = stage.angle;
    }
    this.hook.visible = !!k.rescue;
    body.rotation.set(stage ? 0 : k.pitch, 0, stage ? 0 : k.roll);
    steering.rotation.set(0.33, 0, -k.steering * 0.86);
    pipes.position.z = 1.461 - motion.recoil.value + Math.sin(motion.time * 73) * 0.017 * Math.min(1, k.speed / 16);
    const { cheer, turn, lean, time } = motion;
    torso.rotation.set(0.019 * Math.sin(time * 4) + cheer * 0.035, -turn * 0.16 + cheer * 0.92, -lean);
    head.rotation.set(0.046 + 0.027 * Math.sin(time * 3) + cheer * 0.18, -turn * 0.46 * (1 - cheer) +
      (stage ? -Math.sin(stage.angle) * 0.28 : 0) + cheer * 1.94, turn * 0.064, 'YXZ');
    jaw.rotation.x = -0.058 - cheer * 0.48 - 0.018 * Math.sin(time * 4.7);
    tail.rotation.set(motion.flutter.value * 0.72, motion.tail.value, 0);
    scarf.rotation.set(0.09 - k.speed * 0.009 + motion.flutter.value, motion.tail.value * 0.64, 0.1);
    crest.rotation.x = motion.flutter.value * 0.547 + k.speed * 0.002;
    for (const { eye, pupil, side } of eyes) {
      eye.scale.y = 1 - 0.91 * Math.max(0, 1 - Math.abs(time % 3.7 - 3.57) * 14);
      pupil.position.x = -side * 0.032 + turn * 0.048 - cheer * 0.027;
    }
    this.driver.grip(steering, cheer);
    this.glider.deploy(stage ? Number(stage.displayWing) : k.wing);
    const { wheels, extension } = k.suspension;
    for (const [i, w] of wheels.entries()) {
      const axle = this.frame.wheels[i];
      const y = stage ? WHEEL_RADIUS - HEIGHT :
        w.x * Math.sin(k.roll) - w.z * Math.sin(k.pitch) - extension + w.compression + WHEEL_RADIUS;
      axle.update(w.x, y, w.z);
      axle.pivot.rotation.set(0, w.z < 0 ? -k.steering * 0.44 : 0, body.rotation.z);
      axle.wheel.rotation.x = k.wheelSpin;
    }
    if (stage) {
      this.shadow.visible = true;
      this.shadow.position.set(0, 0.012, 0);
      this.shadow.rotation.set(-Math.PI / 2, 0, stage.angle);
      this.shadow.material.opacity = 0.78;
      this.shadow.scale.set(1.86, 2.22, 1);
      return;
    }
    this.shadow.visible = !k.rescue && wheels.every(w => Number.isFinite(w.ground));
    if (this.shadow.visible) {
      const height = wheels.reduce((sum, w) => sum + w.ground, 0) / 4;
      this.shadow.position.set(k.p.x, height + 0.128, k.p.z);
      const size = Math.max(0.4, 1 - (k.p.y - height) * 0.095);
      this.shadow.material.opacity = 0.68 * size;
      this.shadow.scale.set(2.13 * size, 2.45 * size, 1);
      const up = wheels.reduce((v, w) => v.add(w.normal), new T.Vector3()).normalize();
      this.shadow.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), up);
      this.shadow.rotateZ(-k.yaw);
    }
  }
}
