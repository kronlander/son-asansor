export type FloorTheme = 'apartment' | 'clinic' | 'emergency' | 'abandoned' | 'basement';

export interface FloorThemeConfig {
  name: string;
  fogColor: number;
  lightColor: number;
  farLightColor: number;
  wallTint: number;
  floorTint: number;
  lightIntensity: number;
}

export const FLOOR_THEMES: Record<FloorTheme, FloorThemeConfig> = {
  apartment: {
    name: 'APARTMAN KATI',
    fogColor: 0x0b0a09,
    lightColor: 0xffd6a5,
    farLightColor: 0xff9955,
    wallTint: 0xd8cdb8,
    floorTint: 0x998e7e,
    lightIntensity: 3.4,
  },
  clinic: {
    name: 'KLİNİK / OFİS KATI',
    fogColor: 0x080f14,
    lightColor: 0xd8f3ff,
    farLightColor: 0x66ccff,
    wallTint: 0xc5dde8,
    floorTint: 0xaabcc4,
    lightIntensity: 3.8,
  },
  emergency: {
    name: 'ACİL DURUM KATI',
    fogColor: 0x160606,
    lightColor: 0xff5544,
    farLightColor: 0xff1111,
    wallTint: 0xaa8888,
    floorTint: 0x776666,
    lightIntensity: 3.2,
  },
  abandoned: {
    name: 'TERK EDİLMİŞ KAT',
    fogColor: 0x06100a,
    lightColor: 0x99ffaa,
    farLightColor: 0x33aa55,
    wallTint: 0x8ea892,
    floorTint: 0x6b7c6e,
    lightIntensity: 2.9,
  },
  basement: {
    name: 'ALT KAT / KAZAN DAİRESİ',
    fogColor: 0x120b05,
    lightColor: 0xffaa44,
    farLightColor: 0xff5500,
    wallTint: 0x9e8c78,
    floorTint: 0x756a5e,
    lightIntensity: 3.1,
  },
};

export type Difficulty = 'normal' | 'nightmare';

export type GamePhase =
  | 'menu'
  | 'descending'
  | 'arriving'
  | 'door_open'
  | 'door_closing'
  | 'door_grab'
  | 'ceiling_breach'
  | 'repair'
  | 'jumpscare'
  | 'ending';

export type EncounterKind =
  | 'human'
  | 'mimic'
  | 'decoy'
  | 'visitor'
  | 'stalker'
  | 'crawler'
  | 'jammer'
  | 'side_ambush'
  | 'chase'
  | 'blackout'
  | 'empty';

export interface VisitorQuestion {
  prompt: string;
  answer: string;
}

export interface VisitorProfile {
  name: string;
  isHuman: boolean;
  openingLine: string;
  inspectClue: string;
  questions: VisitorQuestion[];
}

export type EndingKind = 'good' | 'guilt' | 'dead';

export interface EncounterPlan {
  floor: number;
  kind: EncounterKind;
  /** Corridor light behavior for this stop */
  flickerRate: number;
  /** Sub-encounter for blackout stops */
  blackoutThreat?: 'human' | 'crawler' | 'stalker';
  /** Visitor interrogation profile */
  visitorProfile?: VisitorProfile;
  /** Optional subtitle / voice line from the hallway */
  dialogue?: string;
}

export interface GameStats {
  currentFloor: number;
  savedCount: number;
  lockedOutCount: number;
  monstersBlocked: number;
  totalHumansEncountered: number;
  difficulty: Difficulty;
}

export interface DifficultyConfig {
  label: string;
  desc: string;
  descentSpeedFloorsPerSec: number;
  totalStops: number;
  humanSpeed: number;
  mimicWalkSpeed: number;
  mimicSprintSpeed: number;
  crawlerSpeed: number;
  stalkerStepInterval: number;
  corridorFogDensity: number;
  baseCorridorLight: number;
  flashlightDrainRate: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  normal: {
    label: 'NORMAL',
    desc: '50. kattan 1. kata in. İnsanları içeri al, taklitçilere ve gölgelere karşı kapıyı zamanında kapat.',
    descentSpeedFloorsPerSec: 2.3,
    totalStops: 14,
    humanSpeed: 2.35,
    mimicWalkSpeed: 2.1,
    mimicSprintSpeed: 5.8,
    crawlerSpeed: 4.3,
    stalkerStepInterval: 1.35,
    corridorFogDensity: 0.068,
    baseCorridorLight: 1.15,
    flashlightDrainRate: 14,
  },
  nightmare: {
    label: 'KABUS',
    desc: 'Daha karanlık koridorlar, daha hızlı yaratıklar, daha az süre. Sadece reflekslerine güvenenler için.',
    descentSpeedFloorsPerSec: 2.8,
    totalStops: 17,
    humanSpeed: 2.7,
    mimicWalkSpeed: 2.5,
    mimicSprintSpeed: 7.4,
    crawlerSpeed: 5.5,
    stalkerStepInterval: 0.95,
    corridorFogDensity: 0.095,
    baseCorridorLight: 0.85,
    flashlightDrainRate: 22,
  },
};
