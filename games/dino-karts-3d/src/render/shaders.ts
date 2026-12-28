import * as T from 'three';

export const sunlight = new T.Vector3(-0.68, Math.tan(35 * Math.PI / 180), -0.733).normalize();
export const waterLevel = -8;

export function makeSky(fog: T.FogExp2, zenith: number, glow: number) {
  const sky = new T.Mesh(new T.SphereGeometry(540, 40, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { zenith: { value: new T.Color(zenith) }, glow: { value: glow }, horizon: { value: fog.color }, sun: { value: sunlight } },
    vertexShader: /* glsl */`
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 direction;
      uniform vec3 horizon, sun, zenith;
      uniform float glow;
      void main() {
        vec3 ray = normalize(direction);
        float alignment = max(0., dot(ray, sun));
        vec3 sky = mix(horizon, zenith, smoothstep(-0.06, 0.34, ray.y));
        sky += glow * vec3(1., 0.73, 0.32) * (0.32 * pow(alignment, 8.) + 2. * pow(alignment, 175.));
        gl_FragColor = vec4(sky, 1.);
      }
    `,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  return sky;
}

// A finite cylinder aligned to the key light. Integrate the chord inside
// the shaft, feathering its ends and the thin streaks within the volume.
export function lightShafts() {
  const beams = new T.Group();
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { axis: { value: sunlight } },
    vertexShader: /* glsl */`
      varying vec3 local, world, radial;
      void main() {
        local = position;
        radial = mat3(modelMatrix) * vec3(local.x, 0., local.z);
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 local, world, radial;
      uniform vec3 axis;
      void main() {
        vec3 ray = normalize(cameraPosition - world);
        float chord = max(0., dot(normalize(radial), ray)) / max(0.28, 1. - pow(abs(dot(axis, ray)), 2.));
        float ends = 1. - smoothstep(0.17, 0.5, abs(local.y));
        float streaks = 0.8 + 0.2 * sin(13. * local.x + 7. * local.z);
        float fade = smoothstep(4., 25., distance(cameraPosition, world));
        gl_FragColor = vec4(1., 0.75, 0.31, 0.095 * chord * ends * streaks * fade);
      }
    `,
  });
  const volume = new T.CylinderGeometry(1, 1, 1, 24, 1, true);
  for (const [x, z] of [[-94, 10], [38, -88], [-245, 76], [-85, 144], [-18, 30]]) {
    for (const [offset, width] of [[0, 7], [12, 2.3], [18, 1.2]]) {
      const beam = new T.Mesh(volume, material);
      beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), sunlight);
      beam.position.set(x + offset, 25, z);
      beam.scale.set(width, 124, width);
      beams.add(beam);
    }
  }
  return beams;
}

// Bake the distance bands once from the same footprints as the terrain.
// A single lookup per fragment covers every island, abutment and pier.
export class Shoreline {
  private path = new Path2D();
  private static readonly span = 768;
  readonly bounds = new T.Vector3(-388, -324, Shoreline.span);

  polygon(vertices: T.Vector3[]) {
    this.path.moveTo(vertices[0].x, vertices[0].z);
    for (const p of vertices.slice(1)) this.path.lineTo(p.x, p.z);
    this.path.closePath();
  }

  texture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(canvas.width / Shoreline.span, canvas.height / Shoreline.span);
    ctx.translate(-this.bounds.x, -this.bounds.y);
    ctx.lineJoin = 'round';
    for (let i = 16; i > 0; i--) {
      ctx.lineWidth = i / 2;
      ctx.strokeStyle = `rgb(${255 - 15 * (i - 1)},0,0)`;
      ctx.stroke(this.path);
    }
    const map = new T.CanvasTexture(canvas);
    map.flipY = false;
    return map;
  }
}

// Soften the border of the moving key-light frustum, where occluders
// leave the shadow map. Keep full PCF contrast around the driver.
export const softShadow = T.ShaderChunk.shadowmap_pars_fragment.replace(
  'shadowCoord.xyz /= shadowCoord.w;', /* glsl */`
    shadowCoord.xyz /= shadowCoord.w;
    vec2 edge = abs(shadowCoord.xy - 0.5);
    shadowIntensity *= 1.0 - smoothstep(0.36, 0.50, max(edge.x, edge.y));
  `,
);

