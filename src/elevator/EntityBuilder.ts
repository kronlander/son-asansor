import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export interface EntityRig {
  group: THREE.Group;
  modelRoot: THREE.Object3D;
  mixer?: THREE.AnimationMixer;
  actions: Record<string, THREE.AnimationAction>;
  currentAction?: string;
  headBone?: THREE.Object3D;
  spineBone?: THREE.Object3D;
  leftArmBone?: THREE.Object3D;
  rightArmBone?: THREE.Object3D;
  glowEyes: THREE.Mesh[];
  auraLight?: THREE.PointLight;
  kind: 'human' | 'mimic' | 'stalker' | 'crawler';
  transformed: boolean;
}

const loader = new GLTFLoader();
const gltfCache = new Map<string, GLTF>();
let sharedLocomotionClips: {
  idle?: THREE.AnimationClip;
  walk?: THREE.AnimationClip;
  run?: THREE.AnimationClip;
} = {};

const MODEL_CONFIGS: Record<string, { rotY: number; scale: number }> = {
  '/models/Michelle.glb': { rotY: 0, scale: 1.0 },
  '/models/Soldier.glb': { rotY: Math.PI, scale: 1.0 },
  '/models/horror_crawler.glb': { rotY: Math.PI, scale: 1.4 },
  '/models/horror_stalker.glb': { rotY: Math.PI, scale: 1.0 },
};

const REALISTIC_TINTS = [
  0xd8d4ce, // Natural desaturated civilian
  0x9fb2c4, // Slate blue jacket
  0xbca89a, // Warm beige/brown coat
  0x9aa89b, // Olive/sage parka
  0xb8a0a0, // Muted burgundy/wool
  0x8e939b, // Charcoal grey
];

function stripPositionTracks(clip: THREE.AnimationClip): THREE.AnimationClip {
  const cloned = clip.clone();
  cloned.tracks = cloned.tracks.filter((t) => !t.name.endsWith('.position'));
  return cloned;
}

function preloadModels(): void {
  Object.keys(MODEL_CONFIGS).forEach((url) => {
    loader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        gltfCache.set(url, gltf);

        // Extract clean non-dancing locomotion clips from Soldier.glb
        if (url === '/models/Soldier.glb' && gltf.animations.length > 0) {
          const find = (kw: string) => gltf.animations.find((c) => c.name.toLowerCase() === kw);
          const idle = find('idle');
          const walk = find('walk');
          const run = find('run');
          sharedLocomotionClips = {
            idle: idle ? stripPositionTracks(idle) : undefined,
            walk: walk ? stripPositionTracks(walk) : undefined,
            run: run ? stripPositionTracks(run) : undefined,
          };
        }
      },
      undefined,
      () => {
        /* ignore */
      }
    );
  });
}

preloadModels();

function playAnim(rig: EntityRig, key: 'idle' | 'walk' | 'run'): void {
  if (!rig.mixer || rig.currentAction === key) return;
  const next = rig.actions[key] || rig.actions.walk || rig.actions.idle;
  if (!next) return;
  const prev = rig.currentAction ? rig.actions[rig.currentAction] : undefined;
  if (prev && prev !== next) {
    prev.fadeOut(0.18);
  }
  next.reset().fadeIn(0.18).play();
  rig.currentAction = key;
}

