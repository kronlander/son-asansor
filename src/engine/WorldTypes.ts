import * as THREE from 'three';
import { LocalizedText } from '../i18n/translations';

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface PlatformBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
}

export interface Interactable {
  id: string;
  mesh: THREE.Object3D;
  prompt: LocalizedText;
  maxDist?: number;
  enabled: boolean;
  onInteract: () => void;
}

export interface EnemyAI {
  id: string;
  mesh: THREE.Group;
  position: THREE.Vector3;
  speed: number;
  stunTimer: number;
  active: boolean;
  patrolPoints: THREE.Vector3[];
  patrolIdx: number;
  aggroRange: number;
  hp?: number;
  /** Optional custom movement (e.g. maze pathfinding). Replaces default straight-line movement. */
  navigate?: (dt: number, chasing: boolean, target: THREE.Vector3) => void;
}

export interface DialogueChoice {
  label: LocalizedText;
  onSelect: () => void;
}

export interface GameContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  colliders: AABB[];
  platforms: PlatformBox[];
  respawnPoint: THREE.Vector3;
  interactables: Interactable[];
  enemies: EnemyAI[];
  hasFlashlight: boolean;
  hasCamera: boolean;
  hasSolaris: boolean;
  exploreMode: boolean;
  sanity: number;
  vhsCollected: number;
  polaroidsCollected: number;
  flags: Record<string, boolean>;
  inWater: boolean;
  isHiding: boolean;
  zoneTick?: (dt: number, time: number) => void;
  clearZone: () => void;
  addBox: (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide?: boolean,
    tag?: string
  ) => THREE.Mesh;
  setObjective: (loc: LocalizedText) => void;
  setChapter: (num: number, timeStr: string) => void;
  showDialogue: (speaker: string, text: LocalizedText, choices?: DialogueChoice[], duration?: number) => void;
  showNote: (title: LocalizedText, body: LocalizedText) => void;
  unlockItem: (slot: 2 | 3 | 4) => void;
  triggerFade: (cb: () => void) => void;
  triggerJumpscare: (durationMs?: number) => void;
  askCode: (code: string, hint: LocalizedText, onSuccess: () => void) => void;
  triggerEnding: (type: 'true' | 'survival' | 'dark') => void;
  saveProgress: (chapter: number) => void;
  playSound: (name: 'interact' | 'powerout' | 'phone' | 'stinger' | 'drip' | 'explosion' | 'jumpscare' | 'doorbell' | 'objective' | 'thunder') => void;
  setAmbient: (mode: 'diner' | 'alley' | 'poolrooms' | 'maze') => void;
}
