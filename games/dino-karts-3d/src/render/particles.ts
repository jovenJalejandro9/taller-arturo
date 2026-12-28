import * as T from 'three';
import type { Kart } from '../physics/Kart';
import { waterLevel } from './shaders';

// Each population has a fixed budget. The GPU evaluates trajectories from
// the simulation clock and instance ID, even after a large advanceTime().
const budgets = { dust: 28, grass: 42, ice: 38, sparks: 100, rainbow: 96, core: 14, confetti: 90, lines: 38, spray: 88, puff: 22 };
type Effect = keyof typeof budgets;
const vertex = /* glsl */`
  uniform float t, level, roll, pitch, burst, seed, speed;
  uniform int kind;
  varying vec3 color;
  varying float mask;
  float rand(float x) {
    float a = fract((x + seed) * 0.1031);
    a *= a + 33.33;
    return fract(a * (a + a));
  }
  mat2 rotate(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
  vec3 spectrum(float hue) { return 0.53 + 0.51 * cos(6.283 * (vec3(0., 0.67, 0.33) + hue)); }
  void main() {
    float i = float(gl_InstanceID);
    float side = mod(i, 2.) * 2. - 1.;
    float a = rand(i), b = rand(i * 3.12 + 6.7), c = rand(i * 7.7 - 2.);
    float age = fract(t * (1.55 + b * 0.75) + a);
    vec3 p = position, center = vec3(0.);
    mask = 1.;
    if (kind == LINES) {
      float angle = a * 6.283;
      float radius = 0.74 + age * 0.62;
      vec2 xy = rotate(angle) * vec2(radius + p.x * (0.046 + b * 0.15), p.y * 0.0026);
      gl_Position = vec4(xy, -0.99, 1.);
      color = vec3(1., 0.94, 0.66);
      return;
    } else if (kind == PUFF) {
      float life = clamp((t - a * 0.21) / 0.48, 0., 1.);
      center = vec3(side * (0.57 + b * life), -0.14 + life * (0.35 + c * 1.8), 1.72 + (1.3 + b) * life);
      p *= (0.135 + c * 0.19) * sin(life * 3.14159);
      color = vec3(0.63 + b * 0.43, 0.6 + b * 0.43, 0.55 + b * 0.43) * (1. + normal.y * 0.25);
    } else if (kind == SPRAY) {
      float r = 2.6 + c + age * 0.9;
      center = vec3(side * 21., sin(age * 3.1416) * (0.35 + b), 12.5 * (mod(floor(i * 0.5), 2.) * 2. - 1.));
      center.xz += r * vec2(cos(a * 31.), sin(a * 31.));
      p *= vec3(0.08, 0.2, 0.09) * (1. - age * 0.7);
      color = vec3(0.88, 1.35, 1.54);
    } else if (kind == CONFETTI && burst < 0.) {
      float fall = fract(t * (0.25 + 0.23 * b) + c);
      center = vec3((a - 0.5) * 15. + sin(t * 4. + i) * 0.69, 8. - 8. * fall, b * 6. - 3.);
      p *= vec3(0.086, 0.04, 0.015);
      p.yz = rotate(t * 5. + i) * p.yz;
      p.xy = rotate(t * 3. + i) * p.xy;
      color = 1.9 * spectrum(c);
    } else if (kind == CONFETTI) {
      float angle = a * 6.283;
      float r = 1.1 + (0.6 + c) * 4.7 * burst;
      center = vec3(cos(angle) * r, 1.25 + sin(angle) * r - 2. * burst * burst, b * 2. + 2. * burst);
      p *= vec3(0.14, 0.068, 0.019) * (1. - burst * 0.7);
      p.yz = rotate(20. * burst + b * 7.) * p.yz;
      p.xy = rotate(angle + 6. * burst) * p.xy;
      color = 1.36 * spectrum(c);
    } else if (kind == RAINBOW || kind == CORE) {
      bool core = kind == CORE;
      float band = mod(floor(i * 0.5), 6.);
      float trail = core ? age * 1.38 : (floor(i / 12.) + fract(t * 19.)) * 0.49;
      center = vec3(side * (0.58 + (core ? 0. : (band - 2.5) * 0.077 * (1. + 0.34 * trail))),
        -0.14 + 0.057 * sin(4. * trail + t * 11.) + 0.027 * trail, 1.65 + trail);
      p *= (core ? vec3(0.165, 0.16, 0.5) : vec3(0.085, 0.065, 0.47)) * (1. - 0.17 * trail);
      color = core ? vec3(4.5, 2.1, 0.45) : 1.58 * spectrum(band / 6.);
      if (core) mask = 0.;
    } else {
      bool spark = kind == SPARKS;
      float lift = spark ? 0.4 + 0.98 * b : 0.12 + 0.65 * b;
      float reach = spark ? 1.5 : 0.8;
      float arc = 4. * age * (1. - age);
      center = vec3(side * (1. + age * (0.25 + c * reach)), -0.51 + lift * arc,
                    1.14 + age * (1.5 + 2. * a) * clamp(speed / 24., 0.5, 1.22));
      float size = (0.047 + 0.088 * c) * (1. - age * 0.73);
      if (spark) {
        p *= vec3(0.63, 0.63, 2.9) * size;
        p.yz = rotate((age - 0.5) * 1.7) * p.yz;
        p.xz = rotate(-side * (0.18 + c * 0.53)) * p.xz;
        color = level < 1.5 ? vec3(0.05, 1.35, 5.) : level < 2.5 ? vec3(5., 0.64, 0.025) : vec3(1.34, 0.06, 9.8);
        if (b > 0.93) color += 1.05;
        mask = 0.;
      } else {
        p *= size * (kind == GRASS ? vec3(0.59, 2.3, 0.24) : vec3(1.));
        p.xy = rotate(7. * age + c * 5.) * p.xy;
        color = kind == GRASS ? vec3(0.14 + c * 0.21, 0.51, 0.04) : vec3(0.87, 0.57, 0.29) * (0.6 + b);
        if (kind == ICE) {
          color = vec3(0.62, 1.85, 2.9);
          mask = 0.;
        }
      }
    }
    if (kind != SPRAY) center.y += roll * center.x - pitch * center.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(center + p, 1.);
  }
`;