const surfaceVertex = /* glsl */`
  #include <common>
  #include <shadowmap_pars_vertex>
  uniform float t;
  varying vec3 world;
  float pleat(float x) { return 1. - 4. * abs(fract(x) - 0.5); }
  void main() {
    world = (modelMatrix * vec4(position, 1.)).xyz;
    world.y += 0.24 * pleat(0.12 * world.z + 0.18 * t + 0.14 * sin(0.8 * world.x))
             + 0.15 * pleat(0.15 * world.x - 0.14 * t);
    vec4 worldPosition = vec4(world, 1.);
    vec3 transformedNormal = normalMatrix * normal;
    #include <shadowmap_vertex>
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

function liquid(fog: T.FogExp2, fragment: string, uniforms: Record<string, T.IUniform> = {}) {
  return new T.ShaderMaterial({
    lights: true,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...uniforms, t: { value: 0 }, sun: { value: sunlight },
      mist: { value: fog.color }, density: { value: fog.density },
    },
    vertexShader: surfaceVertex,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      uniform bool receiveShadow;
      ${softShadow}
      #include <shadowmask_pars_fragment>
      uniform vec3 sun, mist;
      uniform float t, density;
      varying vec3 world;
      float hash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      vec4 haze(vec3 color, float emission) {
        float d = density * length(cameraPosition - world);
        return vec4(mix(mist, color, exp(-d * d)), 1. - emission);
      }
      ${fragment}
    `,
  });
}

export function makeWater(fog: T.FogExp2, shore: Shoreline, mirror: boolean) {
  return liquid(fog, /* glsl */`
    uniform sampler2D banks;
    uniform vec3 bounds;
    uniform float signX;
    void main() {
      vec3 normal = normalize(cross(dFdx(world), dFdy(world)));
      vec3 view = normalize(cameraPosition - world);
      vec2 p = world.xz * vec2(signX, 1.);
      float ripple = sin(p.y * 3.1 + 1.9 * t + sin(1.4 * p.x + t));
      float fresnel = pow(1. - max(0., dot(normal, view)), 3.);
      float fold = clamp(0.46 + 1.5 * (dot(normal, sun) - sun.y) + 0.21 * (world.y + 8.), 0., 1.);
      vec3 paper = mix(vec3(0.012, 0.19, 0.32), vec3(0.025, 0.62, 0.68), fold);
      float glint = pow(max(0., dot(reflect(-sun, normal), view)), 54.);
      paper += vec3(1., 0.92, 0.69) * glint * (0.8 + 0.35 * ripple);
      paper += vec3(0.21, 0.35, 0.39) * fresnel;
      float bank = texture2D(banks, (p - bounds.xy) / bounds.z).r;
      float line = bank + 0.065 * ripple + 0.05 * sin(p.x * 2.5 - t);
      float froth = smoothstep(0.62, 0.74, line) + 0.76 * (1. - smoothstep(0.02, 0.088, abs(line - 0.42)));
      vec2 cell = vec2(p.x * 0.52 + t * 0.36, p.y * 1.8);
      float fleck = step(0.89, hash(floor(cell))) * (1. - smoothstep(0.22, 0.36, length(fract(cell) - 0.5)));
      paper = mix(paper, vec3(1.2, 1.46, 1.42), clamp(froth + fleck * (0.46 + 0.35 * ripple), 0., 1.));
      paper *= mix(vec3(0.49, 0.65, 0.74), vec3(1.), getShadowMask());
      gl_FragColor = haze(paper, 0.);
    }
  `, { signX: { value: mirror ? -1 : 1 }, banks: { value: shore.texture() }, bounds: { value: shore.bounds } });
}

// Reusable on the same displaced mesh or a separate volcanic pool in M4.
export function makeMagma(fog: T.FogExp2) {
  return liquid(fog, /* glsl */`
    void main() {
      vec2 p = world.xz * 0.23 + vec2(t * 0.052, 0.);
      p += 0.12 * sin(p.yx * 3. + t * 0.44);
      vec2 f = fract(p);
      float first = 8., second = 8.;
      for (int j = -1; j <= 1; ++j) for (int i = -1; i <= 1; ++i) {
        vec2 cell = vec2(float(i), float(j)), id = floor(p) + cell;
        vec2 seed = vec2(hash(id), hash(id + 7.));
        vec2 delta = cell + 0.14 + 0.72 * seed - f;
        float d = dot(delta, delta);
        second = min(second, max(first, d));
        first = min(first, d);
      }
      float pulse = 0.5 + 0.5 * sin(t * 2.4 + p.y + sin(p.x * 2.1));
      float crack = 1. - smoothstep(0.018, 0.08 + 0.11 * pulse, second - first);
      vec3 ash = mix(vec3(0.034, 0.016, 0.037), vec3(0.25, 0.027, 0.007), first);
      vec3 fire = vec3(3.2 + 2.2 * pulse, 0.36 + 0.9 * pulse, 0.021);
      gl_FragColor = haze(mix(ash, fire, crack), crack);
    }
  `);
}
