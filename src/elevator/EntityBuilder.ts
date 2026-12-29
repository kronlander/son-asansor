import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface ArticulatedParts {
  root: THREE.Object3D;
  head?: THREE.Object3D;
  armL?: THREE.Object3D;
  armR?: THREE.Object3D;
  legL?: THREE.Object3D;
  legR?: THREE.Object3D;
  pupils: THREE.Mesh[];
}

export interface EntityRig {
  group: THREE.Group;
  humanParts: ArticulatedParts;
  monsterParts?: ArticulatedParts;
  auraLight?: THREE.PointLight;
  kind: 'human' | 'mimic' | 'stalker' | 'crawler';
  transformed: boolean;
}

const loader = new GLTFLoader();
const modelCache = new Map<string, THREE.Group>();
const readyCallbacks: Array<() => void> = [];
let modelsAttempted = 0;

const MODEL_VER = '?v=4';

const RESIDENT_MODELS = [
  `/models/resident_office.glb${MODEL_VER}`,
  `/models/resident_hoodie.glb${MODEL_VER}`,
  `/models/resident_coat.glb${MODEL_VER}`,
  `/models/resident_sweater.glb${MODEL_VER}`,
  `/models/resident_jacket.glb${MODEL_VER}`,
];

const ALL_MODELS = [
  ...RESIDENT_MODELS,
  `/models/monster_mimic_form.glb${MODEL_VER}`,
  `/models/monster_tall.glb${MODEL_VER}`,
  `/models/monster_crawler.glb${MODEL_VER}`,
];

function preloadModels(): void {
  ALL_MODELS.forEach((url) => {
    loader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        modelCache.set(url, root);
        modelsAttempted++;
        if (modelsAttempted >= ALL_MODELS.length) {
          while (readyCallbacks.length > 0) {
            readyCallbacks.shift()?.();
          }
        }
      },
      undefined,
      () => {
        modelsAttempted++;
        if (modelsAttempted >= ALL_MODELS.length) {
          while (readyCallbacks.length > 0) {
            readyCallbacks.shift()?.();
          }
        }
      }
    );
  });
}

export function onModelsReady(cb: () => void): void {
  if (modelsAttempted >= ALL_MODELS.length) {
    cb();
  } else {
    readyCallbacks.push(cb);
  }
}

preloadModels();

function extractParts(root: THREE.Object3D): ArticulatedParts {
  const parts: ArticulatedParts = { root, pupils: [] };
  root.traverse((obj) => {
    const n = obj.name;
    if (n === 'HeadPivot') parts.head = obj;
    else if (n === 'ArmLPivot') parts.armL = obj;
    else if (n === 'ArmRPivot') parts.armR = obj;
    else if (n === 'LegLPivot') parts.legL = obj;
    else if (n === 'LegRPivot') parts.legR = obj;
    else if ((obj as THREE.Mesh).isMesh && n.startsWith('Pupil_')) {
      const m = obj as THREE.Mesh;
      if (m.material) m.material = (m.material as THREE.Material).clone();
      parts.pupils.push(m);
    }
  });
  return parts;
}

function cloneModel(url: string, rotY = 0, scale = 1): THREE.Group {
  const cached = modelCache.get(url);
  if (cached) {
    const clone = cached.clone(true);
    clone.rotation.y = rotY;
    clone.scale.setScalar(scale);
    return clone;
  }
  const container = new THREE.Group();
  loader.load(
    url,
    (gltf) => {
      modelCache.set(url, gltf.scene);
      const clone = gltf.scene.clone(true);
      clone.rotation.y = rotY;
      clone.scale.setScalar(scale);
      container.add(clone);
    },
    undefined,
    () => {
      /* ignore */
    }
  );
  return container;
}

export function createEntityRig(kind: 'human' | 'mimic' | 'stalker' | 'crawler'): EntityRig {
  const group = new THREE.Group();
  let url = RESIDENT_MODELS[Math.floor(Math.random() * RESIDENT_MODELS.length)];
  let rotY = 0;
  let scale = kind === 'human' ? 0.95 + Math.random() * 0.08 : 1.0;

  if (kind === 'stalker') {
    url = `/models/monster_tall.glb${MODEL_VER}`;
    scale = 1.05;
  } else if (kind === 'crawler') {
    url = `/models/monster_crawler.glb${MODEL_VER}`;
    rotY = 0;
    scale = 1.25;
  }

  const primaryRoot = cloneModel(url, rotY, scale);
  group.add(primaryRoot);
  const humanParts = extractParts(primaryRoot);

  let monsterParts: ArticulatedParts | undefined;
  if (kind === 'mimic') {
    const monsterRoot = cloneModel(`/models/monster_mimic_form.glb${MODEL_VER}`, 0, 1.04);
    monsterRoot.visible = false;
    group.add(monsterRoot);
    monsterParts = extractParts(monsterRoot);
  }

  let auraLight: THREE.PointLight | undefined;
  if (kind === 'stalker') {
    auraLight = new THREE.PointLight(0x88ccff, 2.8, 4.8);
    auraLight.position.set(0, 1.9, 0.45);
    group.add(auraLight);
  } else if (kind === 'crawler') {
    auraLight = new THREE.PointLight(0xff2211, 2.5, 4.0);
    auraLight.position.set(0, 0.55, 0.45);
    group.add(auraLight);
  } else if (kind === 'mimic') {
    auraLight = new THREE.PointLight(0xff1111, 0, 5.2);
    auraLight.position.set(0, 1.6, 0.55);
    group.add(auraLight);
  }

  return {
    group,
    humanParts,
    monsterParts,
    auraLight,
    kind,
    transformed: kind === 'crawler' || kind === 'stalker',
  };
}

