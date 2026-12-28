import * as THREE from 'three';
import { ElevatorScene } from './ElevatorScene';
import { SoundEngine } from './SoundEngine';
import { animateEntityRig, createEntityRig, EntityRig, setMimicFlashlightGlint, transformMimic } from './EntityBuilder';
import { pickRandomVisitor } from './VisitorData';
import {
  DIFFICULTY_CONFIGS,
  Difficulty,
  EncounterKind,
  EncounterPlan,
  EndingKind,
  FLOOR_THEMES,
  GamePhase,
  GameStats,
  VisitorProfile,
} from './types';

const HUMAN_LINES = [
  'Bekle! Lütfen kapıyı kapatma!',
  'Beni de al, aşağıda bir şeyler var!',
  'Tanrı aşkına tut kapıyı, geliyorum!',
  'Yardım et, ışıklar gitti!',
  'Ne olur bekle, yalnız bırakma beni!',
];

const MIMIC_LINES = [
  'Be-bekle... ka-kapıyı... tut...',
  'Ben... komşunum... aç...',
  'Aşağı... inelim... beraber...',
  'Bana... bak... lütfen...',
];

const CHASE_LINES = [
  'ARKAMDA! KAPIYI TUT, GELİYORUM!',
  'KOŞUYORUM, KAPATMA SAKIN!',
];

export interface GameUICallbacks {
  onFloorChange: (floor: number, zoneName?: string) => void;
  onStatsChange: (stats: GameStats) => void;
  onBatteryChange: (pct: number, on: boolean) => void;
  onSubtitle: (text: string | null, isWarning?: boolean) => void;
  onDoorStateChange: (canClose: boolean, isOpen: boolean) => void;
  onDangerLevel: (level: number) => void;
  onVisitorChange: (profile: VisitorProfile | null) => void;
  onRepairStateChange: (active: boolean, switchesLeft: number, timeLeftPct: number) => void;
  onStruggleChange: (active: boolean, label: string, progressPct: number) => void;
  onEnding: (ending: EndingKind, stats: GameStats) => void;
}

export class ElevatorGame {
  private scene: ElevatorScene;
  private sound: SoundEngine;
  private ui: GameUICallbacks;

  private phase: GamePhase = 'menu';
  private difficulty: Difficulty = 'normal';
  private stats: GameStats = {
    currentFloor: 50,
    savedCount: 0,
    lockedOutCount: 0,
    monstersBlocked: 0,
    totalHumansEncountered: 0,
    difficulty: 'normal',
  };

  private exactFloor = 50;
  private stops: EncounterPlan[] = [];
  private nextStopIndex = 0;
  private currentEncounter: EncounterPlan | null = null;

  private primaryRig: EntityRig | null = null;
  private chaserRig: EntityRig | null = null;
  private primaryResolved = false;
  private mimicTransformZ = -6.2;

  private phaseTimer = 0;
  private stepSoundTimer = 0;
  private heartbeatTimer = 0;
  private stalkerTimer = 0;

  private flashlightOn = false;
  private battery = 100;

  private breakdownFloors: number[] = [];
  private ceilingBreachFloors: number[] = [];
  private repairSwitches = [false, false, false];
  private repairTimer = 0;
  private readonly repairMaxTime = 11;
  private visitorArrived = false;
  private struggleProgress = 0;

  private animFrameId = 0;
  private lastTime = performance.now();
  private totalTime = 0;

  constructor(container: HTMLElement, ui: GameUICallbacks) {
    this.scene = new ElevatorScene(container);
    this.sound = new SoundEngine();
    this.ui = ui;

    this.scene.setOnCloseButtonClick(() => this.triggerCloseDoor());
    this.bindInputs();
    this.loop(performance.now());
  }

