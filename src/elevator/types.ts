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

export type DoorSide = 'front' | 'left' | 'right';

export interface RadioIntel {
  sender: string;
  message: string;
  verifiedName?: string;
  verifiedBadge?: string;
  warning?: boolean;
}

export const FLOOR_THEMES: Record<FloorTheme, FloorThemeConfig> = {
  apartment: {
    name: 'İDARİ SEKTÖR',
    fogColor: 0x040507,
    lightColor: 0xffcfa0,
    farLightColor: 0xaa5522,
    wallTint: 0x8f8575,
    floorTint: 0x6b6256,
    lightIntensity: 1.35,
  },
  clinic: {
    name: 'BİYO-LAB / KARANTİNA',
    fogColor: 0x03070a,
    lightColor: 0xcbeeff,
    farLightColor: 0x337799,
    wallTint: 0x8ca3ad,
    floorTint: 0x73858c,
    lightIntensity: 1.55,
  },
  emergency: {
    name: 'REAKTÖR KRİZİ',
    fogColor: 0x0c0202,
    lightColor: 0xff3b2b,
    farLightColor: 0x990a0a,
    wallTint: 0x7a5c5c,
    floorTint: 0x544444,
    lightIntensity: 1.3,
  },
  abandoned: {
    name: 'ESKİ DENEY KATI',
    fogColor: 0x030804,
    lightColor: 0x7acc88,
    farLightColor: 0x226633,
    wallTint: 0x5c6e5f,
    floorTint: 0x455247,
    lightIntensity: 1.15,
  },
  basement: {
    name: 'ÇIKIŞ TÜNELİ',
    fogColor: 0x080402,
    lightColor: 0xff8833,
    farLightColor: 0x993300,
    wallTint: 0x6e6052,
    floorTint: 0x4f463e,
    lightIntensity: 1.25,
  },
};

export type Difficulty = 'normal' | 'nightmare';

export type GamePhase =
  | 'menu'
  | 'cinematic'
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
  | 'crowd_humans'
  | 'crowd_mixed'
  | 'dual_visitor'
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
  badgeId: string;
  isHuman: boolean;
  openingLine: string;
  inspectClue: string;
  questions: VisitorQuestion[];
}

export type EndingKind = 'good' | 'guilt' | 'arrested' | 'dead';

export interface DualVisitorState {
  left: VisitorProfile;
  right: VisitorProfile;
  timeLeftPct: number;
}

export interface EncounterPlan {
  floor: number;
  kind: EncounterKind;
  doorSide: DoorSide;
  /** Corridor light behavior for this stop */
  flickerRate: number;
  /** Sub-encounter for blackout stops */
  blackoutThreat?: 'human' | 'crawler' | 'stalker';
  /** Visitor interrogation profile */
  visitorProfile?: VisitorProfile;
  /** Dual visitor interrogation profiles */
  dualProfiles?: [VisitorProfile, VisitorProfile];
  /** Optional subtitle / voice line from the hallway */
  dialogue?: string;
}

export interface GameStats {
  currentFloor: number;
  savedCount: number;
  lockedOutCount: number;
  monstersBlocked: number;
  monstersKilled: number;
  innocentsShot: number;
  ammo: number;
  totalHumansEncountered: number;
  difficulty: Difficulty;
}

export interface DifficultyConfig {
  label: string;
  desc: string;
  startFloor: number;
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
    startFloor: 50,
    descentSpeedFloorsPerSec: 2.3,
    totalStops: 14,
    humanSpeed: 2.35,
    mimicWalkSpeed: 2.1,
    mimicSprintSpeed: 5.8,
    crawlerSpeed: 4.3,
    stalkerStepInterval: 1.35,
    corridorFogDensity: 0.11,
    baseCorridorLight: 0.95,
    flashlightDrainRate: 14,
  },
  nightmare: {
    label: 'KABUS',
    desc: '100. kattan 1. kata cehennem inişi! Zifiri koridorlar, daha hızlı yaratıklar ve ikili tuzaklar.',
    startFloor: 100,
    descentSpeedFloorsPerSec: 3.6,
    totalStops: 24,
    humanSpeed: 2.7,
    mimicWalkSpeed: 2.5,
    mimicSprintSpeed: 7.4,
    crawlerSpeed: 5.5,
    stalkerStepInterval: 0.95,
    corridorFogDensity: 0.145,
    baseCorridorLight: 0.72,
    flashlightDrainRate: 22,
  },
};