export function createEntityRig(kind: 'human' | 'mimic' | 'stalker' | 'crawler'): EntityRig {
  const group = new THREE.Group();
  let url = '/models/Soldier.glb';

  if (kind === 'human' || kind === 'mimic') {
    url = Math.random() > 0.45 ? '/models/Michelle.glb' : '/models/Soldier.glb';
  } else if (kind === 'crawler') {
    url = '/models/horror_crawler.glb';
  } else if (kind === 'stalker') {
    url = '/models/Soldier.glb';
  }

  const cached = gltfCache.get(url);
  const cfg = MODEL_CONFIGS[url] || { rotY: 0, scale: 1 };
  const actions: Record<string, THREE.AnimationAction> = {};
  const glowEyes: THREE.Mesh[] = [];
  let mixer: THREE.AnimationMixer | undefined;
  let headBone: THREE.Object3D | undefined;
  let spineBone: THREE.Object3D | undefined;
  let leftArmBone: THREE.Object3D | undefined;
  let rightArmBone: THREE.Object3D | undefined;
  let modelRoot: THREE.Object3D;
  let auraLight: THREE.PointLight | undefined;

  const outfitTint = REALISTIC_TINTS[Math.floor(Math.random() * REALISTIC_TINTS.length)];
  const heightVariation = kind === 'human' ? 0.95 + Math.random() * 0.09 : 1.0;

  if (cached) {
    modelRoot = SkeletonUtils.clone(cached.scene);
    modelRoot.rotation.y = cfg.rotY;
    modelRoot.scale.setScalar((kind === 'stalker' ? 1.22 : cfg.scale) * heightVariation);

    modelRoot.traverse((obj) => {
      const n = obj.name.toLowerCase();
      if (!headBone && n.includes('head') && !n.includes('end')) {
        headBone = obj;
      } else if (!spineBone && (n.endsWith('spine1') || n.endsWith('spine'))) {
        spineBone = obj;
      } else if (!leftArmBone && n.endsWith('leftarm')) {
        leftArmBone = obj;
      } else if (!rightArmBone && n.endsWith('rightarm')) {
        rightArmBone = obj;
      }
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (kind === 'stalker') {
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0x07090e,
            roughness: 0.78,
            metalness: 0.15,
          });
        } else if (kind === 'crawler') {
          mesh.material = new THREE.MeshStandardMaterial({
            color: 0xc2b5aa,
            roughness: 0.5,
          });
        } else if (mesh.material) {
          const cloned = (mesh.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
          if (cloned.color) {
            cloned.color.multiply(new THREE.Color(outfitTint));
          }
          mesh.material = cloned;
        }
      }
    });

    if (kind === 'stalker') {
      if (leftArmBone) leftArmBone.scale.set(0.85, 1.45, 0.85);
      if (rightArmBone) rightArmBone.scale.set(0.85, 1.45, 0.85);
    }

    // Always use Soldier's clean Idle/Walk/Run clips (never Michelle's SambaDance!)
    if (url.includes('Soldier') || url.includes('Michelle')) {
      mixer = new THREE.AnimationMixer(modelRoot);
      const clips = url.includes('Soldier')
        ? {
            idle: cached.animations.find((c) => c.name.toLowerCase() === 'idle'),
            walk: cached.animations.find((c) => c.name.toLowerCase() === 'walk'),
            run: cached.animations.find((c) => c.name.toLowerCase() === 'run'),
          }
        : sharedLocomotionClips;

      if (clips.idle) actions.idle = mixer.clipAction(clips.idle);
      if (clips.walk) actions.walk = mixer.clipAction(clips.walk);
      if (clips.run) actions.run = mixer.clipAction(clips.run);
    }
  } else {
    modelRoot = new THREE.Group();
    const fallback = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 1.0, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b424d, roughness: 0.7 })
    );
    fallback.position.y = 0.9;
    modelRoot.add(fallback);
  }

  // Glowing eyes for monster tells & transformations
  const eyeMat = new THREE.MeshBasicMaterial({ color: kind === 'stalker' ? 0xffffff : 0xff1a1a });
  const eyeSize = kind === 'stalker' ? 0.026 : 0.022;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 8, 8), eyeMat);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(eyeSize, 8, 8), eyeMat);
  eyeL.visible = kind === 'stalker' || kind === 'crawler';
  eyeR.visible = kind === 'stalker' || kind === 'crawler';

  if (headBone) {
    const fwd = url.includes('Soldier') ? -0.105 : 0.105;
    eyeL.position.set(-0.036, 0.06, fwd);
    eyeR.position.set(0.036, 0.06, fwd);
    headBone.add(eyeL, eyeR);
  } else {
    eyeL.position.set(-0.05, kind === 'crawler' ? 0.42 : 1.95, 0.25);
    eyeR.position.set(0.05, kind === 'crawler' ? 0.42 : 1.95, 0.25);
    group.add(eyeL, eyeR);
  }
  glowEyes.push(eyeL, eyeR);

  // Monster rim/aura light so monsters are unmistakable in the hallway
  if (kind === 'stalker') {
    auraLight = new THREE.PointLight(0x88ccff, 2.8, 4.8);
    auraLight.position.set(0, 1.85, 0.45);
    group.add(auraLight);
  } else if (kind === 'crawler') {
    auraLight = new THREE.PointLight(0xff2211, 2.4, 4.0);
    auraLight.position.set(0, 0.55, 0.45);
    group.add(auraLight);
  } else if (kind === 'mimic') {
    auraLight = new THREE.PointLight(0xff1111, 0, 5.2);
    auraLight.position.set(0, 1.55, 0.55);
    group.add(auraLight);
  }

  group.add(modelRoot);

  const rig: EntityRig = {
    group,
    modelRoot,
    mixer,
    actions,
    headBone,
    spineBone,
    leftArmBone,
    rightArmBone,
    glowEyes,
    auraLight,
    kind,
    transformed: kind === 'crawler' || kind === 'stalker',
  };

  if (kind === 'stalker') {
    playAnim(rig, 'idle');
  } else {
    playAnim(rig, 'walk');
  }

  return rig;
}

