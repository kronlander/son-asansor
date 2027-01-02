import * as THREE from 'three';
import { ElevatorScene } from './ElevatorScene';
import { SoundEngine } from './SoundEngine';
import { animateEntityRig, createEntityRig, EntityRig, revertMimicStagger, setMimicFlashlightGlint, transformMimic } from './EntityBuilder';
import { getLang, Lang } from './i18n';
import { pickRandomVisitor, VISITOR_PROFILES } from './VisitorData';
import {
  DIFFICULTY_CONFIGS,
  Difficulty,
  DoorSide,
  DualVisitorState,
  EncounterKind,
  EncounterPlan,
  EndingKind,
  FLOOR_THEMES,
  GamePhase,
  GameStats,
  RadioIntel,
  VisitorProfile,
} from './types';

const HUMAN_LINES = [
  'Bekle! Lütfen kapıyı kapatma!',
  'Beni de al, aşağıda bir şeyler var!',
  'Tanrı aşkına tut kapıyı, geliyorum!',
  'Yardım et, ışıklar gitti!',
  'Ne olur bekle, yalnız bırakma beni!',
  'Merdivenler kilitli, tek çıkış bu asansör!',
  'Üst katta çığlıklar duydum, acele et!',
  'Karanlıkta bir şey beni takip ediyor!',
];