const effects = Object.keys(budgets) as Effect[];
const defines = Object.fromEntries(effects.map((name, i) => [name.toUpperCase(), i]));

export class Particles {
  private batches = new Map<Effect, T.InstancedMesh<T.BufferGeometry, T.ShaderMaterial>>();
  readonly counts = { ...budgets };
  count = 0;

  constructor(root: T.Group, scene: T.Scene, seed: number) {
    const diamond = new T.OctahedronGeometry(1);
    for (const [kind, name] of effects.entries()) {
      const material = new T.ShaderMaterial({
        defines, vertexShader: vertex,
        fragmentShader: /* glsl */`
          varying vec3 color;
          varying float mask;
          void main() { gl_FragColor = vec4(color, mask); }
        `,
        uniforms: {
          t: { value: 0 }, kind: { value: kind }, level: { value: 0 }, speed: { value: 0 },
          pitch: { value: 0 }, roll: { value: 0 }, burst: { value: 0 }, seed: { value: seed },
        },
        transparent: name === 'lines', depthWrite: name !== 'lines',
      });
      const shape = name === 'confetti' ? new T.BoxGeometry(2, 2, 2) :
        name === 'puff' ? new T.DodecahedronGeometry(1) : diamond;
      const mesh = new T.InstancedMesh(shape, material, budgets[name]);
      mesh.frustumCulled = false;
      if (name === 'spray') {
        mesh.position.y = waterLevel;
        scene.add(mesh);
      } else root.add(mesh);
      this.batches.set(name, mesh);
    }
  }

  hideSpray() { this.batches.get('spray')!.visible = false; }

  celebrate(root: T.Group, time: number) {
    this.hideSpray();
    const mesh = this.batches.get('confetti')!;
    if (mesh.parent !== root) root.add(mesh);
    for (const name of effects) this.counts[name] = 0;
    mesh.visible = true;
    this.count = this.counts.confetti = mesh.count = budgets.confetti;
    mesh.material.uniforms.t.value = time;
    mesh.material.uniforms.burst.value = -1;
    mesh.material.uniforms.pitch.value = mesh.material.uniforms.roll.value = 0;
  }

  update(k: Kart, water: boolean, local = true) {
    const confetti = this.batches.get('confetti')!;
    const racer = this.batches.get('dust')!.parent!;
    if (confetti.parent !== racer) racer.add(confetti);
    const rolling = !k.airborne && !k.rescue && (k.speed > 5 || k.landing > 0);
    const boost = !k.rescue && (k.boost > 0 || k.starTicks > 0 || k.drafting);
    const active: Record<Effect, boolean> = {
      dust: rolling && (k.surface === 'road' || k.surface === 'ramp'),
      grass: rolling && k.surface === 'grass', ice: rolling && k.surface === 'ice',
      sparks: rolling && k.tier > 0 || k.rocketStart, core: boost, rainbow: boost, puff: k.sputter,
      confetti: !k.rescue && (k.ringFlash > 0 || k.spinTicks > 20), lines: local && (boost || k.speed > 36),
      spray: water && Math.abs(k.p.x) < 70 && Math.abs(k.p.z) < 52,
    };
    this.count = 0;
    for (const [name, mesh] of this.batches) {
      mesh.visible = active[name];
      mesh.count = !mesh.visible ? 0 : name === 'dust' && !k.landing ? 12 : budgets[name];
      this.counts[name] = mesh.count;
      if (!mesh.visible) continue;
      this.count += mesh.count;
      const u = mesh.material.uniforms;
      u.t.value = k.ticks / 60;
      u.speed.value = k.speed;
      u.level.value = k.rocketStart ? 2 : k.tier;
      u.pitch.value = Math.sin(k.pitch);
      u.roll.value = Math.sin(k.roll);
      u.burst.value = k.spinTicks > 20 ? 1 - (k.spinTicks - 20) / 31 : 1 - k.ringFlash / 0.55;
    }
  }
}
