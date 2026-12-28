import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { AssetLoader } from './AssetLoader';

const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    varying vec2 vUv;
    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;
      float luma = dot(c, vec3(0.299, 0.587, 0.114));
      // Split-tone: cool midnight blue shadows, warm tungsten highlights
      vec3 shadowTint = vec3(0.86, 0.94, 1.08);
      vec3 highlightTint = vec3(1.06, 0.99, 0.92);
      c *= mix(shadowTint, highlightTint, smoothstep(0.15, 0.8, luma));
      // Gentle shadow lift + filmic contrast
      c = pow(max(c, vec3(0.0)), vec3(0.92));
      c = clamp((c - 0.5) * 1.04 + 0.5, 0.0, 1.0);
      // Subtle film grain
      float grain = (rand(vUv + fract(uTime)) - 0.5) * 0.022;
      c += grain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), tex.a);
    }
  `,
};
import { ApartmentWorld } from './ApartmentWorld';
import { AudioManager } from './AudioManager';
import { PhoneUI } from './PhoneUI';

export type StoryStage = 1 | 2 | 3 | 4 | 5 | 6 | 7;
const SAVE_KEY = 'gunes_story_stage';

export class GameController {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private composer!: EffectComposer;
  private colorGradingPass!: ShaderPass;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private assets = new AssetLoader();
  private audio = new AudioManager();
  private world!: ApartmentWorld;
  private phone!: PhoneUI;

  // Player state
  private playerPos = new THREE.Vector3(-2.2, 0, -2.5);
  private yaw = 0;
  private pitch = 0;
  private roll = 0;
  private bobPhase = 0;
  private bobOffset = 0;
  private stamina = 1.0;
  private breathTimer = 0;
  private swayX = 0;
  private swayY = 0;
  private sensitivity = 1.0;
  private isDragging = false;
  private keys = new Set<string>();
  private isPlaying = false;
  private isPaused = false;
  private isCutscene = false;
  private isPeeking = false;
  private flashlightOn = false;
  private flashlight!: THREE.SpotLight;

  // First-person Viewmodels
  private vmRoot = new THREE.Group();
  private vmKnife!: THREE.Group;
  private vmPhone!: THREE.Group;
  private hasKnife = false;
  private hasPhoneInHand = false;

  // Story & Narrative state
  private stage: StoryStage = 1;
  private stageRunId = 0;
  private epStep = 0;
  private stepTimer = 0;
  private intruderChasing = false;
  private frontDoorOpen = false;
  private balconyDoorOpen = false;
  private garageGateOpen = false;
  private hasUsbEvidence = false;
  private heartbeatTimer = 0;

  // UI elements
  private hudEl = document.getElementById('hud')!;
  private subtitleEl = document.getElementById('reel-subtitle')!;
  private flashbackTagEl = document.getElementById('flashback-tag')!;
  private objectiveEl = document.getElementById('objective-text')!;
  private episodeBadgeEl = document.getElementById('chapter-badge')!;
  private interactPromptEl = document.getElementById('interact-prompt')!;
  private interactTextEl = document.getElementById('interact-text')!;
  private choiceModalEl = document.getElementById('ending-choice-modal')!;
  private endingScreenEl = document.getElementById('ending-screen')!;
  private peepholeOverlayEl = document.getElementById('peephole-overlay')!;
  private pauseModalEl = document.getElementById('pause-modal')!;
  private dangerVignetteEl = document.getElementById('danger-vignette')!;
  private staminaFillEl = document.getElementById('stamina-fill')!;

  private lastTime = performance.now();
  private animFrameId = 0;
  private subtitleTimeout: number | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  async init(onProgress?: (pct: number) => void): Promise<void> {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.22;
    pmrem.dispose();
    this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.08, 90);
    this.scene.add(this.camera);

    // Cinematic Post-Processing (Render -> GTAO Ambient Occlusion -> Bloom -> Color Grading -> Output)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    const gtao = new GTAOPass(this.scene, this.camera, window.innerWidth, window.innerHeight);
    gtao.output = GTAOPass.OUTPUT.Default;
    gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1.0, scale: 1.0, samples: 16 });
    this.composer.addPass(gtao);
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.35, // strength
      0.55, // radius
      0.78  // threshold
    );
    this.composer.addPass(bloom);
    this.colorGradingPass = new ShaderPass(ColorGradingShader);
    this.composer.addPass(this.colorGradingPass);
    this.composer.addPass(new OutputPass());

    // Player Flashlight
    this.flashlight = new THREE.SpotLight(0xf5f9ff, 0, 14, Math.PI / 5.5, 0.45, 1.4);
    this.flashlight.position.set(0, 0, 0);
    this.flashlight.target.position.set(0, 0, -1);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    await this.assets.loadAll((loaded, total) => {
      onProgress?.(Math.round((loaded / total) * 100));
    });

    this.world = new ApartmentWorld(this.scene, this.assets);
    this.world.build();

    this.setupViewmodels();
    this.phone = new PhoneUI(this.audio);
    this.phone.setOnClose(() => {
      if (this.isPlaying && !this.isCutscene) {
        this.requestLock();
      }
    });
    this.phone.setOnCall112(() => {
      this.phone.close();
      if (this.stage === 3) {
        this.advanceStage(4, false);
      }
    });

    this.bindInput();
    this.animate();
  }

  private setupViewmodels(): void {
    this.camera.add(this.vmRoot);
    this.vmKnife = this.assets.spawn('kitchen_knife');
    this.vmKnife.position.set(0.24, -0.22, -0.42);
    this.vmKnife.rotation.set(Math.PI / 2 - 0.3, 0.2, 0.15);
    this.vmKnife.visible = false;

    this.vmPhone = this.assets.spawn('smartphone');
    this.vmPhone.position.set(-0.24, -0.20, -0.38);
    this.vmPhone.rotation.set(0.2, 0.35, -0.1);
    this.vmPhone.visible = false;

    this.vmRoot.add(this.vmKnife, this.vmPhone);
  }

  private bindInput(): void {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      this.keys.add(code);
      if (!this.isPlaying) return;

      if (code === 'Escape') {
        if (this.phone.opened) {
          this.phone.close();
        } else if (!this.isCutscene) {
          if (this.isPaused) {
            this.resumeGame();
          } else {
            this.pauseGame();
          }
        }
        return;
      }

      if (this.isPaused) return;

      if (code === 'KeyP' || code === 'Tab') {
        e.preventDefault();
        if (this.isCutscene) return;
        if (this.phone.opened) {
          this.phone.close();
        } else {
          this.phone.open();
        }
      } else if (code === 'KeyF') {
        if (!this.isCutscene && !this.phone.opened) {
          this.toggleFlashlight();
        }
      } else if (code === 'KeyE') {
        if (!this.isCutscene && !this.phone.opened) {
          this.tryInteract();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    document.addEventListener('mousedown', (e) => {
      if (e.target === this.renderer.domElement) {
        this.isDragging = true;
      }
    });

    document.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isPlaying || this.isPaused || this.isCutscene || this.phone.opened || this.isPeeking) return;
      const locked = document.pointerLockElement === this.renderer.domElement;
      if (!locked && !this.isDragging) return;
      const mult = 0.0022 * this.sensitivity;
      this.yaw -= e.movementX * mult;
      this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch - e.movementY * mult));
      this.swayX = Math.max(-0.025, Math.min(0.025, this.swayX - e.movementX * 0.00025));
      this.swayY = Math.max(-0.025, Math.min(0.025, this.swayY + e.movementY * 0.00025));
    });

    this.renderer.domElement.addEventListener('click', () => {
      if (this.isPlaying && !this.isPaused && !this.isCutscene && !this.phone.opened && !this.isPeeking) {
        this.requestLock();
      }
    });
  }

  private requestLock(): void {
    try {
      const res = this.renderer.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Ignore pointer lock rejection
    }
  }

  private toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    this.audio.playClick();
    this.flashlight.intensity = this.flashlightOn ? 5.5 : 0;
    this.phone.setFlashActive(this.flashlightOn);
  }

  setVolume(v: number): void {
    this.audio.setVolume(v);
  }

  setSensitivity(s: number): void {
    this.sensitivity = s;
  }

  pauseGame(): void {
    this.isPaused = true;
    if (document.pointerLockElement) document.exitPointerLock();
    this.pauseModalEl.classList.remove('hidden');
  }

  resumeGame(): void {
    this.isPaused = false;
    this.pauseModalEl.classList.add('hidden');
    if (this.isPlaying && !this.isCutscene && !this.phone.opened) {
      this.requestLock();
    }
  }

  getSavedStage(): StoryStage | null {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const n = Number(raw);
      if (n >= 1 && n <= 7) return n as StoryStage;
    } catch {
      // Ignore storage error
    }
    return null;
  }

  private saveStage(s: StoryStage): void {
    try {
      localStorage.setItem(SAVE_KEY, String(s));
    } catch {
      // Ignore storage error
    }
  }

  restartCurrentStage(): void {
    this.isPaused = false;
    this.pauseModalEl.classList.add('hidden');
    this.advanceStage(this.stage, true);
    this.requestLock();
  }

  returnToMainMenu(): void {
    this.stageRunId++;
    this.isPlaying = false;
    this.isPaused = false;
    this.isCutscene = false;
    this.isPeeking = false;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0, 'YXZ');
    this.peepholeOverlayEl.classList.add('hidden');
    this.dangerVignetteEl.style.opacity = '0';
    this.audio.setPoliceSiren(false);
    this.audio.setOutdoorWind(false);
    this.phone.close();
    this.hudEl.classList.add('hidden');
    this.pauseModalEl.classList.add('hidden');
    this.choiceModalEl.classList.add('hidden');
    this.endingScreenEl.classList.add('hidden');
    document.getElementById('main-menu')?.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    this.world.setTVState(true);
    this.world.setBedroomLight(false);
  }

  startGame(stage: StoryStage = 1, fromCheckpoint = false): void {
    this.audio.init();
    if (!fromCheckpoint) {
      this.saveStage(1);
    }
    document.getElementById('main-menu')?.classList.add('hidden');
    this.endingScreenEl.classList.add('hidden');
    this.choiceModalEl.classList.add('hidden');
    this.pauseModalEl.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    this.isPlaying = true;
    this.isPaused = false;
    this.advanceStage(stage, true);
    this.requestLock();
  }

  private showSubtitle(text: string, durationMs = 3600): void {
    this.subtitleEl.textContent = text;
    this.subtitleEl.classList.remove('hidden');
    if (this.subtitleTimeout) window.clearTimeout(this.subtitleTimeout);
    this.subtitleTimeout = window.setTimeout(() => {
      this.subtitleEl.classList.add('hidden');
    }, durationMs);
  }

  private showFlashbackTag(text: string | null): void {
    if (!text) {
      this.flashbackTagEl.classList.add('hidden');
    } else {
      this.flashbackTagEl.textContent = text;
      this.flashbackTagEl.classList.remove('hidden');
    }
  }

  private setObjective(text: string): void {
    this.objectiveEl.textContent = text;
  }

  private advanceStage(s: StoryStage, resetPos: boolean): void {
    this.stageRunId++;
    this.stage = s;
    this.saveStage(s);
    this.epStep = 0;
    this.stepTimer = 0;
    this.intruderChasing = false;
    this.isCutscene = false;
    this.isPeeking = false;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.set(0, 0, 0, 'YXZ');
    this.peepholeOverlayEl.classList.add('hidden');
    this.dangerVignetteEl.style.opacity = '0';
    this.audio.setPoliceSiren(false);
    this.world.interactables = [];
    this.showFlashbackTag(null);

    const locations: Record<StoryStage, string> = {
      1: '23:20 • SALON',
      2: '23:25 • KORİDOR',
      3: '23:27 • MUTFAK',
      4: '23:28 • MUTFAK — TEHLİKE',
      5: '23:30 • BALKON & SOKAK',
      6: '23:34 • YERALTI OTOPARKI',
      7: '23:42 • ANA CADDE',
    };
    this.episodeBadgeEl.textContent = locations[s];

    if (resetPos) {
      this.phone.clearMessages();
      this.frontDoorOpen = false;
      this.balconyDoorOpen = false;
      this.garageGateOpen = false;
      this.world.frontDoorPivot.rotation.y = 0;
      this.world.balconyDoorPivot.rotation.y = 0;
      this.world.bedroomDoorPivot.rotation.y = 0;
      this.world.garageGateMesh.position.y = -1.4;
      this.world.intruderGroup.visible = false;
      this.world.intruderUsb.visible = false;
      this.world.melisGroup.visible = false;
      this.world.balconyPhoneGroup.visible = false;
      this.world.policeCarGroup.visible = false;
      this.world.droppedUsbGroup.visible = false;
      this.world.sirenRedLight.intensity = 0;
      this.world.sirenBlueLight.intensity = 0;
    }

    if (s === 1) this.setupStage1();
    if (s === 2) this.setupStage2(resetPos);
    if (s === 3) this.setupStage3(resetPos);
    if (s === 4) this.setupStage4(resetPos);
    if (s === 5) this.setupStage5(resetPos);
    if (s === 6) this.setupStage6(resetPos);
    if (s === 7) this.setupStage7(resetPos);
  }

  private setupStage1(): void {
    this.audio.setTension(0.15);
    this.phone.setClock('23:20');
    this.playerPos.set(-2.2, 0, -2.5);
    this.yaw = Math.PI; // Facing TV & coffee table
    this.pitch = -0.22;
    this.hasKnife = false;
    this.hasPhoneInHand = false;
    this.vmKnife.visible = false;
    this.vmPhone.visible = false;
    this.world.setTVState(true);
    this.world.setBedroomLight(false);

    this.setObjective('Televizyonu kapat [E] veya telefonunu kontrol et [P / TAB]');
    this.showSubtitle('Annemler şehir dışında. Evde tek başımayım...', 3800);

    this.world.interactables.push(
      {
        id: 'drink_tea',
        labelTr: 'Çaydan Yudum Al',
        labelEn: 'Sip Tea',
        position: new THREE.Vector3(-2.42, 0.5, -1.78),
        radius: 1.8,
        enabled: true,
        onInteract: () => {
          this.audio.playClick();
          this.showSubtitle('Sıcak çay iyi geldi... ama saat geç oldu.', 2800);
        },
      },
      {
        id: 'inspect_briefcase',
        labelTr: 'Babamın Evrak Çantasına Bak',
        labelEn: 'Inspect Briefcase',
        position: new THREE.Vector3(-3.65, 0.2, -3.75),
        radius: 1.8,
        enabled: true,
        onInteract: () => {
          this.audio.playClick();
          this.showSubtitle('Babamın çantası... Üzerinde "Şirket Denetim Raporu — GİZLİ" yazıyor.', 3800);
        },
      },
      {
        id: 'turn_off_tv',
        labelTr: 'Televizyonu Kapat',
        labelEn: 'Turn Off TV',
        position: new THREE.Vector3(-2.2, 0.9, 1.0),
        radius: 2.3,
        enabled: true,
        onInteract: () => {
          this.audio.playClick();
          this.world.setTVState(false);
          const item = this.world.interactables.find((i) => i.id === 'turn_off_tv');
          if (item) item.enabled = false;
          this.triggerEp1GroupLeak();
        },
      }
    );
  }

  private triggerEp1GroupLeak(): void {
    const runId = this.stageRunId;
    this.epStep = 1;
    this.showSubtitle('Televizyonu kapattım. Şimdi yatak odasına geçeyim...', 3200);
    this.setObjective('Telefonuna gelen mesajı kontrol et [P / TAB]');

    setTimeout(() => {
      if (runId !== this.stageRunId) return;
      this.phone.setClock('23:22');
      this.phone.addGroupMessage({
        id: 'leak1',
        sender: 'Melis Abla',
        text: 'Televizyonu kapattı. Birazdan yatak odasına geçer. Ben haber vermeden sakın girme.',
        time: '23:22',
      });
      this.showSubtitle('Şöyle bir mesaj geldi?!', 3200);

      setTimeout(() => {
        if (runId !== this.stageRunId) return;
        this.phone.deleteGroupMessage('leak1');
        this.phone.addGroupMessage({
          id: 'sorry1',
          sender: 'Melis Abla',
          text: 'Ay pardon, yanlış gruba yazdım.',
          time: '23:22',
        });
        this.audio.playStinger();
        this.audio.setTension(0.5);
        this.world.setBedroomLight(true);
        this.showSubtitle('Bir dakika... Yatak odasının ışığını kim açtı?!', 4200);
        this.setObjective('Koridora çıkıp yatak odası kapısına bak');
        this.epStep = 2;
      }, 4200);
    }, 1500);
  }

  private setupStage2(resetPos: boolean): void {
    this.audio.setTension(0.55);
    this.phone.setClock('23:25');
    this.hasKnife = false;
    this.hasPhoneInHand = false;
    this.vmKnife.visible = false;
    this.vmPhone.visible = false;

    this.isCutscene = true;
    this.showFlashbackTag('15 SANİYE ÖNCE // YATAK ODASI (23:25 • FLAŞ AÇIK)');
    this.world.setBedroomLight(true);
    this.world.intruderGroup.visible = true;
    this.world.intruderGroup.position.set(7.1, 0, -2.5);
    this.world.intruderGroup.rotation.y = Math.PI / 2;

    this.camera.position.set(5.3, 1.55, -2.0);
    this.camera.lookAt(7.2, 0.9, -2.2);
    this.showSubtitle('Yatak odasının çekmecelerini karıştırıyor...', 3600);

    const runId = this.stageRunId;
    setTimeout(() => {
      if (runId !== this.stageRunId) return;
      this.audio.playClick();
      this.world.setBedroomLight(false);
      this.showSubtitle('Işığı kapattı...', 2600);
    }, 3400);

    setTimeout(() => {
      if (runId !== this.stageRunId) return;
      this.isCutscene = false;
      this.showFlashbackTag(null);
      this.world.intruderGroup.visible = false;
      if (resetPos) {
        this.playerPos.set(3.0, 0, -1.2);
        this.yaw = 0;
        this.pitch = 0;
      }
      this.showSubtitle('Sessiz ol Ece...', 3200);
      this.setObjective('Melis Abla’nın mesajına cevap ver [P / TAB]');

      this.phone.addMelisMessage({
        id: 'm2_1',
        sender: 'Melis Abla',
        text: 'Ece iyi misin? Annenler evde değil miydi? O zaman yatak odanın ışığını kim açtı?',
        time: '23:25',
      });

      this.phone.setReplies([
        {
          label: 'Abla gruba yazdığın o mesaj neydi? Beni mi kandırıyorsun?!',
          onSelect: () => {
            this.phone.addMelisMessage(
              { id: 'e2_1', sender: 'Ece', text: 'Abla gruba yazdığın o mesaj neydi? Beni mi kandırıyorsun?!', time: '23:25', isMe: true },
              false
            );
            setTimeout(() => {
              this.phone.addMelisMessage({
                id: 'm2_2',
                sender: 'Melis Abla',
                text: 'Saçmalama canım eşime doğum günü sürprizi yazacaktım! Merdiven boş, hemen dış kapıyı açıp aşağı koş. Aşağıda seni bekliyorum.',
                time: '23:26',
              });
              this.setObjective('Dış kapının dürbününden koridora bak [E]');
              this.enablePeepholeInteract();
            }, 1300);
          },
        },
      ]);
      this.phone.open('melis');
    }, 6200);
  }

  private enablePeepholeInteract(): void {
    this.world.interactables.push({
      id: 'peephole',
      labelTr: 'Kapı Dürbününden Bak',
      labelEn: 'Look Through Peephole',
      position: new THREE.Vector3(3.0, 1.5, -4.4),
      radius: 2.0,
      enabled: true,
      onInteract: () => {
        if (this.isPeeking) return;
        const runId = this.stageRunId;
        this.isPeeking = true;
        this.peepholeOverlayEl.classList.remove('hidden');
        this.audio.playHeartbeat();
        this.world.intruderGroup.visible = true;
        this.world.intruderGroup.position.set(2.8, 0, -6.4);
        this.world.intruderGroup.rotation.y = 0;

        this.camera.position.set(3.0, 1.56, -4.45);
        this.camera.lookAt(2.8, 1.4, -6.5);
        this.showSubtitle('Tamam... Merdiven boşsa çıkabilirim... ama bir gölge var!', 3600);

        setTimeout(() => {
          if (runId !== this.stageRunId) return;
          this.phone.setClock('23:26');
          this.phone.showBanner('Melis Abla', 'Ece neyi bekliyorsun? Aç kapıyı, koridor boş!');
          this.audio.playStinger();
          setTimeout(() => {
            if (runId !== this.stageRunId) return;
            this.isPeeking = false;
            this.peepholeOverlayEl.classList.add('hidden');
            this.advanceStage(3, false);
          }, 3000);
        }, 2500);
      },
    });
  }

  private setupStage3(resetPos: boolean): void {
    this.audio.setTension(0.75);
    this.phone.setClock('23:27');
    this.isCutscene = true;
    this.showFlashbackTag("15 SANİYE ÖNCE // KARŞI BİNA — MELİS'İN EVİ");

    this.camera.position.set(-4.2, 1.65, -1.5);
    this.camera.lookAt(-14.0, 1.6, -1.5);
    this.showSubtitle('"Bizden önce almadan gireyim! Açmazsa kilidi kır. O USB bellek..."', 4200);

    const runId = this.stageRunId;
    setTimeout(() => {
      if (runId !== this.stageRunId) return;
      this.isCutscene = false;
      this.showFlashbackTag(null);
      if (resetPos) {
        this.playerPos.set(3.2, 0, 3.6);
        this.yaw = Math.PI;
        this.pitch = 0;
      }

      this.phone.addMelisMessage({
        id: 'e3_1',
        sender: 'Ece',
        text: 'Evde hırsız var diyorum sana! Kapının önünde!',
        time: '23:27',
        isMe: true,
      });

      this.showSubtitle('Mutfağa gidip kendimi savunacak bir şey bulmalıyım!', 3400);
      this.setObjective('Yeşil duvarlı mutfaktaki tezgahtan bıçağı al [E]');

      this.world.interactables.push({
        id: 'grab_knife',
        labelTr: 'Mutfak Bıçağını Al',
        labelEn: 'Grab Kitchen Knife',
        position: new THREE.Vector3(5.8, 0.95, 4.15),
        radius: 2.2,
        enabled: true,
        onInteract: () => {
          this.audio.playKnifeEquip();
          this.world.counterKnifeGroup.visible = false;
          this.hasKnife = true;
          this.hasPhoneInHand = true;
          this.vmKnife.visible = true;
          this.vmPhone.visible = true;
          const item = this.world.interactables.find((i) => i.id === 'grab_knife');
          if (item) item.enabled = false;

          this.showSubtitle('Bıçağı aldım. Şimdi 112’yi aramalıyım!', 3200);
          this.setObjective('Telefonu aç [P / TAB] ve 112 Acil’i ara');
          setTimeout(() => {
            if (runId === this.stageRunId) {
              this.phone.open('dialpad');
            }
          }, 1400);
        },
      });
    }, 4500);
  }

  private setupStage4(resetPos: boolean): void {
    this.audio.setTension(0.95);
    this.phone.setClock('23:28');
    this.isCutscene = true;
    this.hasKnife = true;
    this.hasPhoneInHand = true;
    this.vmKnife.visible = false;
    this.vmPhone.visible = false;

    this.showFlashbackTag('10 SANİYE ÖNCE // DIŞ KAPI');
    this.world.intruderGroup.visible = true;
    this.world.intruderGroup.position.set(3.0, 0, -5.2);
    this.world.intruderGroup.rotation.y = 0;

    this.camera.position.set(2.2, 1.5, -5.9);
    this.camera.lookAt(3.0, 1.1, -4.5);
    this.showSubtitle('"Daha arama tuşuna bile basmamışsın..."', 2400);

    const runId = this.stageRunId;
    setTimeout(() => {
      if (runId !== this.stageRunId) return;
      this.audio.playCrowbarSmash();
      this.frontDoorOpen = true;
      this.world.frontDoorPivot.rotation.y = -Math.PI * 0.55;
    }, 1800);

    setTimeout(() => {
      if (runId !== this.stageRunId) return;
      this.isCutscene = false;
      this.showFlashbackTag(null);
      this.vmKnife.visible = true;
      this.vmPhone.visible = false;
      this.world.balconyPhoneGroup.visible = true;

      if (resetPos) {
        this.playerPos.set(4.0, 0, 5.2);
        this.yaw = Math.PI;
        this.pitch = 0;
      }

      this.world.intruderGroup.position.set(3.0, 0, -0.4);
      this.world.intruderGroup.rotation.y = Math.PI;
      this.intruderChasing = true;

      this.showSubtitle('Kapıyı kırdı! Balkon kapısına koş!', 3500);
      this.setObjective('Balkon kapısını aç [E] ve dışarı kaç!');

      this.world.interactables.push({
        id: 'open_balcony',
        labelTr: 'Balkon Kapısını Aç ve Kaç',
        labelEn: 'Open Balcony Door',
        position: new THREE.Vector3(3.5, 1.1, 7.0),
        radius: 2.3,
        enabled: true,
        onInteract: () => {
          this.audio.playDoorCreak();
          this.balconyDoorOpen = true;
          this.world.balconyDoorPivot.rotation.y = Math.PI * 0.55;
          const item = this.world.interactables.find((i) => i.id === 'open_balcony');
          if (item) item.enabled = false;
          this.intruderChasing = false;
          this.advanceStage(5, false);
        },
      });
    }, 3600);
  }

  private setupStage5(resetPos: boolean): void {
    this.audio.setTension(1.0);
    this.phone.setClock('23:30');
    this.hasKnife = true;
    this.vmKnife.visible = true;
    this.vmPhone.visible = false;
    this.world.balconyPhoneGroup.visible = true;

    if (resetPos) {
      this.playerPos.set(4.2, 0, 8.2);
      this.yaw = 0;
      this.pitch = 0;
    }

    this.world.intruderGroup.visible = true;
    this.world.intruderGroup.position.set(3.5, 0, 6.4);
    this.world.intruderGroup.rotation.y = 0;
    this.world.intruderUsb.visible = true;

    this.world.melisGroup.visible = true;
    this.world.melisGroup.position.set(2.8, -2.8, 18.8);

    this.showSubtitle('"Kız balkondan bahçeye, merdivenden kaçıyor!" — Elinde o USB bellek var!', 4200);
    this.setObjective('Dış merdivenlerden sokağa in ve arabanın önüne git');
  }

  private triggerStreetConfrontation(): void {
    this.epStep = 1;
    this.audio.playStinger();
    this.showSubtitle('Melis Abla?! "Babanın şirketindeki kirli hesapları yıllardır ben... her şeyi öğrendi!"', 4800);
    this.setObjective('Melis yolu kapattı! Doğudaki Yeraltı Otoparkına doğru kaç!');
  }

  private setupStage6(resetPos: boolean): void {
    this.audio.setTension(0.95);
    this.phone.setClock('23:34');
    this.hasKnife = true;
    this.vmKnife.visible = true;
    this.vmPhone.visible = false;

    if (resetPos) {
      this.playerPos.set(10.2, -2.8, 19.5);
      this.yaw = -Math.PI / 2;
      this.pitch = 0;
    }

    this.world.intruderGroup.visible = true;
    this.world.intruderGroup.position.set(19.5, -2.8, 24.0);
    this.world.intruderGroup.rotation.y = Math.PI;
    this.world.intruderUsb.visible = true;
    this.intruderChasing = true;

    this.phone.addGroupMessage({
      id: 'dad6_1',
      sender: 'Babam',
      text: 'Kızım! Ev alarmı çaldı, iyi misin? Şirket kasasındaki beyaz USB’yi sakın kimseye verme! Melis yıllardır hesapları...',
      time: '23:34',
    });

    this.showSubtitle('Otoparka sıkıştım! Kuzey duvarındaki elektrik panosunu indirip garaj kapısını açmalıyım!', 4500);
    this.setObjective('Kuzey duvarındaki Elektrik Panosunu aç [E]');

    this.world.interactables.push({
      id: 'flip_fuse_box',
      labelTr: 'Elektrik Panosunu İndir & Kapıyı Aç',
      labelEn: 'Flip Fuse Box',
      position: new THREE.Vector3(16.0, -2.0, 14.4),
      radius: 2.3,
      enabled: true,
      onInteract: () => {
        this.audio.playCrowbarSmash();
        this.garageGateOpen = true;
        this.world.garageGateMesh.position.y = 1.1;
        this.world.garageLight.intensity = 0.25;
        const item = this.world.interactables.find((i) => i.id === 'flip_fuse_box');
        if (item) item.enabled = false;
        this.showSubtitle('Garaj kapısı açılıyor! Güneydeki cadde çıkışına koş!', 3800);
        this.setObjective('Açılan garaj kapısından Ana Caddeye çık');
        this.epStep = 1;
      },
    });
  }

  private setupStage7(resetPos: boolean): void {
    this.audio.setTension(1.0);
    this.audio.setPoliceSiren(true);
    this.phone.setClock('23:42');
    this.hasKnife = true;
    this.hasUsbEvidence = false;
    this.garageGateOpen = true;
    this.world.garageGateMesh.position.y = 1.1;
    this.vmKnife.visible = true;
    this.vmPhone.visible = false;
    this.intruderChasing = false;

    if (resetPos) {
      this.playerPos.set(16.0, -2.8, 26.2);
      this.yaw = Math.PI;
      this.pitch = -0.14;
    }

    this.world.policeCarGroup.visible = true;
    this.world.droppedUsbGroup.visible = true;
    this.world.melisGroup.visible = true;
    this.world.melisGroup.position.set(18.5, -2.8, 30.8);
    this.world.melisGroup.rotation.y = -Math.PI * 0.7;

    this.world.intruderGroup.visible = true;
    this.world.intruderGroup.position.set(14.5, -2.8, 31.5);
    this.world.intruderGroup.rotation.y = Math.PI;
    this.world.intruderUsb.visible = false;

    this.audio.playStinger();
    this.showSubtitle('Polis sirenleri! Hırsız kaçarken USB belleği asfalta düşürdü!', 4500);
    this.setObjective('Asfalttaki USB Belleği al [E] ve Polis Aracına ulaş');

    this.world.interactables.push(
      {
        id: 'grab_usb_evidence',
        labelTr: 'USB Belleği Al (Kanıt)',
        labelEn: 'Grab USB Drive',
        position: new THREE.Vector3(15.4, -2.75, 29.2),
        radius: 2.2,
        enabled: true,
        onInteract: () => {
          this.audio.playClick();
          this.hasUsbEvidence = true;
          this.world.droppedUsbGroup.visible = false;
          const item = this.world.interactables.find((i) => i.id === 'grab_usb_evidence');
          if (item) item.enabled = false;
          this.showSubtitle('USB bellek bende! Şimdi polis aracına ulaş!', 3200);
          this.setObjective('Polis Aracına git [E]');
        },
      },
      {
        id: 'reach_police',
        labelTr: 'Polise Teslim Et & Yüzleş',
        labelEn: 'Reach Police',
        position: new THREE.Vector3(16.0, -2.0, 33.5),
        radius: 3.0,
        enabled: true,
        onInteract: () => {
          if (document.pointerLockElement) document.exitPointerLock();
          this.choiceModalEl.classList.remove('hidden');
        },
      }
    );
  }

  resolveEnding(choice: 'police' | 'confront'): void {
    this.choiceModalEl.classList.add('hidden');
    this.hudEl.classList.add('hidden');
    this.isPlaying = false;

    const titleEl = document.getElementById('ending-title')!;
    const descEl = document.getElementById('ending-desc')!;
    const tagEl = document.getElementById('ending-tag')!;

    if (choice === 'police' && this.hasUsbEvidence) {
      tagEl.textContent = 'GERÇEK SON // ŞAFAK VAKTİ';
      titleEl.textContent = 'GERÇEKLER ORTAYA ÇIKTI';
      descEl.textContent =
        'USB belleği polise teslim ettin. Melis Abla ve suç ortağı kelepçelendi; babanın şirketindeki kirli hesaplar deşifre oldu. Güneş Sitesi’nde kâbus sona erdi.';
    } else if (choice === 'police') {
      tagEl.textContent = 'SON 2 // KURTULUŞ';
      titleEl.textContent = 'KARANLIKTAN KURTULUŞ';
      descEl.textContent =
        'Polis ekibine sağ salim ulaştın, ancak asfalta düşen USB bellek kargaşada kayboldu. Melis gözaltına alınsa da şirketteki sırlar hâlâ tam çözülmedi.';
    } else {
      tagEl.textContent = 'SON 3 // GİZLİ YÜZLEŞME';
      titleEl.textContent = '2. KİŞİ HÂLÂ DIŞARIDA';
      descEl.textContent =
        'Polis sirenleri altında Melis’in yolunu kestin. Melis gülümsedi: "Bunu tek başıma yaptığımı mı sanıyorsun Ece?" — Telefonuna bilinmeyen bir numaradan yeni bir mesaj düştü...';
    }
    this.endingScreenEl.classList.remove('hidden');
  }

  private tryInteract(): void {
    let best: { item: (typeof this.world.interactables)[0]; dist: number } | null = null;
    for (const item of this.world.interactables) {
      if (!item.enabled) continue;
      const d = this.playerPos.distanceTo(item.position);
      if (d <= item.radius && (!best || d < best.dist)) {
        best = { item, dist: d };
      }
    }
    if (best) {
      best.item.onInteract();
    }
  }

  private animate = (): void => {
    this.animFrameId = requestAnimationFrame(this.animate);
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.world.update(now / 1000, dt, this.intruderChasing);
    if (this.colorGradingPass) {
      this.colorGradingPass.uniforms['uTime'].value = now * 0.001;
    }

    if (!this.isPlaying) {
      // Live 3D Main Menu Camera Drift
      const t = now * 0.00025;
      this.camera.position.set(-3.2 + Math.sin(t) * 0.5, 1.45, -2.8 + Math.cos(t) * 0.3);
      this.camera.lookAt(-1.8, 0.72, 0.3);
    } else if (!this.isPaused && !this.isCutscene && !this.phone.opened && !this.isPeeking) {
      this.updatePlayer(dt);
      this.updateInteractPrompt();
      this.updateStoryTriggers(dt);
    }

    this.composer.render();
  };

  private updatePlayer(dt: number): void {
    if (this.keys.has('ArrowLeft')) this.yaw += 1.8 * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= 1.8 * dt;
    if (this.keys.has('ArrowUp')) this.pitch = Math.min(1.2, this.pitch + 1.4 * dt);
    if (this.keys.has('ArrowDown')) this.pitch = Math.max(-1.2, this.pitch - 1.4 * dt);

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const move = new THREE.Vector3();
    let strafe = 0;
    if (this.keys.has('KeyW')) move.add(forward);
    if (this.keys.has('KeyS')) move.sub(forward);
    if (this.keys.has('KeyD')) { move.add(right); strafe += 1; }
    if (this.keys.has('KeyA')) { move.sub(right); strafe -= 1; }

    const isMoving = move.lengthSq() > 0;
    const wantsSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const isSprinting = isMoving && wantsSprint && this.stamina > 0.05;

    if (isSprinting) {
      this.stamina = Math.max(0, this.stamina - 0.24 * dt);
    } else {
      this.stamina = Math.min(1, this.stamina + (isMoving ? 0.12 : 0.22) * dt);
    }
    this.staminaFillEl.style.width = `${Math.round(this.stamina * 100)}%`;

    if (this.stamina < 0.35) {
      this.breathTimer += dt;
      if (this.breathTimer > 0.95) {
        this.breathTimer = 0;
        this.audio.playBreath();
      }
    }

    const speed = isSprinting ? 4.4 : 2.65;
    const targetFov = isSprinting ? 77 : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 8 * dt);
      this.camera.updateProjectionMatrix();
    }

    if (isMoving) {
      move.normalize().multiplyScalar(speed * dt);
      const nx = this.playerPos.x + move.x;
      const nz = this.playerPos.z + move.z;

      if (!this.world.checkCollision(nx, this.playerPos.y, this.playerPos.z)) {
        this.playerPos.x = nx;
      }
      if (!this.world.checkCollision(this.playerPos.x, this.playerPos.y, nz)) {
        this.playerPos.z = nz;
      }

      if (this.playerPos.z > 9.3 && this.playerPos.z < 15.2 && this.playerPos.x > 4.6) {
        const t = (this.playerPos.z - 9.3) / 5.7;
        this.playerPos.y = -2.8 * Math.max(0, Math.min(1, t));
      } else if (this.playerPos.z >= 15.2) {
        this.playerPos.y = -2.8;
      } else if (this.playerPos.z <= 9.3) {
        this.playerPos.y = 0;
      }

      // Outdoor wind volume transition
      this.audio.setOutdoorWind(this.playerPos.z > 7.2);

      // Realistic Head-Bob & Surface-Aware Footsteps
      const bobSpeed = isSprinting ? 13.5 : 8.5;
      const prevSin = Math.sin(this.bobPhase);
      this.bobPhase += bobSpeed * dt;
      const currSin = Math.sin(this.bobPhase);
      this.bobOffset = currSin * (isSprinting ? 0.055 : 0.032);

      // Trigger footstep at bottom of stride
      if (prevSin >= 0 && currSin < 0) {
        const surf = this.world.getSurfaceAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
        this.audio.playFootstep(surf, isSprinting);
      }
    } else {
      this.bobOffset *= Math.max(0, 1 - 10 * dt);
    }

    // Subtle strafe camera roll & viewmodel sway decay
    const targetRoll = -strafe * 0.015;
    this.roll += (targetRoll - this.roll) * Math.min(1, 10 * dt);
    this.swayX *= Math.max(0, 1 - 10 * dt);
    this.swayY *= Math.max(0, 1 - 10 * dt);

    const idleBreath = Math.sin(performance.now() * 0.0022) * 0.004;
    this.vmKnife.position.set(0.24 + this.swayX, -0.22 + this.swayY + this.bobOffset * 0.35 + idleBreath, -0.42);
    this.vmPhone.position.set(-0.24 + this.swayX, -0.20 + this.swayY - this.bobOffset * 0.35 + idleBreath, -0.38);

    // Clamp apartment/garage/avenue bounds
    if (this.playerPos.y < -1.5) {
      this.playerPos.x = Math.max(-4.0, Math.min(22.4, this.playerPos.x));
      this.playerPos.z = Math.max(9.0, Math.min(36.5, this.playerPos.z));
      if (!this.garageGateOpen && this.playerPos.x > 9.0 && this.playerPos.z > 25.5) {
        this.playerPos.z = 25.5;
      }
    } else {
      this.playerPos.x = Math.max(-4.2, Math.min(8.6, this.playerPos.x));
      this.playerPos.z = Math.max(-4.1, Math.min(15.5, this.playerPos.z));
    }

    this.camera.position.set(this.playerPos.x, this.playerPos.y + 1.58 + this.bobOffset, this.playerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ');
  }

  private updateInteractPrompt(): void {
    let bestLabel = '';
    let bestDist = Infinity;
    for (const item of this.world.interactables) {
      if (!item.enabled) continue;
      const d = this.playerPos.distanceTo(item.position);
      if (d <= item.radius && d < bestDist) {
        bestDist = d;
        bestLabel = item.labelTr;
      }
    }
    if (bestLabel) {
      this.interactTextEl.textContent = bestLabel;
      this.interactPromptEl.classList.remove('hidden');
    } else {
      this.interactPromptEl.classList.add('hidden');
    }
  }

  private updateStoryTriggers(dt: number): void {
    if (this.stage === 1 && this.epStep === 2) {
      if (this.playerPos.x > 2.0 && this.playerPos.z < 0.2) {
        this.advanceStage(2, false);
      }
    }

    if ((this.stage === 4 || this.stage === 6) && this.intruderChasing) {
      const chaseSpeed = this.stage === 6 ? 1.35 : 1.45;
      const dir = new THREE.Vector3().subVectors(this.playerPos, this.world.intruderGroup.position);
      dir.y = 0;
      const dist = dir.length();
      if (dist > 0.1) {
        dir.normalize();
        this.world.intruderGroup.position.addScaledVector(dir, chaseSpeed * dt);
        this.world.intruderGroup.rotation.y = Math.atan2(dir.x, dir.z);
      }
      const dangerOpacity = Math.max(0, Math.min(0.85, (6.0 - dist) / 5.0));
      this.dangerVignetteEl.style.opacity = dangerOpacity.toFixed(2);
      this.heartbeatTimer += dt;
      if (this.heartbeatTimer > 0.65) {
        this.heartbeatTimer = 0;
        this.audio.playHeartbeat();
      }
      if (dist < 1.15) {
        this.dangerVignetteEl.style.opacity = '0';
        this.audio.playStinger();
        this.showSubtitle('Yakalandın! Son kontrol noktasından tekrar başlıyor...', 2600);
        this.advanceStage(this.stage, true);
      }
    } else {
      this.dangerVignetteEl.style.opacity = '0';
    }

    if (this.stage === 5 && this.epStep === 0) {
      if (this.playerPos.z > 15.8 && this.playerPos.y <= -2.5) {
        this.triggerStreetConfrontation();
      }
    }

    if (this.stage === 5 && this.epStep === 1) {
      if (this.playerPos.x > 8.8 && this.playerPos.z > 16.5) {
        this.advanceStage(6, false);
      }
    }

    if (this.stage === 6 && this.epStep === 1 && this.playerPos.z > 26.2) {
      this.advanceStage(7, false);
    }
  }
}
