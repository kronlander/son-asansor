import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createEntityRig, EntityRig, onModelsReady, setMimicFlashlightGlint, transformMimic } from './EntityBuilder';
import {
  createBrushedMetalTexture,
  createClinicWallTexture,
  createConcreteWallTexture,
  createExitSignTexture,
  createHazardWallTexture,
  createNormalMapFromTexture,
  createTileFloorTexture,
  createWallpaperTexture,
  createWetPuddleRoughnessMap,
  createWoodFloorTexture,
  createWoodPanelTexture,
} from './TextureFactory';
import { FLOOR_THEMES, FloorTheme } from './types';

/**
 * Manages the 3D Three.js environment:
 * - Claustrophobic steel/wood-paneled elevator cab
 * - Sliding double metal doors
 * - Digital floor indicator canvas texture above the doors
 * - Physical 3D red CLOSE button on the right panel
 * - Dark, foggy apartment corridor extending into -Z
 * - Flickering overhead lights, flashlight spotlight, and camera shake/look
 */
export class ElevatorScene {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;

  private cabGroup = new THREE.Group();
  private corridorGroup = new THREE.Group();
  private passengerGroup = new THREE.Group();

  private leftDoor!: THREE.Mesh;
  private rightDoor!: THREE.Mesh;
  private doorOpenAmount = 0; // 0 = closed, 1 = fully open
  private leftSideDoor!: THREE.Group;
  private rightSideDoor!: THREE.Group;
  private sideBeaconLMat!: THREE.MeshStandardMaterial;
  private sideBeaconRMat!: THREE.MeshStandardMaterial;
  private radioLedMat!: THREE.MeshStandardMaterial;
  private sideAlertL = false;
  private sideAlertR = false;
  private ashPoints!: THREE.Points;
  private leftSideOpenAmount = 0;
  private rightSideOpenAmount = 0;
  private sideLightL!: THREE.PointLight;
  private sideLightR!: THREE.PointLight;

