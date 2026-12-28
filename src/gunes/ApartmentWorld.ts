import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { AssetLoader } from './AssetLoader';
import {
  createProceduralNormalMap,
  createRoughnessNoiseMap,
  createRugTexture,
  createTileTexture,
  createWallPlasterTexture,
  createWoodFloorTexture,
} from './ProceduralTextures';

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface Interactable {
  id: string;
  labelTr: string;
  labelEn: string;
  position: THREE.Vector3;
  radius: number;
  enabled: boolean;
  onInteract: () => void;
}

export class ApartmentWorld {
  public scene: THREE.Scene;
  public colliders: AABB[] = [];
  public interactables: Interactable[] = [];

  // Dynamic props & lights
  public tvScreenMesh: THREE.Mesh | null = null;
  public tvLight!: THREE.PointLight;
  public livingLight!: THREE.PointLight;
  public hallwayLight!: THREE.PointLight;
  public bedroomLight!: THREE.PointLight;
  public bedroomDoorCrackLight!: THREE.PointLight;
  public kitchenLight!: THREE.PointLight;
  public balconyLight!: THREE.PointLight;
  public moonLight!: THREE.SpotLight;
  public oppositeWindowLight!: THREE.PointLight;
  public oppositeWindowMesh!: THREE.Mesh;

  public frontDoorPivot!: THREE.Group;
  public balconyDoorPivot!: THREE.Group;
  public bedroomDoorPivot!: THREE.Group;

  public teaCupGroup!: THREE.Group;
  public tablePhoneGroup!: THREE.Group;
  public counterKnifeGroup!: THREE.Group;
  public balconyPhoneGroup!: THREE.Group;

  public intruderGroup!: THREE.Group;
  public intruderFlashlight!: THREE.SpotLight;
  public intruderCrowbar!: THREE.Group;
  public intruderUsb!: THREE.Group;

  public melisGroup!: THREE.Group;
  public carGroup!: THREE.Group;
  public carHeadlightL!: THREE.SpotLight;
  public carHeadlightR!: THREE.SpotLight;

  // Episode 6 & 7: Garage, Avenue & Police Finale
  public garageLight!: THREE.PointLight;
  public garageGateMesh!: THREE.Mesh;
  public policeCarGroup!: THREE.Group;
  public sirenRedLight!: THREE.PointLight;
  public sirenBlueLight!: THREE.PointLight;
  public droppedUsbGroup!: THREE.Group;
  public briefcaseGroup!: THREE.Group;

  private dustPoints!: THREE.Points;
  private steamPoints!: THREE.Points;
  private rainLines!: THREE.LineSegments;
  private rainCount = 420;
  private intruderMixer: THREE.AnimationMixer | null = null;
  private intruderIdleAction: THREE.AnimationAction | null = null;
  private intruderWalkAction: THREE.AnimationAction | null = null;
  private intruderIsWalking = false;
  private melisMixer: THREE.AnimationMixer | null = null;
  private assets: AssetLoader;