/** Distorts the disguised human into an unmistakable sprinting crimson-lit mimic */
export function transformMimic(rig: EntityRig): void {
  if (rig.transformed) return;
  rig.transformed = true;
  rig.glowEyes.forEach((e) => {
    e.visible = true;
    e.scale.setScalar(1.55);
  });
  if (rig.auraLight) {
    rig.auraLight.intensity = 4.0;
  }
  rig.modelRoot.scale.multiplyScalar(1.1);
  rig.modelRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !rig.glowEyes.includes(obj as THREE.Mesh)) {
      const m = obj as THREE.Mesh;
      if (m.material) {
        const cloned = (m.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (cloned.color) cloned.color.setHex(0x6e5f5f);
        if ('emissive' in cloned) {
          cloned.emissive.setHex(0x220404);
          cloned.emissiveIntensity = 0.6;
        }
        m.material = cloned;
      }
    }
  });
  playAnim(rig, 'run');
  if (rig.actions.run) {
    rig.actions.run.timeScale = 1.5;
  }
}

/** Under direct flashlight beam, disguised mimic eyes glint crimson */
export function setMimicFlashlightGlint(rig: EntityRig, active: boolean): void {
  if (rig.kind !== 'mimic' || rig.transformed) return;
  rig.glowEyes.forEach((e) => {
    e.visible = active;
    e.scale.setScalar(active ? 1.05 : 1.0);
  });
}

export function animateEntityRig(rig: EntityRig, time: number, speed: number, dt = 0.016): void {
  if (rig.mixer) {
    rig.mixer.update(dt);
  }

  if (rig.kind === 'crawler') {
    rig.modelRoot.position.y = Math.abs(Math.sin(time * 16)) * 0.05;
    rig.modelRoot.rotation.z = Math.sin(time * 15) * 0.16;
    return;
  }

  if (rig.kind === 'stalker') {
    if (rig.headBone) {
      rig.headBone.rotation.z = Math.sin(time * 24) * 0.18;
    }
    if (rig.spineBone) {
      rig.spineBone.rotation.x = 0.22;
    }
    return;
  }

  if (speed <= 0.1) {
    playAnim(rig, 'idle');
  } else if (speed > 4.0) {
    playAnim(rig, 'run');
  } else {
    playAnim(rig, 'walk');
  }

  if (rig.kind === 'mimic' && rig.headBone) {
    if (rig.transformed) {
      rig.headBone.rotation.z = 0.62 + Math.sin(time * 28) * 0.18;
      if (rig.spineBone) rig.spineBone.rotation.x = 0.25;
      if (rig.leftArmBone) rig.leftArmBone.rotation.x = -1.15;
      if (rig.rightArmBone) rig.rightArmBone.rotation.x = -1.15;
    } else if (Math.sin(time * 5.2) > 0.88) {
      rig.headBone.rotation.z = (Math.random() - 0.5) * 0.45;
    } else {
      rig.headBone.rotation.z *= 0.85;
    }
  }
}
