import type { Relief } from './relief';

export const dt = 1 / 60;
export const gravity = 15.5;
export interface Point { x: number; z: number }

export class Ball implements Point {
  x = 0;
  z = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  size = 1;
  terrainHeight = 0;
  height = 0; // clearance between the ball and the surface
  cargo = 0;
  wobble = 0;
  lean = { x: 0, z: 0 };
  private phaseAngle = 0;
  get base() { return this.terrainHeight + this.height; }
  get flight() { return this.height > 0 || this.vy > 0 && this.launched; }
  private launched = false;

  // Solid core and a load carried at the rim. Translational and angular
  // acceleration are coupled through the effective mass m + I/r².
  get massInertia() { return (0.4 * this.size ** 3 + this.cargo) * (this.size * 0.5) ** 2; }
  get resistance() {
    const core = this.size ** 3;
    const rollingMass = core + this.cargo + this.massInertia / (this.size * 0.5) ** 2;
    return (rollingMass / 1.4) ** 0.115;
  }

  load(item: Point & { size: number }) {
    this.cargo += 0.115 * item.size ** 3;
    const ratio = item.size / this.size;
    if (ratio < 0.56) return;
    this.wobble = Math.min(1, this.wobble * 0.48 + ratio ** 3);
    const angle = Math.atan2(item.z - this.z, item.x - this.x);
    this.lean.x = Math.cos(angle);
    this.lean.z = Math.sin(angle);
    this.phaseAngle = 0;
  }

  get tilt() { return this.wobble * Math.cos(this.phaseAngle); }

  ground(field: Relief) {
    this.terrainHeight = field.height(this.x, this.z);
    this.vy = this.height = 0;
    this.launched = false;
  }

  kick(speed: number) {
    this.launched = true;
    this.vy = speed;
  }

  drive(field: Relief, ax: number, az: number, grip: number) {
    const speed = Math.hypot(this.vx, this.vz);
    this.phaseAngle += (7 + 2 * speed / this.size) * dt;
    this.wobble *= Math.exp(-2.45 * dt);
    if (this.wobble < 0.001) this.wobble = 0;
    const response = 1 - Math.exp(-grip * (this.flight ? 0.23 : 1) * dt / this.resistance);
    this.vx += (ax - this.vx) * response;
    this.vz += (az - this.vz) * response;
    if (!this.flight) {
      const slope = field.slope(this.x, this.z);
      const tangent = gravity / (1 + slope.x ** 2 + slope.z ** 2);
      this.vx += (this.lean.x * this.tilt * 3 - slope.x * tangent) * dt;
      this.vz += (this.lean.z * this.tilt * 3 - slope.z * tangent) * dt;
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
  }

  // Resolve the unilateral floor constraint after applying island bounds.
  // Keep the incoming tangent velocity when the surface drops away at a lip.
  settle(field: Relief) {
    const floor = field.height(this.x, this.z);
    const tangent = (floor - this.terrainHeight) / dt;
    const next = this.base + this.vy * dt - gravity * dt * dt * 0.5;
    const flying = this.flight;
    const leavesLip = !flying && this.vy > 1.45 && this.vy - gravity * dt > tangent + 0.22;
    this.terrainHeight = floor;
    if ((flying || leavesLip) && next > floor) {
      this.height = next - floor;
      this.vy -= gravity * dt;
      return leavesLip ? 'jump' : 'air';
    }
    const landed = flying && tangent - this.vy > 1.1;
    this.height = 0;
    this.launched = false;
    this.vy = tangent;
    return landed ? 'land' : 'ground';
  }
}
