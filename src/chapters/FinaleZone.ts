import * as THREE from 'three';
import { GameContext } from '../engine/WorldTypes';
import { TextureLibrary } from '../engine/Textures';
import { ModelLibrary } from '../models/ModelLibrary';

export function buildFinaleChapter(ctx: GameContext) {
  ctx.clearZone();
  ctx.inWater = true;
  ctx.unlockItem(2);
  ctx.unlockItem(3);
  ctx.setChapter(6, '05:30 AM');
  ctx.saveProgress(6);
  ctx.setObjective({
    tr: 'FİNAL: Sular yükseliyor! 3 Tahliye Kilidini aç, Takipçiyi SOLARIS/Flaş ile durdur ve Kerem ile yüzleş!',
    en: 'FINALE: The water is rising! Unlock 3 Floodgate Locks, fend off the Stalker with SOLARIS/Flash, and confront Kerem!',
  });
  ctx.setAmbient('diner');

  ctx.scene.background = new THREE.Color(0x091018);
  ctx.scene.fog = new THREE.FogExp2(0x0c141d, 0.052);

  const floorTex = TextureLibrary.dinerFloor(7, 6);
  const wallTex = TextureLibrary.dinerWall(4, 1);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });

  // Flooded Diner Finale
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 13),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.25, metalness: 0.15 })
  );
  floor.rotation.x = -Math.PI / 2;
  ctx.scene.add(floor);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 13),
    new THREE.MeshStandardMaterial({
      map: TextureLibrary.waterSurface(),
      transparent: true,
      opacity: 0.48,
      color: 0x1e3a4c,
    })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.09;
  ctx.scene.add(water);

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 13),
    new THREE.MeshStandardMaterial({ color: 0x11151a })
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 3.6;
  ctx.scene.add(ceil);

  ctx.addBox(0.4, 3.6, 13, -8, 1.8, -0.5, wallMat, true);
  ctx.addBox(0.4, 3.6, 13, 8, 1.8, -0.5, wallMat, true);
  ctx.addBox(16, 3.6, 0.4, 0, 1.8, -7, wallMat, true);
  ctx.addBox(16, 3.6, 0.4, 0, 1.8, 6, wallMat, true);

  // Dawn light seeping through front glass
  ctx.scene.add(new THREE.AmbientLight(0x334155, 0.75));
  const dawnLight = new THREE.PointLight(0x38bdf8, 2.0, 16, 1.4);
  dawnLight.position.set(0, 2.5, 4.5);
  ctx.scene.add(dawnLight);

  ctx.camera.position.set(0, 1.68, -4.5);
  ctx.camera.rotation.set(0, Math.PI, 0);

  // Boss Kerem waiting near the exit
  const kerem = ModelLibrary.createCustomerNPC(0x991b1b, 0x94a3b8);
  kerem.position.set(0, 0, 3.8);
  kerem.rotation.y = Math.PI;
  ctx.scene.add(kerem);

  // Final Boss Stalker guarding the flooded diner!
  const bossStalker = ModelLibrary.createStalkerEntity();
  bossStalker.position.set(-5.5, 0, 1.5);
  ctx.scene.add(bossStalker);
  ctx.enemies.push({
    id: 'finale_stalker',
    mesh: bossStalker,
    position: bossStalker.position,
    speed: 2.7,
    stunTimer: 0,
    active: !ctx.exploreMode,
    patrolPoints: [
      new THREE.Vector3(-5.5, 0, 2.0),
      new THREE.Vector3(5.5, 0, 2.0),
      new THREE.Vector3(5.5, 0, -4.5),
      new THREE.Vector3(-5.5, 0, -4.5),
    ],
    patrolIdx: 0,
    aggroRange: 13,
    hp: 4,
  });

  // 3 Floodgate Locks around the flooded diner
  let locksOpened = 0;
  const lockPositions: [number, number, number, number][] = [
    [-7.6, 1.4, -2.5, Math.PI / 2],
    [-7.6, 1.4, 3.0, Math.PI / 2],
    [7.6, 1.4, -3.5, -Math.PI / 2],
  ];
  lockPositions.forEach(([lx, ly, lz, rot], idx) => {
    const valve = ModelLibrary.createValveWheel();
    valve.position.set(lx, ly, lz);
    valve.rotation.y = rot;
    ctx.scene.add(valve);

    const inter = {
      id: `final_lock_${idx}`,
      mesh: valve,
      prompt: { tr: `Tahliye Kilidini Aç (${idx + 1}/3)`, en: `Open Floodgate Lock (${idx + 1}/3)` },
      enabled: true,
      onInteract: () => {
        inter.enabled = false;
        locksOpened++;
        valve.rotation.z += Math.PI;
        ctx.playSound('interact');
        if (locksOpened >= 3) {
          ctx.playSound('powerout');
          ctx.setObjective({
            tr: 'Tüm kilitler açıldı! Şimdi Doğu duvarındaki Acil Tahliye Şalterini çek veya Kerem ile yüzleş!',
            en: 'All locks opened! Now pull the Emergency Floodgate Switch on the East wall or confront Kerem!',
          });
        }
      },
    };
    ctx.interactables.push(inter);
  });

  // Emergency Floodgate Switch on East Wall
  const floodSwitch = ModelLibrary.createFuseBox();
  floodSwitch.position.set(7.6, 1.5, 2.0);
  floodSwitch.rotation.y = -Math.PI / 2;
  ctx.scene.add(floodSwitch);

  ctx.playSound('stinger');
  ctx.showDialogue(
    'KEREM BEY',
    {
      tr: '"Demek aşağıdan sağ çıktın Baelon... Ama şalteri kilitledim! 3 tahliye kilidini açsan bile bekçim seni bırakmayacak!"',
      en: '"So you survived Sector-B, Baelon... I locked the main floodgate! Even if you turn all 3 locks, my guardian won\'t let you leave!"',
    },
    undefined,
    7
  );

  // Interact with Floodgate Switch (requires 3 locks + 2+ VHS for True Ending)
  ctx.interactables.push({
    id: 'emergency_floodgate',
    mesh: floodSwitch,
    prompt: {
      tr: `Acil Tahliye Şalterini Çek (VHS: ${ctx.vhsCollected}/3)`,
      en: `Pull Emergency Floodgate Switch (VHS: ${ctx.vhsCollected}/3)`,
    },
    enabled: true,
    onInteract: () => {
      if (locksOpened < 3) {
        ctx.playSound('stinger');
        ctx.showDialogue(
          'BAELON',
          {
            tr: `Şalter kilitli! Önce odadaki 3 tahliye kilidini çevirmeliyim (${locksOpened}/3).`,
            en: `The switch is locked! I have to open the 3 floodgate locks around the room first (${locksOpened}/3).`,
          },
          undefined,
          4
        );
        return;
      }
      ctx.playSound('powerout');
      if (ctx.vhsCollected >= 2) {
        ctx.triggerEnding('true');
      } else {
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Tahliye şalteri tek başına yetmiyor—yeterli VHS kanıtım yok! Kerem\'le yüzleşip ön kapıdan kaçmalıyım!',
            en: 'The floodgate alone isn\'t enough—I don\'t have enough VHS evidence! I have to confront Kerem and flee!',
          },
          undefined,
          5
        );
      }
    },
  });

  // Confront Kerem
  ctx.interactables.push({
    id: 'confront_kerem',
    mesh: kerem,
    prompt: { tr: 'Kerem Bey ile Yüzleş', en: 'Confront Mr. Kerem' },
    enabled: true,
    onInteract: () => {
      const choices = [
        {
          label: {
            tr: 'Onu itip ön kapıdan sabah sisine kaç',
            en: 'Push past him and flee into the dawn fog',
          },
          onSelect: () => ctx.triggerEnding('survival'),
        },
        {
          label: {
            tr: 'Teklifi kabul et — vardiyada kal',
            en: 'Accept his deal — stay on the night shift',
          },
          onSelect: () => ctx.triggerEnding('dark'),
        },
      ];

      if (ctx.vhsCollected >= 2 && locksOpened >= 3) {
        choices.unshift({
          label: {
            tr: 'VHS kasetlerini göster ve tahliye vanasını patlat (Gerçek Son)',
            en: 'Show the VHS tapes and blow the floodgate (True Ending)',
          },
          onSelect: () => ctx.triggerEnding('true'),
        });
      }

      ctx.showDialogue(
        'KEREM BEY',
        {
          tr: '"Kardeşin Mira\'nın ilaçları için paraya ihtiyacın var. Seçimini yap Baelon."',
          en: '"You need the money for Mira\'s medicine. Make your choice, Baelon."',
        },
        choices
      );
    },
  });
}
