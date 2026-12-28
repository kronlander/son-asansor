import * as THREE from 'three';
import { GameContext } from '../engine/WorldTypes';
import { TextureLibrary } from '../engine/Textures';
import { ModelLibrary } from '../models/ModelLibrary';
import { shadowLight } from '../engine/PostFX';
import { T } from '../i18n/translations';
import { buildDreamSequence } from './DreamZone';

export function buildDinerChapter(
  ctx: GameContext,
  startAtChapter2: boolean | 'explosion' = false,
  onEnterSectorB: () => void
) {
  ctx.clearZone();
  ctx.inWater = false;
  ctx.scene.background = new THREE.Color(0x0a1120);
  ctx.scene.fog = new THREE.FogExp2(0x0c1424, 0.024);
  ctx.setAmbient('diner');

  const floorTex = TextureLibrary.dinerFloor(7, 6);
  const wallTex = TextureLibrary.dinerWall(4, 1);
  const asphaltTex = TextureLibrary.asphalt(6, 4);
  const woodMat = new THREE.MeshStandardMaterial({ map: TextureLibrary.wood(), roughness: 0.75 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.6 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.9 });

  // Wet reflective diner floor & wet rain-slicked asphalt
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 13),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.22, metalness: 0.15, envMapIntensity: 1.4 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  ctx.scene.add(floor);

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(16, 13), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 3.6;
  ctx.scene.add(ceiling);

  // Back Alley exterior: X [-10, 10], Z [-19, -7]
  const alleyFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 12),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.16, metalness: 0.22, envMapIntensity: 1.6 })
  );
  alleyFloor.rotation.x = -Math.PI / 2;
  alleyFloor.position.set(0, -0.01, -13);
  ctx.scene.add(alleyFloor);

  // Outer walls
  ctx.addBox(0.4, 3.6, 13, -8, 1.8, -0.5, wallMat, true); // West wall
  ctx.addBox(0.4, 3.6, 13, 8, 1.8, -0.5, wallMat, true); // East wall
  // South front wall with large glass window AND open doorway (X: 2.5..4.5)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.25,
    roughness: 0.1,
    metalness: 0.6,
  });
  ctx.addBox(6, 3.6, 0.4, -5, 1.8, 6, wallMat, true); // Left solid wall (-8..-2)
  ctx.addBox(3.0, 3.6, 0.4, 6.5, 1.8, 6, wallMat, true); // Right solid wall (5..8)
  ctx.addBox(4.0, 1.0, 0.4, 0, 0.5, 6, wallMat, true); // Under window (-2..2)
  ctx.addBox(7.0, 0.8, 0.4, 1.5, 3.2, 6, wallMat, false); // Header over window + open door (-2..5) — NO COLLIDE!
  ctx.addBox(4.0, 1.8, 0.1, 0, 1.9, 6, glassMat, true); // Front window (-2..2)

  // === WIDE NEIGHBORHOOD STREET (Z: 6..32, X: -44..44) ===
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.12 });
  const roadMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.14, metalness: 0.25, envMapIntensity: 1.7 });

  const nearSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(140, 5), sidewalkMat);
  nearSidewalk.rotation.x = -Math.PI / 2;
  nearSidewalk.position.set(0, 0.01, 8.5);
  ctx.scene.add(nearSidewalk);

  const farSidewalk = new THREE.Mesh(new THREE.PlaneGeometry(140, 5), sidewalkMat);
  farSidewalk.rotation.x = -Math.PI / 2;
  farSidewalk.position.set(0, 0.01, 25.5);
  ctx.scene.add(farSidewalk);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 12), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 17);
  ctx.scene.add(road);

  // Yellow dashed road lines + White Zebra Crosswalks
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let dx = -64; dx <= 64; dx += 4.0) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.18), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(dx, 0.02, 17);
    ctx.scene.add(dash);
  }
  const zebraMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
  for (const cx of [-8.5, 10.5]) {
    for (let z = 12.2; z <= 21.8; z += 1.4) {
      const stripe = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), zebraMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(cx, 0.025, z);
      ctx.scene.add(stripe);
    }
  }

  // Street playable boundaries (hidden behind road barriers & distant buildings)
  ctx.colliders.push({ minX: -36, maxX: 36, minZ: 27.6, maxZ: 28.5 });
  ctx.colliders.push({ minX: -36.5, maxX: -35.5, minZ: 6, maxZ: 28 });
  ctx.colliders.push({ minX: 35.5, maxX: 36.5, minZ: 6, maxZ: 28 });

  // === AQUARIUS GAS STATION / AKARYAKIT İSTASYONU (West End: X -28..-19, Z 1..9) ===
  const gasForecourt = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 })
  );
  gasForecourt.rotation.x = -Math.PI / 2;
  gasForecourt.position.set(-24, 0.015, 5);
  ctx.scene.add(gasForecourt);

  // Gas Station Canopy + 4 Pillars
  ctx.addBox(9.5, 0.45, 6.5, -24, 3.6, 5.5, new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }), false);
  for (const [px, pz] of [[-28, 3], [-20, 3], [-28, 8], [-20, 8]]) {
    ctx.addBox(0.32, 3.6, 0.32, px, 1.8, pz, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 }), true);
  }
  const gasLight = new THREE.PointLight(0xfef9c3, 3.2, 16, 1.2);
  gasLight.position.set(-24, 3.2, 5.5);
  ctx.scene.add(gasLight);

  // Gas Station Kiosk Building
  ctx.addBox(8.5, 3.4, 4.0, -24, 1.7, -1.0, new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }), true);
  const kioskWin = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 1.6),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.5 })
  );
  kioskWin.position.set(-24, 1.6, 1.02);
  ctx.scene.add(kioskWin);

  // 2 Detailed Fuel Pumps
  for (const fx of [-25.8, -22.2]) {
    const pump = ModelLibrary.createFuelPump();
    pump.position.set(fx, 0, 5.5);
    ctx.scene.add(pump);
    ctx.colliders.push({ minX: fx - 0.55, maxX: fx + 0.55, minZ: 5.0, maxZ: 6.0 });
    ctx.interactables.push({
      id: `fuel_pump_${fx}`,
      mesh: pump,
      prompt: { tr: 'Yakıt Pompasını Kontrol Et', en: 'Check Fuel Pump' },
      enabled: true,
      onInteract: () => {
        ctx.playSound('interact');
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Mahalle benzinliği... Gece tarifesi açık ama içeride kimse yok. Depolar dolu.',
            en: 'The neighborhood gas station... Night pumps are on, though nobody is at the counter.',
          },
          undefined,
          4
        );
      },
    });
  }

  // Neighborhood Bus Stop, Corner Park & Fire Hydrant
  const busStop = ModelLibrary.createBusStop();
  busStop.position.set(8.2, 0, 8.8);
  ctx.scene.add(busStop);
  ctx.colliders.push({ minX: 6.7, maxX: 9.7, minZ: 8.1, maxZ: 9.4 });

  for (const bx of [23.5, 27.5]) {
    const bench = ModelLibrary.createParkBench();
    bench.position.set(bx, 0, 8.6);
    ctx.scene.add(bench);
    ctx.colliders.push({ minX: bx - 0.85, maxX: bx + 0.85, minZ: 8.2, maxZ: 9.0 });
  }

  const hydrant = ModelLibrary.createFireHydrant();
  hydrant.position.set(-3.0, 0, 9.3);
  ctx.scene.add(hydrant);

  // === INTERACTIVE NEIGHBORHOOD NPCS ===
  // 1. Gas Station Attendant (Tarık)
  const gasAttendant = ModelLibrary.createCustomerNPC(0xef4444, 0xd6b49c);
  gasAttendant.position.set(-20.5, 0, 2.2);
  ctx.scene.add(gasAttendant);
  ctx.interactables.push({
    id: 'npc_gas_attendant',
    mesh: gasAttendant,
    prompt: { tr: 'Benzinlik Görevlisi Tarık ile Konuş', en: 'Talk to Gas Attendant Tarik' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('interact');
      ctx.showDialogue(
        'TARIK (BENZİNLİK / GAS STATION)',
        {
          tr: '"Gece vardiyasında mısın Baelon? Az önce siyah takım elbiseli uzun bir adam lokantanın arkasına doğru yürüdü."',
          en: '"Working the night shift, Baelon? A tall man in a black coat just walked behind your diner a few minutes ago."',
        },
        [
          {
            label: { tr: '"1998\'deki havuzlar hakkında ne biliyorsun?"', en: '"What do you know about the 1998 pools?"' },
            onSelect: () => {
              ctx.showDialogue(
                'TARIK',
                {
                  tr: '"Belediye orayı kapattığında ben çocuktum. Suyun altında uyuyanlar rüyalarına girer derlerdi. Mavi, Altın, Kızıl mühürlerden bahsederlerdi..."',
                  en: '"I was a kid when the city sealed it. People said whatever sleeps under the water invades your dreams... talking about Blue, Gold, and Crimson seals."',
                },
                undefined,
                7
              );
            },
          },
          {
            label: { tr: '"Sağ ol Tarık, dikkatli olurum."', en: '"Thanks Tarik, I\'ll stay sharp."' },
            onSelect: () => {},
          },
        ]
      );
    },
  });

  // 2. Old Man at Bus Stop (Kemal Amca)
  const oldMan = ModelLibrary.createCustomerNPC(0x475569, 0xcbd5e1);
  oldMan.position.set(6.4, 0, 8.6);
  oldMan.rotation.y = Math.PI / 4;
  ctx.scene.add(oldMan);
  ctx.interactables.push({
    id: 'npc_bus_oldman',
    mesh: oldMan,
    prompt: { tr: 'Duraktaki Kemal Amca ile Konuş', en: 'Talk to Old Man Kemal at Bus Stop' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('interact');
      ctx.showDialogue(
        'KEMAL AMCA (DURAK / BUS STOP)',
        {
          tr: '"Bu mahallede gece 02:00\'den sonra uyuma evlat... Uyursan rüyan gerçek olur, uyanamazsın."',
          en: '"Don\'t fall asleep after 2 AM in this neighborhood, kid... If you dream, the nightmare follows you awake."',
        },
        [
          {
            label: { tr: '"Neden böyle söylüyorsun?"', en: '"Why do you say that?"' },
            onSelect: () => {
              ctx.showDialogue(
                'KEMAL AMCA',
                {
                  tr: '"Senden önceki işçi Elif de rüyalarında o kızıl koridoru gördüğünü söylemişti. İki gün sonra ortadan kayboldu. Evine dikkat et."',
                  en: '"Elif, the worker before you, said she saw that crimson corridor in her sleep. Two days later she vanished. Watch your apartment."',
                },
                undefined,
                7
              );
            },
          },
          {
            label: { tr: '"Anladım, iyi geceler."', en: '"I understand, good night."' },
            onSelect: () => {},
          },
        ]
      );
    },
  });

  // 3. Neighbor near Park Bench (Selin)
  const neighbor = ModelLibrary.createCustomerNPC(0x8b5cf6, 0xe2c7b3);
  neighbor.position.set(25.5, 0, 8.9);
  neighbor.rotation.y = -Math.PI / 3;
  ctx.scene.add(neighbor);
  ctx.interactables.push({
    id: 'npc_neighbor_selin',
    mesh: neighbor,
    prompt: { tr: 'Komşu Selin ile Konuş', en: 'Talk to Neighbor Selin' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('interact');
      ctx.showDialogue(
        'SELİN (KOMŞU / NEIGHBOR)',
        {
          tr: '"Baelon! Dairenin önünden az önce yanık gaz kokusu geliyordu. Kerem Bey\'in adamları binanın etrafında dolaşıyor gibiydi."',
          en: '"Baelon! I smelled gas near your apartment earlier. It looked like Mr. Kerem\'s men were lurking around the building."',
        },
        [
          {
            label: { tr: '"Kardeşim Mira güvende mi?"', en: '"Is my sister Mira safe?"' },
            onSelect: () => {
              ctx.showDialogue(
                'SELİN',
                {
                  tr: '"Mira hastanede güvende merak etme. Ama senin bu gece buradan sağ çıkman lazım. Arabanın anahtarı cebinde değil mi?"',
                  en: '"Mira is safe at the hospital, don\'t worry. But you need to survive tonight. You have your car keys in your pocket, right?"',
                },
                undefined,
                6
              );
            },
          },
          {
            label: { tr: '"Kontrol edeceğim, sağ ol."', en: '"I\'ll check it out, thanks."' },
            onSelect: () => {},
          },
        ]
      );
    },
  });

  // Distant City Skyline & Sidewalk Road Barriers + Dense Lit City Towers
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 });
  for (const bx of [-35.8, 35.8]) {
    ctx.addBox(0.5, 1.0, 4.2, bx, 0.5, 8.5, barrierMat, true);
    ctx.addBox(0.5, 1.0, 4.2, bx, 0.5, 25.5, barrierMat, true);
  }
  const winGlowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  for (const [bx, bz, bw, bh] of [
    [-50, 2, 14, 15], [-50, 30, 14, 18], [50, 2, 14, 16], [50, 30, 14, 14],
    [-28, 38, 12, 20], [-10, 40, 14, 24], [10, 39, 13, 22], [28, 38, 12, 17],
  ]) {
    ctx.addBox(bw, bh, 10, bx, bh / 2, bz, new THREE.MeshStandardMaterial({ color: 0x151820, roughness: 0.9 }), false);
    for (let wy = 3; wy < bh - 2; wy += 3.2) {
      for (let wx = -bw * 0.3; wx <= bw * 0.3; wx += 3.2) {
        if (Math.random() > 0.45) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), winGlowMat);
          w.position.set(bx + wx, wy, bz > 20 ? bz - 5.05 : bz + 5.05);
          if (bz > 20) w.rotation.y = Math.PI;
          ctx.scene.add(w);
        }
      }
    }
  }

  // Diner Facade Signboard (realistic warm backlit signage)
  const signBack = ctx.addBox(6.0, 0.9, 0.2, 0, 3.25, 6.22, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }), false);
  signBack.castShadow = false;
  const dinerNeon = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.65, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.85, roughness: 0.3 })
  );
  dinerNeon.position.set(0, 3.25, 6.32);
  ctx.scene.add(dinerNeon);

  const dinerTrim = new THREE.Mesh(
    new THREE.BoxGeometry(16, 0.16, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 })
  );
  dinerTrim.position.set(0, 3.58, 6.15);
  ctx.scene.add(dinerTrim);

  // Across-the-street realistic storefronts (at Z: 30, facing street)
  const shops = [
    { x: -16, w: 12, color: 0x262f3b, glow: 0xd1fae5, light: 0xa7f3d0 }, // Pharmacy
    { x: 0, w: 14, color: 0x2b252c, glow: 0xfde68a, light: 0xfef08a },   // Bookstore / Video
    { x: 16, w: 12, color: 0x292524, glow: 0xffedd5, light: 0xfdba74 },  // 24H Market
  ];
  for (const s of shops) {
    ctx.addBox(s.w, 6.0, 4, s.x, 3.0, 30, new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.85 }), true);
    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(s.w - 2.2, 2.2),
      new THREE.MeshStandardMaterial({ color: s.glow, emissive: s.light, emissiveIntensity: 0.55, roughness: 0.2 })
    );
    windowGlow.position.set(s.x, 1.5, 27.95);
    windowGlow.rotation.y = Math.PI;
    ctx.scene.add(windowGlow);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(s.w * 0.65, 0.65, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: s.light, emissiveIntensity: 0.35, roughness: 0.4 })
    );
    sign.position.set(s.x, 3.6, 27.9);
    ctx.scene.add(sign);

    const shopLight = new THREE.PointLight(s.light, 2.2, 16, 1.4);
    shopLight.position.set(s.x, 3.2, 26.0);
    ctx.scene.add(shopLight);
  }

  // 4 Streetlamps along the road
  const lampXs = [-16, -5, 6, 17];
  for (const lx of lampXs) {
    const lamp = ModelLibrary.createStreetLamp(0xfef08a);
    lamp.position.set(lx, 0, 9.6);
    lamp.rotation.y = -Math.PI / 2;
    ctx.scene.add(lamp);

    const sl = new THREE.PointLight(0xfde68a, 3.2, 18, 1.25);
    sl.position.set(lx, 4.3, 10.4);
    ctx.scene.add(sl);
  }

  // Soda Vending Machine outside Diner
  const vending = ModelLibrary.createVendingMachine();
  vending.position.set(-4.5, 0, 6.65);
  ctx.scene.add(vending);
  ctx.colliders.push({ minX: -5.1, maxX: -3.9, minZ: 6.2, maxZ: 7.1 });
  let sodaUsed = false;
  ctx.interactables.push({
    id: 'vending_machine',
    mesh: vending,
    prompt: { tr: 'Soğuk İçecek Al (+Akıl Sağlığı)', en: 'Buy Cold Soda (+Sanity)' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('interact');
      if (!sodaUsed) {
        sodaUsed = true;
        ctx.sanity = Math.min(100, ctx.sanity + 20);
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Buz gibi bir gazoz... Kendimi çok daha iyi hissediyorum (+20 Akıl Sağlığı). Sokaktaki neon ışıklar içimi rahatlatıyor.',
            en: 'An ice-cold soda... I feel much sharper now (+20 Sanity). The neon street lights are comforting.',
          },
          undefined,
          4
        );
      } else {
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Otomatta bozuk param kalmadı.',
            en: 'I\'m out of coins for the vending machine.',
          },
          undefined,
          3
        );
      }
    },
  });

  // === SURROUNDING CITY BUILDINGS & BAELON'S APARTMENT ===
  // West Neighbor Building (X: -19..-9, Z: -4..6)
  ctx.addBox(10, 6.5, 10, -14, 3.25, 1, new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.85 }), true);
  for (const wy of [2.0, 4.4]) {
    for (const wx of [-16.5, -11.5]) {
      const w = new THREE.Mesh(
        new THREE.PlaneGeometry(1.8, 1.5),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.4 })
      );
      w.position.set(wx, wy, 6.02);
      ctx.scene.add(w);
    }
  }

  // Skyline Background Buildings behind the opposite street (Z: 30)
  for (const [bx, bw, bh, bc] of [
    [-18, 10, 11, 0x1e2229],
    [-6, 11, 14, 0x232730],
    [7, 10, 12, 0x1c2026],
    [19, 10, 10, 0x252830],
  ]) {
    ctx.addBox(bw, bh, 6, bx, bh / 2, 31, new THREE.MeshStandardMaterial({ color: bc, roughness: 0.9 }), false);
  }

  // Baelon's Apartment Building on East Side (X: 11..21, Z: -4..6)
  // Open Doorway at X: 14..16, Z: 6
  const aptWallMat = new THREE.MeshStandardMaterial({ color: 0x332d28, roughness: 0.85 });
  const aptFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({ map: TextureLibrary.wood(), roughness: 0.65 })
  );
  aptFloor.rotation.x = -Math.PI / 2;
  aptFloor.position.set(16, 0.01, 1);
  ctx.scene.add(aptFloor);

  const aptCeil = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: 0x1e1b18 }));
  aptCeil.rotation.x = Math.PI / 2;
  aptCeil.position.set(16, 3.6, 1);
  ctx.scene.add(aptCeil);

  ctx.addBox(0.4, 3.6, 10, 11, 1.8, 1, aptWallMat, true); // West apt wall
  ctx.addBox(0.4, 3.6, 10, 21, 1.8, 1, aptWallMat, true); // East apt wall
  ctx.addBox(10, 3.6, 0.4, 16, 1.8, -4, aptWallMat, true); // North apt wall
  ctx.addBox(3.0, 3.6, 0.4, 12.5, 1.8, 6, aptWallMat, true); // South-left (11..14)
  ctx.addBox(5.0, 3.6, 0.4, 18.5, 1.8, 6, aptWallMat, true); // South-right (16..21)
  ctx.addBox(2.0, 0.9, 0.4, 15, 3.15, 6, aptWallMat, false); // Door header — NO COLLIDE!

  // Baelon's Apartment Sign
  const aptSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.5, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.5 })
  );
  aptSign.position.set(15, 3.25, 6.22);
  ctx.scene.add(aptSign);

  const aptLight = new THREE.PointLight(0xffedd5, 2.4, 12, 1.3);
  aptLight.position.set(16, 3.1, 1);
  ctx.scene.add(aptLight);

  // Baelon's Bed + Nightstand with Father's 1998 Pocket Watch (Real-World <-> Dream Clue: 742)
  const bedFrame = ctx.addBox(1.8, 0.45, 2.4, 19.2, 0.225, -2.0, woodMat, true);
  ctx.addBox(1.7, 0.16, 2.2, 19.2, 0.52, -2.0, new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 }), false);
  ctx.addBox(0.8, 0.14, 0.45, 19.2, 0.62, -2.85, new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }), false);

  ctx.addBox(0.7, 0.65, 0.7, 17.5, 0.325, -3.1, woodMat, true);
  const pocketWatch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.85, roughness: 0.2, emissive: 0xc9a66b, emissiveIntensity: 0.35 })
  );
  pocketWatch.position.set(17.5, 0.68, -3.1);
  ctx.scene.add(pocketWatch);
  ctx.interactables.push({
    id: 'father_watch',
    mesh: pocketWatch,
    prompt: { tr: 'Babanın 1998 Cep Saatini İncele [E]', en: 'Inspect Father\'s 1998 Pocket Watch [E]' },
    enabled: true,
    onInteract: () => {
      ctx.flags.checkedWatch = true;
      ctx.playSound('interact');
      ctx.showNote(
        { tr: 'BABANIN 1998 CEP SAATİ', en: 'FATHER\'S 1998 POCKET WATCH' },
        {
          tr: 'Saatin akrep ve yelkovanı 07:42\'de durmuş. İç kapağında kazılı bir not var:\n\n"Baelon — Eğer bir gün Yarığa çekilirsen, iki dünya arasındaki kapıyı açacak frekans bu saatin durduğu andır: 7 - 4 - 2."',
          en: 'The watch hands are frozen at 07:42. Engraved inside the lid:\n\n"Baelon — If you are ever pulled into the Rift, the frequency that unlocks the door between worlds is frozen on this dial: 7 - 4 - 2."',
        }
      );
    },
  });

  // Baelon's Escape Car parked cleanly at curb (X: 15, Z: 12.1)
  const baelonCar = ModelLibrary.createCar(0x0ea5e9);
  baelonCar.position.set(15, 0, 12.1);
  ctx.scene.add(baelonCar);
  ctx.colliders.push({ minX: 12.9, maxX: 17.1, minZ: 11.1, maxZ: 13.1 });

  // Sidewalk Trees & Trash Cans
  for (const tx of [-9.5, 9.5]) {
    const tree = ModelLibrary.createStreetTree();
    tree.position.set(tx, 0, 8.6);
    ctx.scene.add(tree);
    ctx.colliders.push({ minX: tx - 0.4, maxX: tx + 0.4, minZ: 8.2, maxZ: 9.0 });
  }
  for (const cx of [-6.5, 6.5]) {
    const trash = ModelLibrary.createTrashCan();
    trash.position.set(cx, 0, 6.7);
    ctx.scene.add(trash);
  }

  // Parked Cars on curbs + 2 Passing Cars in clear lanes (zero collision!)
  const parkedCar = ModelLibrary.createCar(0x2563eb);
  parkedCar.position.set(-12, 0, 12.1);
  ctx.scene.add(parkedCar);
  ctx.colliders.push({ minX: -14.1, maxX: -9.9, minZ: 11.1, maxZ: 13.1 });

  const parkedCar2 = ModelLibrary.createCar(0xdc2626);
  parkedCar2.position.set(13, 0, 21.8);
  parkedCar2.rotation.y = Math.PI;
  ctx.scene.add(parkedCar2);
  ctx.colliders.push({ minX: 10.9, maxX: 15.1, minZ: 20.8, maxZ: 22.8 });

  const movingCar = ModelLibrary.createCar(0x10b981);
  movingCar.position.set(-34, 0, 15.2);
  ctx.scene.add(movingCar);

  const movingCar2 = ModelLibrary.createCar(0xf59e0b);
  movingCar2.position.set(34, 0, 18.8);
  movingCar2.rotation.y = Math.PI;
  ctx.scene.add(movingCar2);

  // Living Street Pedestrians walking on wide sidewalks
  const peds = [
    { mesh: ModelLibrary.createCustomerNPC(0xf59e0b), x: -10, z: 24.8, dir: 1, speed: 1.4, min: -30, max: 30 },
    { mesh: ModelLibrary.createCustomerNPC(0xec4899), x: 12, z: 9.8, dir: -1, speed: 1.25, min: -28, max: 28 },
    { mesh: ModelLibrary.createCustomerNPC(0x38bdf8), x: 2, z: 24.2, dir: 1, speed: 1.1, min: -30, max: 30 },
  ];
  for (const p of peds) {
    p.mesh.position.set(p.x, 0, p.z);
    p.mesh.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    ctx.scene.add(p.mesh);
  }

  // Street Payphone Booth with Mira's Voicemail
  const payphone = ModelLibrary.createPayphone();
  payphone.position.set(7.5, 0, 6.8);
  ctx.scene.add(payphone);
  ctx.colliders.push({ minX: 7.0, maxX: 8.0, minZ: 6.3, maxZ: 7.3 });
  ctx.interactables.push({
    id: 'street_payphone',
    mesh: payphone,
    prompt: { tr: 'Ankesörlü Telefonu Dinle (Sesli Mesaj)', en: 'Listen to Payphone (Voicemail)' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('phone');
      ctx.showDialogue(
        'MİRA (SESLİ MESAJ / VOICEMAIL)',
        {
          tr: '"Abi... Hastaneden arıyorlar, ilaçlarım yarın sabah lazım. Merak etme, iyiyim. Ama Kerem Bey\'in dükkanında dikkatli ol, sesin çok yorgun geliyordu..."',
          en: '"Baelon... The hospital called about tomorrow\'s medicine. Don\'t worry, I\'m okay. Just be careful at Mr. Kerem\'s diner, you sounded so tired..."',
        },
        undefined,
        7
      );
    },
  });

  // 3D Falling Night Rain Particles + Dynamic Weather (Storm / Lightning / Fog)
  const rain = ModelLibrary.createRainSystem(320, 76);
  ctx.scene.add(rain);
  const lightningLight = new THREE.DirectionalLight(0xc7d2fe, 0);
  lightningLight.position.set(-15, 28, 12);
  ctx.scene.add(lightningLight);
  let weatherTimer = 14;
  let lightningFlash = 0;

  let activeCustomer: { mesh: THREE.Group; state: 'entering' | 'waiting' | 'leaving'; onExitDone?: () => void } | null = null;

  ctx.zoneTick = (dt: number, time: number) => {
    // Dynamic Weather: fog density breathes & occasional distant lightning + thunder
    const fog = ctx.scene.fog as THREE.FogExp2 | null;
    if (fog) {
      fog.density = 0.022 + Math.sin(time * 0.08) * 0.006;
    }
    weatherTimer -= dt;
    if (weatherTimer <= 0) {
      weatherTimer = 18 + Math.random() * 18;
      lightningFlash = 0.32;
      ctx.playSound('thunder');
    }
    if (lightningFlash > 0) {
      lightningFlash -= dt;
      lightningLight.intensity = lightningFlash > 0.16 ? 3.5 : lightningFlash > 0 ? 1.4 : 0;
    } else {
      lightningLight.intensity = 0;
    }

    // Animate falling rain
    const rPos = rain.geometry.attributes.position as THREE.BufferAttribute;
    const rainSpd = 11.5 + Math.sin(time * 0.08) * 3.5;
    for (let i = 0; i < rPos.count; i++) {
      let y = rPos.getY(i) - dt * rainSpd;
      if (y < 0.1) y = 14.0;
      rPos.setY(i, y);
    }
    rPos.needsUpdate = true;

    // Animate passing cars in separate lanes & brake if player is in front of them
    const px = ctx.camera.position.x;
    const pz = ctx.camera.position.z;
    const car1Blocked = Math.abs(pz - movingCar.position.z) < 2.2 && px > movingCar.position.x && px - movingCar.position.x < 5.5;
    if (!car1Blocked) {
      movingCar.position.x += 8.2 * dt;
      if (movingCar.position.x > 58) movingCar.position.x = -58;
    }

    const car2Blocked = Math.abs(pz - movingCar2.position.z) < 2.2 && px < movingCar2.position.x && movingCar2.position.x - px < 5.5;
    if (!car2Blocked) {
      movingCar2.position.x -= 7.4 * dt;
      if (movingCar2.position.x < -58) movingCar2.position.x = 58;
    }

    // Animate active customer walking through the front door
    if (activeCustomer) {
      const c = activeCustomer;
      const swing = Math.sin(time * 7) * 0.45;
      const ll = c.mesh.getObjectByName('leftLeg');
      const rl = c.mesh.getObjectByName('rightLeg');
      const la = c.mesh.getObjectByName('leftArm');
      const ra = c.mesh.getObjectByName('rightArm');
      if (c.state === 'entering') {
        c.mesh.position.z -= 2.1 * dt;
        c.mesh.rotation.y = Math.PI;
        if (ll && rl && la && ra) {
          ll.rotation.x = swing; rl.rotation.x = -swing;
          la.rotation.x = -swing * 0.6; ra.rotation.x = swing * 0.6;
        }
        if (c.mesh.position.z <= -0.2) {
          c.mesh.position.z = -0.2;
          c.state = 'waiting';
          if (ll && rl && la && ra) {
            ll.rotation.x = 0; rl.rotation.x = 0; la.rotation.x = 0; ra.rotation.x = 0;
          }
        }
      } else if (c.state === 'leaving') {
        c.mesh.position.z += 2.2 * dt;
        c.mesh.rotation.y = 0;
        if (ll && rl && la && ra) {
          ll.rotation.x = swing; rl.rotation.x = -swing;
          la.rotation.x = -swing * 0.6; ra.rotation.x = swing * 0.6;
        }
        if (c.mesh.position.z >= 9.2) {
          c.mesh.visible = false;
          const cb = c.onExitDone;
          activeCustomer = null;
          cb?.();
        }
      }
    }

    // Animate pedestrians (position + walking limb swing)
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      p.mesh.position.x += p.dir * p.speed * dt;
      if (p.mesh.position.x > p.max) {
        p.dir = -1;
        p.mesh.rotation.y = -Math.PI / 2;
      } else if (p.mesh.position.x < p.min) {
        p.dir = 1;
        p.mesh.rotation.y = Math.PI / 2;
      }
      const swing = Math.sin(time * 6 + i * 2) * 0.45;
      const ll = p.mesh.getObjectByName('leftLeg');
      const rl = p.mesh.getObjectByName('rightLeg');
      const la = p.mesh.getObjectByName('leftArm');
      const ra = p.mesh.getObjectByName('rightArm');
      if (ll && rl && la && ra) {
        ll.rotation.x = swing;
        rl.rotation.x = -swing;
        la.rotation.x = -swing * 0.7;
        ra.rotation.x = swing * 0.7;
      }
    }
  };

  // North wall separating diner & back alley/storage (Alley door gap X: -5.5..-3.5, Storage door gap X: 3.5..5.5)
  ctx.addBox(2.5, 3.6, 0.4, -6.75, 1.8, -7, wallMat, true);
  ctx.addBox(7.0, 3.6, 0.4, 0, 1.8, -7, wallMat, true);
  ctx.addBox(2.5, 3.6, 0.4, 6.75, 1.8, -7, wallMat, true);

  // === BACK STORAGE ROOM / ARKA MALZEME DEPOSU (X: 2.5..8.5, Z: -12..-7) ===
  const storageMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9 });
  ctx.addBox(0.3, 3.6, 5.0, 2.5, 1.8, -9.5, storageMat, true); // West storage wall
  ctx.addBox(0.3, 3.6, 5.0, 8.5, 1.8, -9.5, storageMat, true); // East storage wall
  ctx.addBox(6.0, 3.6, 0.3, 5.5, 1.8, -12.0, storageMat, true); // North storage wall
  const storageLight = new THREE.PointLight(0xfef08a, 1.4, 8, 1.5);
  storageLight.position.set(5.5, 3.1, -9.5);
  ctx.scene.add(storageLight);

  for (const sx of [3.8, 7.2]) {
    const shelf = ModelLibrary.createStorageShelf();
    shelf.position.set(sx, 0, -11.3);
    ctx.scene.add(shelf);
    ctx.colliders.push({ minX: sx - 1.0, maxX: sx + 1.0, minZ: -11.7, maxZ: -10.9 });
  }

  const supplyCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.42, 0.55),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 })
  );
  supplyCrate.position.set(5.5, 0.21, -11.2);
  ctx.scene.add(supplyCrate);

  const storageSpook = ModelLibrary.createStalkerEntity();
  storageSpook.position.set(7.6, 0, -9.0);
  storageSpook.rotation.y = -Math.PI / 2;
  storageSpook.visible = false;
  ctx.scene.add(storageSpook);

  // Alley boundary walls
  ctx.addBox(20, 4.0, 0.5, 0, 2, -19, new THREE.MeshStandardMaterial({ color: 0x111318 }), true);
  ctx.addBox(0.5, 4.0, 12, -10, 2, -13, new THREE.MeshStandardMaterial({ color: 0x111318 }), true);
  ctx.addBox(0.5, 4.0, 12, 10, 2, -13, new THREE.MeshStandardMaterial({ color: 0x111318 }), true);

  // Service Counter (X: 1..6, Z: -1.5) & Barstools
  ctx.addBox(5.0, 1.05, 0.9, 3.5, 0.525, -1.5, woodMat, true);
  ctx.addBox(0.9, 1.05, 3.2, 1.45, 0.525, -3.5, woodMat, true);
  for (const sx of [2.0, 3.0, 4.0, 5.0]) {
    const stool = ModelLibrary.createBarStool();
    stool.position.set(sx, 0, -0.55);
    ctx.scene.add(stool);
  }

  // Kitchen Prep Table (for VHS #1, no floating!)
  const prepTable = ModelLibrary.createPrepTable();
  prepTable.position.set(7.2, 0, -4.5);
  prepTable.rotation.y = Math.PI / 2;
  ctx.scene.add(prepTable);
  ctx.colliders.push({ minX: 6.75, maxX: 7.65, minZ: -5.2, maxZ: -3.8 });

  // 3 Diner Booths on West side
  for (let i = 0; i < 3; i++) {
    const booth = ModelLibrary.createDinerBooth(woodMat, leatherMat);
    booth.position.set(-5.2, 0, -2.5 + i * 3.4);
    booth.rotation.y = Math.PI / 2;
    ctx.scene.add(booth);
    ctx.colliders.push({
      minX: -6.2,
      maxX: -4.2,
      minZ: -3.6 + i * 3.4,
      maxZ: -1.4 + i * 3.4,
    });
  }

  // Kitchen Grill & Coffee Machine
  const grill = ModelLibrary.createGrillStation();
  grill.position.set(5.8, 0, -5.8);
  ctx.scene.add(grill);
  ctx.colliders.push({ minX: 4.9, maxX: 6.7, minZ: -6.3, maxZ: -5.3 });

  const coffee = ModelLibrary.createCoffeeMachine();
  coffee.position.set(4.5, 1.05, -1.5);
  coffee.rotation.y = Math.PI;
  ctx.scene.add(coffee);

  // CRT TV & Cash Register resting solidly on the counter
  const tv = ModelLibrary.createCRTTV();
  tv.position.set(5.4, 1.05, -1.5);
  tv.rotation.y = -Math.PI / 4;
  ctx.scene.add(tv);
  let tvOn = true;
  ctx.interactables.push({
    id: 'diner_crt_tv',
    mesh: tv,
    prompt: { tr: 'Televizyonu Aç / Kapat [E]', en: 'Toggle CRT TV [E]' },
    enabled: true,
    onInteract: () => {
      tvOn = !tvOn;
      ctx.playSound('interact');
      const scr = tv.getObjectByName('screen') as THREE.Mesh | undefined;
      if (scr) {
        (scr.material as THREE.MeshStandardMaterial).emissiveIntensity = tvOn ? 0.55 : 0.02;
      }
      if (tvOn) {
        ctx.showDialogue(
          'GECE HABERLERİ / LATE NEWS',
          {
            tr: '"...1998 Aquarius Termal Tesisi dosyasındaki kayıp işçiler hala bulunamadı. Yetkililer bölge sakinlerini gece sokağa çıkmamaları konusunda uyarıyor..."',
            en: '"...The missing workers from the 1998 Aquarius Thermal Baths remain unfound. Authorities advise residents to stay indoors after midnight..."',
          },
          undefined,
          6
        );
      }
    },
  });

  const cashReg = ModelLibrary.createCashRegister();
  cashReg.position.set(3.4, 1.05, -1.5);
  ctx.scene.add(cashReg);

  // Security Camera in corner
  const secCam = ModelLibrary.createSecurityCamera();
  secCam.position.set(7.7, 3.2, -6.5);
  secCam.rotation.y = -Math.PI / 4;
  ctx.scene.add(secCam);

  // Industrial Boiler Pipes framing Sector-B Door
  const pipes = ModelLibrary.createBoilerPipes();
  pipes.position.set(0, 0, -6.75);
  ctx.scene.add(pipes);

  // Hanging Diner Pendant Lamps (attached to ceiling at y=3.6)
  for (const [lx, lz] of [[-5.2, -2.5], [-5.2, 0.9], [3.5, -1.5]]) {
    const lamp = ModelLibrary.createPendantLamp();
    lamp.position.set(lx, 3.6, lz);
    ctx.scene.add(lamp);
  }

  // Neon Menu Board on East Wall behind counter
  const menuBoard = ModelLibrary.createMenuBoard();
  menuBoard.position.set(7.75, 2.35, -3.0);
  menuBoard.rotation.y = -Math.PI / 2;
  ctx.scene.add(menuBoard);

  // 1998 Newspaper Clipping on Booth #2 (goes into pocket on read)
  const newspaper = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.015, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xd6d3d1 })
  );
  newspaper.position.set(-5.2, 0.8, 1.3);
  ctx.scene.add(newspaper);
  const newsInter = {
    id: 'newspaper_1998',
    mesh: newspaper,
    prompt: { tr: '1998 Gazete Küpürünü Al & Oku', en: 'Take & Read 1998 Newspaper' },
    enabled: true,
    onInteract: () => {
      newsInter.enabled = false;
      newspaper.visible = false;
      ctx.playSound('interact');
      ctx.showNote(T.notes.newspaper_1998.title, T.notes.newspaper_1998.body);
    },
  };
  ctx.interactables.push(newsInter);

  const painting = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.1),
    new THREE.MeshStandardMaterial({ map: TextureLibrary.forgottenHallsPainting() })
  );
  painting.position.set(-7.75, 2.1, 1.5);
  painting.rotation.y = Math.PI / 2;
  ctx.scene.add(painting);
  ctx.interactables.push({
    id: 'forgotten_painting',
    mesh: painting,
    prompt: { tr: '"Unutulmuş Koridorlar" Tablosunu İncele', en: 'Inspect "Forgotten Halls" Painting' },
    enabled: true,
    onInteract: () => {
      ctx.playSound('stinger');
      ctx.showDialogue(
        'BAELON',
        {
          tr: 'Bu tablodaki turkuaz havuz koridoru... Sanki rüyalarımda gördüğüm yerin aynısı. Gözleri bana bakıyor gibi.',
          en: 'That turquoise pool corridor in the painting... It feels just like the place from my nightmares. Like those eyes are staring right at me.',
        },
        undefined,
        5
      );
    },
  });

  // Lighting (Bright, vivid diner & street ambiance)
  const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 1.1);
  ctx.scene.add(hemiLight);

  const ambLight = new THREE.AmbientLight(0x475569, 1.0);
  ctx.scene.add(ambLight);

  const dinerLights: THREE.PointLight[] = [];
  const lightPositions = [
    [-3, 3.2, -1],
    [3, 3.2, -1],
    [0, 3.2, 3],
    [4.5, 3.2, -4.5],
  ];
  for (const [lx, ly, lz] of lightPositions) {
    const pl = new THREE.PointLight(0xffedd5, 3.0, 16, 1.2);
    pl.position.set(lx, ly, lz);
    if (lx === 0 || lx === 3) shadowLight(pl, 1024);
    ctx.scene.add(pl);
    dinerLights.push(pl);
  }

  const alleyLight = new THREE.PointLight(0x38bdf8, 1.8, 16, 1.4);
  alleyLight.position.set(-4.5, 3.2, -9);
  ctx.scene.add(alleyLight);

  // Boiler / Sector-B Steel Door (East-North corner)
  const boilerDoor = ctx.addBox(1.5, 2.5, 0.25, 0, 1.25, -6.9, new THREE.MeshStandardMaterial({ map: TextureLibrary.rustedMetal(), color: 0x64748b }), true);

  // Stalker outside window (Chapter 1 spook)
  const stalkerWindow = ModelLibrary.createStalkerEntity();
  stalkerWindow.position.set(0.4, 0, 7.6);
  stalkerWindow.rotation.y = Math.PI;
  stalkerWindow.visible = false;
  ctx.scene.add(stalkerWindow);

  // Position player behind counter
  ctx.camera.position.set(3.5, 1.68, -3.2);
  ctx.camera.rotation.set(0, 0, 0);

  // --- STATE ---
  let grillOn = false;
  let coffeeOn = false;
  let suppliesTaken = false;
  let dishesCleaned = 0;
  let customersServed = 0;
  let breakersFlipped = 0;

  const checkPrepDone = () => {
    if (grillOn && coffeeOn && suppliesTaken && dishesCleaned >= 3) {
      ctx.setChapter(1, '00:45 AM');
      ctx.setObjective(T.objectives.c1_serve);
      spawnNextCustomer();
    }
  };

  // Back Storage Supply Crate interactable (with spooky Stalker encounter!)
  const supplyInter = {
    id: 'storage_supply',
    mesh: supplyCrate,
    prompt: { tr: 'Mutfak Malzeme Kutusunu Al [E]', en: 'Take Kitchen Supply Crate [E]' },
    enabled: true,
    onInteract: () => {
      supplyInter.enabled = false;
      supplyCrate.visible = false;
      suppliesTaken = true;
      storageLight.intensity = 0.2;
      storageSpook.visible = true;
      ctx.triggerJumpscare(650);
      window.setTimeout(() => {
        storageSpook.visible = false;
        storageLight.intensity = 1.4;
      }, 900);
      ctx.showDialogue(
        'BAELON',
        {
          tr: 'O da neydi?! Depoda bir şey vardı... Neyse, malzemeleri aldım, hemen mutfağa döneyim!',
          en: 'What was that?! Something was in the storage room... Got the supplies, heading back to the kitchen!',
        },
        undefined,
        5
      );
      checkPrepDone();
    },
  };
  ctx.interactables.push(supplyInter);

  // Note on counter
  const noteMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.02, 0.42),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
  );
  noteMesh.position.set(2.5, 1.06, -1.5);
  ctx.scene.add(noteMesh);

  // Lost & Found Box (Flashlight + Camera)
  const boxMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.35, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x78350f })
  );
  boxMesh.position.set(2.2, 0.18, -5.8);
  ctx.scene.add(boxMesh);

  // Phone on counter
  const phoneMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.14, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x111827 })
  );
  phoneMesh.position.set(1.45, 1.12, -2.5);
  ctx.scene.add(phoneMesh);

  // Dirty Dishes on 3 booths
  const dishMeshes: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const d = ModelLibrary.createDirtyDishes();
    d.position.set(-5.2, 0.8, -2.5 + i * 3.4);
    ctx.scene.add(d);
    dishMeshes.push(d);
  }

  // Polaroid #1 in Back Alley
  const polaroid1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.02, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.2 })
  );
  polaroid1.position.set(6.5, 0.05, -16.5);
  ctx.scene.add(polaroid1);

  ctx.interactables.push({
    id: 'polaroid_1',
    mesh: polaroid1,
    prompt: { tr: 'Polaroid Fotoğrafı İncele', en: 'Inspect Polaroid Photo' },
    enabled: true,
    onInteract: () => {
      polaroid1.visible = false;
      ctx.polaroidsCollected++;
      ctx.playSound('stinger');
      ctx.showNote(T.notes.polaroid_1.title, T.notes.polaroid_1.body);
    },
  });

  // VHS #1 resting on the Kitchen Prep Table
  const vhs1 = ModelLibrary.createVHSTape();
  vhs1.position.set(7.2, 1.04, -4.5);
  ctx.scene.add(vhs1);
  ctx.interactables.push({
    id: 'vhs_1',
    mesh: vhs1,
    prompt: { tr: 'VHS Kaset #1 Al & İzle', en: 'Take & Watch VHS Tape #1' },
    enabled: true,
    onInteract: () => {
      vhs1.visible = false;
      ctx.vhsCollected++;
      ctx.playSound('interact');
      ctx.showNote(T.notes.vhs_1.title, T.notes.vhs_1.body);
    },
  });

  // --- CHAPTER 2 SETUP FUNCTION ---
  const startChapter2 = () => {
    ctx.setChapter(2, '01:35 AM');
    ctx.saveProgress(2);
    ctx.playSound('powerout');
    ctx.setAmbient('alley');
    for (const l of dinerLights) l.intensity = 0.04;
    ambLight.intensity = 0.22;

    ctx.showDialogue(
      'BAELON',
      {
        tr: 'Elektrikler gitti! Tezgahın arkasındaki kayıp eşya kutusunda el feneri ve eski bir kamera olmalı.',
        en: 'The power went out! There should be a flashlight and an old camera in the lost & found box behind the counter.',
      },
      undefined,
      6
    );
    ctx.setObjective(T.objectives.c2_power);

    // Enable Lost & Found
    ctx.interactables.push({
      id: 'lost_found',
      mesh: boxMesh,
      prompt: { tr: 'El Feneri ve Kamerayı Al', en: 'Take Flashlight & Camera' },
      enabled: true,
      onInteract: () => {
        ctx.playSound('interact');
        ctx.unlockItem(2);
        ctx.unlockItem(3);
        ctx.setObjective(T.objectives.c2_breakers);
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Tamam! [2] ile Feneri, [3] ile Kamerayı seçebilirim. Flaş [F / Sağ Tık] karanlıktaki varlıkları durdurabilir. Arka sokaktaki 3 sigortayı açmalıyım.',
            en: 'Got them! [2] for Flashlight, [3] for Camera. Flash [F / RMB] can stun entities in the dark. I need to flip 3 breakers in the back alley.',
          },
          undefined,
          6
        );
        spawnAlleyBreakers();
      },
    });
  };

  const spawnAlleyBreakers = () => {
    // Spawn patrolling Stalker in Back Alley
    const stalker = ModelLibrary.createStalkerEntity();
    stalker.position.set(5, 0, -15);
    ctx.scene.add(stalker);
    ctx.enemies.push({
      id: 'alley_stalker',
      mesh: stalker,
      position: stalker.position,
      speed: 2.35,
      stunTimer: 0,
      active: !ctx.exploreMode,
      patrolPoints: [
        new THREE.Vector3(6, 0, -16),
        new THREE.Vector3(-7, 0, -16),
        new THREE.Vector3(-6, 0, -10),
        new THREE.Vector3(6, 0, -11),
      ],
      patrolIdx: 0,
      aggroRange: 10,
    });

    const breakerCoords: [number, number, number][] = [
      [-9.6, 1.5, -12],
      [0, 1.5, -18.6],
      [9.6, 1.5, -14],
    ];
    breakerCoords.forEach(([bx, by, bz], idx) => {
      const fb = ModelLibrary.createFuseBox();
      fb.position.set(bx, by, bz);
      if (bx < -5) fb.rotation.y = Math.PI / 2;
      else if (bx > 5) fb.rotation.y = -Math.PI / 2;
      ctx.scene.add(fb);

      const inter = {
        id: `breaker_${idx}`,
        mesh: fb,
        prompt: { tr: `Sigorta Kutusunu Aç (${idx + 1}/3)`, en: `Flip Circuit Breaker (${idx + 1}/3)` },
        enabled: true,
        onInteract: () => {
          inter.enabled = false;
          breakersFlipped++;
          ctx.playSound('interact');
          const led = fb.getObjectByName('led') as THREE.Mesh | undefined;
          if (led) {
            (led.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
            (led.material as THREE.MeshStandardMaterial).emissive.setHex(0x22c55e);
          }
          if (breakersFlipped >= 3) {
            // Remove alley stalker & restore dim emergency light
            ctx.enemies = [];
            stalker.visible = false;
            for (const l of dinerLights) l.intensity = 0.5;
            ctx.playSound('phone');
            ctx.setObjective(T.objectives.c2_phone);
            enablePhone();
          }
        },
      };
      ctx.interactables.push(inter);
    });
  };

  const enablePhone = () => {
    const phoneInter = {
      id: 'diner_phone',
      mesh: phoneMesh,
      prompt: { tr: 'Çalan Telefonu Aç', en: 'Answer Ringing Phone' },
      enabled: true,
      onInteract: () => {
        phoneInter.enabled = false;
        ctx.playSound('stinger');
        ctx.showDialogue(
          '??? (TELEFON)',
          {
            tr: '"İçerideki kapıyı senin için açtım Baelon... Aşağıdaki havuzlar çok sessiz. Bizi yalnız bırakma..."',
            en: '"I unlocked the boiler door for you, Baelon... The pools below are so quiet. Don\'t leave us waiting..."',
          },
          undefined,
          6
        );
        ctx.setObjective(T.objectives.c2_enter_b);
        // Unlock Sector-B door
        ctx.interactables.push({
          id: 'boiler_door',
          mesh: boilerDoor,
          prompt: { tr: 'Sektör-B (Eski Havuzlar) Kapısından İn', en: 'Descend into Sector-B (Old Pools)' },
          enabled: true,
          onInteract: () => {
            ctx.triggerFade(() => onEnterSectorB());
          },
        });
      },
    };
    ctx.interactables.push(phoneInter);
  };

  // If waking up from Dream into Day 2 Apartment Explosion
  if (startAtChapter2 === 'explosion') {
    ctx.camera.position.set(16, 1.68, 1);
    ctx.camera.rotation.set(0, 0, 0);
    ctx.setChapter(2, 'GÜN 2 — 01:30 AM');
    ctx.playSound('explosion');
    aptLight.color.setHex(0xf97316);
    aptLight.intensity = 5.0;
    ctx.setObjective(T.objectives.c2_escape_car);
    ctx.showDialogue(
      'BAELON',
      {
        tr: 'NE OLDU?! KABUS DEĞİLMİŞ—EVİM PATLADI! Her yer yanıyor—hemen dışarıdaki arabama koşup kaçmalıyım!',
        en: 'WHAT WAS THAT?! IT WASN\'T A DREAM—MY APARTMENT EXPLODED! Everything is burning—I have to run to my car outside and escape!',
      },
      undefined,
      7
    );

    const carInter = {
      id: 'baelon_escape_car',
      mesh: baelonCar,
      prompt: { tr: 'Arabaya Bin ve Kaç!', en: 'Get in Car & Escape!' },
      enabled: true,
      onInteract: () => {
        carInter.enabled = false;
        ctx.playSound('powerout');
        ctx.triggerFade(() => {
          ctx.camera.position.set(3.5, 1.68, -3.2);
          startChapter2();
        });
      },
    };
    ctx.interactables.push(carInter);
    return;
  }

  // If continuing directly at Chapter 2
  if (startAtChapter2 === true) {
    startChapter2();
    return;
  }

  // --- CHAPTER 1 FLOW ---
  ctx.setChapter(1, '00:00 AM');
  ctx.setObjective(T.objectives.c1_read_note);
  ctx.saveProgress(1);

  const noteInter = {
    id: 'shift_note',
    mesh: noteMesh,
    prompt: { tr: 'Vardiya Notunu Al & Oku', en: 'Take & Read Shift Checklist' },
    enabled: true,
    onInteract: () => {
      noteInter.enabled = false;
      noteMesh.visible = false;
      ctx.playSound('interact');
      ctx.showNote(T.notes.shift_checklist.title, T.notes.shift_checklist.body);
      if (!ctx.flags.readNote) {
        ctx.flags.readNote = true;
        ctx.setObjective({
          tr: 'Arka Malzeme Deposundan kutuyu al, ızgarayı/kahveyi aç ve 3 masayı temizle.',
          en: 'Fetch supplies from Back Storage, turn on grill/coffee, and clean 3 tables.',
        });
      }
    },
  };
  ctx.interactables.push(noteInter);

  // Grill interactable
  const grillInter = {
    id: 'grill',
    mesh: grill,
    prompt: { tr: 'Mutfak Izgarasını Aç', en: 'Turn On Kitchen Grill' },
    enabled: true,
    onInteract: () => {
      grillInter.enabled = false;
      grillOn = true;
      ctx.playSound('interact');
      checkPrepDone();
    },
  };
  ctx.interactables.push(grillInter);

  // Coffee interactable
  const coffeeInter = {
    id: 'coffee',
    mesh: coffee,
    prompt: { tr: 'Kahve Makinesini Çalıştır', en: 'Start Coffee Machine' },
    enabled: true,
    onInteract: () => {
      coffeeInter.enabled = false;
      coffeeOn = true;
      ctx.playSound('interact');
      const light = coffee.getObjectByName('statusLight') as THREE.Mesh | undefined;
      if (light) {
        (light.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
        (light.material as THREE.MeshStandardMaterial).emissive.setHex(0x22c55e);
      }
      checkPrepDone();
    },
  };
  ctx.interactables.push(coffeeInter);

  // 3 Dirty dishes
  dishMeshes.forEach((dm, idx) => {
    const inter = {
      id: `dish_${idx}`,
      mesh: dm,
      prompt: { tr: 'Kirli Masayı Temizle', en: 'Clear Dirty Table' },
      enabled: true,
      onInteract: () => {
        inter.enabled = false;
        dm.visible = false;
        dishesCleaned++;
        ctx.playSound('interact');
        checkPrepDone();
      },
    };
    ctx.interactables.push(inter);
  });

  // 3 Customers
  const spawnNextCustomer = () => {
    const configs = [
      {
        color: 0x3b82f6,
        name: 'MÜŞTERİ #1 / CUSTOMER #1',
        line: {
          tr: '"Gece vardiyası zor olmalı... Bir kahve alayım. Bu arada, az önce arka sokakta seni izleyen uzun birini gördüm."',
          en: '"Night shift must be rough... Just a black coffee. By the way, I saw someone tall watching you from the alley."',
        },
      },
      {
        color: 0x10b981,
        name: 'MÜŞTERİ #2 / CUSTOMER #2',
        line: {
          tr: '"Alt kattaki termal havuzlar hala açık mı? Duvardaki şu tablo... Unutulmuş Koridorlar... Oraya sakın inme."',
          en: '"Are the thermal pools downstairs still open? That painting on the wall... Forgotten Halls... Never go down there."',
        },
      },
      {
        color: 0x6366f1,
        name: 'GARİP MÜŞTERİ / STRANGE CUSTOMER',
        line: {
          tr: '"Saat 02:00\'ye yaklaşıyor. Camdan dışarı baktın mı? O zaten burada."',
          en: '"It\'s almost 02:00 AM. Have you looked outside the glass? He is already here."',
        },
      },
      {
        color: 0xf59e0b,
        name: 'YAŞLI KADIN / ELDERLY WOMAN',
        line: {
          tr: '"Elif\'i hatırlıyor musun evladım? Senden önceki kız... Her gece aynı saatte buraya gelip çay isterdi. Son gün çayını bitirmeden kalktı ve arka kapıya yürüdü."',
          en: '"Do you remember Elif, dear? The girl before you... she\'d come in every night at the same hour for tea. That last day she left without finishing it and walked toward the back door."',
        },
      },
      {
        color: 0x7f1d1d,
        name: 'KEREM BEY\'İN ADAMI / KEREM\'S MAN',
        line: {
          tr: '"Patron sana selam söyledi. Vardiyayı temiz bitir. Depoya İNİLMEZ, camdan DIŞARI BAKILMAZ. Anladın mı?"',
          en: '"The boss says hello. Finish your shift clean. Nobody goes to the cellar, nobody looks out the glass. Understood?"',
        },
      },
    ];

    // 02:10 — something knocks on the glass before the 4th customer (mid-shift horror event)
    if (customersServed === 3 && !ctx.flags.knockEvent) {
      ctx.flags.knockEvent = true;
      ctx.setChapter(1, '02:10 AM');
      ctx.setObjective({
        tr: 'Cama vuran şeye BAKMA. Tezgahın arkasında bekle...',
        en: 'Do NOT look at whatever knocks on the glass. Wait behind the counter...',
      });
      ctx.playSound('powerout');
      for (const l of dinerLights) l.intensity = 0.05;
      stalkerWindow.visible = true;
      stalkerWindow.position.set(0.4, 0, 6.9);
      window.setTimeout(() => ctx.playSound('stinger'), 1400);
      window.setTimeout(() => ctx.playSound('stinger'), 2600);
      window.setTimeout(() => ctx.playSound('stinger'), 3600);
      window.setTimeout(() => {
        ctx.showDialogue(
          'BAELON',
          {
            tr: 'Cama vuruyor... Vardiya notu: "BAKMA". Ama merak ediyorum.',
            en: 'It\'s knocking on the glass... The note said "DON\'T LOOK". But I\'m so curious.',
          },
          [
            {
              label: { tr: 'Cama bak (riskli)', en: 'Look at the window (risky)' },
              onSelect: () => {
                ctx.triggerJumpscare(900);
                ctx.sanity = Math.max(10, ctx.sanity - 25);
                stalkerWindow.visible = false;
                for (const l of dinerLights) l.intensity = 3.0;
                spawnNextCustomer();
              },
            },
            {
              label: { tr: 'Gözlerini kapat ve tezgaha dön', en: 'Look away and return to the counter' },
              onSelect: () => {
                stalkerWindow.visible = false;
                for (const l of dinerLights) l.intensity = 3.0;
                ctx.playSound('interact');
                spawnNextCustomer();
              },
            },
          ]
        );
      }, 4600);
      return;
    }

    if (customersServed >= configs.length) {
      // Shift 1 finished! Go home to Baelon's Apartment & Sleep -> Day 2 -> Explosion -> Car Escape!
      ctx.setChapter(1, '02:00 AM');
      ctx.setObjective(T.objectives.c1_go_home);
      ctx.showDialogue(
        'BAELON',
        {
          tr: 'Gece vardiyası bitti. Yorgunum... Sokaktan sağ taraftaki evime gidip yatağımda uyuyayım.',
          en: 'The shift is over. I\'m exhausted... Time to walk down the street to my apartment on the right and get some sleep.',
        },
        undefined,
        6
      );

      const bedInter = {
        id: 'baelon_bed',
        mesh: bedFrame,
        prompt: { tr: 'Yatağa Yat ve Uyu (Sonraki Güne Geç)', en: 'Sleep in Bed (Advance to Next Day)' },
        enabled: true,
        onInteract: () => {
          bedInter.enabled = false;
          ctx.playSound('interact');
          ctx.triggerFade(() => {
            buildDreamSequence(ctx, () => {
              buildDinerChapter(ctx, 'explosion', onEnterSectorB);
            });
          });
        },
      };
      ctx.interactables.push(bedInter);
      return;
    }

    const cfg = configs[customersServed];
    const npc = ModelLibrary.createCustomerNPC(cfg.color);
    // Spawn outside the front door and walk in through the open doorway!
    npc.position.set(3.5, 0, 9.2);
    npc.rotation.y = Math.PI;
    ctx.scene.add(npc);
    ctx.playSound('doorbell');
    activeCustomer = { mesh: npc, state: 'entering' };

    if (customersServed === 2) {
      stalkerWindow.visible = true;
      ctx.playSound('stinger');
    }

    const finishCustomer = () => {
      stalkerWindow.visible = false;
      customersServed++;
      if (activeCustomer) {
        activeCustomer.state = 'leaving';
        activeCustomer.onExitDone = () => spawnNextCustomer();
      } else {
        npc.visible = false;
        spawnNextCustomer();
      }
    };

    const npcInter = {
      id: `customer_${customersServed}`,
      mesh: npc,
      prompt: { tr: 'Müşteriye Servis Yap', en: 'Serve Customer' },
      enabled: true,
      onInteract: () => {
        npcInter.enabled = false;
        ctx.playSound('interact');
        ctx.showDialogue(cfg.name, cfg.line, [
          {
            label: { tr: 'Siparişi ver ve teşekkür et', en: 'Hand over order & thank them' },
            onSelect: () => {
              ctx.showDialogue(
                cfg.name,
                {
                  tr: '"Teşekkürler Baelon... Dikkatli ol, bu gece pek normal değil."',
                  en: '"Thanks, Baelon... Be careful tonight, something isn\'t right."',
                },
                [{ label: { tr: 'Devam Et', en: 'Continue' }, onSelect: finishCustomer }]
              );
            },
          },
          {
            label: { tr: '"Ne demek istiyorsun?" diye sor', en: 'Ask "What do you mean?"' },
            onSelect: () => {
              ctx.showDialogue(
                cfg.name,
                {
                  tr: '"Zamanı gelince anlayacaksın. Arkana bakmayı unutma..."',
                  en: '"You\'ll understand soon enough. Just don\'t forget to look behind you..."',
                },
                [{ label: { tr: 'Devam Et', en: 'Continue' }, onSelect: finishCustomer }]
              );
            },
          },
        ]);
      },
    };
    ctx.interactables.push(npcInter);
  };
}