  private woodMat!: THREE.MeshStandardMaterial;
  private tileMat!: THREE.MeshStandardMaterial;
  private rugMat!: THREE.MeshStandardMaterial;
  private wallMat!: THREE.MeshStandardMaterial;
  private greenWallMat!: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene, assets: AssetLoader) {
    this.scene = scene;
    this.assets = assets;
  }

  build(): void {
    this.scene.background = new THREE.Color(0x03050a);
    this.scene.fog = new THREE.FogExp2(0x04070e, 0.036);

    const hemi = new THREE.HemisphereLight(0x3a527a, 0x101520, 0.72);
    this.scene.add(hemi);

    this.initMaterials();
    this.buildAtmosphericSky();
    this.buildArchitecture();
    this.buildFurnitureAndProps();
    this.buildOppositeBuilding();
    this.buildStreetAndCharacters();
    this.buildGarageAndAvenue();
    this.buildDustMotes();
    this.buildRain();
    this.buildTeaSteam();
  }

  private buildAtmosphericSky(): void {
    const sky = new Sky();
    sky.scale.setScalar(450);
    this.scene.add(sky);

    const uniforms = sky.material.uniforms;
    uniforms['turbidity'].value = 4.5;
    uniforms['rayleigh'].value = 1.8;
    uniforms['mieCoefficient'].value = 0.008;
    uniforms['mieDirectionalG'].value = 0.85;

    const phi = THREE.MathUtils.degToRad(92);
    const theta = THREE.MathUtils.degToRad(145);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    uniforms['sunPosition'].value.copy(sunDir);
  }

  private initMaterials(): void {
    const woodNormal = createProceduralNormalMap(128, 7, 5, 1.4, 32);
    const tileNormal = createProceduralNormalMap(128, 5, 5, 1.8, 32);
    const wallNormal = createProceduralNormalMap(128, 3, 2, 0.9, 0);
    const roughNoise = createRoughnessNoiseMap(5, 5);

    this.woodMat = new THREE.MeshStandardMaterial({
      map: createWoodFloorTexture(7, 5),
      normalMap: woodNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: roughNoise,
      roughness: 0.72,
      metalness: 0.05,
    });
    this.tileMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(5, 5),
      normalMap: tileNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: roughNoise,
      roughness: 0.52,
      metalness: 0.08,
    });
    this.rugMat = new THREE.MeshStandardMaterial({
      map: createRugTexture(),
      normalMap: wallNormal,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.94,
    });
    this.wallMat = new THREE.MeshStandardMaterial({
      map: createWallPlasterTexture('#282c34', 3, 2),
      normalMap: wallNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: roughNoise,
      roughness: 0.88,
    });
    this.greenWallMat = new THREE.MeshStandardMaterial({
      map: createWallPlasterTexture('#274338', 3, 2),
      normalMap: wallNormal,
      normalScale: new THREE.Vector2(0.4, 0.4),
      roughnessMap: roughNoise,
      roughness: 0.86,
    });
  }

  private addBox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    colorOrMat: number | THREE.Material,
    roughness = 0.85,
    collide = true
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat =
      typeof colorOrMat === 'number'
        ? new THREE.MeshStandardMaterial({ color: colorOrMat, roughness, metalness: 0.05 })
        : colorOrMat;
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    if (collide) {
      this.colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
      });
    }
    return mesh;
  }

  private buildArchitecture(): void {
    const ceilingColor = 0x1c1f26;

    // Floors
    this.addBox(14.0, 0.2, 8.0, 2.2, -0.1, -0.5, this.woodMat, 0.72, false);
    this.addBox(5.4, 0.2, 4.8, 4.0, -0.1, 4.8, this.tileMat, 0.65, false);
    this.addBox(5.4, 0.2, 2.4, 4.0, -0.1, 8.2, 0x2a2d33, 0.88, false);
    this.addBox(4.0, 0.2, 4.0, 3.0, -0.1, -6.5, 0x272a30, 0.9, false);

    // Ceilings
    this.addBox(14.0, 0.2, 8.0, 2.2, 3.1, -0.5, ceilingColor, 0.9, false);
    this.addBox(5.4, 0.2, 4.8, 4.0, 3.1, 4.8, ceilingColor, 0.9, false);

    // Textured Turkish Rugs
    this.addBox(2.9, 0.02, 2.3, -2.1, 0.01, -1.6, this.rugMat, 0.95, false);
    this.addBox(1.15, 0.02, 5.2, 3.0, 0.01, -1.6, this.rugMat, 0.95, false);

    // West Living Room wall (window opening z: -2.4 to -0.6)
    this.addBox(0.25, 3.0, 2.2, -4.6, 1.5, -3.5, this.wallMat);
    this.addBox(0.25, 3.0, 2.3, -4.6, 1.5, 0.55, this.wallMat);
    this.addBox(0.25, 1.0, 1.8, -4.6, 0.5, -1.5, this.wallMat);
    this.addBox(0.25, 0.8, 1.8, -4.6, 2.6, -1.5, this.wallMat);

    // South wall (Front Door opening at x: 2.5..3.5)
    this.addBox(7.2, 3.0, 0.25, -1.0, 1.5, -4.5, this.wallMat);
    this.addBox(0.9, 3.0, 0.25, 4.05, 1.5, -4.5, this.wallMat);
    this.addBox(1.1, 0.9, 0.25, 3.0, 2.55, -4.5, this.wallMat);

    // Bedroom walls
    this.addBox(4.7, 3.0, 0.25, 6.85, 1.5, -4.5, this.wallMat);
    this.addBox(0.25, 3.0, 5.2, 9.1, 1.5, -2.0, this.wallMat);
    this.addBox(4.7, 3.0, 0.25, 6.85, 1.5, 0.5, this.wallMat);
    this.addBox(0.25, 3.0, 2.0, 4.5, 1.5, -3.5, this.wallMat);
    this.addBox(0.25, 3.0, 2.0, 4.5, 1.5, -0.5, this.wallMat);
    this.addBox(0.25, 0.9, 1.0, 4.5, 2.55, -2.0, this.wallMat);

    // Living Room North wall + Hallway Divider
    this.addBox(6.2, 3.0, 0.25, -1.5, 1.5, 1.6, this.wallMat);
    this.addBox(0.25, 3.0, 1.5, 1.5, 1.5, -3.75, this.wallMat);
    this.addBox(0.25, 3.0, 1.8, 1.5, 1.5, 1.6, this.wallMat);

    // Kitchen walls (green plaster!)
    this.addBox(0.25, 3.0, 4.6, 1.5, 1.5, 4.8, this.greenWallMat);
    this.addBox(0.25, 3.0, 6.5, 6.5, 1.5, 3.75, this.greenWallMat);
    this.addBox(1.0, 3.0, 0.25, 1.95, 1.5, 2.5, this.greenWallMat);
    this.addBox(2.7, 3.0, 0.25, 5.15, 1.5, 2.5, this.greenWallMat);
    this.addBox(1.6, 3.0, 0.25, 2.25, 1.5, 7.0, this.greenWallMat);
    this.addBox(2.6, 3.0, 0.25, 5.25, 1.5, 7.0, this.greenWallMat);
    this.addBox(1.0, 0.9, 0.25, 3.5, 2.55, 7.0, this.greenWallMat);

    // Balcony railings
    this.addBox(3.5, 1.0, 0.14, 3.25, 0.5, 9.3, 0x1e2229);
    this.addBox(0.14, 1.0, 2.4, 1.5, 0.5, 8.2, 0x1e2229);
    this.addBox(0.14, 1.0, 2.4, 6.5, 0.5, 8.2, 0x1e2229);

    // Instanced Exterior Stairwell Steps (InstancedMesh)
    const stairSteps = 14;
    const stepGeo = new THREE.BoxGeometry(1.5, 0.2, 0.5);
    const stepMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.9 });
    const instancedSteps = new THREE.InstancedMesh(stepGeo, stepMat, stairSteps);
    instancedSteps.castShadow = true;
    instancedSteps.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < stairSteps; i++) {
      const t = i / stairSteps;
      dummy.position.set(5.65, -t * 2.8 - 0.1, 9.4 + t * 5.6);
      dummy.updateMatrix();
      instancedSteps.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(instancedSteps);

    // Instanced Courtyard Bollard / Railing Posts (InstancedMesh)
    const postGeo = new THREE.CylinderGeometry(0.05, 0.06, 0.9, 10);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.5, metalness: 0.7 });
    const postCount = 10;
    const instancedPosts = new THREE.InstancedMesh(postGeo, postMat, postCount);
    instancedPosts.castShadow = true;
    for (let i = 0; i < postCount; i++) {
      dummy.position.set(-4.5 + i * 1.4, -2.35, 11.2);
      dummy.updateMatrix();
      instancedPosts.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(instancedPosts);

    // Stairwell outside Front Door
    this.addBox(0.25, 3.0, 4.0, 1.2, 1.5, -6.5, 0x1c1f26, 0.9, false);
    this.addBox(0.25, 3.0, 4.0, 4.8, 1.5, -6.5, 0x1c1f26, 0.9, false);
    this.addBox(3.8, 3.0, 0.25, 3.0, 1.5, -8.5, 0x1c1f26, 0.9, false);

    // --- DOORS ---
    this.frontDoorPivot = new THREE.Group();
    this.frontDoorPivot.position.set(2.53, 0, -4.5);
    const doorMesh = this.assets.spawn('apartment_door');
    doorMesh.position.set(0.47, 0, 0);
    this.frontDoorPivot.add(doorMesh);
    this.scene.add(this.frontDoorPivot);

    this.bedroomDoorPivot = new THREE.Group();
    this.bedroomDoorPivot.position.set(4.5, 0, -2.5);
    const bDoor = this.assets.spawn('apartment_door');
    bDoor.rotation.y = Math.PI / 2;
    bDoor.position.set(0, 0, 0.48);
    this.bedroomDoorPivot.add(bDoor);
    this.scene.add(this.bedroomDoorPivot);

    this.balconyDoorPivot = new THREE.Group();
    this.balconyDoorPivot.position.set(3.0, 0, 7.0);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xd8dde6, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x8fb4d8,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
    });
    const bFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.08, 0.06), frameMat);
    bFrame.position.set(0.48, 1.04, 0);
    const bGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.75, 0.02), glassMat);
    bGlass.position.set(0.48, 1.08, 0);
    this.balconyDoorPivot.add(bFrame, bGlass);
    this.scene.add(this.balconyDoorPivot);

    // --- BLENDER CEILING DOME LAMPS ---
    const lampPositions: [number, number, number][] = [
      [-2.0, 3.0, -1.6],
      [3.0, 3.0, -1.5],
      [6.8, 3.0, -2.0],
      [4.0, 3.0, 4.8],
    ];
    for (const [lx, ly, lz] of lampPositions) {
      const cl = this.assets.spawn('ceiling_lamp');
      cl.position.set(lx, ly, lz);
      this.scene.add(cl);
    }

    // --- LIGHTING ---
    this.livingLight = new THREE.PointLight(0xffcf96, 2.2, 11.0);
    this.livingLight.position.set(-2.0, 2.75, -1.6);
    this.livingLight.castShadow = true;
    this.livingLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.livingLight);

    this.hallwayLight = new THREE.PointLight(0xa3b8d4, 0.65, 7.5);
    this.hallwayLight.position.set(3.0, 2.75, -1.5);
    this.scene.add(this.hallwayLight);

    this.bedroomLight = new THREE.PointLight(0xffd28a, 0.0, 7.5);
    this.bedroomLight.position.set(6.8, 2.65, -2.0);
    this.scene.add(this.bedroomLight);

    this.bedroomDoorCrackLight = new THREE.PointLight(0xffcc77, 0.0, 3.0);
    this.bedroomDoorCrackLight.position.set(4.35, 0.15, -2.0);
    this.scene.add(this.bedroomDoorCrackLight);

    this.kitchenLight = new THREE.PointLight(0xeaf2ff, 1.65, 9.0);
    this.kitchenLight.position.set(4.0, 2.75, 4.8);
    this.kitchenLight.castShadow = true;
    this.kitchenLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.kitchenLight);

    this.balconyLight = new THREE.PointLight(0x4c6b94, 0.45, 7.0);
    this.balconyLight.position.set(4.0, 2.5, 8.2);
    this.scene.add(this.balconyLight);

    // Cool blue Moonlight streaming through Living Room window (high-res soft shadow map)
    this.moonLight = new THREE.SpotLight(0x7aa7e8, 5.5, 16.0, Math.PI / 5, 0.55, 1.2);
    this.moonLight.position.set(-9.5, 4.2, -1.5);
    this.moonLight.target.position.set(-1.5, 0.0, -1.5);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(2048, 2048);
    this.moonLight.shadow.bias = -0.0004;
    this.scene.add(this.moonLight, this.moonLight.target);
  }

  private buildFurnitureAndProps(): void {
    // Sofa
    const sofa = this.assets.spawn('sofa');
    sofa.position.set(-2.2, 0, -3.4);
    this.scene.add(sofa);
    this.colliders.push({ minX: -3.25, maxX: -1.15, minZ: -3.9, maxZ: -2.9 });

    // Coffee Table
    const table = this.assets.spawn('coffee_table');
    table.position.set(-2.2, 0, -1.8);
    this.scene.add(table);
    this.colliders.push({ minX: -2.8, maxX: -1.6, minZ: -2.18, maxZ: -1.42 });

    // Turkish Tea Cup on Coaster
    this.teaCupGroup = this.assets.spawn('tea_cup');
    this.teaCupGroup.position.set(-2.42, 0.448, -1.78);
    this.scene.add(this.teaCupGroup);

    // Smartphone on Coffee Table
    this.tablePhoneGroup = this.assets.spawn('smartphone');
    this.tablePhoneGroup.position.set(-1.95, 0.45, -1.82);
    this.tablePhoneGroup.rotation.y = 0.25;
    this.scene.add(this.tablePhoneGroup);

    // TV Unit
    const tvUnit = this.assets.spawn('tv_unit');
    tvUnit.position.set(-2.2, 0, 1.05);
    tvUnit.rotation.y = Math.PI;
    this.scene.add(tvUnit);
    this.colliders.push({ minX: -3.0, maxX: -1.4, minZ: 0.75, maxZ: 1.35 });

    const tvMat = new THREE.MeshStandardMaterial({
      color: 0x101828,
      emissive: 0x3b82f6,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    });
    this.tvScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.64), tvMat);
    this.tvScreenMesh.position.set(-2.2, 0.90, 1.00);
    this.tvScreenMesh.rotation.y = Math.PI;
    this.scene.add(this.tvScreenMesh);

    this.tvLight = new THREE.PointLight(0x60a5fa, 1.4, 6.5);
    this.tvLight.position.set(-2.2, 0.95, 0.6);
    this.scene.add(this.tvLight);

    // Window & Curtains + Radiator + Bookshelf + Wall Frames
    const win = this.assets.spawn('window_curtain');
    win.position.set(-4.52, 1.62, -1.5);
    win.rotation.y = Math.PI / 2;
    this.scene.add(win);

    const rad1 = this.assets.spawn('radiator');
    rad1.position.set(-4.35, 0, -1.5);
    rad1.rotation.y = Math.PI / 2;
    this.scene.add(rad1);

    const shelf = this.assets.spawn('bookshelf');
    shelf.position.set(-3.95, 0, 1.25);
    this.scene.add(shelf);
    this.colliders.push({ minX: -4.45, maxX: -3.45, minZ: 1.0, maxZ: 1.5 });

    const frame1 = this.assets.spawn('wall_frame');
    frame1.position.set(-2.2, 1.75, -4.35);
    this.scene.add(frame1);

    const frame2 = this.assets.spawn('wall_frame');
    frame2.position.set(1.65, 1.70, -1.2);
    frame2.rotation.y = Math.PI / 2;
    this.scene.add(frame2);

    // Hallway Coat Rack + Doormat & Shoes
    const rack = this.assets.spawn('coat_rack');
    rack.position.set(1.95, 0, -3.9);
    this.scene.add(rack);
    this.colliders.push({ minX: 1.7, maxX: 2.2, minZ: -4.15, maxZ: -3.65 });

    const matShoes = this.assets.spawn('shoes_mat');
    matShoes.position.set(3.0, 0.015, -4.05);
    this.scene.add(matShoes);

    // Bedroom Bed & Nightstand
    const bed = this.assets.spawn('bed_nightstand');
    bed.position.set(7.1, 0, -2.1);
    bed.rotation.y = -Math.PI / 2;
    this.scene.add(bed);
    this.colliders.push({ minX: 6.0, maxX: 8.3, minZ: -3.1, maxZ: -1.1 });

    // Kitchen Counter + Stove
    const counter = this.assets.spawn('kitchen_counter');
    counter.position.set(6.05, 0, 4.8);
    counter.rotation.y = -Math.PI / 2;
    this.scene.add(counter);
    this.colliders.push({ minX: 5.65, maxX: 6.45, minZ: 3.55, maxZ: 6.05 });

    // Knife Block + Kitchen Knife
    const block = this.assets.spawn('knife_block');
    block.position.set(5.92, 0.90, 3.85);
    block.rotation.y = -Math.PI / 2;
    this.scene.add(block);

    this.counterKnifeGroup = this.assets.spawn('kitchen_knife');
    this.counterKnifeGroup.position.set(5.88, 0.92, 4.15);
    this.counterKnifeGroup.rotation.set(0, 0.35, Math.PI / 2);
    this.scene.add(this.counterKnifeGroup);

    // Balcony AC Unit + Dropped Phone
    const ac = this.assets.spawn('balcony_props');
    ac.position.set(2.1, 0, 7.35);
    this.scene.add(ac);

    // Father's Briefcase (Early story clue in Living Room)
    this.briefcaseGroup = this.assets.spawn('briefcase');
    this.briefcaseGroup.position.set(-3.65, 0, -3.75);
    this.briefcaseGroup.rotation.y = 0.4;
    this.scene.add(this.briefcaseGroup);

    this.balconyPhoneGroup = this.assets.spawn('smartphone');
    this.balconyPhoneGroup.position.set(3.55, 0.01, 7.85);
    this.balconyPhoneGroup.rotation.y = -0.4;
    this.balconyPhoneGroup.visible = false;
    this.scene.add(this.balconyPhoneGroup);
  }

  private buildOppositeBuilding(): void {
    this.addBox(8.0, 12.0, 16.0, -18.0, 2.0, -2.0, 0x161922, 0.95, false);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xffd27d,
      emissive: 0xffb84d,
      emissiveIntensity: 2.0,
    });
    this.oppositeWindowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.4), winMat);
    this.oppositeWindowMesh.position.set(-13.95, 1.6, -1.5);
    this.oppositeWindowMesh.rotation.y = Math.PI / 2;
    this.scene.add(this.oppositeWindowMesh);

    this.oppositeWindowLight = new THREE.PointLight(0xffb84d, 2.0, 12.0);
    this.oppositeWindowLight.position.set(-13.2, 1.6, -1.5);
    this.scene.add(this.oppositeWindowLight);
  }

  private buildStreetAndCharacters(): void {
    const asphaltNormal = createProceduralNormalMap(128, 12, 10, 1.2, 0);
    const asphaltRough = createRoughnessNoiseMap(10, 10);
    const wetAsphaltMat = new THREE.MeshPhysicalMaterial({
      color: 0x12151c,
      normalMap: asphaltNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: asphaltRough,
      roughness: 0.42,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
    this.addBox(34.0, 0.2, 26.0, 0, -2.9, 18.0, wetAsphaltMat, 0.42, false);
    this.addBox(14.0, 2.8, 0.4, 2.2, -1.4, 9.2, 0x1e222b, 0.9, false);

    // Glossy PBR Rain Puddles on Street & Avenue reflecting lights/sirens
    const puddleMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a101a,
      roughness: 0.05,
      metalness: 0.25,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.95,
    });
    const puddleCoords: [number, number, number, number][] = [
      [2.4, 15.5, 2.6, 1.8],
      [1.2, 19.2, 2.2, 1.5],
      [15.6, 28.5, 3.2, 2.4],
      [17.2, 31.4, 2.5, 1.9],
    ];
    for (const [px, pz, sx, sz] of puddleCoords) {
      const pGeo = new THREE.CircleGeometry(1.0, 20);
      const puddle = new THREE.Mesh(pGeo, puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.scale.set(sx, sz, 1);
      puddle.position.set(px, -2.79, pz);
      puddle.receiveShadow = true;
      this.scene.add(puddle);
    }

    // Displaced Courtyard Soil Strip along North building base
    const soilGeo = new THREE.PlaneGeometry(16, 3.2, 28, 8);
    const pos = soilGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      pos.setZ(i, Math.sin(vx * 0.9) * Math.cos(vy * 1.4) * 0.14 + Math.random() * 0.04);
    }
    soilGeo.computeVertexNormals();
    const soilMat = new THREE.MeshStandardMaterial({
      color: 0x1e1a16,
      normalMap: asphaltNormal,
      roughness: 0.95,
    });
    const soilMesh = new THREE.Mesh(soilGeo, soilMat);
    soilMesh.rotation.x = -Math.PI / 2;
    soilMesh.position.set(-2.5, -2.78, 10.6);
    soilMesh.receiveShadow = true;
    this.scene.add(soilMesh);

    // Instanced Courtyard Weeds / Shrubs (90 instances)
    const weedGeo = new THREE.ConeGeometry(0.14, 0.36, 5);
    const weedMat = new THREE.MeshStandardMaterial({ color: 0x1f3524, roughness: 0.88 });
    const weedCount = 90;
    const instWeeds = new THREE.InstancedMesh(weedGeo, weedMat, weedCount);
    const wDummy = new THREE.Object3D();
    for (let i = 0; i < weedCount; i++) {
      wDummy.position.set(-9.5 + Math.random() * 14.0, -2.65, 9.5 + Math.random() * 2.1);
      wDummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
      const sc = 0.6 + Math.random() * 0.9;
      wDummy.scale.set(sc, sc, sc);
      wDummy.updateMatrix();
      instWeeds.setMatrixAt(i, wDummy.matrix);
    }
    this.scene.add(instWeeds);

    const lamp1 = this.assets.spawn('street_lamp');
    lamp1.position.set(-1.5, -2.8, 14.5);
    this.scene.add(lamp1);
    const lampLight1 = new THREE.PointLight(0xffb969, 2.6, 15.0);
    lampLight1.position.set(-1.5, 1.1, 15.1);
    this.scene.add(lampLight1);

    const lamp2 = this.assets.spawn('street_lamp');
    lamp2.position.set(7.5, -2.8, 22.0);
    lamp2.rotation.y = Math.PI;
    this.scene.add(lamp2);

    this.carGroup = this.assets.spawn('car_sedan');
    this.carGroup.position.set(2.8, -2.8, 22.5);
    this.carGroup.rotation.y = Math.PI;
    this.scene.add(this.carGroup);

    this.carHeadlightL = new THREE.SpotLight(0xfff4d6, 14.0, 24.0, Math.PI / 5, 0.45, 1.2);
    this.carHeadlightL.position.set(2.15, -2.2, 20.3);
    this.carHeadlightL.target.position.set(2.15, -2.8, 12.0);
    this.carHeadlightL.castShadow = true;
    this.carHeadlightL.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.carHeadlightL, this.carHeadlightL.target);

    this.carHeadlightR = new THREE.SpotLight(0xfff4d6, 14.0, 24.0, Math.PI / 5, 0.45, 1.2);
    this.carHeadlightR.position.set(3.45, -2.2, 20.3);
    this.carHeadlightR.target.position.set(3.45, -2.8, 12.0);
    this.scene.add(this.carHeadlightR, this.carHeadlightR.target);

    this.melisGroup = this.assets.spawn('character_melis');
    this.melisGroup.position.set(2.8, -2.8, 18.8);
    this.melisGroup.rotation.y = Math.PI;
    this.melisGroup.visible = false;
    this.scene.add(this.melisGroup);

    const melisClips = this.assets.getAnimations('character_melis');
    if (melisClips.length > 0) {
      this.melisMixer = new THREE.AnimationMixer(this.melisGroup);
      const idle = melisClips.find((c) => c.name === 'Idle') || melisClips[0];
      this.melisMixer.clipAction(idle).play();
    }

    this.intruderGroup = this.assets.spawn('character_intruder');
    this.intruderGroup.position.set(3.0, 0, -6.2);
    this.intruderGroup.visible = false;
    this.scene.add(this.intruderGroup);

    const intClips = this.assets.getAnimations('character_intruder');
    if (intClips.length > 0) {
      this.intruderMixer = new THREE.AnimationMixer(this.intruderGroup);
      const idleClip = intClips.find((c) => c.name === 'Idle') || intClips[0];
      const walkClip = intClips.find((c) => c.name === 'Walk') || intClips[0];
      this.intruderIdleAction = this.intruderMixer.clipAction(idleClip);
      this.intruderWalkAction = this.intruderMixer.clipAction(walkClip);
      this.intruderIdleAction.play();
    }

    this.intruderCrowbar = this.assets.spawn('crowbar');
    this.intruderCrowbar.position.set(0.32, 0.95, 0.28);
    this.intruderCrowbar.rotation.set(0.4, 0, 0.2);
    this.intruderGroup.add(this.intruderCrowbar);

    this.intruderUsb = this.assets.spawn('usb_drive');
    this.intruderUsb.position.set(-0.30, 0.92, 0.14);
    this.intruderUsb.visible = false;
    this.intruderGroup.add(this.intruderUsb);

    this.intruderFlashlight = new THREE.SpotLight(0xeef6ff, 5.5, 11.0, Math.PI / 6, 0.5, 1.4);
    this.intruderFlashlight.position.set(0, 1.35, 0.2);
    this.intruderFlashlight.target.position.set(0, 1.0, 3.0);
    this.intruderGroup.add(this.intruderFlashlight, this.intruderFlashlight.target);
  }

  private buildGarageAndAvenue(): void {
    // Underground Garage floor & ceiling (x: 9..23, z: 14..26, y: -2.8)
    this.addBox(15.0, 0.2, 13.0, 16.0, -2.9, 20.0, 0x181b22, 0.9, false);
    this.addBox(15.0, 0.2, 13.0, 16.0, 0.2, 20.0, 0x12151b, 0.95, false);

    // Garage Walls (entrance on West at z: 17.5..21.5)
    this.addBox(0.3, 3.0, 3.5, 9.0, -1.3, 15.75, 0x222630);
    this.addBox(0.3, 3.0, 4.5, 9.0, -1.3, 23.75, 0x222630);
    this.addBox(14.0, 3.0, 0.3, 16.0, -1.3, 14.0, 0x222630); // North wall
    this.addBox(0.3, 3.0, 12.0, 23.0, -1.3, 20.0, 0x222630); // East wall

    // South wall with Automatic Garage Gate opening (x: 14.2..17.8)
    this.addBox(5.2, 3.0, 0.3, 11.6, -1.3, 26.0, 0x222630);
    this.addBox(5.2, 3.0, 0.3, 20.4, -1.3, 26.0, 0x222630);

    // Automatic Garage Gate
    this.garageGateMesh = this.addBox(3.6, 2.8, 0.14, 16.0, -1.4, 26.0, 0x3b4252, 0.5, false);

    // Garage Lighting
    this.garageLight = new THREE.PointLight(0x93c5fd, 1.3, 14.0);
    this.garageLight.position.set(16.0, -0.2, 20.0);
    this.scene.add(this.garageLight);

    // Fuse Box on North Garage Wall + glowing indicator light
    const fuse = this.assets.spawn('fuse_box');
    fuse.position.set(16.0, -1.35, 14.25);
    this.scene.add(fuse);
    const fuseLight = new THREE.PointLight(0x22c55e, 1.8, 5.5);
    fuseLight.position.set(16.0, -1.2, 14.6);
    this.scene.add(fuseLight);

    // Security Camera
    const cam = this.assets.spawn('security_cam');
    cam.position.set(9.3, -0.2, 16.2);
    cam.rotation.y = Math.PI / 4;
    this.scene.add(cam);

    // Storage Crates for stealth/cover
    const cratePositions: [number, number][] = [
      [13.0, 18.0],
      [14.2, 18.2],
      [19.2, 21.5],
      [12.5, 22.8],
    ];
    for (const [cx, cz] of cratePositions) {
      const crate = this.assets.spawn('storage_crate');
      crate.position.set(cx, -2.8, cz);
      this.scene.add(crate);
      this.colliders.push({ minX: cx - 0.55, maxX: cx + 0.55, minZ: cz - 0.55, maxZ: cz + 0.55 });
    }

    // Main Avenue beyond Garage (z: 26..38) with wet PBR asphalt
    const aveNormal = createProceduralNormalMap(128, 10, 8, 1.1, 0);
    const aveMat = new THREE.MeshPhysicalMaterial({
      color: 0x10131a,
      normalMap: aveNormal,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 0.36,
      clearcoat: 0.7,
      clearcoatRoughness: 0.14,
    });
    this.addBox(24.0, 0.2, 14.0, 16.0, -2.9, 32.5, aveMat, 0.36, false);

    // Avenue Street Lamp illuminating the Police Finale
    const aveLamp = this.assets.spawn('street_lamp');
    aveLamp.position.set(12.2, -2.8, 29.8);
    aveLamp.rotation.y = -Math.PI / 2;
    this.scene.add(aveLamp);
    const aveLight = new THREE.PointLight(0xffcf88, 3.8, 22.0);
    aveLight.position.set(13.2, 1.1, 29.8);
    this.scene.add(aveLight);

    // Subtle rim light for Melis & USB visibility on Avenue
    const melisRim = new THREE.PointLight(0x93c5fd, 2.2, 9.0);
    melisRim.position.set(18.0, -0.8, 29.5);
    this.scene.add(melisRim);

    const usbGlow = new THREE.PointLight(0xef4444, 1.5, 4.0);
    usbGlow.position.set(15.6, -2.3, 29.0);
    this.scene.add(usbGlow);

    // Police Car on Main Avenue
    this.policeCarGroup = this.assets.spawn('police_car');
    this.policeCarGroup.position.set(16.0, -2.8, 33.5);
    this.policeCarGroup.rotation.y = Math.PI * 0.85;
    this.policeCarGroup.visible = false;
    this.scene.add(this.policeCarGroup);

    this.sirenRedLight = new THREE.PointLight(0xff1e1e, 0, 18.0);
    this.sirenRedLight.position.set(15.2, -0.8, 33.2);
    this.sirenBlueLight = new THREE.PointLight(0x2563eb, 0, 18.0);
    this.sirenBlueLight.position.set(16.8, -0.8, 33.2);
    this.scene.add(this.sirenRedLight, this.sirenBlueLight);

    // Dropped USB Drive on Avenue asphalt (Episode 7)
    this.droppedUsbGroup = this.assets.spawn('usb_drive');
    this.droppedUsbGroup.position.set(15.4, -2.78, 29.2);
    this.droppedUsbGroup.scale.set(2.2, 2.2, 2.2);
    this.droppedUsbGroup.visible = false;
    this.scene.add(this.droppedUsbGroup);
  }

  private buildDustMotes(): void {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = Math.random() * 2.8;
      positions[i * 3 + 2] = -5 + Math.random() * 28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xa5c4ff,
      size: 0.028,
      transparent: true,
      opacity: 0.35,
    });
    this.dustPoints = new THREE.Points(geo, mat);
    this.scene.add(this.dustPoints);
  }

  private buildRain(): void {
    const positions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      // Scatter rain outside window (x < -5) and outdoor street/avenue (z > 7.5)
      const inWindowZone = i < 120;
      const rx = inWindowZone ? -5.2 - Math.random() * 10.0 : -6.0 + Math.random() * 30.0;
      const ry = -3.0 + Math.random() * 9.0;
      const rz = inWindowZone ? -6.0 + Math.random() * 9.0 : 7.5 + Math.random() * 30.0;
      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx - 0.04;
      positions[i * 6 + 4] = ry - 0.42;
      positions[i * 6 + 5] = rz;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0x8cb4e8,
      transparent: true,
      opacity: 0.28,
    });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.scene.add(this.rainLines);
  }

  private createSoftParticleTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(220,235,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  private buildTeaSteam(): void {
    const count = 24;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = -2.42 + (Math.random() - 0.5) * 0.04;
      positions[i * 3 + 1] = 0.55 + Math.random() * 0.35;
      positions[i * 3 + 2] = -1.78 + (Math.random() - 0.5) * 0.04;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      map: this.createSoftParticleTexture(),
      size: 0.065,
      transparent: true,
      depthWrite: false,
      opacity: 0.28,
    });
    this.steamPoints = new THREE.Points(geo, mat);
    this.scene.add(this.steamPoints);
  }

  getSurfaceAt(x: number, y: number, z: number): 'wood' | 'tile' | 'rug' | 'asphalt' | 'stairs' {
    if (y < -0.2 && y > -2.6) return 'stairs';
    if (y <= -2.6 || z > 7.1) return 'asphalt';
    if (x >= 1.5 && z >= 2.5 && z <= 7.0) return 'tile';
    // Living room rug or hallway runner rug
    if ((x >= -3.55 && x <= -0.65 && z >= -2.75 && z <= -0.45) || (x >= 2.4 && x <= 3.6 && z >= -4.2 && z <= 1.0)) {
      return 'rug';
    }
    return 'wood';
  }

  update(timeSec: number, dt = 0.016, intruderMoving = false): void {
    if (this.dustPoints) {
      this.dustPoints.rotation.y = Math.sin(timeSec * 0.05) * 0.02;
      this.dustPoints.position.y = Math.sin(timeSec * 0.4) * 0.06;
    }
    if (this.rainLines) {
      const posAttr = this.rainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const fall = 13.5 * dt;
      for (let i = 0; i < this.rainCount; i++) {
        arr[i * 6 + 1] -= fall;
        arr[i * 6 + 4] -= fall;
        if (arr[i * 6 + 1] < -3.0) {
          const resetY = 5.5 + Math.random() * 2.0;
          arr[i * 6 + 1] = resetY;
          arr[i * 6 + 4] = resetY - 0.42;
        }
      }
      posAttr.needsUpdate = true;
    }
    if (this.tvLight && this.tvLight.intensity > 0) {
      this.tvLight.intensity = 1.2 + Math.sin(timeSec * 9.0) * 0.14 + Math.cos(timeSec * 17.0) * 0.08;
    }
    if (this.policeCarGroup && this.policeCarGroup.visible) {
      const pulse = Math.sin(timeSec * 10.0) > 0;
      this.sirenRedLight.intensity = pulse ? 8.5 : 0.4;
      this.sirenBlueLight.intensity = pulse ? 0.4 : 8.5;
    }
    // Tea steam particles
    if (this.steamPoints) {
      const sAttr = this.steamPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = sAttr.array as Float32Array;
      for (let i = 0; i < 24; i++) {
        arr[i * 3 + 1] += 0.16 * dt;
        arr[i * 3] += Math.sin(timeSec * 2 + i) * 0.0004;
        if (arr[i * 3 + 1] > 0.92) {
          arr[i * 3] = -2.42 + (Math.random() - 0.5) * 0.04;
          arr[i * 3 + 1] = 0.55;
          arr[i * 3 + 2] = -1.78 + (Math.random() - 0.5) * 0.04;
        }
      }
      sAttr.needsUpdate = true;
    }
    // Skeletal AnimationMixers (Blender Armature Clips)
    if (this.melisMixer) this.melisMixer.update(dt);
    if (this.intruderMixer) {
      if (intruderMoving !== this.intruderIsWalking && this.intruderIdleAction && this.intruderWalkAction) {
        this.intruderIsWalking = intruderMoving;
        if (intruderMoving) {
          this.intruderIdleAction.fadeOut(0.2);
          this.intruderWalkAction.reset().fadeIn(0.2).play();
        } else {
          this.intruderWalkAction.fadeOut(0.2);
          this.intruderIdleAction.reset().fadeIn(0.2).play();
        }
      }
      this.intruderMixer.update(dt);
    }
    // Intruder flashlight sweep when idle
    if (this.intruderGroup && this.intruderGroup.visible && !intruderMoving) {
      this.intruderFlashlight.target.position.x = Math.sin(timeSec * 1.6) * 0.8;
    }
    // Dropped USB subtle pulse
    if (this.droppedUsbGroup && this.droppedUsbGroup.visible) {
      this.droppedUsbGroup.rotation.y = timeSec * 1.5;
    }
  }

  setTVState(on: boolean): void {
    if (this.tvScreenMesh) {
      const mat = this.tvScreenMesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = on ? 1.3 : 0.0;
      mat.color.setHex(on ? 0x101828 : 0x050608);
    }
    this.tvLight.intensity = on ? 1.4 : 0.0;
  }

  setBedroomLight(on: boolean): void {
    this.bedroomLight.intensity = on ? 1.7 : 0.0;
    this.bedroomDoorCrackLight.intensity = on ? 1.1 : 0.0;
  }

  checkCollision(x: number, y: number, z: number, radius = 0.28): boolean {
    for (const box of this.colliders) {
      if (box.minY !== undefined && box.maxY !== undefined) {
        if (y + 1.6 < box.minY || y > box.maxY) continue;
      }
      if (
        x + radius > box.minX &&
        x - radius < box.maxX &&
        z + radius > box.minZ &&
        z - radius < box.maxZ
      ) {
        return true;
      }
    }
    return false;
  }
}
