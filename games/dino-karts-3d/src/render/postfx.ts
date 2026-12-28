import * as T from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export type Quality = 'alta' | 'media';

// Emissive surfaces lower HDR alpha according to bloom weight. All else (sky,
// white paper, reflections) writes one. The depth test thus also occludes
// the glow sources, with no second scene render or material swaps.
class SelectiveBloom extends UnrealBloomPass {
  scale = 1;

  constructor() {
    super(new T.Vector2(1, 1), 0.47, 0.15, 0.89);
    this.materialHighPassFilter.fragmentShader = /* glsl */`
      uniform sampler2D tDiffuse;
      uniform float luminosityThreshold;
      varying vec2 vUv;
      void main() {
        vec4 hdr = texture2D(tDiffuse, vUv);
        float mask = max(0.0, 1.0 - hdr.a) * smoothstep(luminosityThreshold, luminosityThreshold + 0.16, luminance(hdr.rgb));
        gl_FragColor = vec4(min(hdr.rgb, vec3(3.2)) * mask, 1.0);
      }
    `;
  }

  override setSize(width: number, height: number) {
    super.setSize(Math.max(32, width * this.scale), Math.max(32, height * this.scale));
  }
}

const macro = {
  uniforms: { tDiffuse: { value: null }, radius: { value: new T.Vector2() }, amount: { value: 1 }, closeup: { value: 0 } },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0., 1.);
    }
  `,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform vec2 radius;
    uniform float amount, closeup;
    varying vec2 vUv;
    void main() {
      vec3 color = texture2D(tDiffuse, vUv).rgb;
      vec2 p = vUv * 2.0 - 1.0;
      float y = vUv.y + 0.025 * p.x;
      float blur = amount * (smoothstep(0.56 + closeup * 0.21, 1.04, y) + 0.76 * (1.0 - smoothstep(-0.02, 0.19, y)));
      if (blur > 0.035) {
        // Golden-angle disk, with a bias towards the centre of the aperture.
        vec2 d = vec2(0.0, 1.0);
        mat2 turn = mat2(-0.73737, 0.67549, -0.67549, -0.73737);
        for (int i = 1; i <= 16; ++i) {
          d = turn * d;
          color += texture2D(tDiffuse, vUv + d * radius * blur * sqrt(float(i) / 16.0)).rgb;
        }
        color /= 17.0;
      }
      float edge = smoothstep(0.28, 1.95, dot(p, p)) * amount;
      color *= 1.0 - vec3(0.21, 0.30, 0.39) * edge;
      gl_FragColor = vec4(color, 1.0);
      // The final screen pass alone converts linear HDR to display space.
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

export class PostFx {
  private composer: EffectComposer;
  private world: RenderPass;
  private bloom = new SelectiveBloom();
  private lens = new ShaderPass(macro);

  constructor(private renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, public quality: Quality) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    this.composer = new EffectComposer(renderer);
    this.world = new RenderPass(scene, camera);
    this.composer.addPass(this.world);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.lens);
  }

  resize(width: number, height: number, split: boolean) {
    const high = this.quality === 'alta';
    const ratio = Math.min(devicePixelRatio, high ? 1.5 : 1, Math.sqrt((high ? 2100000 : 940000) / (width * height)));
    const cols = split && width > height ? 2 : 1, rows = split && cols === 1 ? 2 : 1;
    const w = Math.round(width * ratio / cols), h = Math.round(height * ratio / rows);
    this.renderer.setSize(w * cols, h * rows, false);
    this.bloom.scale = high ? 0.85 : 0.5;
    // Both scene passes share this HDR target. The lens draws to screen.
    const samples = high ? 4 : 0;
    for (const buffer of [this.composer.readBuffer, this.composer.writeBuffer]) {
      if (buffer.samples !== samples) {
        buffer.dispose();
        buffer.samples = samples;
      }
    }
    this.composer.setSize(w, h);
    const radius = high ? 0.009 : 0.0065;
    this.lens.uniforms.radius.value.set(radius * h / w, radius);
  }

  toggle(enabled = !this.bloom.enabled) {
    this.bloom.enabled = enabled;
    this.lens.uniforms.amount.value = Number(enabled);
  }

  get state() {
    return { enabled: this.bloom.enabled, quality: this.quality, bloom: this.bloom.enabled,
      tiltShift: this.lens.uniforms.amount.value > 0 };
  }

  draw(camera: T.Camera, closeup: boolean | 'podium', half?: 0 | 1) {
    this.world.camera = camera;
    // HDR and bloom use the whole private target. On returning to the
    // default framebuffer Three restores this rectangle for the lens.
    const { width: w, height: h } = this.composer.readBuffer;
    const x = half === 1 && innerWidth > innerHeight ? w : 0;
    const y = half === 0 && innerWidth <= innerHeight ? h : 0;
    this.renderer.setViewport(x, y, w, h);
    this.renderer.setScissor(x, y, w, h);
    this.renderer.setScissorTest(half !== undefined);
    // In portrait, the winner and trophy occupy the top of the frame.
    this.lens.uniforms.closeup.value = closeup === 'podium' ? 2 : Number(closeup);
    this.composer.render(0);
  }
}
