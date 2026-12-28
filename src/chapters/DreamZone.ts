import * as THREE from 'three';
import { GameContext } from '../engine/WorldTypes';
import { TextureLibrary } from '../engine/Textures';
import { ModelLibrary } from '../models/ModelLibrary';

export function buildDreamSequence(ctx: GameContext, onWakeUp: () => void) {
  ctx.clearZone();
  ctx.inWater = false;
  ctx.setChapter(1, 'RÜYA ALEMİ // 03:33');
  ctx.setObjective({
    tr: 'BİLİNÇALTI: Yüzen taşlardan geç [SPACE], tapınakta ELİF ile konuş [E] ve 3 Anı Odasındaki mühürleri sırayla çöz!',
    en: 'SUBCONSCIOUS: Cross the stones [SPACE], speak with ELIF [E] at the sanctum, and solve the 3 Memory Rooms in order!',
  });
  ctx.setAmbient('poolrooms');

  ctx.scene.background = new THREE.Color(0x0b0612);
  ctx.scene.fog = new THREE.FogExp2(0x11091c, 0.036);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: TextureLibrary.poolTile(3, 3, true),
    color: 0x6b21a8,
    roughness: 0.25,
    metalness: 0.2,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x161221,
    roughness: 0.45,
  });

  const addPlatform = (w: number, h: number, d: number, x: number, topY: number, z: number, mat = stoneMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, topY - h / 2, z);
    mesh.receiveShadow = true;
    ctx.scene.add(mesh);
    ctx.platforms.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      topY,
    });
    return mesh;
  };

  // === STAGE 1: THE MEMORY BRIDGE (PARKOUR OVER SUBCONSCIOUS VOID) ===
  addPlatform(6.5, 0.6, 6.5, 0, 0, 18); // Start Island
  const parkourSteps: [number, number, number, number, number][] = [
    [0, 0.2, 12.2, 2.8, 2.8],
    [-1.4, 0.5, 8.2, 2.6, 2.6],
    [1.3, 0.8, 4.4, 2.6, 2.6],
    [0, 1.0, 0.6, 2.8, 2.8],
    [0, 0.6, -3.4, 3.0, 2.8],
  ];
  for (const [px, py, pz, pw, pd] of parkourSteps) {
    addPlatform(pw, 0.5, pd, px, py, pz, darkStoneMat);
  }

  // === STAGE 2: CENTRAL SANCTUM + 3 MEMORY DIORAMA ROOMS ===
  addPlatform(10.5, 0.7, 14.0, 0, 0, -13.5); // Central Sanctum
  addPlatform(10.0, 0.7, 7.5, -10.0, 0, -14.0); // Left Wing: 1998 Control Room (Blue)
  addPlatform(10.0, 0.7, 7.5, 10.0, 0, -14.0);  // Right Wing: Mira's Hospital Room (Gold)

  // Left Diorama: Father's 1998 Control Console
  const consoleProp = ModelLibrary.createControlConsole();
  consoleProp.position.set(-12.5, 0, -14.0);
  consoleProp.rotation.y = Math.PI / 2;
  ctx.scene.add(consoleProp);

  // Right Diorama: Mira's Hospital Bed & IV Drip
  const hospBed = ModelLibrary.createHospitalBed();
  hospBed.position.set(12.2, 0, -14.0);
  hospBed.rotation.y = -Math.PI / 2;
  ctx.scene.add(hospBed);

  // === STAGE 3: ASCENDING STAIRS TO THE AWAKENING DOOR ===
  for (let s = 0; s < 4; s++) {
    addPlatform(3.2, 0.45, 2.3, 0, 0.55 + s * 0.55, -22.2 - s * 2.5, darkStoneMat);
  }
  addPlatform(6.5, 0.7, 5.5, 0, 2.5, -33.0);

  // Giant Abyssal Watchers looming in the fog
  const colossusLeft = ModelLibrary.createGiantColossus();
  colossusLeft.position.set(-19, -2.5, -24);
  ctx.scene.add(colossusLeft);

  const colossusRight = ModelLibrary.createGiantColossus();
  colossusRight.position.set(19, -2.5, -24);
  ctx.scene.add(colossusRight);

  // Floating Astral Embers
  const emberCount = 220;
  const emberGeo = new THREE.BufferGeometry();
  const emberPos = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3] = (Math.random() - 0.5) * 38;
    emberPos[i * 3 + 1] = Math.random() * 14 - 2;
    emberPos[i * 3 + 2] = Math.random() * 58 - 36;
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const embers = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({ color: 0xa78bfa, size: 0.11, transparent: true, opacity: 0.6 })
  );
  ctx.scene.add(embers);

  // Lighting
  ctx.scene.add(new THREE.HemisphereLight(0xa78bfa, 0x160c24, 1.25));
  const endLight = new THREE.PointLight(0x38bdf8, 3.6, 22, 1.2);
  endLight.position.set(0, 4.8, -32);
  ctx.scene.add(endLight);

  // Awakening Door at top summit
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
  });
  const wakeDoor = ctx.addBox(2.2, 3.2, 0.3, 0, 4.1, -35.0, doorMat, false);

  // Player Spawn
  ctx.respawnPoint.set(0, 1.68, 18);
  ctx.camera.position.copy(ctx.respawnPoint);
  ctx.camera.rotation.set(0, 0, 0);

  ctx.showDialogue(
    'BAELON (UYKUDA / DREAMING)',
    {
      tr: 'Neredeyim ben...? En son dairemde yatağa uzanmıştım. Köprünün ucunda biri beni bekliyor—karşıya atlayıp onunla konuşmalıyım!',
      en: 'Where am I...? I just lay down in my apartment. Someone is waiting across the broken bridge—I need to jump over and talk to them!',
    },
    undefined,
    7
  );

  // === ELİF 3D SPIRIT NPC (Interactive Branching Lore!) ===
  const elifNpc = ModelLibrary.createCustomerNPC(0x38bdf8, 0xe2e8f0);
  elifNpc.position.set(-1.6, 0, -9.2);
  elifNpc.rotation.y = 0.3;
  ctx.scene.add(elifNpc);

  ctx.interactables.push({
    id: 'dream_elif_npc',
    mesh: elifNpc,
    prompt: { tr: 'Elif\'in Ruhu ile Konuş [E]', en: 'Speak with Elif\'s Spirit [E]' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('interact');
      ctx.showDialogue(
        'ELİF (1998 REZERVUAR BEKÇİSİ)',
        {
          tr: '"Hoş geldin Baelon. Burası gerçek bir yer değil—Aquarius havuzlarının altındaki Yarığın zihnine yansıttığı anı dünyası. Babanla 1998\'de burada çalışıyordum."',
          en: '"Welcome, Baelon. This isn\'t a physical place—it\'s a memory realm projected by the Rift beneath Aquarius Baths. I worked here with your father in 1998."',
        },
        [
          {
            label: { tr: '"Babam ve kardeşim Mira\'ya ne oldu?"', en: '"What happened to my father and Mira?"' },
            onSelect: () => {
              ctx.showDialogue(
                'ELİF',
                {
                  tr: '"Baban Yarığı kapatmaya çalışırken Kerem onu aşağıda bıraktı. Sızan termal sular Mira\'yı hasta etti. Soldaki Kontrol Odasında Mavi Mührü, sağdaki Hastane Odasında Altın Mührü, kuzeyde Kızıl Mührü kır!"',
                  en: '"Kerem trapped your father below when he tried to seal the Rift. The leaking water made Mira sick. Break the Blue Seal in the Left Control Room, Gold in the Right Hospital Room, and Crimson in the North!"',
                },
                undefined,
                9
              );
            },
          },
          {
            label: { tr: '"Buradan nasıl uyanacağım?"', en: '"How do I wake up from here?"' },
            onSelect: () => {
              ctx.showDialogue(
                'ELİF',
                {
                  tr: '"Sunaktaki SOLARIS silahını al—babanın icadıdır. 3 Mührü sırayla (Mavi -> Altın -> Kızıl) kır, sonra dairendeki cep saatinin durduğu frekansı (742) kapıya gir. Dışarıda Dedektif Arya seni bulacak."',
                  en: '"Take SOLARIS from the pedestal—your father built it. Break the 3 Seals (Blue -> Gold -> Crimson), then enter your father\'s watch code (742) at the top door. Detective Arya will find you outside."',
                },
                undefined,
                9
              );
            },
          },
        ]
      );
    },
  });

  // === SOLARIS WEAPON SHRINE ===
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.9, 12), darkStoneMat);
  pedestal.position.set(1.6, 0.45, -9.2);
  ctx.scene.add(pedestal);

  const solarisPickup = ModelLibrary.createSolarisRelic();
  solarisPickup.position.set(1.6, 1.15, -9.2);
  solarisPickup.scale.setScalar(1.6);
  ctx.scene.add(solarisPickup);

  const solarisLight = new THREE.PointLight(0x38bdf8, 2.4, 7);
  solarisLight.position.set(1.6, 1.5, -9.2);
  ctx.scene.add(solarisLight);

  const solarisInter = {
    id: 'pickup_solaris',
    mesh: solarisPickup,
    prompt: { tr: 'Astral Silahı Al: SOLARIS [E]', en: 'Take Astral Weapon: SOLARIS [E]' },
    enabled: true,
    onInteract: () => {
      solarisInter.enabled = false;
      solarisPickup.visible = false;
      solarisLight.intensity = 0;
      ctx.unlockItem(4);
      ctx.playSound('powerout');
      ctx.showDialogue(
        'ELİF',
        {
          tr: '"SOLARIS\'i aldın! [Sol Tık] veya [Q] ile ateş ederek Kabus varlığını 3 vuruşta yok edebilirsin!"',
          en: '"You have SOLARIS! Fire with [Left Click] or [Q] to banish the Nightmare in 3 hits!"',
        },
        undefined,
        6
      );
    },
  };
  ctx.interactables.push(solarisInter);

  // === 3 MEMORY SEALS INSIDE THE 3 DIORAMA ROOMS ===
  let currentStep = 0;
  let doorUnlocked = false;
  const sealMeshes: THREE.Mesh[] = [];

  const sealConfigs = [
    {
      order: 0,
      pos: [-10.5, 1.5, -14.0],
      color: 0x38bdf8,
      name: { tr: '1. MAVİ MÜHÜR (1998 Kontrol Odası)', en: '1. BLUE SEAL (1998 Control Room)' },
      storyTitle: { tr: 'ANI #1 — 1998 KONTROL ODASI', en: 'MEMORY #1 — 1998 CONTROL ROOM' },
      storyBody: {
        tr: 'Monitörlerde babanın son kaydı beliriyor:\n"Tarih: 14 Kasım 1998. Kerem jeneratörü kesti, beton dökülüyor. Baelon eğer bunu görüyorsan bil ki Yarığı kapatmak için 7-4-2 frekansını unutma."',
        en: 'Your father\'s final log flickers on the CRT monitors:\n"Nov 14, 1998. Kerem cut the power; they\'re pouring concrete. Baelon, if you see this, remember frequency 7-4-2 to close the Rift."',
      },
    },
    {
      order: 1,
      pos: [10.5, 1.5, -14.0],
      color: 0xfacc15,
      name: { tr: '2. ALTIN MÜHÜR (Mira\'nın Hastane Odası)', en: '2. GOLD SEAL (Mira\'s Hospital Room)' },
      storyTitle: { tr: 'ANI #2 — MİRA\'NIN ODASI', en: 'MEMORY #2 — MIRA\'S ROOM' },
      storyBody: {
        tr: 'Hastane yatağının başucunda Mira\'nın çizdiği resim duruyor. Arkasında not:\n"Abi, suyun altındaki dev gözler beni izliyor ama sen SOLARIS ile beni koruyacaksın."',
        en: 'On the hospital nightstand sits Mira\'s drawing. A note on the back reads:\n"Brother, the giant eyes under the water watch me, but you will protect me with SOLARIS."',
      },
    },
    {
      order: 2,
      pos: [0, 1.5, -18.5],
      color: 0xef4444,
      name: { tr: '3. KIZIL MÜHÜR (Uyanış Sunak)', en: '3. CRIMSON SEAL (Awakening Altar)' },
      storyTitle: { tr: 'ANI #3 — UYANIŞ', en: 'MEMORY #3 — THE AWAKENING' },
      storyBody: {
        tr: 'Üç anı birleşti! Kerem şu an daireni ateşe veriyor. Merdivenlerden çık, cep saatinin kodu 742 ile uyan ve arabana binip lokantaya geri dön!',
        en: 'The three memories align! Kerem is torching your apartment right now. Climb the stairs, wake up with code 742, and drive back to the diner!',
      },
    },
  ];

  sealConfigs.forEach((sc) => {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: sc.color, emissive: sc.color, emissiveIntensity: 0.9 })
    );
    mesh.position.set(sc.pos[0], sc.pos[1], sc.pos[2]);
    ctx.scene.add(mesh);
    sealMeshes.push(mesh);

    const light = new THREE.PointLight(sc.color, 2.2, 8);
    light.position.set(sc.pos[0], sc.pos[1] + 0.5, sc.pos[2]);
    ctx.scene.add(light);

    const inter = {
      id: `dream_seal_${sc.order}`,
      mesh,
      prompt: { tr: `Mührü Kır: ${sc.name.tr}`, en: `Break Seal: ${sc.name.en}` },
      enabled: true,
      onInteract: () => {
        if (sc.order !== currentStep) {
          ctx.triggerJumpscare(850);
          ctx.sanity = Math.max(15, ctx.sanity - 20);
          ctx.showDialogue(
            'KABUS / NIGHTMARE',
            { tr: 'YANLIŞ SIRA! Sıra: Mavi (Sol) -> Altın (Sağ) -> Kızıl (Kuzey)!', en: 'WRONG ORDER! Order: Blue (Left) -> Gold (Right) -> Crimson (North)!' },
            undefined,
            4
          );
          return;
        }

        inter.enabled = false;
        mesh.visible = false;
        currentStep++;
        ctx.playSound('interact');
        ctx.showNote(sc.storyTitle, sc.storyBody);

        const pct = Math.round((currentStep / 3) * 100);
        ctx.setObjective({
          tr: `2 DÜNYA DENGESİ: %${pct} — ${currentStep < 3 ? 'Sonraki Anı Odasına git!' : 'Merdivenlerden çık ve 742 ile uyan!'}`,
          en: `2-WORLD BALANCE: ${pct}% — ${currentStep < 3 ? 'Go to the next Memory Room!' : 'Climb the stairs and wake up with 742!'}`,
        });

        if (currentStep === 2) {
          ctx.triggerJumpscare(700);
        }

        if (currentStep >= 3) {
          doorUnlocked = true;
          doorMat.color.setHex(0xe0f2fe);
          doorMat.emissive.setHex(0x38bdf8);
          doorMat.emissiveIntensity = 1.25;
          ctx.playSound('powerout');
        }
      },
    };
    ctx.interactables.push(inter);
  });

  // Nightmare Stalker patrolling the Sanctum (3 HP — banishable with SOLARIS!)
  const nightmare = ModelLibrary.createStalkerEntity();
  nightmare.position.set(0, 0, -19.5);
  ctx.scene.add(nightmare);

  ctx.enemies.push({
    id: 'dream_nightmare',
    mesh: nightmare,
    position: nightmare.position,
    speed: 2.5,
    stunTimer: 0,
    active: !ctx.exploreMode,
    patrolPoints: [new THREE.Vector3(-10, 0, -14), new THREE.Vector3(10, 0, -14)],
    patrolIdx: 0,
    aggroRange: 14,
    hp: 3,
  });

  let sanctumReached = false;
  ctx.zoneTick = (dt: number, time: number) => {
    if (!sanctumReached && ctx.camera.position.z < -6.5) {
      sanctumReached = true;
      ctx.respawnPoint.set(0, 1.68, -8.0);
    }

    colossusLeft.position.y = -2.5 + Math.sin(time * 1.1) * 0.4;
    colossusRight.position.y = -2.5 + Math.cos(time * 1.1) * 0.4;
    colossusLeft.lookAt(ctx.camera.position.x, -2.5, ctx.camera.position.z);
    colossusRight.lookAt(ctx.camera.position.x, -2.5, ctx.camera.position.z);

    const ePos = embers.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ePos.count; i++) {
      let y = ePos.getY(i) + dt * 1.4;
      if (y > 12) y = -2.0;
      ePos.setY(i, y);
    }
    ePos.needsUpdate = true;

    if (solarisPickup.visible) {
      solarisPickup.rotation.y += dt * 1.6;
      solarisPickup.position.y = 1.15 + Math.sin(time * 2.5) * 0.08;
    }

    for (const sm of sealMeshes) {
      if (sm.visible) {
        sm.rotation.y += dt * 2.0;
        sm.position.y = 1.5 + Math.sin(time * 3) * 0.15;
      }
    }
  };

  ctx.interactables.push({
    id: 'wake_door',
    mesh: wakeDoor,
    maxDist: 4.0,
    prompt: { tr: 'Uyanış Kapısını Aç [E]', en: 'Open Awakening Door [E]' },
    enabled: true,
    onInteract: () => {
      if (!doorUnlocked) {
        ctx.playSound('stinger');
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Kapı mühürlü! Önce 3 Anı Odasındaki mühürleri sırayla (Mavi -> Altın -> Kızıl) kırmalıyım.',
            en: 'The door is sealed! I need to break the 3 Memory Seals in order (Blue -> Gold -> Crimson) first.',
          },
          undefined,
          4
        );
        return;
      }
      ctx.askCode(
        '742',
        {
          tr: 'Gerçek Dünya Bağlantısı: Babanın cep saatindeki frekansı gir (07:42 -> 742).',
          en: 'Real-World Link: Enter the frequency from your father\'s pocket watch (07:42 -> 742).',
        },
        () => {
          ctx.playSound('explosion');
          ctx.triggerFade(() => onWakeUp());
        }
      );
    },
  });
}