const MIMIC_LINES = [
  'Be-bekle... ka-kapıyı... tut...',
  'Ben... komşunum... aç...',
  'Aşağı... inelim... beraber...',
  'Bana... bak... lütfen...',
  'İçerisi... çok... sıcak mı?',
  'Seninle... gelmek... istiyorum...',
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
  onDualVisitorChange: (state: DualVisitorState | null) => void;
  onRadioChange: (intel: RadioIntel | null) => void;
  onSideDoorsChange: (leftClosed: boolean, rightClosed: boolean) => void;
  onMuteChange: (muted: boolean) => void;
  onRepairStateChange: (active: boolean, switchesLeft: number, timeLeftPct: number) => void;
  onRepairPromptChange: (showPrompt: boolean) => void;
  onStruggleChange: (active: boolean, label: string, progressPct: number) => void;
  onHitFeedback: () => void;
  onCinematicChange: (active: boolean, stage: 'broadcast' | 'boarding' | null) => void;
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
    monstersKilled: 0,
    innocentsShot: 0,
    ammo: 3,
    totalHumansEncountered: 0,
    difficulty: 'normal',
  };

  private exactFloor = 50;
  private stops: EncounterPlan[] = [];
  private nextStopIndex = 0;
  private currentEncounter: EncounterPlan | null = null;

  private primaryRig: EntityRig | null = null;
  private chaserRig: EntityRig | null = null;
  private crowdRigs: Array<{ rig: EntityRig; isMimic: boolean; resolved: boolean; transformZ: number }> = [];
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
  private strugglePresses = 0;
  private repairBoxOpened = false;
  private staggerTimer = 0;
  private knockbackVel = 0;
  private dyingRig: EntityRig | null = null;
  private dyingTimer = 0;
  private dualTimer = 0;
  private dualBetrayed = false;
  private isGiantBreach = false;
  private leftDoorClosed = false;
  private rightDoorClosed = false;
  private headYaw = 0;
  private muted = false;
  private lang: Lang = getLang();
  private storyRadioSent = new Set<number>();
  private keys = new Set<string>();

  private animFrameId = 0;
  private lastTime = performance.now();
  private totalTime = 0;

  constructor(container: HTMLElement, ui: GameUICallbacks) {
    this.scene = new ElevatorScene(container);
    this.sound = new SoundEngine();
    this.ui = ui;

    this.scene.setOnCloseButtonClick(() => this.triggerCloseDoor());
    this.scene.setOnRepairBoxClick(() => this.openRepairBox());
    this.bindInputs();
    this.loop(performance.now());
  }

  private bindInputs(): void {
    const unlockMenuAudio = () => {
      this.sound.init();
      this.sound.startAmbience();
      this.sound.setAmbienceMoving(false);
    };
    window.addEventListener('pointerdown', unlockMenuAudio, { once: true });

    window.addEventListener('mousemove', (e) => {
      if (this.phase === 'cinematic') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.scene.setMouseLook(nx, ny);
    });

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (this.phase === 'menu' || this.phase === 'ending' || this.phase === 'jumpscare') return;

      if (e.code === 'Space' || e.key === ' ' || e.code === 'KeyE') {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur?.();
        if (this.phase === 'cinematic') {
          this.skipCinematic();
          return;
        }
        if (this.phase === 'repair' && !this.repairBoxOpened && e.code === 'KeyE') {
          this.openRepairBox();
        } else {
          this.triggerCloseDoor();
        }
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur?.();
        this.toggleFlashlight();
      } else if (e.code === 'KeyR' && this.phase === 'repair') {
        e.preventDefault();
        this.openRepairBox();
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        this.shootWeapon();
      } else if (e.code === 'Digit1') {
        e.preventDefault();
        this.toggleSideDoor('left');
      } else if (e.code === 'Digit2') {
        e.preventDefault();
        this.toggleSideDoor('right');
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        this.toggleMute();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  public setLanguage(lang: Lang): void {
    this.lang = lang;
  }

  public setVolume(v: number): void {
    this.sound.setVolume(v);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.sound.setMuted(this.muted);
    this.ui.onMuteChange(this.muted);
    return this.muted;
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

    const startF = cfg.startFloor;
    this.exactFloor = startF;
    this.flashlightOn = false;
    this.scene.setFlashlight(false);
    this.battery = 100;

    this.stats = {
      currentFloor: startF,
      savedCount: 0,
      lockedOutCount: 0,
      monstersBlocked: 0,
      monstersKilled: 0,
      innocentsShot: 0,
      ammo: 3,
      totalHumansEncountered: 0,
      difficulty,
    };

    this.scene.resetPlayerPosition();
    this.scene.setGunVisible(false);
    this.leftDoorClosed = false;
    this.rightDoorClosed = false;
    this.headYaw = 0;
    this.storyRadioSent.clear();
    this.scene.setSideDoorOpen('left', 1);
    this.scene.setSideDoorOpen('right', 1);
    this.scene.setHeadYaw(0);
    this.staggerTimer = 0;
    this.knockbackVel = 0;
    this.dyingRig = null;
    this.dyingTimer = 0;
    this.stops = this.generateStops(cfg.totalStops, startF);
    this.nextStopIndex = 0;
    this.currentEncounter = null;
    this.breakdownFloors =
      startF >= 100
        ? [82, 61, 41, 22, 9]
        : [
            33 + Math.floor(Math.random() * 5),
            18 + Math.floor(Math.random() * 5),
            7 + Math.floor(Math.random() * 3),
          ];
    this.ceilingBreachFloors =
      startF >= 100
        ? [65 + Math.floor(Math.random() * 14), 24 + Math.floor(Math.random() * 10)]
        : Math.random() < 0.75
        ? [16 + Math.floor(Math.random() * 18)]
        : [];
    this.isGiantBreach = false;
    this.scene.setBreakdownState(false);
    this.scene.setCeilingBreachAmount(0);
    this.scene.setDoorGrabHandVisible(false);
    this.scene.setApartmentIntroVisible(false);
    this.scene.applyFloorTheme(startF);
    this.repairBoxOpened = false;
    this.phase = 'cinematic';
    this.phaseTimer = 0;
    this.sound.setAmbienceMoving(false);
    this.sound.playEASAlert();

    this.scene.updateFloorDisplay(startF, false);
    this.ui.onFloorChange(startF, FLOOR_THEMES.apartment.name);
    this.ui.onStatsChange({ ...this.stats });
    this.ui.onBatteryChange(100, false);
    this.ui.onVisitorChange(null);
    this.ui.onDualVisitorChange(null);
    this.ui.onSideDoorsChange(false, false);
    const isEn = this.lang === 'en';
    this.ui.onRadioChange({
      sender: isEn ? 'CHIEF KEMAL (RADIO)' : 'ŞEF KEMAL (TELSİZ)',
      message: isEn
        ? 'FACILITY-09 on lockdown! Cross-check visitor badge IDs with my radio manifest.'
        : 'TESİS-09 alarmda! Ziyaretçi yaka numaralarını telsiz listemle karşılaştır.',
      warning: true,
    });
    this.ui.onRepairStateChange(false, 0, 100);
    this.ui.onRepairPromptChange(false);
    this.ui.onStruggleChange(false, '', 0);
    this.ui.onCinematicChange(true, 'broadcast');
    this.ui.onSubtitle(null);
    this.ui.onDoorStateChange(false, false);
    this.ui.onDangerLevel(0);
  }

  public skipCinematic(): void {
    if (this.phase !== 'cinematic') return;
    const startF = DIFFICULTY_CONFIGS[this.difficulty].startFloor;
    this.ui.onCinematicChange(false, null);
    this.scene.setApartmentIntroVisible(false);
    this.scene.resetPlayerPosition();
    this.scene.setDoorOpenAmount(0);
    this.sound.playDoorSlam();
    this.sound.setAmbienceMoving(true);
    this.phase = 'descending';
    this.phaseTimer = 0;
    this.ui.onSubtitle(`${startF}. kattan iniş başladı. İnsanları al, yaratıklara kapıyı kapat!`, false);
  }

  public returnToMenu(): void {
    this.clearActiveEntities();
    this.scene.clearPassengers();
    this.sound.stopAmbience();
    this.scene.setDoorOpenAmount(0);
    this.scene.setFlashlight(false);
    this.scene.setBreakdownState(false);
    this.scene.setCeilingBreachAmount(0);
    this.scene.setDoorGrabHandVisible(false);
    this.scene.setApartmentIntroVisible(false);
    this.scene.setGunVisible(false);
    this.scene.resetPlayerPosition();
    this.flashlightOn = false;
    this.phase = 'menu';
    this.ui.onVisitorChange(null);
    this.ui.onDualVisitorChange(null);
    this.ui.onSideDoorsChange(false, false);
    const isEn = this.lang === 'en';
    this.ui.onRadioChange({
      sender: isEn ? 'CHIEF KEMAL (RADIO)' : 'ŞEF KEMAL (TELSİZ)',
      message: isEn
        ? 'FACILITY-09 on lockdown! Cross-check visitor badge IDs with my radio manifest.'
        : 'TESİS-09 alarmda! Ziyaretçi yaka numaralarını telsiz listemle karşılaştır.',
      warning: true,
    });
    this.ui.onRepairStateChange(false, 0, 100);
    this.ui.onRepairPromptChange(false);
    this.ui.onStruggleChange(false, '', 0);
    this.ui.onCinematicChange(false, null);
    this.ui.onDangerLevel(0);
    this.ui.onSubtitle(null);
  }

  public openRepairBox(): void {
    if (this.phase !== 'repair' || this.repairBoxOpened) return;
    this.repairBoxOpened = true;
    this.scene.focusRepairBox();
    this.ui.onRepairPromptChange(false);
    const left = this.repairSwitches.filter((s) => !s).length;
    this.ui.onRepairStateChange(true, left, Math.max(0, (this.repairTimer / this.repairMaxTime) * 100));
  }

  public shootWeapon(): void {
    if (this.phase !== 'door_open' && this.phase !== 'door_grab' && this.phase !== 'ceiling_breach') {
      return;
    }
    if (this.stats.ammo <= 0) {
      this.sound.playDryFire();
      this.ui.onSubtitle('Mermi bitti! Kapıyı kapatmak zorundasın!', true);
      return;
    }

    this.stats.ammo--;
    this.sound.playGunshot();
    this.scene.triggerGunRecoil();
    this.ui.onHitFeedback();
    this.ui.onStatsChange({ ...this.stats });

    if (this.phase === 'ceiling_breach') {
      this.strugglePresses = 3;
      this.ui.onStruggleChange(false, '', 0);
      this.scene.setCeilingBreachAmount(0);
      this.scene.setGunVisible(false);
      this.sound.setAmbienceMoving(true);
      this.ui.onDoorStateChange(false, false);
      this.ui.onDangerLevel(0);
      this.stats.monstersKilled++;
      this.ui.onStatsChange({ ...this.stats });
      this.ui.onSubtitle('Tavandaki yaratığı geri püskürttün!', false);
      this.phase = 'descending';
      this.phaseTimer = 0;
      return;
    }

    if (this.phase === 'door_grab') {
      this.strugglePresses = 3;
      this.ui.onStruggleChange(false, '', 0);
      this.scene.setDoorOpenAmount(0);
      this.scene.setCloseButtonPressed(false);
      this.scene.setGunVisible(false);
      this.stats.monstersKilled++;
      this.clearActiveEntities();
      this.currentEncounter = null;
      this.ui.onStatsChange({ ...this.stats });
      this.ui.onDangerLevel(0);
      this.ui.onSubtitle('Kapıyı tutan yaratığı geri savurdun!', false);
      this.phase = 'descending';
      this.phaseTimer = 0;
      this.sound.setAmbienceMoving(true);
      return;
    }

    if (this.phase === 'door_open' && this.currentEncounter) {
      const enc = this.currentEncounter;
      // Check crowd trailing mimic if in crowd_mixed
      const crowdMimic = this.crowdRigs.find((c) => c.isMimic && !c.resolved);
      if (crowdMimic) {
        const hitPos = crowdMimic.rig.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        this.scene.spawnImpactBurst(hitPos, true);
        this.sound.playMonsterRoar();
        revertMimicStagger(crowdMimic.rig);
        crowdMimic.rig.group.position.z -= 4.0;
        this.staggerTimer = 2.6;
        this.stats.monstersKilled++;
        this.ui.onStatsChange({ ...this.stats });
        this.ui.onSubtitle('GERİ SAVRULDU! HEMEN KAPIYI KAPAT [SPACE]!', true);
        return;
      }

      // Check chaser first in chase encounter
      if (enc.kind === 'chase' && this.chaserRig) {
        const hitPos = this.chaserRig.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        this.scene.spawnImpactBurst(hitPos, true);
        this.sound.playMonsterRoar();
        revertMimicStagger(this.chaserRig);
        this.knockbackVel = -16;
        this.staggerTimer = 2.6;
        this.stats.monstersKilled++;
        this.ui.onStatsChange({ ...this.stats });
        this.ui.onSubtitle('GERİ SAVRULDU! HEMEN KAPIYI KAPAT [SPACE]!', true);
        return;
      }

      if (this.primaryRig && !this.primaryResolved) {
        const isHuman =
          enc.kind === 'human' ||
          (enc.kind === 'blackout' && enc.blackoutThreat === 'human') ||
          (enc.kind === 'visitor' && Boolean(enc.visitorProfile?.isHuman));

        const hitPos = this.primaryRig.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
        this.scene.spawnImpactBurst(hitPos, !isHuman);
        this.ui.onVisitorChange(null);

        if (isHuman) {
          this.sound.playHumanVoice(true);
          this.dyingRig = this.primaryRig;
          this.dyingTimer = 0;
          this.primaryRig = null;
          this.primaryResolved = true;
          this.stats.innocentsShot++;
          this.ui.onStatsChange({ ...this.stats });
          this.ui.onSubtitle('EYVAH! Masum bir insanı vurdun! Polis bunu öğrenecek...', true);
        } else {
          this.sound.playMonsterRoar();
          revertMimicStagger(this.primaryRig);
          this.knockbackVel = -16;
          this.staggerTimer = 2.6;
          this.stats.monstersKilled++;
          this.ui.onStatsChange({ ...this.stats });
          this.ui.onSubtitle('GERİ SAVRULDU! NORMAL FORMUNA DÖNDÜ — HEMEN KAPIYI KAPAT [SPACE]!', true);
        }
      }
    }
  }

  public toggleFlashlight(): void {
    if (this.phase === 'menu' || this.phase === 'ending' || this.phase === 'jumpscare') return;
    if (!this.flashlightOn && this.battery <= 2) return;
    this.flashlightOn = !this.flashlightOn;
    this.scene.setFlashlight(this.flashlightOn);
    this.sound.playFlashlightClick();
    this.ui.onBatteryChange(this.battery, this.flashlightOn);
  }

  public toggleSideDoor(side: 'left' | 'right'): void {
    if (
      this.phase === 'menu' ||
      this.phase === 'ending' ||
      this.phase === 'jumpscare' ||
      this.phase === 'cinematic'
    ) {
      return;
    }
    if (side === 'left') {
      this.leftDoorClosed = !this.leftDoorClosed;
    } else {
      this.rightDoorClosed = !this.rightDoorClosed;
    }
    this.sound.playGateClang();
    this.scene.addShake(0.04);
    this.ui.onSideDoorsChange(this.leftDoorClosed, this.rightDoorClosed);
  }

  public triggerCloseDoor(): void {
    if (this.phase === 'door_grab' || this.phase === 'ceiling_breach') {
      this.strugglePresses = Math.min(3, this.strugglePresses + 1);
      this.sound.playDoorBang();
      this.scene.addShake(0.05);
      return;
    }
    if (this.phase === 'arriving') {
      this.phase = 'door_closing';
      this.phaseTimer = 0;
      this.scene.setCloseButtonPressed(true);
      this.sound.playDoorSlam();
      this.ui.onDoorStateChange(false, true);
      return;
    }
    if (this.phase !== 'door_open') return;
    this.ui.onVisitorChange(null);
    this.ui.onDualVisitorChange(null);
    this.phase = 'door_closing';
    this.phaseTimer = 0;
    this.scene.setCloseButtonPressed(true);
    this.sound.playDoorSlam();
    this.ui.onDoorStateChange(false, true);
  }

  public chooseDualVisitor(side: 'left' | 'right'): void {
    if (this.phase !== 'door_open' || this.currentEncounter?.kind !== 'dual_visitor') return;
    const item = side === 'left' ? this.crowdRigs[0] : this.crowdRigs[1];
    const other = side === 'left' ? this.crowdRigs[1] : this.crowdRigs[0];
    this.ui.onDualVisitorChange(null);

    if (!item || item.resolved) return;

    if (item.isMimic) {
      this.triggerDualBetrayal(item, other);
    } else {
      item.resolved = true;
      this.scene.scene.remove(item.rig.group);
      this.scene.addPassengerToCab(item.rig.group, this.stats.savedCount);
      this.stats.savedCount++;
      this.sound.playSavedChime();
      this.ui.onStatsChange({ ...this.stats });
      if (other && other.isMimic) {
        transformMimic(other.rig);
        this.sound.playMonsterRoar();
        this.ui.onSubtitle('DOĞRU SEÇİM! ŞİMDİ TAKLİTÇİYE KAPIYI KAPAT [SPACE]!', true);
      }
    }
  }

  private triggerDualBetrayal(
    mimicItem: { rig: EntityRig; isMimic: boolean; resolved: boolean },
    victimItem?: { rig: EntityRig; isMimic: boolean; resolved: boolean }
  ): void {
    if (this.dualBetrayed) return;
    this.dualBetrayed = true;
    this.ui.onDualVisitorChange(null);
    transformMimic(mimicItem.rig);
    this.sound.playMonsterRoar();
    this.scene.addShake(0.14);

    if (victimItem && !victimItem.resolved) {
      victimItem.resolved = true;
      this.sound.playHumanVoice(true);
      this.scene.spawnImpactBurst(victimItem.rig.group.position.clone().add(new THREE.Vector3(0, 1.45, 0)), false);
      this.dyingRig = victimItem.rig;
      this.dyingTimer = 0;
    }
    this.ui.onSubtitle('GEÇ KALDIN! YANINDAKİNİ PARÇALADI — HEMEN KAPIYI KAPAT VEYA VUR!', true);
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
      this.headYaw = 0;
      this.scene.setHeadYaw(0);
      this.sound.playSavedChime();
      this.sound.setAmbienceMoving(true);
      this.ui.onRepairStateChange(false, 0, 100);
      this.ui.onDangerLevel(0);
      this.ui.onSubtitle('Sigortalar onarıldı! Asansör tekrar iniyor.', false);
      this.phase = 'descending';
      this.phaseTimer = 0;
    }
  }

  private generateStops(totalStops: number, startFloor = 50): EncounterPlan[] {
    // Pick unique floors between startFloor - 2 and 2
    const pool: number[] = [];
    for (let f = startFloor - 2; f >= 2; f--) pool.push(f);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const chosenFloors = pool.slice(0, totalStops).sort((a, b) => b - a);

    const kinds: EncounterKind[] = [];
    // 100% randomized encounter mix from the very first stop!
    for (let i = 0; i < totalStops; i++) {
      const r = Math.random();
      if (r < 0.16) kinds.push('human');
      else if (r < 0.28) kinds.push('crowd_humans');
      else if (r < 0.40) kinds.push('crowd_mixed');
      else if (r < 0.52) kinds.push('dual_visitor');
      else if (r < 0.62) kinds.push('visitor');
      else if (r < 0.73) kinds.push('mimic');
      else if (r < 0.81) kinds.push('decoy');
      else if (r < 0.88) kinds.push('jammer');
      else if (r < 0.93) kinds.push('side_ambush');
      else if (r < 0.97) kinds.push('stalker');
      else kinds.push('crawler');
    }

    return chosenFloors.map((floor, idx) => {
      const kind = kinds[idx];
      const doorSide: DoorSide =
        kind === 'side_ambush'
          ? Math.random() < 0.5
            ? 'left'
            : 'right'
          : (kind === 'mimic' || kind === 'crawler' || kind === 'human') && Math.random() < 0.25
          ? Math.random() < 0.5
            ? 'left'
            : 'right'
          : 'front';
      let dialogue: string | undefined;
      let blackoutThreat: 'human' | 'crawler' | 'stalker' | undefined;
      let visitorProfile: VisitorProfile | undefined;
      let dualProfiles: [VisitorProfile, VisitorProfile] | undefined;

      if (kind === 'human') dialogue = HUMAN_LINES[Math.floor(Math.random() * HUMAN_LINES.length)];
      else if (kind === 'crowd_humans') dialogue = 'Hepimiz buradayız! Kapıyı kapatma, geliyoruz!';
      else if (kind === 'crowd_mixed') dialogue = 'Çabuk binelim, arkamdaki kişiyi tanımıyorum...';
      else if (kind === 'dual_visitor') {
        const humans = VISITOR_PROFILES.filter((v) => v.isHuman);
        const mimics = VISITOR_PROFILES.filter((v) => !v.isHuman);
        const h = humans[Math.floor(Math.random() * humans.length)];
        const m = mimics[Math.floor(Math.random() * mimics.length)];
        dualProfiles = Math.random() > 0.5 ? [h, m] : [m, h];
        dialogue = 'İKİMİZDEN BİRİ YALAN SÖYLÜYOR! ÇABUK SEÇ!';
      }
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
        doorSide,
        flickerRate: kind === 'stalker' ? 0.16 : kind === 'empty' ? 0.12 : 0.05,
        blackoutThreat,
        visitorProfile,
        dualProfiles,
        dialogue,
      };
    });
  }

  private clearActiveEntities(): void {
    this.crowdRigs.forEach((c) => this.scene.scene.remove(c.rig.group));
    this.crowdRigs = [];
    if (this.dyingRig) {
      this.scene.scene.remove(this.dyingRig.group);
      this.dyingRig = null;
    }
    this.staggerTimer = 0;
    if (this.primaryRig) {
      this.scene.scene.remove(this.primaryRig.group);
      this.primaryRig = null;
    }
    if (this.chaserRig) {
      this.scene.scene.remove(this.chaserRig.group);
      this.chaserRig = null;
    }
  }

  private emitRadioIntelForPlan(plan: EncounterPlan): void {
    this.sound.playRadioStatic();
    this.scene.setSideBeacon('left', plan.doorSide === 'left');
    this.scene.setSideBeacon('right', plan.doorSide === 'right');
    const isEn = this.lang === 'en';
    const sender = isEn ? 'CHIEF KEMAL (RADIO)' : 'ŞEF KEMAL (TELSİZ)';

    if (plan.kind === 'visitor' && plan.visitorProfile) {
      const p = plan.visitorProfile;
      if (p.isHuman) {
        this.scene.setRadioLed(false);
        this.ui.onRadioChange({
          sender,
          message: isEn
            ? `Floor ${plan.floor}: staff ${p.name} (${p.badgeId}) awaiting evac. ID verified.`
            : `${plan.floor}. katta personel ${p.name} (${p.badgeId}) tahliye bekliyor. Kimlik doğrulandı.`,
          verifiedName: p.name,
          verifiedBadge: p.badgeId,
          warning: false,
        });
      } else {
        this.scene.setRadioLed(true);
        this.ui.onRadioChange({
          sender,
          message: isEn
            ? `WARNING! No valid record for ${p.badgeId} on Floor ${plan.floor}! Do NOT let them in!`
            : `UYARI! ${plan.floor}. katta ${p.badgeId} kodlu kayıt YOK veya KARANTİNA İHLALİ! Sakın içeri alma!`,
          verifiedBadge: isEn ? 'INVALID' : 'GEÇERSİZ',
          warning: true,
        });
      }
      return;
    }

    if (plan.kind === 'dual_visitor' && plan.dualProfiles) {
      const realHuman = plan.dualProfiles.find((p) => p.isHuman);
      if (realHuman) {
        this.scene.setRadioLed(true);
        this.ui.onRadioChange({
          sender,
          message: isEn
            ? `Floor ${plan.floor}: ONLY authorized staff is ${realHuman.name} (${realHuman.badgeId}). Shoot or block the other!`
            : `${plan.floor}. katta tek yetkili personel: ${realHuman.name} (${realHuman.badgeId}). Diğerini vur veya engelle!`,
          verifiedName: realHuman.name,
          verifiedBadge: realHuman.badgeId,
          warning: true,
        });
      }
      return;
    }

    if (plan.doorSide === 'left' || plan.doorSide === 'right') {
      const dirLabel = isEn
        ? plan.doorSide === 'left' ? 'LEFT' : 'RIGHT'
        : plan.doorSide === 'left' ? 'SOL' : 'SAĞ';
      const keyLabel = plan.doorSide === 'left' ? '1' : '2';
      this.sound.playSideAlertBeep();
      this.scene.setRadioLed(true);
      this.ui.onRadioChange({
        sender,
        message: isEn
          ? `ALERT! Motion detected at ${dirLabel} side gate! Check with [${keyLabel}]!`
          : `DİKKAT! ${dirLabel} yan kapı sensöründe hareket var! [${keyLabel}] ile yan kapıyı kontrol et!`,
        warning: true,
      });
      return;
    }

    if (plan.kind === 'human' || plan.kind === 'crowd_humans') {
      this.scene.setRadioLed(false);
      this.ui.onRadioChange({
        sender,
        message: isEn
          ? `Floor ${plan.floor}: civilians/staff detected. Keep the front door open.`
          : `${plan.floor}. katta sivil/personel tespit edildi. Ön kapıyı açık tut.`,
        warning: false,
      });
      return;
    }

    if (plan.kind === 'empty') {
      this.scene.setRadioLed(false);
      this.ui.onRadioChange({
        sender,
        message: isEn
          ? `Floor ${plan.floor} is quiet... Still keep an eye on the side gates.`
          : `${plan.floor}. kat sessiz... Yine de yan kapıları kontrol et.`,
        warning: false,
      });
      return;
    }

    this.scene.setRadioLed(true);
    this.ui.onRadioChange({
      sender,
      message: isEn
        ? `DANGER! Escaped SUBJECT signal on Floor ${plan.floor}! Ready Flashlight [F] & Shotgun [Q]!`
        : `TEHLİKE! ${plan.floor}. katta kaçak DENEK sinyali! Flaş [F] ve Tüfek [Q] hazır olsun!`,
      warning: true,
    });
  }

  private spawnEncounter(plan: EncounterPlan): void {
    this.clearActiveEntities();
    this.currentEncounter = plan;
    this.primaryResolved = false;
    this.staggerTimer = 0;
    this.knockbackVel = 0;
    this.dyingRig = null;
    this.dualTimer = 0;
    this.dualBetrayed = false;
    this.stalkerTimer = 0;
    this.stepSoundTimer = 0;
    this.ui.onVisitorChange(null);
    this.ui.onDualVisitorChange(null);

    this.scene.updateCorridorPlaque(plan.floor);
    const theme = this.scene.applyFloorTheme(plan.floor);
    this.ui.onFloorChange(plan.floor, FLOOR_THEMES[theme].name);

    if (plan.kind === 'human') {
      this.stats.totalHumansEncountered++;
      this.primaryRig = createEntityRig('human');
      this.primaryRig.group.position.set(0, 0, -11.5);
      this.scene.scene.add(this.primaryRig.group);
    } else if (plan.kind === 'crowd_humans') {
      const count = Math.random() > 0.45 ? 3 : 2;
      const xs = count === 3 ? [-0.36, 0.0, 0.36] : [-0.24, 0.24];
      for (let i = 0; i < count; i++) {
        this.stats.totalHumansEncountered++;
        const rig = createEntityRig('human');
        rig.group.position.set(xs[i], 0, -10.5 - i * 1.4);
        this.scene.scene.add(rig.group);
        this.crowdRigs.push({ rig, isMimic: false, resolved: false, transformZ: -99 });
      }
      this.sound.playCrowdMurmur();
    } else if (plan.kind === 'crowd_mixed') {
      this.stats.totalHumansEncountered++;
      const humanRig = createEntityRig('human');
      humanRig.group.position.set(-0.22, 0, -10.2);
      this.scene.scene.add(humanRig.group);
      this.crowdRigs.push({ rig: humanRig, isMimic: false, resolved: false, transformZ: -99 });

      const mimicRig = createEntityRig('mimic');
      mimicRig.group.position.set(0.24, 0, -13.6);
      this.scene.scene.add(mimicRig.group);
      this.crowdRigs.push({ rig: mimicRig, isMimic: true, resolved: false, transformZ: -5.4 });
      this.sound.playCrowdMurmur();
    } else if (plan.kind === 'dual_visitor' && plan.dualProfiles) {
      const [pLeft, pRight] = plan.dualProfiles;
      if (pLeft.isHuman || pRight.isHuman) this.stats.totalHumansEncountered++;

      const rigL = createEntityRig(pLeft.isHuman ? 'human' : 'mimic');
      rigL.group.position.set(-0.34, 0, -2.35);
      this.scene.scene.add(rigL.group);
      this.crowdRigs.push({ rig: rigL, isMimic: !pLeft.isHuman, resolved: false, transformZ: -99 });

      const rigR = createEntityRig(pRight.isHuman ? 'human' : 'mimic');
      rigR.group.position.set(0.34, 0, -2.35);
      this.scene.scene.add(rigR.group);
      this.crowdRigs.push({ rig: rigR, isMimic: !pRight.isHuman, resolved: false, transformZ: -99 });

      this.dualTimer = 10.0;
      this.dualBetrayed = false;
      this.sound.playCrowdMurmur();
      this.ui.onDualVisitorChange({ left: pLeft, right: pRight, timeLeftPct: 100 });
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

    if (this.primaryRig && (plan.doorSide === 'left' || plan.doorSide === 'right')) {
      const sign = plan.doorSide === 'left' ? -1 : 1;
      this.primaryRig.group.position.set(sign * 4.8, 0, -0.08);
      this.primaryRig.group.rotation.y = plan.doorSide === 'left' ? Math.PI / 2 : -Math.PI / 2;
    }

    this.emitRadioIntelForPlan(plan);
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

    // FNAF-style fixed seat with wide left/right head look (A/D or Arrow keys)
    if (this.phase !== 'menu' && this.phase !== 'cinematic' && this.phase !== 'ending' && this.phase !== 'jumpscare') {
      let yawInput = 0;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) yawInput += 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) yawInput -= 1;
      if (yawInput !== 0) {
        this.headYaw = Math.max(-1.28, Math.min(1.28, this.headYaw + yawInput * 2.4 * dt));
        this.scene.setHeadYaw(this.headYaw);
      }

      const targetL = this.leftDoorClosed ? 0 : 1;
      const targetR = this.rightDoorClosed ? 0 : 1;
      const curL = this.scene.getSideDoorOpen('left');
      const curR = this.scene.getSideDoorOpen('right');
      this.scene.setSideDoorOpen('left', curL + (targetL - curL) * Math.min(1, dt * 14));
      this.scene.setSideDoorOpen('right', curR + (targetR - curR) * Math.min(1, dt * 14));
    }

    // Animate dying human collapsing to the floor
    if (this.dyingRig) {
      this.dyingTimer += dt;
      const t = Math.min(1, this.dyingTimer / 0.45);
      this.dyingRig.group.rotation.x = -t * (Math.PI / 2);
      this.dyingRig.group.position.y = t * 0.12;
    }

    // Only show shotgun during active door/breach/grab threats (or after picking it up in apartment!)
    const showGun =
      this.phase === 'door_open' ||
      this.phase === 'door_grab' ||
      this.phase === 'ceiling_breach' ||
      (this.phase === 'cinematic' && this.phaseTimer >= 4.0);
    this.scene.setGunVisible(showGun);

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
      return;
    }

    if (this.phase === 'cinematic') {
      if (this.phaseTimer < 4.2) {
        this.ui.onCinematicChange(true, 'broadcast');
      } else if (this.phaseTimer < 5.6) {
        this.ui.onCinematicChange(true, 'boarding');
        this.scene.setCinematicBoarding((this.phaseTimer - 4.2) / 1.4);
      } else {
        this.skipCinematic();
      }
      return;
    }

    if (this.phase === 'descending') {
      this.exactFloor -= cfg.descentSpeedFloorsPerSec * dt;
      const intFloor = Math.max(1, Math.ceil(this.exactFloor));

      if (intFloor !== this.stats.currentFloor) {
        this.stats.currentFloor = intFloor;
        this.scene.updateFloorDisplay(intFloor, false);
        this.ui.onFloorChange(intFloor);

        const storyLines: Record<number, { msg: string; warn: boolean }> = {
          42: { msg: 'Asansör şaftı sarsılıyor! 2. reaktörde sızıntı var, aşağı inmeye devam et!', warn: false },
          35: { msg: 'BİYO-LAB katına girdin! Denek-14 ve taklitçiler serbest kaldı. Yaka numaralarını kontrol et!', warn: true },
          25: { msg: 'REAKTÖR KRİZİ! Soğutma çöktü, kabin ışıkları kesilebilir — kablo tamirine hazır ol!', warn: true },
          15: { msg: '1998\'den beri mühürlü ESKİ DENEY KATI... Tavan kapaklarına ve yan parmaklıklara dikkat et!', warn: true },
          6: { msg: 'ÇIKIŞ TÜNELİNE yaklaştın! Karantina ekibi 1. katta bekliyor, son katları sağ atlat!', warn: false },
        };
        const story = storyLines[intFloor];
        if (story && !this.storyRadioSent.has(intFloor)) {
          this.storyRadioSent.add(intFloor);
          this.sound.playRadioStatic();
          this.scene.setRadioLed(story.warn);
          this.ui.onRadioChange({
            sender: 'ŞEF KEMAL (TELSİZ)',
            message: story.msg,
            warning: story.warn,
          });
        }
      }

      // Trigger elevator breakdown at scheduled breakdown floors
      if (this.breakdownFloors.length > 0 && intFloor <= this.breakdownFloors[0]) {
        this.breakdownFloors.shift();
        this.phase = 'repair';
        this.phaseTimer = 0;
        this.repairSwitches = [false, false, false];
        this.repairTimer = 14;
        this.repairBoxOpened = false;
        this.sound.setAmbienceMoving(false);
        this.sound.playSpark();
        this.sound.playPowerDown();
        this.scene.addShake(0.11);
        this.scene.setBreakdownState(true);
        this.ui.onRepairPromptChange(true);
        this.ui.onSubtitle('ARIZA! Sol duvardaki sigorta kutusuna tıkla (veya R / E bas)!', true);
        return;
      }

      // Trigger rare ceiling breach (40% chance of Giant Boss Breach!)
      if (this.ceilingBreachFloors.length > 0 && intFloor <= this.ceilingBreachFloors[0]) {
        this.ceilingBreachFloors.shift();
        this.phase = 'ceiling_breach';
        this.phaseTimer = 0;
        this.strugglePresses = 0;
        this.isGiantBreach = Math.random() < 0.45;
        this.sound.setAmbienceMoving(false);
        this.sound.playSpark();
        this.sound.playMonsterSting();
        this.sound.playMonsterRoar();
        this.scene.addShake(this.isGiantBreach ? 0.20 : 0.14);
        this.ui.onDoorStateChange(true, false);
        const label = this.isGiantBreach
          ? `DEV YARATIK TAVANI DELDİ! 3 KEZ SPACE BAS VEYA Q İLE VUR! (0/3)`
          : `TAVANI DELİYOR! 3 KEZ SPACE BAS! (0/3)`;
        this.ui.onStruggleChange(true, label, 0);
        this.ui.onSubtitle(
          this.isGiantBreach
            ? 'DEV YARATIK TAVANI PARÇALADI! Q İLE VURUP KAÇIRT VEYA 3 KEZ SPACE BAS!'
            : 'TAVANDAN BİR ŞEY İNİYOR! 3 KEZ SPACE BAS (VEYA Q İLE VUR)!',
          true
        );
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
      const pct = (this.strugglePresses / 3) * 100;
      this.scene.setDoorOpenAmount(0.36 - (pct / 100) * 0.28);
      this.scene.setDoorGrabHandVisible(true);
      this.ui.onStruggleChange(true, `KAPIYI TUTUYOR! 3 KEZ SPACE BAS! (${this.strugglePresses}/3)`, pct);
      this.ui.onDangerLevel(0.85);
      if (this.primaryRig) {
        this.primaryRig.group.position.z = -1.25;
        animateEntityRig(this.primaryRig, this.totalTime, 5.0, dt);
      }

      if (this.strugglePresses >= 3) {
        this.ui.onStruggleChange(false, '', 0);
        this.scene.triggerSeveredHand();
        this.sound.playMonsterRoar();
        this.sound.playDoorSlam();
        this.scene.setDoorOpenAmount(0);
        this.scene.setCloseButtonPressed(false);
        this.ui.onSubtitle('ELİNİ KOPARDIN! Kapı kapandı!', false);
        this.resolveDoorClosed();
      } else if (this.phaseTimer >= 8.0) {
        this.scene.setDoorGrabHandVisible(false);
        this.ui.onStruggleChange(false, '', 0);
        if (this.primaryRig) this.triggerJumpscare(this.primaryRig);
      }
      return;
    }

    if (this.phase === 'ceiling_breach') {
      const pct = (this.strugglePresses / 3) * 100;
      const breachAmt = Math.max(0.15, 0.85 - (this.strugglePresses / 3) * 0.7);
      this.scene.setCeilingBreachAmount(breachAmt, this.isGiantBreach);
      const label = this.isGiantBreach
        ? `DEV YARATIK TAVANI DELDİ! 3 KEZ SPACE BAS! (${this.strugglePresses}/3)`
        : `TAVANI DELİYOR! 3 KEZ SPACE BAS! (${this.strugglePresses}/3)`;
      this.ui.onStruggleChange(true, label, pct);
      this.ui.onDangerLevel(breachAmt);

      if (this.strugglePresses >= 3) {
        this.ui.onStruggleChange(false, '', 0);
        this.scene.setCeilingBreachAmount(0);
        this.sound.playDoorSlam();
        this.sound.setAmbienceMoving(true);
        this.ui.onDoorStateChange(false, false);
        this.ui.onDangerLevel(0);
        this.ui.onSubtitle('Tavan kapağı kilitlendi! İniş devam ediyor.', false);
        this.phase = 'descending';
        this.phaseTimer = 0;
      } else if (this.phaseTimer >= 8.0) {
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
      const pct = Math.max(0, (this.repairTimer / 14) * 100);
      if (this.repairBoxOpened) {
        this.ui.onRepairStateChange(true, left, pct);
      }
      this.ui.onDangerLevel(Math.min(1, 1 - pct / 100));

      if (this.repairTimer <= 0) {
        this.ui.onRepairStateChange(false, 0, 0);
        this.ui.onRepairPromptChange(false);
        this.scene.setBreakdownState(false);
        const rig = createEntityRig('stalker');
        this.scene.scene.add(rig.group);
        this.primaryRig = rig;
        this.triggerJumpscare(rig);
      }
      return;
    }

    if (this.phase === 'jumpscare') {
      const t = Math.min(1, this.phaseTimer / 0.22);
      this.scene.setDangerEmergency(1, this.totalTime * 2.5);
      if (this.primaryRig) {
        // Snap head & lunge straight at camera face!
        const lungeZ = -0.85 + t * 0.78;
        this.primaryRig.group.position.set(
          (Math.random() - 0.5) * 0.07,
          -0.06 + (Math.random() - 0.5) * 0.06,
          lungeZ
        );
        const parts = this.primaryRig.monsterParts || this.primaryRig.humanParts;
        if (parts.armL) parts.armL.rotation.x = -1.75;
        if (parts.armR) parts.armR.rotation.x = -1.75;
        if (parts.head) parts.head.rotation.z = Math.sin(this.totalTime * 38) * 0.28;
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

    // If monster was staggered by shotgun, smooth knockback + count down recovery timer
    if (this.staggerTimer > 0) {
      this.staggerTimer -= dt;
      const targetRig = this.primaryRig || this.chaserRig;
      if (targetRig) {
        if (this.knockbackVel < -0.1) {
          targetRig.group.position.z = Math.max(-12.5, targetRig.group.position.z + this.knockbackVel * dt);
          this.knockbackVel *= Math.pow(0.015, dt);
        }
        animateEntityRig(targetRig, this.totalTime, 0, dt);
      }
      if (this.staggerTimer <= 0) {
        this.ui.onSubtitle('TOPARLANDI! ÇOK GEÇ!', true);
        if (this.primaryRig) {
          transformMimic(this.primaryRig);
          this.primaryRig.group.position.z = -1.05;
          this.triggerJumpscare(this.primaryRig);
        } else if (this.chaserRig) {
          transformMimic(this.chaserRig);
          this.triggerJumpscare(this.chaserRig);
        }
      }
      return;
    }

    // Update dual-visitor betrayal timer & animations
    if (enc.kind === 'dual_visitor' && this.crowdRigs.length === 2) {
      if (!this.dualBetrayed) {
        this.dualTimer -= dt;
        const pct = Math.max(0, (this.dualTimer / 10.0) * 100);
        if (enc.dualProfiles) {
          this.ui.onDualVisitorChange({
            left: enc.dualProfiles[0],
            right: enc.dualProfiles[1],
            timeLeftPct: pct,
          });
        }
        this.crowdRigs.forEach((c) => {
          if (!c.resolved) animateEntityRig(c.rig, this.totalTime, 0, dt);
        });
        if (this.dualTimer <= 0) {
          const mimicItem = this.crowdRigs.find((c) => c.isMimic);
          const victimItem = this.crowdRigs.find((c) => !c.isMimic);
          if (mimicItem) {
            this.triggerDualBetrayal(mimicItem, victimItem);
          }
        }
      } else {
        const mimicItem = this.crowdRigs.find((c) => c.isMimic && !c.resolved);
        if (mimicItem) {
          const spd = cfg.mimicSprintSpeed * 0.85;
          mimicItem.rig.group.position.z += spd * dt;
          animateEntityRig(mimicItem.rig, this.totalTime, spd, dt);
          if (mimicItem.rig.group.position.z >= -1.12) {
            if (doorPassable) {
              this.triggerJumpscare(mimicItem.rig);
              return;
            } else {
              mimicItem.rig.group.position.z = -1.12;
            }
          }
        }
      }
      return;
    }

    // Update crowd encounters (multiple humans or human + trailing mimic)
    if (this.crowdRigs.length > 0) {
      let anyActive = false;
      for (const item of this.crowdRigs) {
        if (item.resolved) continue;
        anyActive = true;
        const rig = item.rig;
        if (item.isMimic) {
          setMimicFlashlightGlint(rig, this.flashlightOn);
          if (!rig.transformed && rig.group.position.z >= item.transformZ) {
            transformMimic(rig);
            this.sound.playMonsterSting();
            this.sound.playMonsterRoar();
            this.ui.onSubtitle('ARKADAKİ TAKLİTÇİ! HEMEN KAPIYI KAPAT!', true);
          }
          const spd = rig.transformed ? cfg.mimicSprintSpeed : cfg.mimicWalkSpeed;
          rig.group.position.z += spd * dt;
          animateEntityRig(rig, this.totalTime, spd, dt);
          if (rig.group.position.z >= -1.12) {
            if (doorPassable) {
              this.triggerJumpscare(rig);
              return;
            } else {
              rig.group.position.z = -1.12;
            }
          }
        } else {
          const spd = cfg.humanSpeed;
          rig.group.position.z += spd * dt;
          animateEntityRig(rig, this.totalTime, spd, dt);
          if (rig.group.position.z >= -1.25 && doorPassable) {
            item.resolved = true;
            this.scene.scene.remove(rig.group);
            this.scene.addPassengerToCab(rig.group, this.stats.savedCount);
            this.stats.savedCount++;
            this.sound.playSavedChime();
            this.ui.onStatsChange({ ...this.stats });
          }
        }
      }
      this.tickFootstep(dt, 0.3, false);
      if (!anyActive && enc.kind === 'crowd_humans' && this.phase === 'door_open') {
        this.ui.onSubtitle('Tüm komşular güvenle içeri girdi!', false);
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

      // Side-door movement along X axis (FNAF Left/Right blast doors)
      if (enc.doorSide === 'left' || enc.doorSide === 'right') {
        const sign = enc.doorSide === 'left' ? -1 : 1;
        const sideClosed = enc.doorSide === 'left' ? this.leftDoorClosed : this.rightDoorClosed;
        const isHumanSide = effectiveKind === 'human';
        if (effectiveKind === 'mimic') {
          setMimicFlashlightGlint(rig, this.flashlightOn);
          if (!rig.transformed && Math.abs(rig.group.position.x) <= 2.9) {
            transformMimic(rig);
            this.sound.playMonsterSting();
            this.sound.playMonsterRoar();
            this.ui.onSubtitle(
              `${enc.doorSide === 'left' ? 'SOL' : 'SAĞ'} YAN KAPIDA DENEK! [${enc.doorSide === 'left' ? '1' : '2'}] İLE KAPAT!`,
              true
            );
          }
          speed = rig.transformed ? cfg.mimicSprintSpeed * 0.85 : cfg.mimicWalkSpeed;
        } else if (effectiveKind === 'crawler') {
          speed = cfg.crawlerSpeed * 0.85;
        } else {
          speed = cfg.humanSpeed;
        }

        rig.group.position.x -= sign * speed * dt;
        animateEntityRig(rig, this.totalTime, speed, dt);
        this.tickFootstep(dt, isHumanSide ? 0.42 : 0.25, !isHumanSide);

        if (Math.abs(rig.group.position.x) <= 1.35) {
          if (sideClosed) {
            rig.group.position.x = sign * 1.35;
            if (!isHumanSide && this.phase === 'door_open') {
              this.primaryResolved = true;
              this.stats.monstersBlocked++;
              this.sound.playDoorBang();
              this.scene.addShake(0.08);
              this.ui.onStatsChange({ ...this.stats });
              this.ui.onSubtitle('YAN KAPI DENEĞİ DURDURDU! Ön kapıyı kapatabilirsin [SPACE].', false);
            }
          } else if (Math.abs(rig.group.position.x) <= 0.95) {
            if (isHumanSide) {
              this.rescuePrimaryHuman();
            } else {
              this.triggerJumpscare(rig);
            }
          }
        }
        return;
      }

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
          this.sound.playMonsterRoar();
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
          this.phaseTimer = 0;
          this.strugglePresses = 0;
          this.sound.playMonsterSting();
          this.sound.playDoorStrain();
          this.scene.addShake(0.12);
          this.ui.onDoorStateChange(true, true);
          this.ui.onStruggleChange(true, 'KAPIYI TUTUYOR! 3 KEZ SPACE BAS! (0/3)', 0);
          this.ui.onSubtitle('KAPIYI TUTTU! 3 KEZ SPACE BAS (VEYA Q İLE VUR)!', true);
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
      const unrescuedCrowdHumans = this.crowdRigs.filter((c) => !c.isMimic && !c.resolved).length;
      if (unrescuedCrowdHumans > 0) {
        this.stats.lockedOutCount += unrescuedCrowdHumans;
        this.sound.playDoorBang();
        this.scene.addShake(0.06);
        this.ui.onSubtitle(`${unrescuedCrowdHumans} komşu dışarıda kaldı!`, true);
      } else if (this.crowdRigs.some((c) => c.isMimic)) {
        this.stats.monstersBlocked++;
        this.sound.playDoorBang();
        this.scene.addShake(0.09);
        this.ui.onSubtitle('Taklitçiyi dışarıda bıraktın!', false);
      } else if (isHumanStop && !this.primaryResolved) {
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
    this.scene.setSideBeacon('left', false);
    this.scene.setSideBeacon('right', false);
    this.scene.setRadioLed(false);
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
    this.headYaw = 0;
    this.scene.setHeadYaw(0);
    this.scene.setFlashlight(true);
    rig.group.position.set(0, -0.06, -0.25);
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
    this.sound.playPoliceSiren();
    this.ui.onDoorStateChange(false, false);
    this.ui.onDangerLevel(0);
    this.ui.onSubtitle(null);

    const ratio =
      this.stats.totalHumansEncountered > 0
        ? this.stats.savedCount / this.stats.totalHumansEncountered
        : 1;

    let ending: EndingKind = 'good';
    if (this.stats.innocentsShot >= 1) {
      ending = 'arrested';
    } else if (ratio < 0.65 || this.stats.lockedOutCount > 2) {
      ending = 'guilt';
    }
    this.ui.onEnding(ending, { ...this.stats });
  }

  public dispose(): void {
    cancelAnimationFrame(this.animFrameId);
    this.sound.stopAmbience();
  }
}
