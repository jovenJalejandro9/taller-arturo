import { SeededRng } from '@arturo/game-core';
import * as T from 'three';
import { softShadow } from './shaders';

type Stock = 'kraft' | 'card' | 'ice' | 'gold';
const roughness = { kraft: 0.88, card: 0.93, ice: 0.22, gold: 0.26 };

// The stock is neutral so printed colours can share all three maps in a batch.
// Both the fibres and the central differences wrap across the edges of a sheet.
function sheet(stock: Stock, anisotropy: number, stitched = false) {
  const size = 256, n = size * size;
  const rng = new SeededRng(781 + stock.charCodeAt(0));
  const index = (x: number, y: number) => (Math.floor(y) & 255) * size + (Math.floor(x) & 255);
  const height = new Float32Array(n), fibres = new Float32Array(n);
  const albedo = new Uint8ClampedArray(n * 4);
  const normal = new Uint8ClampedArray(n * 4);
  const rough = new Uint8ClampedArray(n * 4);
  const pulp = stock === 'kraft' || stock === 'card';
  for (let i = 0; i < (pulp ? 1350 : 240); i++) {
    const x = rng.next() * size, y = rng.next() * size, a = rng.range(0, Math.PI);
    const length = rng.range(2, pulp ? 12 : 32), value = rng.range(-1, 0.75);
    for (let j = 0; j < length; j++) {
      fibres[index(x + j * Math.cos(a), y + j * Math.sin(a))] += value;
    }
  }
  for (let i = 0; i < n; i++) {
    const x = i % size, y = i >> 8;
    const u = x * Math.PI / 128, v = y * Math.PI / 128;
    const grain = rng.range(-1, 1) + 0.9 * fibres[i];
    const fold = stock === 'kraft' ? Math.cos(16 * u + 0.12 * Math.sin(3 * v)) : 0;
    const crease = Math.abs(Math.sin(u * 3 + v * 2 + 0.45 * Math.sin(4 * v)));
    const fleck = pulp ? Math.sin(u * 9 + Math.sin(v * 7)) * Math.cos(12 * v) : crease;
    let value = 232 + grain * (pulp ? 22 : 10) + fold * 8 + fleck * 8;
    height[i] = grain * (pulp ? 0.22 : 0.055) + 1.15 * fold + fleck * (pulp ? 0.2 : 1.4);
    if (stitched) {
      // Two raised running stitches with a darker needle hole at each end.
      const distance = Math.hypot(Math.min(Math.abs(x - 18), Math.abs(x - 237)), Math.max(0, Math.abs(y % 64 - 32) - 19));
      if (distance < 7) {
        height[i] += distance < 4 ? 1.2 : -0.5;
        value = distance < 4 ? 255 : 126;
      }
    }
    const r = 255 * (roughness[stock] + grain * (pulp ? 0.045 : 0.024) + 0.025 * fleck);
    albedo.set([value, value, value, 255], i * 4);
    rough.set([r, r, r, 255], i * 4);
  }
  const direction = new T.Vector3();
  for (let i = 0; i < n; i++) {
    const x = i % size, y = i >> 8;
    direction.set(height[index(x - 1, y)] - height[index(x + 1, y)],
      height[index(x, y - 1)] - height[index(x, y + 1)], 2).normalize().multiplyScalar(127);
    normal.set([128 + direction.x, 128 + direction.y, 128 + direction.z, 255], i * 4);
  }
  function map(data: Uint8ClampedArray, channel: string) {
    const texture = new T.DataTexture(new Uint8Array(data.buffer), size, size);
    texture.name = stock + '-' + channel;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.magFilter = T.LinearFilter;
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.anisotropy = anisotropy;
    texture.generateMipmaps = true;
    if (channel === 'albedo') texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }
  return { map: map(albedo, 'albedo'), normalMap: map(normal, 'normal'), roughnessMap: map(rough, 'roughness') };
}

export function createMaterials(renderer: T.WebGLRenderer) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const card = sheet('card', aniso), kraft = sheet('kraft', aniso);
  const gold = sheet('gold', aniso), ice = sheet('ice', aniso);
  function finish(maps: typeof card, relief: number, extra = '', bloom = 0) {
    const material = new T.MeshStandardMaterial({
      ...maps, vertexColors: true, flatShading: true, side: T.DoubleSide,
      normalScale: new T.Vector2(relief, relief), metalness: maps === gold ? 0.85 : 0,
    });
    material.customProgramCacheKey = () => extra + bloom;
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <shadowmap_pars_fragment>', softShadow)
        .replace('#include <opaque_fragment>', `
          ${extra}
          #include <opaque_fragment>
          gl_FragColor.a = ${(1 - bloom).toFixed(3)};
        `);
    };
    return material;
  }
  // Two broad studio reflections keep metallic foil legible when it turns
  // away from the directional light, without needing an external cubemap.
  const foil = /* glsl */`
    vec3 ray = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
    float strip = pow(max(0.0, 1.0 - abs(ray.y - 0.52)), 8.0);
    outgoingLight += diffuseColor.rgb * (0.32 + 0.38 * abs(ray.z) + 1.65 * strip);
  `;
  return {
    card: finish(card, 0.52),
    stitched: finish(sheet('card', aniso, true), 0.82),
    kraft: finish(kraft, 0.43),
    flute: finish(kraft, 1.38),
    gold: finish(gold, 0.48, foil),
    hoop: finish(gold, 0.48, foil + 'outgoingLight = min(outgoingLight, diffuseColor.rgb * 1.35) + diffuseColor.rgb * 0.48;', 0.84),
    turbo: finish(card, 0.32, 'outgoingLight += diffuseColor.rgb * 1.42;', 0.52),
    box: finish(card, 0.55, `
      float trim = smoothstep(0.7, 0.95, vColor.r);
      outgoingLight = outgoingLight * 0.58 + diffuseColor.rgb * (0.32 + 0.94 * trim);
    `, 0.62),
    crystal: finish(ice, 0.47, `
      float edge = pow(1.0 - saturate(dot(normal, geometryViewDir)), 2.0);
      outgoingLight = outgoingLight * 0.35 + diffuseColor.rgb * (0.8 + edge * 2.65);
    `, 0.81),
    ice: finish(ice, 0.68, /* glsl */`
      float rim = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
      vec3 reflected = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
      outgoingLight += vec3(0.02, 0.36, 0.77) * (0.29 + rim * 1.05);
      outgoingLight += vec3(0.4, 0.83, 1.0) * smoothstep(0.62, 0.96, reflected.y);
    `, 0.12),
  };
}
export type Materials = ReturnType<typeof createMaterials>;
