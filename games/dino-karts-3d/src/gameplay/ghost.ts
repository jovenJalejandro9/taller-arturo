import { MathUtils, Vector3 } from 'three';
import { options, slots, type Loadout } from '../models/catalog';
import { angle } from '../track/Circuit';
import { WHEEL_RADIUS } from '../physics/Suspension';
import type { Kart } from '../physics/Kart';

// Ten samples per second. Fixed point coordinates (2 cm), wrapped yaw,
// pitch, roll, hinge and steering fit in 12 bytes per sample.
const stride = 6, bytes = 12;
type Run = { ticks: number; equipment: Loadout; frames: string };

export class Ghost {
  private buffer = new Uint8Array(1024 * bytes);
  private size = 0;
  private best?: Run;
  private replay = new DataView(new ArrayBuffer(0));
  private key = '';
  personalBest = false;
  stored = true;
  readonly p = new Vector3();
  yaw = 0;
  pitch = 0;
  roll = 0;
  wing = 0;
  steering = 0;
  spin = 0;
  active = false;

  get record() { return this.best ? this.best.ticks / 60 : null; }
  get equipment() { return this.best?.equipment; }

  load(key: string) {
    this.active = this.personalBest = false;
    if (key === this.key) return;
    this.key = key;
    this.best = undefined;
    this.stored = true;
    if (!key) return;
    try {
      const run: Run = JSON.parse(localStorage.getItem(key) ?? 'null');
      if (!run || !Number.isSafeInteger(run.ticks) || run.ticks <= 0 ||
          !slots.every(slot => options(slot).includes(run.equipment[slot]))) return;
      const data = atob(run.frames);
      if (data.length !== (Math.ceil(run.ticks / stride) + 1) * bytes) return;
      this.replay = new DataView(Uint8Array.from(data, c => c.charCodeAt(0)).buffer);
      this.best = run;
    } catch { /* An unreadable record should never prevent the next race. */ }
  }

  start(k: Kart) {
    this.size = this.spin = 0;
    this.active = !!this.best;
    // Leave the recorded line untouched. Use the other grid slot for
    // the live kart so that both models are readable on the start line.
    const lastX = this.active ? this.replay.getInt16(0) / 50 : Infinity;
    k.place(0, 0, lastX < k.track.frame(0).center.x ? 1.92 : -1.92);
    this.sample(k);
  }

  sample(k: Kart, final = false) {
    if (this.active && this.best) this.interpolate(k.ticks, this.best.ticks);
    if (k.ticks % stride && !final || this.size > Math.ceil(k.ticks / stride) * bytes) return;
    if (this.size === this.buffer.length) {
      const old = this.buffer;
      this.buffer = new Uint8Array(old.length * 2);
      this.buffer.set(old);
    }
    const v = new DataView(this.buffer.buffer, this.size, bytes);
    v.setInt16(0, Math.round(k.p.x * 50));
    v.setInt16(2, Math.round(k.p.y * 50));
    v.setInt16(4, Math.round(k.p.z * 50));
    v.setInt16(6, Math.round(angle(k.yaw) * 10000));
    v.setInt8(8, Math.round(k.pitch * 100));
    v.setInt8(9, Math.round(k.roll * 100));
    v.setUint8(10, Math.round(k.wing * 200));
    v.setInt8(11, Math.round(k.steering * 100));
    this.size += bytes;
  }

  private interpolate(ticks: number, duration: number) {
    if (ticks >= duration) { this.active = false; return; }
    const i = Math.floor(ticks / stride), a = i * bytes, b = a + bytes;
    const t = (ticks % stride) / Math.min(stride, duration - i * stride);
    const v = this.replay;
    const axis = (n: number) => MathUtils.lerp(v.getInt16(a + n), v.getInt16(b + n), t) / 50;
    const rotation = (n: number) => MathUtils.lerp(v.getInt8(a + n), v.getInt8(b + n), t) / 100;
    const x = axis(0), z = axis(4);
    if (ticks) this.spin -= ((x - this.p.x) * Math.sin(this.yaw) - (z - this.p.z) * Math.cos(this.yaw)) / WHEEL_RADIUS;
    this.p.set(x, axis(2), z);
    const yaw = v.getInt16(a + 6) / 10000;
    this.yaw = yaw + t * angle(v.getInt16(b + 6) / 10000 - yaw);
    this.pitch = rotation(8);
    this.roll = rotation(9);
    this.wing = MathUtils.lerp(v.getUint8(a + 10), v.getUint8(b + 10), t) / 200;
    this.steering = rotation(11);
  }

  finish(k: Kart, equipment: Loadout) {
    this.active = false;
    if (!this.key || !k.ticks || this.best && this.best.ticks <= k.ticks) return;
    this.sample(k, true);
    let data = '';
    for (let i = 0; i < this.size; i += 8192) {
      data += String.fromCharCode(...this.buffer.subarray(i, Math.min(this.size, i + 8192)));
    }
    this.best = { ticks: k.ticks, equipment: { ...equipment }, frames: btoa(data) };
    this.replay = new DataView(this.buffer.slice(0, this.size).buffer);
    this.personalBest = true;
    try {
      localStorage.setItem(this.key, JSON.stringify(this.best));
      this.stored = true;
    } catch { this.stored = false; }
  }
}