/** Sudden body-horror transformation: swaps resident mesh to gaping-jaw clawed mimic */
export function transformMimic(rig: EntityRig): void {
  if (rig.transformed) return;
  rig.transformed = true;
  if (rig.monsterParts) {
    rig.humanParts.root.visible = false;
    rig.monsterParts.root.visible = true;
  }
  if (rig.auraLight) {
    rig.auraLight.intensity = 4.2;
  }
}

/** Knockback stagger: briefly reverts mimic back to human form before it recovers */
export function revertMimicStagger(rig: EntityRig): void {
  rig.transformed = false;
  if (rig.monsterParts) {
    rig.monsterParts.root.visible = false;
    rig.humanParts.root.visible = true;
  }
  if (rig.auraLight) {
    rig.auraLight.intensity = 0;
  }
}

/** Under direct flashlight beam, disguised mimic pupils glint crimson */
export function setMimicFlashlightGlint(rig: EntityRig, active: boolean): void {
  if (rig.kind !== 'mimic' || rig.transformed) return;
  rig.humanParts.pupils.forEach((p) => {
    const mat = p.material as THREE.MeshStandardMaterial;
    if (mat && 'emissive' in mat) {
      mat.emissive.setHex(active ? 0xff1a1a : 0x000000);
      mat.emissiveIntensity = active ? 4.5 : 0;
    }
  });
}

export function animateEntityRig(rig: EntityRig, time: number, speed: number, _dt = 0.016): void {
  if (rig.kind === 'crawler') {
    rig.humanParts.root.position.y = Math.abs(Math.sin(time * 16)) * 0.05;
    rig.humanParts.root.rotation.z = Math.sin(time * 15) * 0.16;
    return;
  }

  const active = rig.transformed && rig.monsterParts ? rig.monsterParts : rig.humanParts;

  if (rig.kind === 'stalker') {
    if (active.head) active.head.rotation.z = 0.25 + Math.sin(time * 24) * 0.12;
    if (active.armL) active.armL.rotation.x = -0.15;
    if (active.armR) active.armR.rotation.x = -0.15;
    return;
  }

  if (speed <= 0.1) {
    // Idle breathing & subtle head look
    active.root.position.y = Math.sin(time * 2.1) * 0.008;
    if (active.legL) active.legL.rotation.x *= 0.85;
    if (active.legR) active.legR.rotation.x *= 0.85;
    if (active.armL) active.armL.rotation.x *= 0.85;
    if (active.armR) active.armR.rotation.x *= 0.85;
  } else {
    const freq = speed > 4.0 ? 14 : 7.5;
    const amp = speed > 4.0 ? 0.65 : 0.42;
    const swing = Math.sin(time * freq);

    active.root.position.y = Math.abs(Math.cos(time * freq)) * (speed > 4.0 ? 0.05 : 0.025);
    if (active.legL) active.legL.rotation.x = swing * amp;
    if (active.legR) active.legR.rotation.x = -swing * amp;

    if (rig.kind === 'mimic' && rig.transformed) {
      // Arms outstretched forward reaching at player!
      if (active.armL) active.armL.rotation.x = -1.25 + swing * 0.18;
      if (active.armR) active.armR.rotation.x = -1.25 - swing * 0.18;
      if (active.head) active.head.rotation.z = 0.35 + Math.sin(time * 28) * 0.2;
    } else {
      if (active.armL) active.armL.rotation.x = -swing * amp * 0.72;
      if (active.armR) active.armR.rotation.x = swing * amp * 0.72;
    }
  }

  // Subtle uncanny twitch on disguised mimic before transforming
  if (rig.kind === 'mimic' && !rig.transformed && active.head) {
    if (Math.sin(time * 5.2) > 0.88) {
      active.head.rotation.z = (Math.random() - 0.5) * 0.42;
    } else {
      active.head.rotation.z *= 0.85;
    }
  }
}
