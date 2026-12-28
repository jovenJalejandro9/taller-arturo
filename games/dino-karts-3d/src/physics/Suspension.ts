import RAPIER from '@dimforge/rapier3d-compat';
import { MathUtils, Vector3 } from 'three';
import type { Circuit } from '../track/Circuit';

export const GRAVITY = 26;
const MASS = 0.65, STIFFNESS = 28, DAMPING = 6.5;
export const HEIGHT = 0.64;
const TRAVEL = HEIGHT + GRAVITY * MASS / (4 * STIFFNESS);
export const WHEEL_RADIUS = 0.405;

export class Suspension {
  readonly world = new RAPIER.World({ x: 0, y: -GRAVITY, z: 0 });
  readonly body: RAPIER.RigidBody;
  readonly wheels = [-1, 1].flatMap(end => [-1, 1].map(side => ({
    x: side * 0.98, z: end * 0.92, compression: 0, normal: new Vector3(0, 1, 0), ground: 0,
  })));
  readonly normal = new Vector3(0, 1, 0);
  contacts = 0;
  compression = 0;
  private readonly ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });

  constructor(track: Circuit) {
    this.world.createCollider(RAPIER.ColliderDesc.trimesh(track.vertices, track.indices));
    this.body = this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setAdditionalMass(MASS).lockRotations().setCanSleep(false));
    this.body.recomputeMassPropertiesFromColliders();
    this.world.updateSceneQueries();
  }

  massRatio = 1;

  setWeight(weight: number) {
    this.massRatio = 1 + (weight - 4) * 0.035;
    this.body.setAdditionalMass(MASS * this.massRatio, true);
    this.body.recomputeMassPropertiesFromColliders();
  }

  // The chassis attitude moves each spring anchor. Damp against the velocity
  // relative to the contact plane, so going uphill doesn't fake a landing.
  sample(p: Vector3, v: Vector3, yaw: number, pitch: number, roll: number) {
    this.normal.set(0, 0, 0);
    this.contacts = this.compression = 0;
    let force = 0;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const w of this.wheels) {
      const anchor = p.y + w.x * Math.sin(roll) - w.z * Math.sin(pitch);
      this.ray.origin.x = p.x + w.x * c - w.z * s;
      this.ray.origin.y = anchor + 1;
      this.ray.origin.z = p.z + w.x * s + w.z * c;
      const hit = this.world.castRayAndGetNormal(this.ray, 40, false);
      w.ground = hit ? this.ray.origin.y - hit.timeOfImpact : -Infinity;
      w.compression = MathUtils.clamp(TRAVEL - (anchor - w.ground), 0, 0.47);
      if (!hit || w.compression === 0) continue;
      w.normal.copy(hit.normal);
      if (w.normal.y < 0) w.normal.negate();
      this.normal.add(w.normal);
      this.contacts++;
      this.compression += w.compression / 4;
      const rate = -v.dot(w.normal) / w.normal.y;
      force += Math.max(0, STIFFNESS * w.compression + DAMPING * rate);
    }
    if (this.contacts) this.normal.normalize();
    else this.normal.y = 1;
    return force;
  }

  integrate(dt: number, p: Vector3, v: Vector3, force: number) {
    this.world.timestep = dt;
    this.body.setLinvel(v, true);
    this.body.applyImpulse({ x: 0, y: force * dt, z: 0 }, true);
    this.world.step();
    p.copy(this.body.translation());
    v.copy(this.body.linvel());
  }

  get extension() { return TRAVEL; }
}
