export type Difficulty = 'normal' | 'nightmare';

export type GamePhase =
  | 'menu'
  | 'descending'
  | 'arriving'
  | 'door_open'
  | 'door_closing'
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
    corridorFogDensity: 0.105,
    baseCorridorLight: 0.85,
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
    corridorFogDensity: 0.145,
    baseCorridorLight: 0.45,
    flashlightDrainRate: 22,
  },
};
