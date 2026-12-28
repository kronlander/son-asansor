import * as THREE from 'three';
import { GameContext } from '../engine/WorldTypes';
import { TextureLibrary } from '../engine/Textures';
import { ModelLibrary } from '../models/ModelLibrary';
import { shadowLight } from '../engine/PostFX';
import { T } from '../i18n/translations';

export function buildPoolroomsChapter(ctx: GameContext, onEnterMaze: () => void) {
  ctx.clearZone();
  ctx.inWater = true;
  ctx.unlockItem(2);
  ctx.unlockItem(3);
  ctx.setChapter(3, '03:00 AM');
  ctx.saveProgress(3);
  ctx.setObjective(T.objectives.c3_valves);
  ctx.setAmbient('poolrooms');

  ctx.scene.background = new THREE.Color(0x061d22);
  ctx.scene.fog = new THREE.FogExp2(0x0a2c33, 0.042);

  const tileTex = TextureLibrary.poolTile(12, 12, false);
  const darkTileTex = TextureLibrary.poolTile(10, 10, true);
  const tileMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.18, metalness: 0.15, envMapIntensity: 1.5 });
  const darkTileMat = new THREE.MeshStandardMaterial({ map: darkTileTex, roughness: 0.24, metalness: 0.12, envMapIntensity: 1.3 });

  // Poolrooms Arena: X [-22, 22], Z [-22, 22]
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), tileMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  ctx.scene.add(floor);

  // Translucent ankle-deep water plane
  const waterMat = new THREE.MeshStandardMaterial({
    map: TextureLibrary.waterSurface(),
    transparent: true,
    opacity: 0.58,
    roughness: 0.12,
    metalness: 0.35,
    color: 0x2dd4bf,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.14;
  ctx.scene.add(water);

  ctx.zoneTick = (dt: number) => {
    waterMat.map!.offset.x += dt * 0.03;
    waterMat.map!.offset.y += dt * 0.02;
  };

  // Ceiling with skylight cutouts feeling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), darkTileMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.5;
  ctx.scene.add(ceiling);

  // Outer perimeter walls
  ctx.addBox(44, 4.5, 0.6, 0, 2.25, -22, darkTileMat, true);
  ctx.addBox(44, 4.5, 0.6, 0, 2.25, 22, darkTileMat, true);
  ctx.addBox(0.6, 4.5, 44, -22, 2.25, 0, darkTileMat, true);
  ctx.addBox(0.6, 4.5, 44, 22, 2.25, 0, darkTileMat, true);

  // Liminal Poolroom Pillars (grid)
  const pillarCoords = [
    [-12, -12], [-4, -12], [4, -12], [12, -12],
    [-12, -4], [12, -4],
    [-12, 4], [12, 4],
    [-12, 12], [-4, 12], [4, 12], [12, 12],
  ];
  for (const [px, pz] of pillarCoords) {
    ctx.addBox(1.5, 4.5, 1.5, px, 2.25, pz, tileMat, true);
  }

  // Diving Boards & Pool Ladders
  const db1 = ModelLibrary.createDivingBoard();
  db1.position.set(-7, 0.14, -7);
  db1.rotation.y = Math.PI / 4;
  ctx.scene.add(db1);

  const db2 = ModelLibrary.createDivingBoard();
  db2.position.set(7, 0.14, 7);
  db2.rotation.y = -Math.PI * 0.75;
  ctx.scene.add(db2);

  for (const [lx, lz, rot] of [[-4, -11.2, 0], [4, 11.2, Math.PI]]) {
    const ladder = ModelLibrary.createPoolLadder();
    ladder.position.set(lx, 0.14, lz);
    ladder.rotation.y = rot;
    ctx.scene.add(ladder);
  }

  // Interior partition walls creating 4 distinct wings
  ctx.addBox(8, 4.5, 0.6, -15, 2.25, 0, darkTileMat, true);
  ctx.addBox(8, 4.5, 0.6, 15, 2.25, 0, darkTileMat, true);
  ctx.addBox(0.6, 4.5, 8, 0, 2.25, -15, darkTileMat, true);
  ctx.addBox(0.6, 4.5, 8, 0, 2.25, 15, darkTileMat, true);

  // Central & Wing Pool Lighting (vivid turquoise/white liminal look, corners still tense)
  const hemi = new THREE.HemisphereLight(0x99f6e4, 0x0f3b42, 0.95);
  ctx.scene.add(hemi);

  const centerLight = new THREE.PointLight(0x5eead4, 3.2, 26, 1.15);
  centerLight.position.set(0, 4.0, 0);
  shadowLight(centerLight, 1024);
  ctx.scene.add(centerLight);

  for (const [lx, lz] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) {
    const wl = new THREE.PointLight(0x2dd4bf, 1.4, 15, 1.4);
    wl.position.set(lx, 3.8, lz);
    ctx.scene.add(wl);
  }

  // Player spawn in central atrium
  ctx.camera.position.set(0, 1.68, 2);
  ctx.camera.rotation.set(0, 0, 0);

  ctx.showDialogue(
    'BAELON',
    {
      tr: 'Burası... lokantanın altındaki eski termal havuzlar mı? Sular bileklerime kadar geliyor. Karanlıkta önümü görmek ve o şeyi durdurmak için Kamera Flaşını [F / Sağ Tık] kullanmalıyım!',
      en: 'Are these... the old thermal pools beneath the diner? The water is up to my ankles. I have to use the Camera Flash [F / RMB] to see in the dark wings and stun whatever is down here!',
    },
    undefined,
    7
  );

  // Spawn Drowned Watcher entity
  const watcher = ModelLibrary.createDrownedWatcher();
  watcher.position.set(-16, 0, -16);
  ctx.scene.add(watcher);
  ctx.enemies.push({
    id: 'drowned_watcher',
    mesh: watcher,
    position: watcher.position,
    speed: 2.6,
    stunTimer: 0,
    active: !ctx.exploreMode,
    patrolPoints: [
      new THREE.Vector3(-16, 0, -16),
      new THREE.Vector3(16, 0, -16),
      new THREE.Vector3(16, 0, 16),
      new THREE.Vector3(-16, 0, 16),
    ],
    patrolIdx: 0,
    aggroRange: 14,
  });

  // Exit Gate to Maze (North center, locked until 4 valves)
  const mazeGate = ctx.addBox(
    2.6,
    3.2,
    0.4,
    0,
    1.6,
    -21.5,
    new THREE.MeshStandardMaterial({ map: TextureLibrary.rustedMetal(), color: 0x0f766e }),
    true
  );

  // 4 Valve Wheels in the 4 wings
  let valvesTurned = 0;
  const valveSpots: [number, number, number][] = [
    [-19, 1.4, -18],
    [19, 1.4, -18],
    [-19, 1.4, 18],
    [19, 1.4, 18],
  ];

  valveSpots.forEach(([vx, vy, vz], idx) => {
    const valve = ModelLibrary.createValveWheel();
    valve.position.set(vx, vy, vz);
    valve.rotation.y = vx < 0 ? Math.PI / 2 : -Math.PI / 2;
    ctx.scene.add(valve);

    const inter = {
      id: `valve_${idx}`,
      mesh: valve,
      prompt: { tr: `Su Vanasını Çevir (${idx + 1}/4)`, en: `Turn Water Valve (${idx + 1}/4)` },
      enabled: true,
      onInteract: () => {
        inter.enabled = false;
        valvesTurned++;
        if (valvesTurned === 2) {
          // Escalation: the pool wakes up — a second Watcher rises from the far corner
          ctx.triggerJumpscare(500);
          const w2 = ModelLibrary.createDrownedWatcher();
          w2.position.set(16, 0, 16);
          ctx.scene.add(w2);
          ctx.enemies.push({
            id: 'drowned_watcher_2',
            mesh: w2,
            position: w2.position,
            speed: 3.0,
            stunTimer: 0,
            active: !ctx.exploreMode,
            patrolPoints: [
              new THREE.Vector3(16, 0, 16),
              new THREE.Vector3(-16, 0, 16),
              new THREE.Vector3(-16, 0, -16),
              new THREE.Vector3(16, 0, -16),
            ],
            patrolIdx: 0,
            aggroRange: 15,
          });
          ctx.showDialogue(
            'BAELON',
            {
              tr: 'Su dalgalanıyor... ikinci bir şey uyandı. Artık iki tane var!',
              en: 'The water is rippling... a second one just woke up. There are two of them now!',
            },
            undefined,
            5
          );
        }
        valve.rotation.z += Math.PI;
        ctx.playSound('interact');
        ctx.playSound('drip');
        if (valvesTurned >= 4) {
          ctx.playSound('powerout');
          ctx.setObjective(T.objectives.c3_gate);
          ctx.showDialogue(
            'BAELON',
            {
              tr: 'Dört vana da açıldı! Kuzeydeki tahliye kapısının kilidi açıldı.',
              en: 'All four valves turned! The north drainage gate is unlocked.',
            },
            undefined,
            5
          );
          ctx.interactables.push({
            id: 'maze_gate',
            mesh: mazeGate,
            prompt: { tr: 'Tahliye Kapısından Labirente Geç', en: 'Enter the Shifting Maze' },
            enabled: true,
            onInteract: () => {
              ctx.triggerFade(() => onEnterMaze());
            },
          });
        }
      },
    };
    ctx.interactables.push(inter);
  });

  // Polaroid #2 & VHS #2
  const pol2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.03, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x2dd4bf, emissiveIntensity: 0.35 })
  );
  pol2.position.set(-14, 0.18, 12);
  ctx.scene.add(pol2);
  ctx.interactables.push({
    id: 'polaroid_2',
    mesh: pol2,
    prompt: { tr: 'Polaroid #2 İncele', en: 'Inspect Polaroid #2' },
    enabled: true,
    onInteract: () => {
      pol2.visible = false;
      ctx.polaroidsCollected++;
      ctx.playSound('stinger');
      ctx.showNote(T.notes.polaroid_2.title, T.notes.polaroid_2.body);
    },
  });

  const vhs2 = ModelLibrary.createVHSTape();
  vhs2.position.set(14, 0.2, -10);
  ctx.scene.add(vhs2);
  ctx.interactables.push({
    id: 'vhs_2',
    mesh: vhs2,
    prompt: { tr: 'VHS Kaset #2 Al & İzle', en: 'Take & Watch VHS Tape #2' },
    enabled: true,
    onInteract: () => {
      vhs2.visible = false;
      ctx.vhsCollected++;
      ctx.playSound('interact');
      ctx.showNote(T.notes.vhs_2.title, T.notes.vhs_2.body);
    },
  });
}
