import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type Quality = 'low' | 'medium' | 'high';

/** Global graphics switches shared with level code. */
export const gfx = { shadows: true };

/** Mark a light as shadow-capable (so the quality setting can toggle it later). */
export function shadowLight(l: THREE.PointLight | THREE.SpotLight, mapSize = 1024) {
  l.userData.shadowCapable = true;
  l.castShadow = gfx.shadows;
  l.shadow.mapSize.set(mapSize, mapSize);
  l.shadow.bias = -0.0006;
  l.shadow.normalBias = 0.035;
  l.shadow.radius = 3;
  l.shadow.camera.near = 0.25;
  l.shadow.camera.far = Math.max(10, l.distance || 20);
  return l;
}

/**
 * Image-based lighting: a neutral procedural room, used only for believable
 * reflections on glossy surfaces (kept very dim so the horror lighting stays in charge).
 */
export function installEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new RoomEnvironment();
  scene.environment = pmrem.fromScene(env, 0.04).texture;
  scene.environmentIntensity = 0.22;
  env.dispose();
  pmrem.dispose();
}

// Final grade: runs in linear HDR space, BEFORE OutputPass (tone-mapping + sRGB).
const GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uRetro: { value: 0 },
    uDanger: { value: 0 },
    uResolution: { value: new THREE.Vector2(480, 270) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uRetro;
    uniform float uDanger;
    uniform vec2 uResolution;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 uv = vUv;
      if (uRetro > 0.5) uv = floor(uv * uResolution) / uResolution;

      // Lens chromatic aberration: tiny at rest, strong when something is hunting you
      vec2 fromC = uv - 0.5;
      float ca = (0.0006 + uDanger * 0.006) * (0.4 + dot(fromC, fromC) * 3.0);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + fromC * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - fromC * ca).b;

      // Split toning: cold shadows, warm highlights, slight desaturation
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(vec3(0.90, 0.99, 1.07), vec3(1.07, 1.0, 0.92), smoothstep(0.04, 0.9, l));
      col = mix(vec3(l), col, 0.9);

      // Vignette
      float d = distance(vUv, vec2(0.5));
      col *= mix(1.0, smoothstep(0.98, 0.22, d), 0.85);

      // Film grain, stronger in the dark
      float g = hash(vUv * uResolution * 2.0 + fract(uTime) * 91.7) - 0.5;
      col += g * (0.022 + uDanger * 0.05) * (1.15 - clamp(l * 2.0, 0.0, 1.0));

      if (uRetro > 0.5) {
        col = floor(col * 24.0 + 0.5) / 24.0;
        col -= sin(vUv.y * uResolution.y * 3.14159) * 0.02;
      }

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export class PostProcessor {
  private composer: EffectComposer;
  private gtao: GTAOPass;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private quality: Quality = 'high';

  constructor(
    private renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera
  ) {
    const size = renderer.getSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, {
      type: THREE.HalfFloatType,
      samples: 0,
    });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.setPixelRatio(renderer.getPixelRatio());

    this.composer.addPass(new RenderPass(scene, camera));

    this.gtao = new GTAOPass(scene, camera, Math.floor(size.x / 2), Math.floor(size.y / 2));
    this.gtao.updateGtaoMaterial({
      radius: 0.5,
      distanceExponent: 1.6,
      thickness: 1.0,
      scale: 1.0,
      samples: 6,
      distanceFallOff: 1.0,
      screenSpaceRadius: false,
    });
    this.gtao.blendIntensity = 0.85;
    this.composer.addPass(this.gtao);

    this.bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.3, 0.55, 0.92);
    this.composer.addPass(this.bloom);

    this.grade = new ShaderPass(GRADE_SHADER);
    this.composer.addPass(this.grade);

    this.composer.addPass(new OutputPass());
    this.setQuality('medium');
  }

  setQuality(q: Quality) {
    this.quality = q;
    this.gtao.enabled = q === 'high';
    this.bloom.enabled = q !== 'low';
    gfx.shadows = q === 'high';
  }

  getQuality(): Quality {
    return this.quality;
  }

  /** "Retro" = optional PSX-style pixelation + banding. */
  setEnabled(retro: boolean) {
    this.grade.uniforms.uRetro.value = retro ? 1 : 0;
  }

  setDanger(danger: number) {
    this.grade.uniforms.uDanger.value = THREE.MathUtils.clamp(danger, 0, 1);
  }

  resize(width: number, height: number) {
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);
    this.grade.uniforms.uResolution.value.set(
      Math.max(320, Math.floor(width * 0.45)),
      Math.max(180, Math.floor(height * 0.45))
    );
  }

  render(time: number) {
    this.grade.uniforms.uTime.value = time;
    this.composer.render();
  }
}