  private cabLight!: THREE.PointLight;
  private emergencyLight!: THREE.PointLight;
  private cabTubeMat!: THREE.MeshStandardMaterial;
  private corridorLight!: THREE.PointLight;
  private corridorFarLight!: THREE.PointLight;
  private corridorBulbMat!: THREE.MeshStandardMaterial;
  private flashlight!: THREE.SpotLight;
  private closeBtnMesh!: THREE.Mesh;
  private closeBtnMat!: THREE.MeshStandardMaterial;
  private raycaster = new THREE.Raycaster();
  private onCloseBtnClick?: () => void;
  private onRepairBoxClick?: () => void;
  private repairBoxGroup = new THREE.Group();
  private gunGroup = new THREE.Group();
  private muzzleLight!: THREE.PointLight;
  private gunRecoil = 0;
  private playerX = 0;
  private playerZ = 0.48;
  private walkBob = 0;
  private gltfLoader = new GLTFLoader();
  private particles: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }> = [];
  private apartmentIntroGroup = new THREE.Group();
  private tableGunMesh = new THREE.Group();
  private doorGrabHand = new THREE.Group();
  private severedHand = new THREE.Group();
  private severedHandVel = 0;
  private repairLight!: THREE.PointLight;
  private isBrokenDown = false;
  private menuCamPhase = 0;
  private ceilingVentGrate!: THREE.Mesh;
  private ceilingBreachGroup = new THREE.Group();

  private corridorSignCanvas!: HTMLCanvasElement;
  private corridorSignCtx!: CanvasRenderingContext2D;
  private corridorSignTex!: THREE.CanvasTexture;
  private corridorWallMat!: THREE.MeshStandardMaterial;
  private corridorFloorMat!: THREE.MeshStandardMaterial;
  private wallTextures!: Record<FloorTheme, THREE.CanvasTexture>;
  private wallNormalMaps!: Record<FloorTheme, THREE.CanvasTexture>;
  private floorTextures!: Record<FloorTheme, THREE.CanvasTexture>;
  private floorNormalMaps!: Record<FloorTheme, THREE.CanvasTexture>;
  private corridorThemeLightMultiplier = 3.2;
  private themeGroups: Record<FloorTheme, THREE.Group> = {
    apartment: new THREE.Group(),
    clinic: new THREE.Group(),
    emergency: new THREE.Group(),
    abandoned: new THREE.Group(),
    basement: new THREE.Group(),
  };

  private floorDisplayCanvas!: HTMLCanvasElement;
  private floorDisplayCtx!: CanvasRenderingContext2D;
  private floorDisplayTex!: THREE.CanvasTexture;
  private lastDisplayedFloor = -1;

  private lookYaw = 0;
  private lookPitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private shakeAmount = 0;
  private cabBobPhase = 0;
  private menuMonsterRig!: EntityRig;
  private menuHauntTimer = 0;

  private readonly baseCamPos = new THREE.Vector3(0, 1.56, 0.52);

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x030407);
    this.scene.fog = new THREE.FogExp2(0x030407, 0.105);

    this.camera = new THREE.PerspectiveCamera(
      64,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.08,
      45
    );
    this.camera.position.copy(this.baseCamPos);

    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1));
    this.renderer.shadowMap.enabled = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    this.buildLights();
    this.buildElevatorCab();

    this.menuMonsterRig = createEntityRig('mimic');
    transformMimic(this.menuMonsterRig);
    setMimicFlashlightGlint(this.menuMonsterRig, true);
    this.menuMonsterRig.group.position.set(0.12, 0.0, -1.75);
    this.menuMonsterRig.group.rotation.y = -0.15;
    this.menuMonsterRig.group.scale.setScalar(0.92);
    this.menuMonsterRig.group.visible = false;
    this.scene.add(this.menuMonsterRig.group);

    onModelsReady(() => {
      const wasVisible = this.menuMonsterRig.group.visible;
      this.scene.remove(this.menuMonsterRig.group);
      this.menuMonsterRig = createEntityRig('mimic');
      transformMimic(this.menuMonsterRig);
      setMimicFlashlightGlint(this.menuMonsterRig, true);
      this.menuMonsterRig.group.position.set(0.12, 0.0, -1.75);
      this.menuMonsterRig.group.rotation.y = -0.15;
      this.menuMonsterRig.group.scale.setScalar(0.92);
      this.menuMonsterRig.group.visible = wasVisible;
      this.scene.add(this.menuMonsterRig.group);
    });
    this.buildCorridor();
    this.buildAshParticles();
    this.buildApartmentIntro();
    this.buildMonsterHands();
    this.loadBlenderProps();
    this.scene.add(this.passengerGroup);

    window.addEventListener('resize', () => this.onResize(container));
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      if (this.onCloseBtnClick) {
        const hits = this.raycaster.intersectObject(this.closeBtnMesh, false);
        if (hits.length > 0) {
          this.onCloseBtnClick();
          return;
        }
      }
      if (this.onRepairBoxClick) {
        const boxHits = this.raycaster.intersectObject(this.repairBoxGroup, true);
        if (boxHits.length > 0) {
          this.onRepairBoxClick();
        }
      }
    });
  }

  public setOnCloseButtonClick(cb: () => void): void {
    this.onCloseBtnClick = cb;
  }

  public setOnRepairBoxClick(cb: () => void): void {
    this.onRepairBoxClick = cb;
  }

  private onResize(container: HTMLElement): void {
    const w = container.clientWidth;
    const h = Math.max(1, container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private buildLights(): void {
    const hemi = new THREE.HemisphereLight(0x9fb0cc, 0x101216, 0.26);
    this.scene.add(hemi);

    this.cabLight = new THREE.PointLight(0xffdfb0, 2.2, 5.5, 1.7);
    this.cabLight.position.set(0, 2.25, 0.05);
    this.cabLight.castShadow = false;
    this.cabGroup.add(this.cabLight);

    // Dramatic doorway spill light casting elevator light into the dark hallway
    const doorSpill = new THREE.SpotLight(0xffe8c8, 3.2, 11, Math.PI / 4.2, 0.65, 1.5);
    doorSpill.position.set(0, 2.15, -0.35);
    doorSpill.target.position.set(0, 0.5, -5.5);
    this.cabGroup.add(doorSpill);
    this.cabGroup.add(doorSpill.target);

    this.emergencyLight = new THREE.PointLight(0xff1a1a, 0, 4.5, 1.6);
    this.emergencyLight.position.set(0, 2.32, -0.55);
    this.cabGroup.add(this.emergencyLight);

    this.repairLight = new THREE.PointLight(0xff5522, 0, 2.2, 1.8);
    this.repairLight.position.set(-0.78, 1.36, -0.68);
    this.cabGroup.add(this.repairLight);

    this.corridorLight = new THREE.PointLight(0xffcfa0, 1.35, 14, 1.6);
    this.corridorLight.position.set(0, 2.45, -3.5);
    this.corridorLight.castShadow = true;
    this.corridorLight.shadow.mapSize.set(512, 512);
    this.corridorLight.shadow.radius = 1.5;
    this.corridorLight.shadow.bias = -0.0005;
    this.corridorGroup.add(this.corridorLight);

    this.corridorFarLight = new THREE.PointLight(0x883322, 0.55, 12, 1.8);
    this.corridorFarLight.position.set(0, 2.3, -9.5);
    this.corridorGroup.add(this.corridorFarLight);

    // Player flashlight & 3D Shotgun Viewmodel attached to camera
    this.flashlight = new THREE.SpotLight(0xfff4dd, 0, 22, Math.PI / 5.5, 0.42, 1.1);
    this.flashlight.position.set(0.12, -0.08, 0);
    this.flashlight.target.position.set(0, -0.1, -6);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);

    this.buildShotgunViewmodel();
    this.camera.add(this.gunGroup);
    this.scene.add(this.camera);
  }

  private buildShotgunViewmodel(): void {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.85, roughness: 0.32 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2c1d, roughness: 0.65 });

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.24), steelMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.48, 12), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.018, -0.32);

    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.38, 12), steelMat);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.012, -0.27);

    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.042, 0.14), woodMat);
    pump.position.set(0, -0.014, -0.28);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.22), woodMat);
    stock.position.set(0, -0.035, 0.18);
    stock.rotation.x = 0.22;

    this.muzzleLight = new THREE.PointLight(0xffaa33, 0, 5.5);
    this.muzzleLight.position.set(0, 0.02, -0.58);

    this.gunGroup.add(receiver, barrel, magTube, pump, stock, this.muzzleLight);
    this.gunGroup.position.set(0.24, -0.22, -0.26);
    this.gunGroup.rotation.set(0.02, 0.04, 0);
  }

  public triggerGunRecoil(): void {
    this.gunRecoil = 1.0;
    this.muzzleLight.intensity = 6.5;
    this.addShake(0.15);
  }

  public spawnImpactBurst(pos: THREE.Vector3, isMonster: boolean): void {
    const color = isMonster ? 0xaa1111 : 0x991111;
    const sparkColor = isMonster ? 0xff7722 : 0xcc2222;
    for (let i = 0; i < 20; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? sparkColor : color,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.2,
        0.8 + Math.random() * 2.8,
        -1.5 - Math.random() * 4.5
      );
      this.particles.push({ mesh, vel, life: 0.55 });
    }
  }

  public setGunVisible(visible: boolean): void {
    this.gunGroup.visible = visible;
  }

  public movePlayer(dx: number, dz: number, dt: number): void {
    if (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) {
      this.walkBob += dt * 10;
    }
    this.playerX = Math.max(-0.62, Math.min(0.62, this.playerX + dx * dt * 1.45));
    this.playerZ = Math.max(-0.42, Math.min(0.68, this.playerZ + dz * dt * 1.45));
  }

  private buildAshParticles(): void {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 3.2;
      positions[i * 3 + 1] = Math.random() * 2.4;
      positions[i * 3 + 2] = 0.6 - Math.random() * 14.0;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8cfc2,
      size: 0.025,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.ashPoints = new THREE.Points(geo, mat);
    this.scene.add(this.ashPoints);
  }

  private buildApartmentIntro(): void {
    // Connected 50th-floor apartment room to the left of corridor (x = -1.5 to -5.2, z = -4.5 to -8.5)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.85 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 0.7 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 4.0), floorMat);
    floor.position.set(-3.4, -0.05, -6.5);
    this.apartmentIntroGroup.add(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 4.0), wallMat);
    ceil.position.set(-3.4, 2.65, -6.5);
    this.apartmentIntroGroup.add(ceil);

    const backW = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, 4.0), wallMat);
    backW.position.set(-5.25, 1.3, -6.5);
    this.apartmentIntroGroup.add(backW);

    const frontW = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.7, 0.15), wallMat);
    frontW.position.set(-3.4, 1.3, -4.5);
    this.apartmentIntroGroup.add(frontW);

    const farW = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.7, 0.15), wallMat);
    farW.position.set(-3.4, 1.3, -8.5);
    this.apartmentIntroGroup.add(farW);

    // Warm apartment lamp
    const aptLight = new THREE.PointLight(0xffb877, 2.6, 8, 1.4);
    aptLight.position.set(-3.3, 2.35, -6.5);
    this.apartmentIntroGroup.add(aptLight);

    // Glowing 3D TV Screen showing EAS Alert
    const tvCanvas = document.createElement('canvas');
    tvCanvas.width = 512;
    tvCanvas.height = 256;
    const tctx = tvCanvas.getContext('2d')!;
    tctx.fillStyle = '#07090f';
    tctx.fillRect(0, 0, 512, 256);
    tctx.fillStyle = '#cc1a1a';
    tctx.fillRect(0, 0, 512, 46);
    tctx.fillStyle = '#ffffff';
    tctx.font = 'bold 24px monospace';
    tctx.textAlign = 'center';
    tctx.fillText('⚠ ACİL DURUM YAYINI ⚠', 256, 32);
    tctx.fillStyle = '#ffd166';
    tctx.font = 'bold 20px monospace';
    tctx.fillText('BİNADA TAKLİTÇİ VAKALARI!', 256, 102);
    tctx.fillStyle = '#dbe4f0';
    tctx.font = '18px monospace';
    tctx.fillText('TÜFEĞİNİ AL VE 50. KAT', 256, 152);
    tctx.fillText('ASANSÖRÜNE KOŞ!', 256, 184);

    // Glowing 3D TV Screen aligned cleanly in front of tv_unit.glb monitor
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 0.56),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tvCanvas) })
    );
    tvScreen.position.set(-4.68, 1.02, -6.5);
    tvScreen.rotation.y = Math.PI / 2;
    this.apartmentIntroGroup.add(tvScreen);

    // Furnish the 50th-floor apartment using our existing Blender GLB assets!
    const addAptProp = (url: string, pos: [number, number, number], rotY: number, scale: number) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const obj = gltf.scene;
          obj.position.set(...pos);
          obj.rotation.y = rotY;
          obj.scale.setScalar(scale);
          this.apartmentIntroGroup.add(obj);
        },
        undefined,
        () => {}
      );
    };
    addAptProp('/models/tv_unit.glb', [-4.95, 0.0, -6.5], Math.PI / 2, 1.2);
    addAptProp('/models/sofa.glb', [-2.2, 0.0, -6.8], -Math.PI / 2, 0.95);
    addAptProp('/models/bookshelf.glb', [-4.8, 0.0, -8.1], 0, 0.95);
    addAptProp('/models/window_curtain.glb', [-3.4, 0.6, -8.4], 0, 1.0);
    addAptProp('/models/wall_frame.glb', [-4.95, 1.65, -5.2], Math.PI / 2, 1.0);
    addAptProp('/models/ceiling_lamp.glb', [-3.3, 2.55, -6.5], 0, 1.1);

    // Pickup Shotgun on table inside apartment
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x262930, metalness: 0.85, roughness: 0.3 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2c1d, roughness: 0.65 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 1.1), woodMat);
    table.position.set(-3.2, 0.36, -5.2);
    this.apartmentIntroGroup.add(table);

    const gBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.62, 10), steelMat);
    gBar.rotation.z = Math.PI / 2;
    const gStock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.05), woodMat);
    gStock.position.set(-0.26, -0.02, 0);
    this.tableGunMesh.add(gBar, gStock);
    this.tableGunMesh.position.set(-3.2, 0.76, -5.2);
    this.tableGunMesh.rotation.y = 0.4;
    this.apartmentIntroGroup.add(this.tableGunMesh);

    this.apartmentIntroGroup.visible = false;
    this.scene.add(this.apartmentIntroGroup);
  }

  private buildMonsterHands(): void {
    const fleshMat = new THREE.MeshStandardMaterial({ color: 0x5c524d, roughness: 0.5 });
    const clawMat = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.4 });
    const makeHand = (target: THREE.Group) => {
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.16), fleshMat);
      target.add(palm);
      for (let i = -2; i <= 2; i++) {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.025, 0.12), clawMat);
        finger.position.set(i * 0.028, -0.01, 0.11);
        finger.rotation.x = 0.35;
        target.add(finger);
      }
    };
    makeHand(this.doorGrabHand);
    this.doorGrabHand.position.set(0.06, 1.25, -0.94);
    this.doorGrabHand.visible = false;
    this.cabGroup.add(this.doorGrabHand);

    makeHand(this.severedHand);
    this.severedHand.visible = false;
    this.cabGroup.add(this.severedHand);
  }

  public setDoorGrabHandVisible(visible: boolean): void {
    this.doorGrabHand.visible = visible;
    if (visible) {
      this.doorGrabHand.position.y = 1.22 + Math.sin(this.cabBobPhase * 0.9) * 0.03;
    }
  }

  public triggerSeveredHand(): void {
    this.doorGrabHand.visible = false;
    this.severedHand.visible = true;
    this.severedHand.position.set(0.06, 1.2, -0.82);
    this.severedHand.rotation.set(0.4, 0.7, 0.3);
    this.severedHandVel = 0;
    this.spawnImpactBurst(new THREE.Vector3(0.06, 1.2, -0.85), true);
  }

  public setApartmentIntroVisible(visible: boolean): void {
    this.apartmentIntroGroup.visible = visible;
    if (visible) {
      this.tableGunMesh.visible = true;
    }
  }

  /** Connected 3D sequence: Watch TV in 50th-floor apartment -> Grab gun -> Run out into corridor -> Board elevator */
  public setCinematicApartmentRun(t: number): boolean {
    const c = Math.max(0, Math.min(1, t));
    let pickedUpGun = false;

    if (c < 0.40) {
      // Looking cleanly at the centered EAS TV & furnished apartment
      this.playerX = -2.75;
      this.playerZ = -6.5;
      this.lookYaw = Math.PI / 2;
      this.targetYaw = Math.PI / 2;
      this.lookPitch = -0.06;
      this.targetPitch = -0.06;
      this.setDoorOpenAmount(1.0);
    } else if (c < 0.58) {
      // Walk over to the table to grab the shotgun
      const k = (c - 0.40) / 0.18;
      this.playerX = -2.75 - k * 0.35;
      this.playerZ = -6.5 + k * 1.15;
      this.lookYaw = Math.PI / 2 - k * (Math.PI * 0.65);
      this.targetYaw = this.lookYaw;
      this.lookPitch = -0.14;
      this.targetPitch = -0.14;
      this.walkBob += 0.11;
      if (k > 0.72) {
        this.tableGunMesh.visible = false;
        pickedUpGun = true;
      }
    } else if (c < 0.86) {
      // Run out of apartment into corridor and board the 50th floor elevator
      pickedUpGun = true;
      this.tableGunMesh.visible = false;
      this.lookPitch = -0.03;
      this.targetPitch = -0.03;
      const k = (c - 0.58) / 0.28;
      if (k < 0.42) {
        const sub = k / 0.42;
        this.playerX = -3.1 + sub * 3.1;
        this.playerZ = -5.35 + sub * 0.35;
        this.lookYaw = -Math.PI / 2;
      } else {
        const sub = (k - 0.42) / 0.58;
        this.playerX = 0;
        this.playerZ = -5.0 + sub * 5.48;
        this.lookYaw = Math.PI;
      }
      this.targetYaw = this.lookYaw;
      this.walkBob += 0.16;
      this.setDoorOpenAmount(1.0);
    } else {
      // Turn around inside cab as doors close
      pickedUpGun = true;
      const k = (c - 0.86) / 0.14;
      this.playerX = 0;
      this.playerZ = 0.48;
      this.lookYaw = Math.PI * (1 - k);
      this.targetYaw = this.lookYaw;
      this.lookPitch = 0;
      this.targetPitch = 0;
      this.setDoorOpenAmount(1 - k);
    }
    return pickedUpGun;
  }

  public resetPlayerPosition(): void {
    this.playerX = 0;
    this.playerZ = 0.48;
  }

  /** Smoothly closes the elevator doors from inside the cab after EAS broadcast */
  public setCinematicBoarding(t: number): void {
    const clamped = Math.max(0, Math.min(1, t));
    this.playerX = 0;
    this.playerZ = 0.48;
    this.lookYaw = 0;
    this.targetYaw = 0;
    this.setDoorOpenAmount(1 - clamped);
  }

  public focusRepairBox(): void {
    // Keep player seated at fixed cab position; only pan head toward fuse box
    this.targetYaw = 0.65;
    this.targetPitch = -0.05;
  }

  private buildElevatorCab(): void {
    const woodTex = createWoodPanelTexture();
    const metalTex = createBrushedMetalTexture();

    const wallMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      bumpMap: woodTex,
      bumpScale: 0.015,
      roughness: 0.68,
      metalness: 0.15,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      bumpMap: metalTex,
      bumpScale: 0.01,
      color: 0x3b4048,
      roughness: 0.36,
      metalness: 0.82,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1a1c20,
      roughness: 0.85,
      metalness: 0.2,
    });

    // Cab floor (width 2.2, depth 2.1, centered at z = 0.05)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 2.1), floorMat);
    floor.position.set(0, -0.05, 0.05);
    floor.receiveShadow = true;
    this.cabGroup.add(floor);

    // Ceiling
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 2.1), trimMat);
    ceiling.position.set(0, 2.45, 0.05);
    this.cabGroup.add(ceiling);

    // Ceiling Emergency Vent Grate & Breach Intruder
    this.ceilingVentGrate = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.04, 0.54),
      new THREE.MeshStandardMaterial({ color: 0x15181d, metalness: 0.8, roughness: 0.35 })
    );
    this.ceilingVentGrate.position.set(0, 2.39, -0.35);
    this.cabGroup.add(this.ceilingVentGrate);

    this.gltfLoader.load('/models/monster_mimic_form.glb', (gltf) => {
      const m = gltf.scene;
      // Flip upside-down hanging from ceiling vent
      m.rotation.x = Math.PI * 0.88;
      m.position.set(0, 2.05, -0.35);
      this.ceilingBreachGroup.add(m);
    });
    this.ceilingBreachGroup.position.y = 1.4; // Hidden above ceiling initially
    this.ceilingBreachGroup.visible = false;
    this.cabGroup.add(this.ceilingBreachGroup);

    // Overhead fluorescent tube
    this.cabTubeMat = new THREE.MeshStandardMaterial({
      color: 0xffeacc,
      emissive: 0xffd7a0,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.16), this.cabTubeMat);
    tube.position.set(0, 2.38, 0.05);
    this.cabGroup.add(tube);

    // Left & Right walls with compact Side Barred-Gate cutouts (z = -0.34 to +0.18, height 1.55)
    const lBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.92), wallMat);
    lBack.position.set(-1.1, 1.2, 0.64);
    const lFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.66), wallMat);
    lFront.position.set(-1.1, 1.2, -0.67);
    const lTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.90, 0.56), trimMat);
    lTop.position.set(-1.1, 2.00, -0.08);
    this.cabGroup.add(lBack, lFront, lTop);

    const rBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.92), wallMat);
    rBack.position.set(1.1, 1.2, 0.64);
    const rFront = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.45, 0.66), wallMat);
    rFront.position.set(1.1, 1.2, -0.67);
    const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.90, 0.56), trimMat);
    rTop.position.set(1.1, 2.00, -0.08);
    this.cabGroup.add(rBack, rFront, rTop);

    // Compact Sliding Iron Barred Gates ("Parmaklık") at x = -1.03 and x = +1.03, z = -0.08
    const sideBarMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      color: 0x6f7782,
      metalness: 0.85,
      roughness: 0.3,
    });
    const buildBarredGate = (xPos: number): THREE.Group => {
      const gate = new THREE.Group();
      gate.position.set(xPos, 0, -0.08);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.54), sideBarMat);
      topBar.position.set(0, 1.52, 0);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.04, 0.54), sideBarMat);
      midBar.position.set(0, 0.78, 0);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.54), sideBarMat);
      botBar.position.set(0, 0.03, 0);
      gate.add(topBar, midBar, botBar);
      for (const bz of [-0.21, -0.105, 0, 0.105, 0.21]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.52, 8), sideBarMat);
        rod.position.set(0, 0.77, bz);
        gate.add(rod);
      }
      return gate;
    };
    this.leftSideDoor = buildBarredGate(-1.03);
    this.cabGroup.add(this.leftSideDoor);

    this.rightSideDoor = buildBarredGate(1.03);
    this.cabGroup.add(this.rightSideDoor);

    // Side-gate warning beacons above left & right barred gates
    this.sideBeaconLMat = new THREE.MeshStandardMaterial({
      color: 0x3a1010,
      emissive: 0xff1e1e,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const beaconL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), this.sideBeaconLMat);
    beaconL.position.set(-1.03, 1.66, -0.08);
    this.cabGroup.add(beaconL);

    this.sideBeaconRMat = new THREE.MeshStandardMaterial({
      color: 0x3a1010,
      emissive: 0xff1e1e,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const beaconR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.14), this.sideBeaconRMat);
    beaconR.position.set(1.03, 1.66, -0.08);
    this.cabGroup.add(beaconR);

    // Compact FNAF operator desk ledge & 3D Radio unit in front of cab seat
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.24), trimMat);
    desk.position.set(0, 0.86, -0.82);
    this.cabGroup.add(desk);

    const radioBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, 0.07),
      new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.5, metalness: 0.6 })
    );
    radioBody.position.set(-0.42, 0.95, -0.80);
    radioBody.rotation.y = 0.25;
    const radioAntenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.007, 0.14, 6),
      sideBarMat
    );
    radioAntenna.position.set(-0.45, 1.08, -0.81);
    this.radioLedMat = new THREE.MeshStandardMaterial({
      color: 0x38d387,
      emissive: 0x38d387,
      emissiveIntensity: 1.4,
    });
    const radioLed = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.018, 0.015), this.radioLedMat);
    radioLed.position.set(-0.41, 0.98, -0.76);
    this.cabGroup.add(radioBody, radioAntenna, radioLed);

    // Dim side alcoves outside left & right doors
    const alcoveMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.9 });
    const alcoveL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 1.6), alcoveMat);
    alcoveL.position.set(-2.45, 1.25, 0.02);
    const alcoveR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 1.6), alcoveMat);
    alcoveR.position.set(2.45, 1.25, 0.02);
    // Keep alcoves hollow visually by using floor/back/ceiling planes
    this.cabGroup.remove(alcoveL, alcoveR);
    const sideFloorL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.4), alcoveMat);
    sideFloorL.position.set(-2.5, -0.05, 0.02);
    const sideBackL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.5, 1.4), alcoveMat);
    sideBackL.position.set(-3.8, 1.25, 0.02);
    this.sideLightL = new THREE.PointLight(0xffaa66, 1.2, 5.5, 1.6);
    this.sideLightL.position.set(-2.1, 2.1, 0.02);
    this.cabGroup.add(sideFloorL, sideBackL, this.sideLightL);

    const sideFloorR = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.4), alcoveMat);
    sideFloorR.position.set(2.5, -0.05, 0.02);
    const sideBackR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.5, 1.4), alcoveMat);
    sideBackR.position.set(3.8, 1.25, 0.02);
    this.sideLightR = new THREE.PointLight(0xffaa66, 1.2, 5.5, 1.6);
    this.sideLightR.position.set(2.1, 2.1, 0.02);
    this.cabGroup.add(sideFloorR, sideBackR, this.sideLightR);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.45, 0.1), wallMat);
    backWall.position.set(0, 1.2, 1.1);
    this.cabGroup.add(backWall);

    // Handrails
    const railMat = new THREE.MeshStandardMaterial({ color: 0x8a8f99, metalness: 0.85, roughness: 0.28 });
    const leftRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 12), railMat);
    leftRail.rotation.x = Math.PI / 2;
    leftRail.position.set(-0.98, 0.92, 0.08);
    this.cabGroup.add(leftRail);

    const rightRail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 12), railMat);
    rightRail.rotation.x = Math.PI / 2;
    rightRail.position.set(0.98, 0.92, 0.08);
    this.cabGroup.add(rightRail);

    // Front doorway frame (at z = -1.0)
    const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.45, 0.14), trimMat);
    leftJamb.position.set(-0.88, 1.2, -1.0);
    this.cabGroup.add(leftJamb);

    const rightJamb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.45, 0.14), trimMat);
    rightJamb.position.set(0.88, 1.2, -1.0);
    this.cabGroup.add(rightJamb);

    const header = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.16), trimMat);
    header.position.set(0, 2.25, -1.0);
    this.cabGroup.add(header);

    // Digital floor display above the doors
    this.floorDisplayCanvas = document.createElement('canvas');
    this.floorDisplayCanvas.width = 256;
    this.floorDisplayCanvas.height = 128;
    this.floorDisplayCtx = this.floorDisplayCanvas.getContext('2d')!;
    this.floorDisplayTex = new THREE.CanvasTexture(this.floorDisplayCanvas);

    const displayPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.48, 0.24),
      new THREE.MeshBasicMaterial({ map: this.floorDisplayTex })
    );
    displayPlane.position.set(0, 2.24, -0.915);
    this.cabGroup.add(displayPlane);
    this.updateFloorDisplay(50, false);

    // Sliding Steel Doors (opening width: 1.32 total, each door 0.68 wide)
    const doorNormal = createNormalMapFromTexture(metalTex, 1.8);
    const doorMat = new THREE.MeshStandardMaterial({
      map: metalTex,
      normalMap: doorNormal,
      normalScale: new THREE.Vector2(0.7, 0.7),
      color: 0x868d96,
      metalness: 0.84,
      roughness: 0.26,
    });
    this.leftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.06, 0.05), doorMat);
    this.leftDoor.position.set(-0.34, 1.03, -0.96);
    this.leftDoor.castShadow = true;
    this.leftDoor.receiveShadow = true;
    this.cabGroup.add(this.leftDoor);

    this.rightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.06, 0.05), doorMat);
    this.rightDoor.position.set(0.34, 1.03, -0.96);
    this.rightDoor.castShadow = true;
    this.rightDoor.receiveShadow = true;
    this.cabGroup.add(this.rightDoor);

    // Physical 3D Realistic Elevator Button Panel on right jamb
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.58, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x22262d, metalness: 0.85, roughness: 0.25 })
    );
    panel.position.set(0.84, 1.18, -0.92);
    this.cabGroup.add(panel);

    // Small glowing floor button matrix on panel
    const dotGeo = new THREE.BoxGeometry(0.024, 0.02, 0.012);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x555c68 });
    const activeDotMat = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        const b = new THREE.Mesh(dotGeo, r === 1 && c === 1 ? activeDotMat : dotMat);
        b.position.set(0.79 + c * 0.048, 1.38 - r * 0.042, -0.898);
        this.cabGroup.add(b);
      }
    }

    // Center rubber door seal on left door edge
    const seal = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 2.06, 0.056),
      new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 0.9 })
    );
    seal.position.set(0.335, 0, 0);
    this.leftDoor.add(seal);

    this.closeBtnMat = new THREE.MeshStandardMaterial({
      color: 0xcc2222,
      emissive: 0xaa1111,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    this.closeBtnMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.03, 18), this.closeBtnMat);
    this.closeBtnMesh.rotation.x = Math.PI / 2;
    this.closeBtnMesh.position.set(0.84, 1.02, -0.895);
    this.cabGroup.add(this.closeBtnMesh);

    this.scene.add(this.cabGroup);
  }

  private buildCorridor(): void {
    const wallTex = createWallpaperTexture();
    const clinicTex = createClinicWallTexture();
    const hazardTex = createHazardWallTexture();
    const concreteTex = createConcreteWallTexture();
    const tileTex = createTileFloorTexture();
    const woodFloorTex = createWoodFloorTexture();

    this.wallTextures = {
      apartment: wallTex,
      clinic: clinicTex,
      emergency: hazardTex,
      abandoned: concreteTex,
      basement: concreteTex,
    };
    this.wallNormalMaps = {
      apartment: createNormalMapFromTexture(wallTex, 1.6),
      clinic: createNormalMapFromTexture(clinicTex, 2.4),
      emergency: createNormalMapFromTexture(hazardTex, 2.0),
      abandoned: createNormalMapFromTexture(concreteTex, 2.6),
      basement: createNormalMapFromTexture(concreteTex, 2.6),
    };
    this.floorTextures = {
      apartment: woodFloorTex,
      clinic: tileTex,
      emergency: tileTex,
      abandoned: tileTex,
      basement: tileTex,
    };
    const tileNorm = createNormalMapFromTexture(tileTex, 2.2);
    this.floorNormalMaps = {
      apartment: createNormalMapFromTexture(woodFloorTex, 1.8),
      clinic: tileNorm,
      emergency: tileNorm,
      abandoned: tileNorm,
      basement: tileNorm,
    };

    this.corridorWallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      normalMap: this.wallNormalMaps.apartment,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.78,
      metalness: 0.06,
    });
    this.corridorFloorMat = new THREE.MeshStandardMaterial({
      map: woodFloorTex,
      normalMap: this.floorNormalMaps.apartment,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.42,
      metalness: 0.16,
    });
    const wallMat = this.corridorWallMat;
    const floorMat = this.corridorFloorMat;
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x141518,
      roughness: 0.95,
    });

    // Corridor extends from z = -1.05 to z = -17.0
    const length = 16.5;
    const centerZ = -1.05 - length / 2;

    const floor = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, length), floorMat);
    floor.position.set(0, -0.05, centerZ);
    floor.receiveShadow = true;
    this.corridorGroup.add(floor);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, length), ceilingMat);
    ceiling.position.set(0, 2.65, centerZ);
    this.corridorGroup.add(ceiling);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, length), wallMat);
    leftWall.position.set(-1.5, 1.3, centerZ);
    leftWall.receiveShadow = true;
    this.corridorGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.7, length), wallMat);
    rightWall.position.set(1.5, 1.3, centerZ);
    rightWall.receiveShadow = true;
    this.corridorGroup.add(rightWall);

    // End wall of corridor
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.7, 0.2), wallMat);
    endWall.position.set(0, 1.3, -17.4);
    this.corridorGroup.add(endWall);

    // Repeating pillars / apartment doors along the corridor for depth
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x191412, roughness: 0.85 });
    for (let z = -3.5; z >= -15.5; z -= 4.0) {
      const lPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.65, 0.24), doorFrameMat);
      lPillar.position.set(-1.38, 1.3, z);
      this.corridorGroup.add(lPillar);

      const rPillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.65, 0.24), doorFrameMat);
      rPillar.position.set(1.38, 1.3, z);
      this.corridorGroup.add(rPillar);

      // Apartment side doors
      const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.05, 0.9), doorFrameMat);
      sideDoor.position.set(z % 8 === -3.5 ? -1.42 : 1.42, 1.02, z - 1.5);
      this.corridorGroup.add(sideDoor);
    }

    // Hanging flickering light bulb in corridor
    this.corridorBulbMat = new THREE.MeshStandardMaterial({
      color: 0xddeeff,
      emissive: 0xbcd4ff,
      emissiveIntensity: 1.5,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), this.corridorBulbMat);
    bulb.position.set(0, 2.52, -4.5);
    this.corridorGroup.add(bulb);

    // Ceiling pipe running down the corridor
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, metalness: 0.75, roughness: 0.4 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, length, 10), pipeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(-1.15, 2.48, centerZ);
    this.corridorGroup.add(pipe);

    // Glowing green ÇIKIŞ sign at the far end
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.3),
      new THREE.MeshBasicMaterial({ map: createExitSignTexture() })
    );
    exitSign.position.set(0, 2.25, -15.8);
    this.corridorGroup.add(exitSign);

    // Painted floor plaque on the corridor wall
    this.corridorSignCanvas = document.createElement('canvas');
    this.corridorSignCanvas.width = 256;
    this.corridorSignCanvas.height = 128;
    this.corridorSignCtx = this.corridorSignCanvas.getContext('2d')!;
    this.corridorSignTex = new THREE.CanvasTexture(this.corridorSignCanvas);
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.38),
      new THREE.MeshBasicMaterial({ map: this.corridorSignTex })
    );
    plaque.position.set(-1.41, 1.55, -4.2);
    plaque.rotation.y = Math.PI / 2;
    this.corridorGroup.add(plaque);
    this.updateCorridorPlaque(50);

    this.scene.add(this.corridorGroup);
  }

  public updateCorridorPlaque(floor: number): void {
    const ctx = this.corridorSignCtx;
    ctx.fillStyle = '#1b1d19';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#3f443b';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.fillStyle = '#c8cbb8';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`KAT ${floor}`, 128, 66);
    this.corridorSignTex.needsUpdate = true;
  }

  public updateFloorDisplay(floor: number, danger = false): void {
    const rounded = Math.max(1, Math.min(100, Math.round(floor)));
    if (rounded === this.lastDisplayedFloor && !danger) return;
    this.lastDisplayedFloor = rounded;

    const ctx = this.floorDisplayCtx;
    ctx.fillStyle = '#090b0d';
    ctx.fillRect(0, 0, 256, 128);

    ctx.strokeStyle = '#2b3038';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 248, 120);

    ctx.fillStyle = danger ? '#ff2a2a' : '#ff6b2b';
    ctx.font = rounded >= 100 ? 'bold 64px monospace' : 'bold 76px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = rounded < 10 ? `0${rounded}` : `${rounded}`;
    ctx.fillText(text, 128, 66);

    this.floorDisplayTex.needsUpdate = true;
  }

  public setFogDensity(density: number): void {
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = density;
    }
  }

  public setDoorOpenAmount(amount: number): void {
    this.doorOpenAmount = Math.max(0, Math.min(1, amount));
    // Slide doors outward
    const offset = this.doorOpenAmount * 0.63;
    this.leftDoor.position.x = -0.34 - offset;
    this.rightDoor.position.x = 0.34 + offset;
  }

  public getDoorOpenAmount(): number {
    return this.doorOpenAmount;
  }

  public setSideDoorOpen(side: 'left' | 'right', amount: number): void {
    const clamped = Math.max(0, Math.min(1, amount));
    if (side === 'left') {
      this.leftSideOpenAmount = clamped;
      this.leftSideDoor.position.y = clamped * 1.52; // Compact barred gate slides upward
    } else {
      this.rightSideOpenAmount = clamped;
      this.rightSideDoor.position.y = clamped * 1.52;
    }
  }

  public getSideDoorOpen(side: 'left' | 'right'): number {
    return side === 'left' ? this.leftSideOpenAmount : this.rightSideOpenAmount;
  }

  public setSideBeacon(side: 'left' | 'right', active: boolean): void {
    if (side === 'left') this.sideAlertL = active;
    else this.sideAlertR = active;
  }

  public setRadioLed(warning: boolean): void {
    if (!this.radioLedMat) return;
    this.radioLedMat.color.setHex(warning ? 0xff4a2a : 0x38d387);
    this.radioLedMat.emissive.setHex(warning ? 0xff4a2a : 0x38d387);
    this.radioLedMat.emissiveIntensity = warning ? 2.6 : 1.4;
  }

  public applyFloorTheme(floor: number): FloorTheme {
    let theme: FloorTheme = 'apartment';
    if (floor <= 7) theme = 'basement';
    else if (floor <= 17) theme = 'abandoned';
    else if (floor <= 27) theme = 'emergency';
    else if (floor <= 37) theme = 'clinic';

    const cfg = FLOOR_THEMES[theme];
    this.scene.background = new THREE.Color(cfg.fogColor);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(cfg.fogColor);
    }
    this.corridorLight.color.setHex(cfg.lightColor);
    this.corridorFarLight.color.setHex(cfg.farLightColor);
    this.corridorBulbMat.color.setHex(cfg.lightColor);
    this.corridorBulbMat.emissive.setHex(cfg.lightColor);
    this.corridorWallMat.color.setHex(cfg.wallTint);
    this.corridorWallMat.map = this.wallTextures[theme];
    this.corridorWallMat.normalMap = this.wallNormalMaps[theme];
    this.corridorWallMat.needsUpdate = true;

    this.corridorFloorMat.color.setHex(cfg.floorTint);
    this.corridorFloorMat.map = this.floorTextures[theme];
    this.corridorFloorMat.normalMap = this.floorNormalMaps[theme];
    this.corridorFloorMat.needsUpdate = true;

    this.corridorThemeLightMultiplier = cfg.lightIntensity;

    (Object.keys(this.themeGroups) as FloorTheme[]).forEach((k) => {
      this.themeGroups[k].visible = k === theme;
    });
    return theme;
  }

  public setFlashlight(on: boolean): void {
    this.flashlight.intensity = on ? 10.5 : 0;
  }

  public setCloseButtonPressed(pressed: boolean): void {
    this.closeBtnMesh.position.z = pressed ? -0.91 : -0.895;
    this.closeBtnMat.emissiveIntensity = pressed ? 2.6 : 1.2;
  }

  public setMouseLook(normX: number, normY: number): void {
    // Wide FNAF-style head pan: lets you look at Left Door (-1.25), Front (0), or Right Door (+1.25)
    this.targetYaw = -normX * 1.28;
    this.targetPitch = -normY * 0.22;
  }

  public setHeadYaw(yaw: number): void {
    this.targetYaw = Math.max(-1.42, Math.min(1.42, yaw));
  }

  public getHeadYaw(): number {
    return this.targetYaw;
  }

  public addShake(amount: number): void {
    this.shakeAmount = Math.min(0.22, Math.max(this.shakeAmount, amount));
  }

  public addPassengerToCab(mesh: THREE.Group, slotIndex: number): void {
    // Place rescued passengers behind/beside the seated camera so front & side doors stay unobstructed
    const slots: Array<[number, number, number]> = [
      [-0.76, 0, 0.74],
      [0.76, 0, 0.74],
      [-0.46, 0, 0.84],
      [0.46, 0, 0.84],
      [-0.82, 0, 0.46],
      [0.82, 0, 0.46],
      [-0.18, 0, 0.88],
      [0.18, 0, 0.88],
    ];
    const [x, y, z] = slots[slotIndex % slots.length];
    mesh.position.set(x, y, z);
    mesh.rotation.y = x < 0 ? 0.25 : -0.25;
    mesh.scale.setScalar(0.84);
    this.passengerGroup.add(mesh);
  }

  public clearPassengers(): void {
    while (this.passengerGroup.children.length > 0) {
      this.passengerGroup.remove(this.passengerGroup.children[0]);
    }
  }

  private loadBlenderProps(): void {
    const placeModel = (
      url: string,
      parent: THREE.Group,
      pos: [number, number, number],
      rotY: number,
      scale: number
    ) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const obj = gltf.scene;
          obj.position.set(...pos);
          obj.rotation.y = rotY;
          obj.scale.setScalar(scale);
          obj.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          parent.add(obj);
        },
        undefined,
        () => {
          // Silently ignore if a model fails to load
        }
      );
    };

    // Custom Blender 3D Repair / Fuse Box mounted vertically on front-left solid wall (clear of side gate)
    this.repairBoxGroup.position.set(-1.03, 1.36, -0.68);
    this.repairBoxGroup.rotation.z = -Math.PI / 2;
    this.cabGroup.add(this.repairBoxGroup);
    placeModel('/models/elevator_repair_box.glb', this.repairBoxGroup, [0, 0, 0], 0, 0.9);
    // Security camera in upper right corner of cab
    placeModel('/models/security_cam.glb', this.cabGroup, [0.92, 2.22, -0.78], -Math.PI * 0.75, 0.75);

    // Corridor Blender 3D props (shared + per-theme distinct props!)
    placeModel('/models/corridor_cage_lamp.glb', this.corridorGroup, [0.0, 2.62, -4.5], 0, 1.0);
    placeModel('/models/corridor_cage_lamp.glb', this.corridorGroup, [0.0, 2.62, -10.5], 0, 1.0);
    placeModel('/models/apartment_door.glb', this.corridorGroup, [0.0, 0.0, -16.9], 0, 1.0);

    Object.values(this.themeGroups).forEach((g) => this.corridorGroup.add(g));

    // Apartment theme props
    placeModel('/models/coat_rack.glb', this.themeGroups.apartment, [-1.18, 0.0, -6.2], 0.4, 0.95);
    placeModel('/models/shoes_mat.glb', this.themeGroups.apartment, [-1.05, 0.01, -5.0], Math.PI / 2, 1.0);
    placeModel('/models/radiator.glb', this.themeGroups.apartment, [1.28, 0.0, -5.8], -Math.PI / 2, 0.9);
    placeModel('/models/wall_frame.glb', this.themeGroups.apartment, [1.4, 1.45, -4.2], -Math.PI / 2, 1.1);

    // Clinic theme props
    placeModel('/models/coffee_table.glb', this.themeGroups.clinic, [1.05, 0.0, -6.4], 0, 0.9);
    placeModel('/models/ceiling_lamp.glb', this.themeGroups.clinic, [0.0, 2.55, -7.2], 0, 1.2);

    // Emergency & Abandoned & Basement props
    placeModel('/models/storage_crate.glb', this.themeGroups.emergency, [-1.1, 0.0, -7.2], 0.3, 0.9);
    placeModel('/models/storage_crate.glb', this.themeGroups.abandoned, [-1.12, 0.0, -6.6], 0.55, 1.0);
    placeModel('/models/storage_crate.glb', this.themeGroups.abandoned, [1.08, 0.0, -8.5], -0.4, 0.85);
    placeModel('/models/storage_crate.glb', this.themeGroups.basement, [-1.1, 0.0, -5.8], 0.2, 1.1);
    placeModel('/models/radiator.glb', this.themeGroups.basement, [1.28, 0.0, -7.5], -Math.PI / 2, 1.0);
  }

  public setBreakdownState(broken: boolean): void {
    this.isBrokenDown = broken;
    if (!broken) {
      this.repairLight.intensity = 0;
    }
  }

  public setCeilingBreachAmount(amount: number, isGiant = false): void {
    if (amount <= 0.01) {
      this.ceilingBreachGroup.visible = false;
      this.ceilingBreachGroup.scale.setScalar(1.0);
      this.ceilingVentGrate.rotation.z = 0;
      this.ceilingVentGrate.position.y = 2.39;
      return;
    }
    this.ceilingBreachGroup.visible = true;
    this.ceilingBreachGroup.scale.setScalar(isGiant ? 1.85 : 1.0);
    this.ceilingBreachGroup.position.y = 1.25 - amount * 1.25;
    this.ceilingVentGrate.rotation.z = amount * 0.65;
    this.ceilingVentGrate.position.y = 2.39 - amount * 0.18;
  }

  public setDangerEmergency(level: number, time: number): void {
    if (level <= 0.1) {
      this.emergencyLight.intensity = 0;
      return;
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    this.emergencyLight.intensity = level * (1.2 + pulse * 2.2);
  }

  public update(
    dt: number,
    isMoving: boolean,
    flickerIntensity: number,
    baseCorridorLight: number,
    isMenu = false
  ): void {
    // Subtle passenger breathing inside cab
    this.passengerGroup.children.forEach((p, idx) => {
      p.position.y = Math.sin(this.cabBobPhase * 0.25 + idx * 1.7) * 0.012;
    });
    // Smooth camera look or cinematic menu sway + FNAF-style monster haunt inside cab
    if (isMenu) {
      this.menuCamPhase += dt * 0.45;
      this.menuHauntTimer += dt;
      this.lookYaw = Math.sin(this.menuCamPhase) * 0.14;
      this.lookPitch = Math.cos(this.menuCamPhase * 0.7) * 0.04;
      this.setDoorOpenAmount(0.38 + Math.max(0, Math.sin(this.menuHauntTimer * 0.9)) * 0.1);

      const cycle = this.menuHauntTimer % 6.0;
      const showHaunt =
        (cycle > 1.8 && cycle < 3.8) ||
        (cycle > 4.6 && cycle < 5.05);
      this.menuMonsterRig.group.visible = showHaunt;
      if (showHaunt) {
        this.menuMonsterRig.group.position.z = cycle > 4.6 ? -1.48 : -1.78;
        const parts = this.menuMonsterRig.monsterParts;
        if (parts?.head) {
          parts.head.rotation.z = (Math.random() - 0.5) * 0.34;
          parts.head.rotation.y = (Math.random() - 0.5) * 0.22;
        }
        if (parts?.armL) parts.armL.rotation.x = -0.95 + Math.sin(this.menuHauntTimer * 18) * 0.14;
        if (parts?.armR) parts.armR.rotation.x = -0.95 - Math.sin(this.menuHauntTimer * 18) * 0.14;
        this.emergencyLight.intensity = Math.random() < 0.6 ? 2.8 : 0.4;
      } else {
        this.emergencyLight.intensity = 0;
      }
    } else {
      this.menuMonsterRig.group.visible = false;
      this.lookYaw += (this.targetYaw - this.lookYaw) * Math.min(1, dt * 8);
      this.lookPitch += (this.targetPitch - this.lookPitch) * Math.min(1, dt * 8);
    }

    // Subtle elevator rattle when descending
    let bobY = 0;
    let bobX = 0;
    if (isMoving) {
      this.cabBobPhase += dt * 16;
      bobY = Math.sin(this.cabBobPhase) * 0.0045;
      bobX = Math.cos(this.cabBobPhase * 0.7) * 0.0025;
    }

    // Camera shake decay
    let sx = 0;
    let sy = 0;
    if (this.shakeAmount > 0.001) {
      sx = (Math.random() - 0.5) * this.shakeAmount;
      sy = (Math.random() - 0.5) * this.shakeAmount;
      this.shakeAmount *= Math.pow(0.02, dt);
    }

    const stepBob = Math.sin(this.walkBob) * 0.015;
    this.camera.position.set(
      this.playerX + bobX + sx,
      this.baseCamPos.y + bobY + sy + stepBob,
      this.playerZ
    );
    this.camera.rotation.set(this.lookPitch, this.lookYaw, 0, 'YXZ');

    // Shotgun recoil & sway recovery
    if (this.gunRecoil > 0.001) {
      this.gunRecoil *= Math.pow(0.002, dt);
      this.muzzleLight.intensity = this.gunRecoil * 6.5;
    } else {
      this.muzzleLight.intensity = 0;
    }
    this.gunGroup.position.set(0.24, -0.22 + stepBob * 0.4, -0.26 + this.gunRecoil * 0.11);
    this.gunGroup.rotation.set(0.02 + this.gunRecoil * 0.24, 0.04, 0);

    // Cab light subtle flicker (or heavy flicker during breakdown)
    const cabFlicker = this.isBrokenDown
      ? Math.random() < 0.35
        ? 0.05
        : 0.35
      : Math.random() < 0.03
      ? 0.4 + Math.random() * 0.6
      : 1.0;
    this.cabLight.intensity = 2.1 * cabFlicker;
    this.cabTubeMat.emissiveIntensity = 1.6 * cabFlicker;
    if (this.isBrokenDown) {
      this.repairLight.intensity = 1.2 + Math.sin(this.cabBobPhase * 0.8) * 0.8;
    }

    // Corridor light flicker
    const corrFlicker = Math.random() < flickerIntensity ? 0.18 + Math.random() * 0.45 : 1.0;
    this.corridorLight.intensity = baseCorridorLight * this.corridorThemeLightMultiplier * corrFlicker;
    this.corridorBulbMat.emissiveIntensity = 1.6 * corrFlicker;

    // Pulse side-gate warning beacons when a threat is on left or right
    const beaconPulse = 0.5 + 0.5 * Math.sin(this.cabBobPhase * 1.4);
    if (this.sideBeaconLMat) {
      this.sideBeaconLMat.emissiveIntensity = this.sideAlertL ? 0.8 + beaconPulse * 2.5 : 0;
    }
    if (this.sideBeaconRMat) {
      this.sideBeaconRMat.emissiveIntensity = this.sideAlertR ? 0.8 + beaconPulse * 2.5 : 0;
    }

    // Side alcove eerie flicker when threat is lurking at left or right gate
    if (this.sideLightL) {
      this.sideLightL.intensity = this.sideAlertL
        ? Math.random() < 0.35 ? 0.15 : 1.65
        : 1.1;
    }
    if (this.sideLightR) {
      this.sideLightR.intensity = this.sideAlertR
        ? Math.random() < 0.35 ? 0.15 : 1.65
        : 1.1;
    }

    // Drift floating bio-ash particles
    if (this.ashPoints) {
      const posAttr = this.ashPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * 0.12;
        if (y < 0.02) y = 2.38;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    }

    // Severed monster hand falling onto cab floor
    if (this.severedHand.visible && this.severedHand.position.y > 0.04) {
      this.severedHandVel += 9.8 * dt;
      this.severedHand.position.y = Math.max(0.04, this.severedHand.position.y - this.severedHandVel * dt);
      this.severedHand.rotation.z += 4.5 * dt;
    }

    // Update 3D impact particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= 9.8 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.scale.setScalar(Math.max(0.1, p.life / 0.55));
      }
    }
  }

  public render(): void {
    this.renderer.render(this.scene, this.camera);
  }
}
