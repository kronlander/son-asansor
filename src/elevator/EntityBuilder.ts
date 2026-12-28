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
  glowEyes: THREE.Mesh[];
  kind: 'human' | 'mimic' | 'stalker' | 'crawler';
  transformed: boolean;
}

const loader = new GLTFLoader();
const gltfCache = new Map<string, GLTF>();

const MODEL_CONFIGS: Record<string, { rotY: number; scale: number }> = {
  '/models/Michelle.glb': { rotY: 0, scale: 1.0 },
  '/models/Soldier.glb': { rotY: Math.PI, scale: 1.0 },
  '/models/horror_crawler.glb': { rotY: Math.PI, scale: 1.0 },
  '/models/horror_stalker.glb': { rotY: Math.PI, scale: 1.0 },
};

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
      },
      undefined,
      () => {
        /* ignore */
      }
    );
  });
}

preloadModels();

function findClip(clips: THREE.AnimationClip[], keywords: string[]): THREE.AnimationClip | undefined {
  for (const kw of keywords) {
    const found = clips.find((c) => c.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return clips[0];
}

function playAnim(rig: EntityRig, key: 'idle' | 'walk' | 'run'): void {
  if (!rig.mixer || rig.currentAction === key) return;
  const next = rig.actions[key] || rig.actions.walk || rig.actions.idle;
  if (!next) return;
  const prev = rig.currentAction ? rig.actions[rig.currentAction] : undefined;
  if (prev && prev !== next) {
    prev.fadeOut(0.2);
  }
  next.reset().fadeIn(0.2).play();
  rig.currentAction = key;
}

export function createEntityRig(kind: 'human' | 'mimic' | 'stalker' | 'crawler'): EntityRig {
  const group = new THREE.Group();
  let url = '/models/Michelle.glb';

  if (kind === 'human') {
    url = Math.random() > 0.45 ? '/models/Michelle.glb' : '/models/Soldier.glb';
  } else if (kind === 'mimic') {
    url = Math.random() > 0.5 ? '/models/Michelle.glb' : '/models/Soldier.glb';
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
  let modelRoot: THREE.Object3D;

  if (cached) {
    modelRoot = SkeletonUtils.clone(cached.scene);
    modelRoot.rotation.y = cfg.rotY;
    modelRoot.scale.setScalar(kind === 'stalker' ? 1.18 : cfg.scale);

    // Find head bone for mimic neck-snap / glowing eyes
    modelRoot.traverse((obj) => {
      const n = obj.name.toLowerCase();
      if (!headBone && (n.includes('head') || n === 'mixamorighead')) {
        headBone = obj;
      }
      if (kind === 'stalker' && (obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0x050608,
          roughness: 0.92,
        });
      }
    });

    if (cached.animations && cached.animations.length > 0) {
      mixer = new THREE.AnimationMixer(modelRoot);
      const idleClip = findClip(cached.animations, ['idle']);
      const walkClip = findClip(cached.animations, ['walk']);
      const runClip = findClip(cached.animations, ['run', 'sprint']);
      if (idleClip) actions.idle = mixer.clipAction(idleClip);
      if (walkClip) actions.walk = mixer.clipAction(walkClip);
      if (runClip) actions.run = mixer.clipAction(runClip);
    }
  } else {
    modelRoot = new THREE.Group();
    const fallback = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, 1.0, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0x2d323a, roughness: 0.7 })
    );
    fallback.position.y = 0.9;
    modelRoot.add(fallback);
  }

  // Attach hidden glowing eyes (used for mimic glint/transform or stalker)
  const eyeMat = new THREE.MeshBasicMaterial({ color: kind === 'stalker' ? 0xffffff : 0xff1a1a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), eyeMat);
  eyeL.visible = kind === 'stalker';
  eyeR.visible = kind === 'stalker';

  if (headBone) {
    // Place in front of head bone
    const fwd = url.includes('Soldier') ? -0.1 : 0.1;
    eyeL.position.set(-0.035, 0.06, fwd);
    eyeR.position.set(0.035, 0.06, fwd);
    headBone.add(eyeL, eyeR);
  } else {
    eyeL.position.set(-0.04, kind === 'stalker' ? 1.92 : 1.56, 0.12);
    eyeR.position.set(0.04, kind === 'stalker' ? 1.92 : 1.56, 0.12);
    group.add(eyeL, eyeR);
  }
  glowEyes.push(eyeL, eyeR);

  group.add(modelRoot);

  const rig: EntityRig = {
    group,
    modelRoot,
    mixer,
    actions,
    headBone,
    glowEyes,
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

/** Distorts the disguised human into an uncanny sprinting mimic */
export function transformMimic(rig: EntityRig): void {
  if (rig.transformed) return;
  rig.transformed = true;
  rig.glowEyes.forEach((e) => {
    e.visible = true;
    e.scale.setScalar(1.35);
  });
  rig.modelRoot.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && !rig.glowEyes.includes(obj as THREE.Mesh)) {
      const m = obj as THREE.Mesh;
      if (m.material) {
        const cloned = (m.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (cloned.color) cloned.color.multiplyScalar(0.45);
        m.material = cloned;
      }
    }
  });
  playAnim(rig, 'run');
  if (rig.actions.run) {
    rig.actions.run.timeScale = 1.45;
  }
}

/** Under direct flashlight beam, disguised mimic eyes glint crimson */
export function setMimicFlashlightGlint(rig: EntityRig, active: boolean): void {
  if (rig.kind !== 'mimic' || rig.transformed) return;
  rig.glowEyes.forEach((e) => {
    e.visible = active;
    e.scale.setScalar(active ? 0.85 : 1.0);
  });
}

export function animateEntityRig(rig: EntityRig, time: number, speed: number, dt = 0.016): void {
  if (rig.mixer) {
    rig.mixer.update(dt);
  }

  if (rig.kind === 'crawler') {
    rig.modelRoot.position.y = Math.abs(Math.sin(time * 16)) * 0.04;
    rig.modelRoot.rotation.z = Math.sin(time * 15) * 0.14;
    return;
  }

  if (rig.kind === 'stalker') {
    if (rig.headBone) {
      rig.headBone.rotation.z = Math.sin(time * 24) * 0.12;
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
      rig.headBone.rotation.z = 0.48 + Math.sin(time * 26) * 0.16;
    } else if (Math.sin(time * 5.2) > 0.88) {
      rig.headBone.rotation.z = (Math.random() - 0.5) * 0.4;
    } else {
      rig.headBone.rotation.z *= 0.85;
    }
  }
}
