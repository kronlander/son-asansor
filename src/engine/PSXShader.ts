import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const PSX_VHS_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uEnabled: { value: 0.0 },
    uDanger: { value: 0.0 },
    uResolution: { value: new THREE.Vector2(480, 270) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uEnabled;
    uniform float uDanger;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv;

      if (uEnabled > 0.5) {
        // Subtle PSX pixelation
        uv = floor(uv * uResolution) / uResolution;
      }

      // Chromatic aberration when danger is high
      float shift = (0.0012 + uDanger * 0.008) * sin(uTime * 12.0 + uv.y * 10.0);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + vec2(shift, 0.0)).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - vec2(shift, 0.0)).b;

      if (uEnabled > 0.5) {
        // PSX 5-bit color quantization
        col = floor(col * 31.0 + 0.5) / 31.0;

        // Subtle CRT scanline
        float scan = sin(vUv.y * uResolution.y * 3.14159) * 0.035;
        col -= scan;

        // Film grain
        float grain = (rand(vUv + fract(uTime)) - 0.5) * (0.045 + uDanger * 0.08);
        col += grain;
      }

      // Subtle vignette & vividness lift
      float dist = distance(vUv, vec2(0.5));
      col *= smoothstep(1.22, 0.38, dist);
      col = pow(clamp(col, 0.0, 1.0), vec3(0.92));

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export class PostProcessor {
  private composer: EffectComposer;
  private pass: ShaderPass;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));
    this.pass = new ShaderPass(PSX_VHS_SHADER);
    this.composer.addPass(this.pass);
  }

  setEnabled(enabled: boolean) {
    this.pass.uniforms.uEnabled.value = enabled ? 1.0 : 0.0;
  }

  setDanger(danger: number) {
    this.pass.uniforms.uDanger.value = THREE.MathUtils.clamp(danger, 0, 1);
  }

  resize(width: number, height: number) {
    this.composer.setSize(width, height);
    const scale = 0.45;
    this.pass.uniforms.uResolution.value.set(
      Math.max(320, Math.floor(width * scale)),
      Math.max(180, Math.floor(height * scale))
    );
  }

  render(time: number) {
    this.pass.uniforms.uTime.value = time;
    this.composer.render();
  }
}
