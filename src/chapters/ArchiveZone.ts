import * as THREE from 'three';
import { GameContext } from '../engine/WorldTypes';
import { TextureLibrary } from '../engine/Textures';
import { ModelLibrary } from '../models/ModelLibrary';
import { T } from '../i18n/translations';

/**
 * Chapter 4 — The Archive Corridors.
 * A long hub corridor with 4 side rooms. Each room hides one digit of a random 4-digit code.
 * Taking a digit triggers a different horror beat. The code opens the north door.
 */
export function buildArchiveChapter(ctx: GameContext, onEnterMaze: () => void) {
  ctx.clearZone();
  ctx.inWater = false;
  ctx.unlockItem(2);
  ctx.unlockItem(3);
  ctx.setChapter(4, '03:50 AM');
  ctx.saveProgress(4);
  ctx.setObjective(T.objectives.c4_clues);
  ctx.setAmbient('maze');

  ctx.scene.background = new THREE.Color(0x07100d);
  ctx.scene.fog = new THREE.FogExp2(0x0a1613, 0.05);

  const digits = [0, 1, 2, 3].map(() => 1 + Math.floor(Math.random() * 9));
  const code = digits.join('');

  const wallMat = new THREE.MeshStandardMaterial({
    map: TextureLibrary.poolTile(6, 2, true),
    color: 0xb8c4b0,
    roughness: 0.8,
  });
  const floorMat = new THREE.MeshStandardMaterial({ map: TextureLibrary.dinerFloor(8, 22), color: 0x8aa39a, roughness: 0.5 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x1b2420, roughness: 0.95 });
  const metalMat = new THREE.MeshStandardMaterial({ map: TextureLibrary.rustedMetal(), color: 0x64748b });

  // Floor & ceiling covering corridor + rooms: X[-16,16], Z[-36,13]
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 49), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -11.5);
  ctx.scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(32, 49), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 3.4, -11.5);
  ctx.scene.add(ceil);

  const H = 3.4;
  // Corridor end caps
  ctx.addBox(6.8, H, 0.4, 0, H / 2, 13, wallMat, true); // south
  // North keypad door
  const door = ctx.addBox(3.0, 3.2, 0.5, 0, 1.6, -35, metalMat, true, 'archive_door');
  ctx.addBox(1.6, H, 0.4, -2.3, H / 2, -35, wallMat, true);
  ctx.addBox(1.6, H, 0.4, 2.3, H / 2, -35, wallMat, true);

  // Corridor side walls with door gaps at z[4,8] (rooms 1) and z[-12,-8] (rooms 2)
  const segs: [number, number][] = [
    [-35, -12],
    [-8, 4],
    [8, 13],
  ];
  for (const side of [-1, 1]) {
    for (const [z0, z1] of segs) {
      ctx.addBox(0.4, H, z1 - z0, side * 3.4, H / 2, (z0 + z1) / 2, wallMat, true);
    }
  }

  // Four rooms: [side, zMin, zMax]
  const rooms: [number, number, number][] = [
    [-1, 2, 10],
    [1, 2, 10],
    [-1, -14, -6],
    [1, -14, -6],
  ];
  for (const [side, z0, z1] of rooms) {
    const xFar = side * 16;
    ctx.addBox(0.4, H, z1 - z0, xFar, H / 2, (z0 + z1) / 2, wallMat, true);
    ctx.addBox(12.6, H, 0.4, side * 9.7, H / 2, z0, wallMat, true);
    ctx.addBox(12.6, H, 0.4, side * 9.7, H / 2, z1, wallMat, true);
  }

  // Props: file shelves + desks in rooms
  for (const [side, z0, z1] of rooms) {
    const shelf = ModelLibrary.createStorageShelf();
    shelf.position.set(side * 14.5, 0, (z0 + z1) / 2 + 2.2);
    shelf.rotation.y = side * Math.PI / 2;
    ctx.scene.add(shelf);
    ctx.colliders.push({ minX: side * 14.5 - 0.5, maxX: side * 14.5 + 0.5, minZ: (z0 + z1) / 2 + 1.2, maxZ: (z0 + z1) / 2 + 3.2 });

    const desk = ModelLibrary.createPrepTable();
    desk.position.set(side * 10.5, 0, (z0 + z1) / 2 - 1.5);
    ctx.scene.add(desk);
    ctx.colliders.push({
      minX: side * 10.5 - 0.8,
      maxX: side * 10.5 + 0.8,
      minZ: (z0 + z1) / 2 - 2.0,
      maxZ: (z0 + z1) / 2 - 1.0,
    });
  }

  // Hiding lockers in the corridor
  for (const lz of [-20, -2]) {
    const locker = ModelLibrary.createLocker();
    locker.position.set(-2.6, 0, lz);
    locker.rotation.y = Math.PI / 2;
    ctx.scene.add(locker);
    ctx.interactables.push({
      id: `arch_locker_${lz}`,
      mesh: locker,
      prompt: { tr: 'Dolaba Saklan / Çık [E]', en: 'Hide / Exit Locker [E]' },
      enabled: true,
      onInteract: () => {
        ctx.isHiding = !ctx.isHiding;
        ctx.playSound('interact');
      },
    });
  }

  // Lighting
  ctx.scene.add(new THREE.HemisphereLight(0x9fe8c7, 0x0b1511, 0.55));
  const lights: THREE.PointLight[] = [];
  const lightZs = [8, -2, -12, -22, -31];
  for (const lz of lightZs) {
    const l = new THREE.PointLight(0xc7f9e0, 1.8, 14, 1.3);
    l.position.set(0, 3.0, lz);
    ctx.scene.add(l);
    lights.push(l);
  }
  for (const [side, z0, z1] of rooms) {
    const l = new THREE.PointLight(0xfef08a, 1.2, 10, 1.4);
    l.position.set(side * 9, 3.0, (z0 + z1) / 2);
    ctx.scene.add(l);
    lights.push(l);
  }

  // Keypad prop beside the door
  const keypad = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.7, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x22c55e, emissiveIntensity: 0.6 })
  );
  keypad.position.set(2.2, 1.4, -34.55);
  ctx.scene.add(keypad);

  // Spawn
  ctx.camera.position.set(0, 1.68, 10.5);
  ctx.camera.rotation.set(0, 0, 0);

  ctx.showDialogue(
    'BAELON',
    {
      tr: 'Havuz kapısının ardında... bir arşiv koridoru mu? Dört odada dosyalar var. Kuzeydeki kapı kod kilitli; rakamlar bu odalarda olmalı. Hepsini toplayana kadar buradan çıkamam.',
      en: 'Behind the pool gate... an archive corridor? Four rooms full of files. The north door is code-locked, and the digits must be in these rooms. I can\'t leave until I find them all.',
    },
    undefined,
    8
  );

  // ---- Clue pickups with unique horror events ----
  let found = 0;
  let blackoutTimer = 0;

  const corridorStalker = () => {
    const s = ModelLibrary.createStalkerEntity();
    s.position.set(0, 0, -30);
    ctx.scene.add(s);
    ctx.enemies.push({
      id: 'archive_stalker',
      mesh: s,
      position: s.position,
      speed: 3.0,
      stunTimer: 0,
      active: !ctx.exploreMode,
      patrolPoints: [new THREE.Vector3(0, 0, -30), new THREE.Vector3(0, 0, 9)],
      patrolIdx: 0,
      aggroRange: 11,
    });
  };

  const events: (() => void)[] = [
    // Room 1: a quiet scare — the lights stutter, a tape recorder whispers
    () => {
      blackoutTimer = 2.5;
      ctx.playSound('stinger');
      ctx.showDialogue(
        'DİKTAFON / TAPE',
        {
          tr: '"...saymayı bırakma Baelon. Her rakam seni bir adım yaklaştırıyor... ve onu da."',
          en: '"...keep counting, Baelon. Every digit brings you a step closer... and it, too."',
        },
        undefined,
        6
      );
    },
    // Room 2: the stalker is released into the corridor
    () => {
      ctx.triggerJumpscare(550);
      corridorStalker();
      ctx.showDialogue(
        'BAELON',
        {
          tr: 'Koridorda ağır adımlar var! Dolaplara saklan [E] ya da kaç!',
          en: 'Heavy footsteps in the corridor! Hide in a locker [E] or run!',
        },
        undefined,
        6
      );
    },
    // Room 3: full blackout — only flashlight / camera flash
    () => {
      blackoutTimer = 16;
      ctx.playSound('powerout');
      ctx.showDialogue(
        'BAELON',
        {
          tr: 'Işıklar söndü! El fenerimi [2] ya da kamera flaşımı [F] kullanmalıyım...',
          en: 'The lights died! I need my flashlight [2] or camera flash [F]...',
        },
        undefined,
        6
      );
    },
    // Room 4: a second, faster hunter bursts from the keypad end
    () => {
      ctx.triggerJumpscare(700);
      const s = ModelLibrary.createDrownedWatcher();
      s.position.set(0, 0, -30);
      ctx.scene.add(s);
      ctx.enemies.push({
        id: 'archive_watcher',
        mesh: s,
        position: s.position,
        speed: 3.4,
        stunTimer: 0,
        active: !ctx.exploreMode,
        patrolPoints: [new THREE.Vector3(0, 0, -30), new THREE.Vector3(0, 0, 9)],
        patrolIdx: 0,
        aggroRange: 14,
      });
      ctx.showDialogue(
        'BAELON',
        {
          tr: 'Havuzdaki o şey buraya kadar gelmiş! Son rakam elimde, kapıya koşmalıyım!',
          en: 'The thing from the pool followed me here! I have the last digit — run for the door!',
        },
        undefined,
        6
      );
    },
  ];

  const clueSpots: [number, number, number][] = [
    [-10.5, 0.98, 5.0],
    [10.5, 0.98, 5.0],
    [-10.5, 0.98, -11.0],
    [10.5, 0.98, -11.0],
  ];

  clueSpots.forEach(([cx, cy, cz], idx) => {
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.02, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.25 })
    );
    paper.position.set(cx, cy + 0.05, cz);
    ctx.scene.add(paper);
    const inter = {
      id: `archive_clue_${idx}`,
      mesh: paper,
      prompt: { tr: `Arşiv Dosyası #${idx + 1} (Rakam)`, en: `Archive File #${idx + 1} (Digit)` },
      enabled: true,
      onInteract: () => {
        inter.enabled = false;
        paper.visible = false;
        found++;
        ctx.playSound('interact');
        ctx.showNote(
          { tr: `ARŞİV DOSYASI #${idx + 1}`, en: `ARCHIVE FILE #${idx + 1}` },
          {
            tr: `SEKTÖR-B ERİŞİM KODU — PARÇA ${idx + 1}/4\n\nRakam: ${digits[idx]}\n\nNot: "Kodu sırayla gir. Dosya numarası = hane sırası."`,
            en: `SECTOR-B ACCESS CODE — PART ${idx + 1}/4\n\nDigit: ${digits[idx]}\n\nNote: "Enter in order. File number = digit position."`,
          }
        );
        ctx.setObjective({
          tr: `Arşiv dosyaları: ${found}/4 bulundu.${found >= 4 ? ' Kuzey kapısındaki kod kilidine git!' : ''}`,
          en: `Archive files: ${found}/4 found.${found >= 4 ? ' Go to the keypad on the north door!' : ''}`,
        });
        // Fire the horror beat after the player closes the note (small delay)
        window.setTimeout(events[idx], 1200);
        if (found >= 4) {
          ctx.setObjective(T.objectives.c4_keypad);
        }
      },
    };
    ctx.interactables.push(inter);
  });

  // Polaroid is not here; instead: the keypad itself
  ctx.interactables.push({
    id: 'archive_keypad',
    mesh: keypad,
    maxDist: 3.6,
    prompt: { tr: 'Kod Kilidini Kullan [E]', en: 'Use Keypad [E]' },
    enabled: true,
    onInteract: () => {
      if (found < 4) {
        ctx.playSound('stinger');
        ctx.showDialogue(
          'BAELON',
          {
            tr: `Kod 4 haneli. Henüz ${found}/4 rakam buldum — odaları aramalıyım.`,
            en: `A 4-digit code. I only have ${found}/4 digits — I need to search the rooms.`,
          },
          undefined,
          4
        );
        return;
      }
      ctx.askCode(
        code,
        {
          tr: 'Dört dosyadaki rakamları dosya sırasına göre gir (1. dosya = 1. hane).',
          en: 'Enter the digits from the four files in file order (file 1 = digit 1).',
        },
        () => {
          ctx.playSound('powerout');
          door.visible = false;
          const i = ctx.colliders.findIndex((c) => c.tag === 'archive_door');
          if (i >= 0) ctx.colliders.splice(i, 1);
          ctx.triggerFade(() => onEnterMaze());
        }
      );
    },
  });

  ctx.zoneTick = (dt: number, time: number) => {
    if (blackoutTimer > 0) {
      blackoutTimer -= dt;
      for (const l of lights) l.intensity = blackoutTimer > 0 ? 0.0 : 1.8;
    } else {
      const f = Math.sin(time * 33) * Math.sin(time * 9) > 0.92 ? 0.4 : 1;
      for (const l of lights) l.intensity = 1.8 * f;
    }
  };
}
