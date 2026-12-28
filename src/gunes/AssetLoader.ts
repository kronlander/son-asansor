import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export type ModelName =
  | 'tea_cup'
  | 'smartphone'
  | 'coffee_table'
  | 'sofa'
  | 'tv_unit'
  | 'apartment_door'
  | 'crowbar'
  | 'kitchen_knife'
  | 'knife_block'
  | 'kitchen_counter'
  | 'bed_nightstand'
  | 'usb_drive'
  | 'car_sedan'
  | 'character_intruder'
  | 'character_melis'
  | 'street_lamp'
  | 'ceiling_lamp'
  | 'coat_rack'
  | 'wall_frame'
  | 'window_curtain'
  | 'radiator'
  | 'bookshelf'
  | 'shoes_mat'
  | 'balcony_props'
  | 'fuse_box'
  | 'security_cam'
  | 'storage_crate'
  | 'police_car'
  | 'briefcase';

const MODEL_FILES: ModelName[] = [
  'tea_cup',
  'smartphone',
  'coffee_table',
  'sofa',
  'tv_unit',
  'apartment_door',
  'crowbar',
  'kitchen_knife',
  'knife_block',
  'kitchen_counter',
  'bed_nightstand',
  'usb_drive',
  'car_sedan',
  'character_intruder',
  'character_melis',
  'street_lamp',
  'ceiling_lamp',
  'coat_rack',
  'wall_frame',
  'window_curtain',
  'radiator',
  'bookshelf',
  'shoes_mat',
  'balcony_props',
  'fuse_box',
  'security_cam',
  'storage_crate',
  'police_car',
  'briefcase',
];

export class AssetLoader {
  private loader = new GLTFLoader();
  private cache = new Map<ModelName, THREE.Group>();
  private animCache = new Map<ModelName, THREE.AnimationClip[]>();

  async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    let loaded = 0;
    const total = MODEL_FILES.length;
    await Promise.all(
      MODEL_FILES.map(async (name) => {
        try {
          const gltf = await this.loader.loadAsync(`/models/${name}.glb`);
          gltf.scene.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          this.cache.set(name, gltf.scene);
          this.animCache.set(name, gltf.animations || []);
        } catch (err) {
          console.warn(`[AssetLoader] Failed to load ${name}.glb`, err);
        } finally {
          loaded++;
          onProgress?.(loaded, total);
        }
      })
    );
  }

  spawn(name: ModelName): THREE.Group {
    const cached = this.cache.get(name);
    if (!cached) {
      const fallback = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.3, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xff00ff })
      );
      fallback.add(box);
      return fallback;
    }
    return SkeletonUtils.clone(cached) as THREE.Group;
  }

  getAnimations(name: ModelName): THREE.AnimationClip[] {
    return this.animCache.get(name) || [];
  }
}