  private bindInputs(): void {
    window.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.scene.setMouseLook(nx, ny);
    });

    window.addEventListener('keydown', (e) => {
      if (this.phase === 'menu' || this.phase === 'ending' || this.phase === 'jumpscare') return;

      if (e.code === 'Space' || e.key === ' ' || e.code === 'KeyE') {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur?.();
        this.triggerCloseDoor();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur?.();
        this.toggleFlashlight();
      }
    });
  }

  public setVolume(v: number): void {
    this.sound.setVolume(v);
  }

  public start(difficulty: Difficulty): void {
    this.difficulty = difficulty;
    const cfg = DIFFICULTY_CONFIGS[difficulty];

    this.sound.init();
    this.sound.startAmbience();
    this.sound.setAmbienceMoving(true);

    this.clearActiveEntities();
    this.scene.clearPassengers();
    this.scene.setFogDensity(cfg.corridorFogDensity);
    this.scene.setDoorOpenAmount(0);

    this.exactFloor = 50;
    this.flashlightOn = false;
    this.scene.setFlashlight(false);
    this.battery = 100;

    this.stats = {
      currentFloor: 50,
      savedCount: 0,
      lockedOutCount: 0,
      monstersBlocked: 0,
      totalHumansEncountered: 0,
      difficulty,
    };

    this.stops = this.generateStops(cfg.totalStops);
    this.nextStopIndex = 0;
    this.currentEncounter = null;
    this.breakdownFloors = [
      33 + Math.floor(Math.random() * 5),
      18 + Math.floor(Math.random() * 5),
      7 + Math.floor(Math.random() * 3),
    ];
    this.ceilingBreachFloors = [25 + Math.floor(Math.random() * 6)];
    this.scene.setBreakdownState(false);
    this.scene.setCeilingBreachAmount(0);
    this.phase = 'descending';
    this.phaseTimer = 0;

    this.scene.updateFloorDisplay(50, false);
    this.ui.onFloorChange(50);
    this.ui.onStatsChange({ ...this.stats });
    this.ui.onBatteryChange(100, false);
    this.ui.onVisitorChange(null);
    this.ui.onRepairStateChange(false, 0, 100);
    this.ui.onStruggleChange(false, '', 0);
    this.ui.onSubtitle('50. kattan iniş başladı. İnsanları içeri al, yaratıklara kapıyı kapat.', false);
    this.ui.onDoorStateChange(false, false);
    this.ui.onDangerLevel(0);
  }

  public returnToMenu(): void {
    this.clearActiveEntities();
    this.scene.clearPassengers();
    this.sound.stopAmbience();
    this.scene.setDoorOpenAmount(0);
    this.scene.setFlashlight(false);
    this.scene.setBreakdownState(false);
    this.scene.setCeilingBreachAmount(0);
    this.flashlightOn = false;
    this.phase = 'menu';
    this.ui.onVisitorChange(null);
    this.ui.onRepairStateChange(false, 0, 100);
    this.ui.onStruggleChange(false, '', 0);
    this.ui.onDangerLevel(0);
    this.ui.onSubtitle(null);
  }

  public toggleFlashlight(): void {
    if (this.phase === 'menu' || this.phase === 'ending' || this.phase === 'jumpscare') return;
    if (!this.flashlightOn && this.battery <= 2) return;
    this.flashlightOn = !this.flashlightOn;
    this.scene.setFlashlight(this.flashlightOn);
    this.sound.playFlashlightClick();
    this.ui.onBatteryChange(this.battery, this.flashlightOn);
  }

  public triggerCloseDoor(): void {
    if (this.phase === 'door_grab' || this.phase === 'ceiling_breach') {
      this.struggleProgress = Math.min(100, this.struggleProgress + 34);
      this.sound.playDoorBang();
      this.scene.addShake(0.05);
      return;
    }
    if (this.phase === 'arriving') {
      // Allow closing right away if player reacts fast during arrival chime
      this.phase = 'door_closing';
      this.phaseTimer = 0;
      this.scene.setCloseButtonPressed(true);
      this.sound.playDoorSlam();
      this.ui.onDoorStateChange(false, true);
      return;
    }
    if (this.phase !== 'door_open') return;
    this.ui.onVisitorChange(null);
    this.phase = 'door_closing';
    this.phaseTimer = 0;
    this.scene.setCloseButtonPressed(true);
    this.sound.playDoorSlam();
    this.ui.onDoorStateChange(false, true);
  }

  public admitVisitor(): void {
    if (this.phase !== 'door_open' || this.currentEncounter?.kind !== 'visitor' || !this.primaryRig) return;
    const profile = this.currentEncounter.visitorProfile;
    this.ui.onVisitorChange(null);

    if (profile && !profile.isHuman) {
      transformMimic(this.primaryRig);
      this.triggerJumpscare(this.primaryRig);
      return;
    }

    this.rescuePrimaryHuman();
  }

  public flipRepairSwitch(index: number): void {
    if (this.phase !== 'repair') return;
    if (index < 0 || index >= this.repairSwitches.length || this.repairSwitches[index]) return;
    this.repairSwitches[index] = true;
    this.sound.playSwitchClick();
    const left = this.repairSwitches.filter((s) => !s).length;
    this.ui.onRepairStateChange(true, left, Math.max(0, (this.repairTimer / this.repairMaxTime) * 100));

    if (left === 0) {
      this.scene.setBreakdownState(false);
      this.sound.playSavedChime();
      this.sound.setAmbienceMoving(true);
      this.ui.onRepairStateChange(false, 0, 100);
      this.ui.onDangerLevel(0);
      this.ui.onSubtitle('Sigortalar onarıldı! Asansör tekrar iniyor.', false);
      this.phase = 'descending';
      this.phaseTimer = 0;
    }
  }

  private generateStops(totalStops: number): EncounterPlan[] {
    // Pick unique floors between 48 and 2
    const pool: number[] = [];
    for (let f = 48; f >= 2; f--) pool.push(f);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const chosenFloors = pool.slice(0, totalStops).sort((a, b) => b - a);

    const kinds: EncounterKind[] = [];
    // Ensure a good dramatic mix: humans, mimics, stalkers, crawlers, chases, and 1-2 empty
    for (let i = 0; i < totalStops; i++) {
      if (i === 0) {
        kinds.push('human'); // First stop teaches saving a human
      } else if (i === 1) {
        kinds.push('mimic'); // Second stop introduces a mimic
      } else if (i === totalStops - 1) {
        kinds.push('chase'); // Climax near ground floor
      } else {
        const r = Math.random();
        if (r < 0.20) kinds.push('human');
        else if (r < 0.36) kinds.push('visitor');
        else if (r < 0.50) kinds.push('mimic');
        else if (r < 0.60) kinds.push('decoy');
        else if (r < 0.70) kinds.push('jammer');
        else if (r < 0.79) kinds.push('side_ambush');
        else if (r < 0.87) kinds.push('stalker');
        else if (r < 0.93) kinds.push('crawler');
        else if (r < 0.97) kinds.push('blackout');
        else kinds.push('chase');
      }
    }

    return chosenFloors.map((floor, idx) => {
      const kind = kinds[idx];
      let dialogue: string | undefined;
      let blackoutThreat: 'human' | 'crawler' | 'stalker' | undefined;
      let visitorProfile: VisitorProfile | undefined;

      if (kind === 'human') dialogue = HUMAN_LINES[Math.floor(Math.random() * HUMAN_LINES.length)];
      else if (kind === 'mimic' || kind === 'decoy' || kind === 'jammer') dialogue = MIMIC_LINES[Math.floor(Math.random() * MIMIC_LINES.length)];
      else if (kind === 'side_ambush') dialogue = 'Yan dairenin kapısı açıldı...';
      else if (kind === 'chase') dialogue = CHASE_LINES[Math.floor(Math.random() * CHASE_LINES.length)];
      else if (kind === 'visitor') {
        visitorProfile = pickRandomVisitor();
        dialogue = visitorProfile.openingLine;
      } else if (kind === 'blackout') {
        const roll = Math.random();
        blackoutThreat = roll < 0.4 ? 'human' : roll < 0.75 ? 'crawler' : 'stalker';
        dialogue = 'Elektrikler kesildi! Flaşını aç (F)!';
      }

      return {
        floor,
        kind,
        flickerRate: kind === 'stalker' ? 0.16 : kind === 'empty' ? 0.12 : 0.05,
        blackoutThreat,
        visitorProfile,
        dialogue,
      };
    });
  }

  private clearActiveEntities(): void {
    if (this.primaryRig) {
      this.scene.scene.remove(this.primaryRig.group);
      this.primaryRig = null;
    }
    if (this.chaserRig) {
      this.scene.scene.remove(this.chaserRig.group);
      this.chaserRig = null;
    }
  }

  private spawnEncounter(plan: EncounterPlan): void {
    this.clearActiveEntities();
    this.currentEncounter = plan;
    this.primaryResolved = false;
    this.visitorArrived = false;
    this.stalkerTimer = 0;
    this.stepSoundTimer = 0;
    this.ui.onVisitorChange(null);

    this.scene.updateCorridorPlaque(plan.floor);
    const theme = this.scene.applyFloorTheme(plan.floor);
    this.ui.onFloorChange(plan.floor, FLOOR_THEMES[theme].name);

    if (plan.kind === 'human') {
      this.stats.totalHumansEncountered++;
      this.primaryRig = createEntityRig('human');
      this.primaryRig.group.position.set(0, 0, -11.5);
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'visitor') {
      if (plan.visitorProfile?.isHuman) {
        this.stats.totalHumansEncountered++;
      }
      this.primaryRig = createEntityRig(plan.visitorProfile?.isHuman ? 'human' : 'mimic');
      this.primaryRig.group.position.set(0, 0, -8.5);
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'mimic' || plan.kind === 'decoy' || plan.kind === 'jammer') {
      this.primaryRig = createEntityRig('mimic');
      this.primaryRig.group.position.set(0, 0, -12.5);
      this.mimicTransformZ = plan.kind === 'decoy' ? -3.6 : -5.0 - Math.random() * 2.5;
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'side_ambush') {
      this.primaryRig = createEntityRig('mimic');
      this.primaryRig.group.position.set(-1.25, 0, -5.4);
      this.mimicTransformZ = -4.2;
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'blackout') {
      const threat = plan.blackoutThreat || 'crawler';
      if (threat === 'human') this.stats.totalHumansEncountered++;
      this.primaryRig = createEntityRig(threat);
      this.primaryRig.group.position.set((Math.random() - 0.5) * 0.4, 0, -12.8);
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'stalker') {
      this.primaryRig = createEntityRig('stalker');
      this.primaryRig.group.position.set((Math.random() - 0.5) * 0.5, 0, -13.2);
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'crawler') {
      this.primaryRig = createEntityRig('crawler');
      this.primaryRig.group.position.set((Math.random() - 0.5) * 0.7, 0, -13.8);
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'chase') {
      this.stats.totalHumansEncountered++;
      this.primaryRig = createEntityRig('human');
      this.primaryRig.group.position.set(-0.22, 0, -10.8);
      this.scene.scene.add(this.primaryRig.group);

      this.chaserRig = createEntityRig('mimic');
      transformMimic(this.chaserRig);
      this.chaserRig.group.position.set(0.22, 0, -15.2);
      this.scene.scene.add(this.chaserRig.group);
    }

    this.ui.onStatsChange({ ...this.stats });
    if (plan.dialogue) {
      this.ui.onSubtitle(plan.dialogue, plan.kind === 'chase');
    } else if (plan.kind === 'empty') {
      this.ui.onSubtitle('...Kimse yok mu?', false);
    } else {
      this.ui.onSubtitle(null);
    }
  }

  private loop = (now: number): void => {
    this.animFrameId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.totalTime += dt;

    const cfg = DIFFICULTY_CONFIGS[this.difficulty];

    // Battery management
    if (this.phase !== 'menu' && this.phase !== 'ending' && this.phase !== 'jumpscare') {
      if (this.flashlightOn) {
        this.battery = Math.max(0, this.battery - cfg.flashlightDrainRate * dt);
        if (this.battery <= 0) {
          this.flashlightOn = false;
          this.scene.setFlashlight(false);
          this.sound.playFlashlightClick();
        }
        this.ui.onBatteryChange(this.battery, this.flashlightOn);
      } else if (this.battery < 100) {
        this.battery = Math.min(100, this.battery + 6.5 * dt);
        this.ui.onBatteryChange(this.battery, false);
      }
    }

    this.updatePhase(dt);

    const isMoving = this.phase === 'descending';
    const flicker = this.currentEncounter ? this.currentEncounter.flickerRate : 0.03;
    const corrLight = this.currentEncounter?.kind === 'blackout' ? 0.02 : cfg.baseCorridorLight;
    this.scene.update(dt, isMoving, flicker, corrLight, this.phase === 'menu');
    this.scene.render();
  };

  private updatePhase(dt: number): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    this.phaseTimer += dt;

    if (this.phase === 'menu') {
      this.scene.setDoorOpenAmount(0);
      return;
    }

    if (this.phase === 'descending') {
      this.exactFloor -= cfg.descentSpeedFloorsPerSec * dt;
      const intFloor = Math.max(1, Math.ceil(this.exactFloor));

      if (intFloor !== this.stats.currentFloor) {
        this.stats.currentFloor = intFloor;
        this.scene.updateFloorDisplay(intFloor, false);
        this.ui.onFloorChange(intFloor);
      }

      // Trigger elevator breakdown at scheduled breakdown floors
      if (this.breakdownFloors.length > 0 && intFloor <= this.breakdownFloors[0]) {
        this.breakdownFloors.shift();
        this.phase = 'repair';
        this.phaseTimer = 0;
        this.repairSwitches = [false, false, false];
        this.repairTimer = this.repairMaxTime;
        this.sound.setAmbienceMoving(false);
        this.sound.playSpark();
        this.sound.playPowerDown();
        this.scene.addShake(0.11);
        this.scene.setBreakdownState(true);
        this.ui.onRepairStateChange(true, 3, 100);
        this.ui.onSubtitle('ARIZA! Sol duvardaki sigortalar attı! Hemen onar!', true);
        return;
      }

      // Trigger ceiling breach event
      if (this.ceilingBreachFloors.length > 0 && intFloor <= this.ceilingBreachFloors[0]) {
        this.ceilingBreachFloors.shift();
        this.phase = 'ceiling_breach';
        this.phaseTimer = 0;
        this.struggleProgress = 42;
        this.sound.setAmbienceMoving(false);
        this.sound.playSpark();
        this.sound.playMonsterSting();
        this.scene.addShake(0.14);
        this.ui.onDoorStateChange(true, false);
        this.ui.onStruggleChange(true, 'TAVANI DELİYOR! HIZLA SPACE BAS!', 42);
        this.ui.onSubtitle('TAVANDAN BİR ŞEY İNİYOR! KİLİTLEMEK İÇİN SPACE\'E ABAN!', true);
        return;
      }

      // Check if we reached next scheduled stop
      const nextStop = this.stops[this.nextStopIndex];
      if (nextStop && this.exactFloor <= nextStop.floor) {
        this.exactFloor = nextStop.floor;
        this.stats.currentFloor = nextStop.floor;
        this.scene.updateFloorDisplay(nextStop.floor, false);
        this.ui.onFloorChange(nextStop.floor);

        this.nextStopIndex++;
        this.phase = 'arriving';
        this.phaseTimer = 0;
        this.sound.setAmbienceMoving(false);
        this.sound.playDing();
        this.spawnEncounter(nextStop);
        return;
      }

      // Check if we reached Floor 1!
      if (this.exactFloor <= 1) {
        this.exactFloor = 1;
        this.stats.currentFloor = 1;
        this.scene.updateFloorDisplay(1, false);
        this.ui.onFloorChange(1);
        this.finishRun();
      }
      return;
    }

    if (this.phase === 'arriving') {
      if (this.phaseTimer >= 0.65) {
        this.phase = 'door_open';
        this.phaseTimer = 0;
        this.sound.playDoorOpen();
        this.ui.onDoorStateChange(true, true);
      }
      return;
    }

    if (this.phase === 'door_open') {
      const openAmt = Math.min(1, this.scene.getDoorOpenAmount() + dt * 2.4);
      this.scene.setDoorOpenAmount(openAmt);
      this.updateEntities(dt, true);
      return;
    }

    if (this.phase === 'door_closing') {
      const openAmt = Math.max(0, this.scene.getDoorOpenAmount() - dt * 4.2);
      this.scene.setDoorOpenAmount(openAmt);
      this.updateEntities(dt, openAmt > 0.28);

      if (openAmt <= 0) {
        this.scene.setCloseButtonPressed(false);
        this.resolveDoorClosed();
      }
      return;
    }

    if (this.phase === 'door_grab') {
      this.struggleProgress -= 4.5 * dt;
      this.scene.setDoorOpenAmount(0.36 - (this.struggleProgress / 100) * 0.28);
      this.ui.onStruggleChange(true, 'KAPIYI TUTUYOR! KIRMAK İÇİN SPACE BAS!', Math.max(0, this.struggleProgress));
      this.ui.onDangerLevel(0.85);
      if (this.primaryRig) {
        this.primaryRig.group.position.z = -1.25;
        animateEntityRig(this.primaryRig, this.totalTime, 5.0, dt);
      }

      if (this.struggleProgress >= 100) {
        this.ui.onStruggleChange(false, '', 0);
        this.scene.setDoorOpenAmount(0);
        this.scene.setCloseButtonPressed(false);
        this.resolveDoorClosed();
      } else if (this.struggleProgress <= 0) {
        this.ui.onStruggleChange(false, '', 0);
        if (this.primaryRig) this.triggerJumpscare(this.primaryRig);
      }
      return;
    }

    if (this.phase === 'ceiling_breach') {
      this.struggleProgress -= 4.5 * dt;
      const breachAmt = Math.max(0.1, 1 - this.struggleProgress / 100);
      this.scene.setCeilingBreachAmount(breachAmt);
      this.ui.onStruggleChange(true, 'TAVANI DELİYOR! KİLİTLEMEK İÇİN SPACE BAS!', Math.max(0, this.struggleProgress));
      this.ui.onDangerLevel(breachAmt);

      if (this.struggleProgress >= 100) {
        this.ui.onStruggleChange(false, '', 0);
        this.scene.setCeilingBreachAmount(0);
        this.sound.playDoorSlam();
        this.sound.setAmbienceMoving(true);
        this.ui.onDoorStateChange(false, false);
        this.ui.onDangerLevel(0);
        this.ui.onSubtitle('Tavan kapağı kilitlendi! İniş devam ediyor.', false);
        this.phase = 'descending';
        this.phaseTimer = 0;
      } else if (this.struggleProgress <= 0) {
        this.ui.onStruggleChange(false, '', 0);
        this.scene.setCeilingBreachAmount(0);
        const rig = createEntityRig('mimic');
        transformMimic(rig);
        this.scene.scene.add(rig.group);
        this.primaryRig = rig;
        this.triggerJumpscare(rig);
      }
      return;
    }

    if (this.phase === 'repair') {
      this.repairTimer -= dt;
      const left = this.repairSwitches.filter((s) => !s).length;
      const pct = Math.max(0, (this.repairTimer / this.repairMaxTime) * 100);
      this.ui.onRepairStateChange(true, left, pct);
      this.ui.onDangerLevel(Math.min(1, 1 - pct / 100));

      if (this.repairTimer <= 0) {
        this.ui.onRepairStateChange(false, 0, 0);
        this.scene.setBreakdownState(false);
        const rig = createEntityRig('stalker');
        this.scene.scene.add(rig.group);
        this.primaryRig = rig;
        this.triggerJumpscare(rig);
      }
      return;
    }

    if (this.phase === 'jumpscare') {
      if (this.primaryRig) {
        this.primaryRig.group.position.set(
          (Math.random() - 0.5) * 0.12,
          0.08 + (Math.random() - 0.5) * 0.08,
          -0.25
        );
      }
      if (this.phaseTimer >= 1.4) {
        this.phase = 'ending';
        this.sound.stopAmbience();
        this.ui.onDangerLevel(0);
        this.ui.onSubtitle(null);
        this.ui.onEnding('dead', { ...this.stats });
      }
    }
  }

  private updateEntities(dt: number, doorPassable: boolean): void {
    const cfg = DIFFICULTY_CONFIGS[this.difficulty];
    const enc = this.currentEncounter;
    if (!enc) return;

    if (enc.kind === 'empty') {
      if (this.phaseTimer >= 3.4 && this.phase === 'door_open') {
        this.triggerCloseDoor();
      }
      return;
    }

    // Update primary rig
    if (this.primaryRig && !this.primaryResolved) {
      const rig = this.primaryRig;
      let speed = 0;

      const effectiveKind =
        enc.kind === 'blackout'
          ? enc.blackoutThreat || 'crawler'
          : enc.kind === 'decoy' || enc.kind === 'jammer' || enc.kind === 'side_ambush'
          ? 'mimic'
          : enc.kind;

      if (effectiveKind === 'visitor') {
        if (!this.visitorArrived) {
          speed = cfg.humanSpeed * 1.15;
          rig.group.position.z += speed * dt;
          animateEntityRig(rig, this.totalTime, speed, dt);
          this.tickFootstep(dt, 0.38, false);
          if (rig.group.position.z >= -2.35) {
            this.visitorArrived = true;
            this.ui.onVisitorChange(enc.visitorProfile || null);
          }
        } else {
          animateEntityRig(rig, this.totalTime, 0);
          if (enc.visitorProfile && !enc.visitorProfile.isHuman) {
            setMimicFlashlightGlint(rig, this.flashlightOn);
          }
        }
      } else if (effectiveKind === 'human') {
        speed = cfg.humanSpeed;
        rig.group.position.z += speed * dt;
        animateEntityRig(rig, this.totalTime, speed, dt);
        this.tickFootstep(dt, 0.42, false);

        if (rig.group.position.z >= -1.25 && doorPassable) {
          this.rescuePrimaryHuman();
        }
      } else if (effectiveKind === 'chase') {
        speed = cfg.humanSpeed * 1.42;
        rig.group.position.z += speed * dt;
        animateEntityRig(rig, this.totalTime, speed, dt);
        this.tickFootstep(dt, 0.28, false);

        if (rig.group.position.z >= -1.25 && doorPassable) {
          this.rescuePrimaryHuman();
        }
      } else if (effectiveKind === 'mimic') {
        setMimicFlashlightGlint(rig, this.flashlightOn);
        if (!rig.transformed && rig.group.position.z >= this.mimicTransformZ) {
          transformMimic(rig);
          this.sound.playMonsterSting();
          this.scene.addShake(0.08);
          this.ui.onSubtitle('O İNSAN DEĞİL! KAPIYI KAPAT!', true);
        }
        speed = rig.transformed ? cfg.mimicSprintSpeed : cfg.mimicWalkSpeed;
        rig.group.position.z += speed * dt;
        // Side-door ambush steps smoothly toward center x=0
        if (Math.abs(rig.group.position.x) > 0.02) {
          rig.group.position.x *= Math.pow(0.08, dt);
        }
        animateEntityRig(rig, this.totalTime, speed, dt);
        this.tickFootstep(dt, rig.transformed ? 0.22 : 0.45, rig.transformed);

        if (rig.group.position.z >= -1.25 && !doorPassable && enc.kind === 'jammer' && this.phase === 'door_closing') {
          // Monster grabs the closing doors!
          this.phase = 'door_grab';
          this.struggleProgress = 42;
          this.sound.playMonsterSting();
          this.scene.addShake(0.12);
          this.ui.onDoorStateChange(true, true);
          this.ui.onStruggleChange(true, 'KAPIYI TUTUYOR! KIRMAK İÇİN SPACE BAS!', 42);
          this.ui.onSubtitle('KAPIYI TUTTU! KURTULMAK İÇİN SPACE\'E ABAN!', true);
          return;
        }

        if (rig.group.position.z >= -1.12) {
          if (doorPassable) {
            this.triggerJumpscare(rig);
            return;
          } else {
            rig.group.position.z = -1.12;
          }
        }
      } else if (effectiveKind === 'crawler') {
        speed = cfg.crawlerSpeed;
        rig.group.position.z += speed * dt;
        animateEntityRig(rig, this.totalTime, speed, dt);
        this.tickFootstep(dt, 0.2, true);

        if (rig.group.position.z >= -1.12) {
          if (doorPassable) {
            this.triggerJumpscare(rig);
            return;
          } else {
            rig.group.position.z = -1.12;
          }
        }
      } else if (effectiveKind === 'stalker') {
        this.stalkerTimer += dt;
        animateEntityRig(rig, this.totalTime, 0);
        if (this.stalkerTimer >= cfg.stalkerStepInterval) {
          this.stalkerTimer = 0;
          rig.group.position.z += 2.55;
          this.sound.playFootstep(true);
          this.scene.addShake(0.03);
          if (rig.group.position.z >= -4.0) {
            this.sound.playMonsterSting();
          }
        }
        if (rig.group.position.z >= -1.15) {
          if (doorPassable) {
            this.triggerJumpscare(rig);
            return;
          } else {
            rig.group.position.z = -1.15;
          }
        }
      }
    }

    // Update chaser in 'chase' encounter
    if (this.chaserRig) {
      const speed = cfg.mimicSprintSpeed * 0.92;
      this.chaserRig.group.position.z += speed * dt;
      animateEntityRig(this.chaserRig, this.totalTime, speed, dt);

      if (this.chaserRig.group.position.z >= -1.12) {
        if (doorPassable) {
          this.triggerJumpscare(this.chaserRig);
          return;
        } else {
          this.chaserRig.group.position.z = -1.12;
        }
      }
    }

    // Danger vignette & heartbeat based on closest monster
    const dangerDist = this.getClosestMonsterDistance();
    if (dangerDist < 9) {
      const level = Math.max(0, Math.min(1, (9 - dangerDist) / 7.5));
      this.ui.onDangerLevel(level);
      this.scene.setDangerEmergency(level, this.totalTime);
      this.heartbeatTimer += dt * (1 + level * 1.4);
      if (this.heartbeatTimer >= 0.95) {
        this.heartbeatTimer = 0;
        this.sound.playHeartbeat(0.35 + level * 0.65);
      }
    } else {
      this.ui.onDangerLevel(0);
      this.scene.setDangerEmergency(0, this.totalTime);
    }
  }

  private getClosestMonsterDistance(): number {
    let minD = 99;
    if (
      this.primaryRig &&
      (this.primaryRig.kind === 'mimic' ||
        this.primaryRig.kind === 'stalker' ||
        this.primaryRig.kind === 'crawler')
    ) {
      minD = Math.min(minD, Math.abs(-1.0 - this.primaryRig.group.position.z));
    }
    if (this.chaserRig) {
      minD = Math.min(minD, Math.abs(-1.0 - this.chaserRig.group.position.z));
    }
    return minD;
  }

  private tickFootstep(dt: number, interval: number, heavy: boolean): void {
    this.stepSoundTimer += dt;
    if (this.stepSoundTimer >= interval) {
      this.stepSoundTimer = 0;
      this.sound.playFootstep(heavy);
    }
  }

  private rescuePrimaryHuman(): void {
    if (!this.primaryRig || this.primaryResolved) return;
    this.primaryResolved = true;

    const rig = this.primaryRig;
    this.scene.scene.remove(rig.group);
    this.scene.addPassengerToCab(rig.group, this.stats.savedCount);
    this.primaryRig = null;

    this.stats.savedCount++;
    this.sound.playSavedChime();
    this.ui.onStatsChange({ ...this.stats });

    if (this.currentEncounter?.kind === 'chase') {
      this.ui.onSubtitle('İÇERİ GİRDİ! ŞİMDİ KAPIYI KAPAT!', true);
    } else {
      this.ui.onSubtitle('Komşu güvenle asansöre bindi.', false);
      setTimeout(() => {
        if (this.phase === 'door_open' && this.currentEncounter?.kind === 'human') {
          this.triggerCloseDoor();
        }
      }, 450);
    }
  }

  private resolveDoorClosed(): void {
    const enc = this.currentEncounter;
    if (enc) {
      const isHumanStop =
        enc.kind === 'human' ||
        (enc.kind === 'blackout' && enc.blackoutThreat === 'human') ||
        (enc.kind === 'visitor' && Boolean(enc.visitorProfile?.isHuman));
      if (isHumanStop && !this.primaryResolved) {
        // Locked out a human!
        this.stats.lockedOutCount++;
        this.sound.playDoorBang();
        this.scene.addShake(0.06);
        this.ui.onSubtitle('Masum bir komşuyu dışarıda kilitledin!', true);
      } else if (enc.kind === 'chase' && !this.primaryResolved) {
        this.stats.lockedOutCount++;
        this.stats.monstersBlocked++;
        this.sound.playDoorBang();
        this.scene.addShake(0.08);
        this.ui.onSubtitle('Yaratığı engelledin ama komşu dışarıda kaldı...', true);
      } else if (
        enc.kind === 'mimic' ||
        enc.kind === 'decoy' ||
        enc.kind === 'jammer' ||
        enc.kind === 'side_ambush' ||
        enc.kind === 'stalker' ||
        enc.kind === 'crawler' ||
        enc.kind === 'chase' ||
        (enc.kind === 'visitor' && !enc.visitorProfile?.isHuman) ||
        (enc.kind === 'blackout' && enc.blackoutThreat !== 'human')
      ) {
        this.stats.monstersBlocked++;
        this.sound.playDoorBang();
        this.scene.addShake(0.09);
        this.ui.onSubtitle('Kapı tam zamanında kapandı!', false);
      } else {
        this.ui.onSubtitle(null);
      }
    }

    this.clearActiveEntities();
    this.currentEncounter = null;
    this.ui.onStatsChange({ ...this.stats });
    this.ui.onDangerLevel(0);
    this.phase = 'descending';
    this.phaseTimer = 0;
    this.sound.setAmbienceMoving(true);
  }

  private triggerJumpscare(rig: EntityRig): void {
    if (this.phase === 'jumpscare' || this.phase === 'ending') return;
    this.phase = 'jumpscare';
    this.phaseTimer = 0;

    if (rig.kind === 'mimic') {
      transformMimic(rig);
    }
    rig.group.position.set(0, 0.08, -0.25);
    rig.group.rotation.y = 0;

    this.sound.playJumpscare();
    this.scene.addShake(0.22);
    this.scene.updateFloorDisplay(this.stats.currentFloor, true);
    this.ui.onDoorStateChange(false, true);
    this.ui.onDangerLevel(1);
    this.ui.onSubtitle(null);
  }

  private finishRun(): void {
    this.phase = 'ending';
    this.sound.stopAmbience();
    this.sound.playDing();
    this.ui.onDoorStateChange(false, false);
    this.ui.onDangerLevel(0);
    this.ui.onSubtitle(null);

    const ratio =
      this.stats.totalHumansEncountered > 0
        ? this.stats.savedCount / this.stats.totalHumansEncountered
        : 1;

    const ending: EndingKind = ratio >= 0.7 && this.stats.lockedOutCount <= 1 ? 'good' : 'guilt';
    this.ui.onEnding(ending, { ...this.stats });
  }

  public dispose(): void {
    cancelAnimationFrame(this.animFrameId);
    this.sound.stopAmbience();
  }
}
