import * as THREE from 'three';
import { GameContext, EnemyAI } from '../engine/WorldTypes';
import { TextureLibrary } from '../engine/Textures';
import { ModelLibrary } from '../models/ModelLibrary';
import { T } from '../i18n/translations';

const N = 17; // odd grid size: cells live on odd coordinates, walls on the rest
const CS = 3.6; // metres per grid cell

function generateMaze(n: number): number[][] {
  const g: number[][] = Array.from({ length: n }, () => Array(n).fill(1));
  const stack: [number, number][] = [[n - 2, 1]];
  g[n - 2][1] = 0;
  const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]];
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const order = [...dirs].sort(() => Math.random() - 0.5);
    let moved = false;
    for (const [dr, dc] of order) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < n - 1 && nc > 0 && nc < n - 1 && g[nr][nc] === 1) {
        g[r + dr / 2][c + dc / 2] = 0;
        g[nr][nc] = 0;
        stack.push([nr, nc]);
        moved = true;
        break;
      }
    }
    if (!moved) stack.pop();
  }
  // Knock out a few walls so there are loops to run around (no pure dead-end traps)
  for (let i = 0; i < 16; i++) {
    const r = 1 + Math.floor(Math.random() * (n - 2));
    const c = 1 + Math.floor(Math.random() * (n - 2));
    if (g[r][c] === 1 && (r + c) % 2 === 1) g[r][c] = 0;
  }
  return g;
}

export function buildMazeChapter(ctx: GameContext, onEnterFinale: () => void) {
  ctx.clearZone();
  ctx.inWater = false;
  ctx.unlockItem(2);
  ctx.unlockItem(3);
  ctx.setChapter(5, '04:30 AM');
  ctx.saveProgress(5);
  ctx.setObjective(T.objectives.c4_relays);
  ctx.setAmbient('maze');

  ctx.scene.background = new THREE.Color(0x16140c);
  ctx.scene.fog = new THREE.FogExp2(0x1b190f, 0.058);

  const wallMat = new THREE.MeshStandardMaterial({ map: TextureLibrary.mazeWall(2, 1), roughness: 0.85 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x3f3a24, roughness: 0.9 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0x262418, roughness: 0.95 });
  const metalMat = new THREE.MeshStandardMaterial({ map: TextureLibrary.rustedMetal(), color: 0x475569 });

  const grid = generateMaze(N);
  const offset = -((N - 1) * CS) / 2;
  const cellX = (c: number) => offset + c * CS;
  const cellZ = (r: number) => offset + r * CS;
  const toCell = (x: number, z: number): [number, number] => [
    Math.max(0, Math.min(N - 1, Math.round((z - offset) / CS))),
    Math.max(0, Math.min(N - 1, Math.round((x - offset) / CS))),
  ];

  const size = N * CS + 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), floorMat);
  floor.rotation.x = -Math.PI / 2;
  ctx.scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(size, size), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = 3.4;
  ctx.scene.add(ceil);

  // Exit elevator sits in the top-right wall slot
  const exitR = 0;
  const exitC = N - 2;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (grid[r][c] === 1 && !(r === exitR && c === exitC)) {
        ctx.addBox(CS, 3.4, CS, cellX(c), 1.7, cellZ(r), wallMat, true);
      }
    }
  }
  const elevator = ctx.addBox(CS, 3.2, CS, cellX(exitC), 1.6, cellZ(exitR), metalMat, true);

  // ---- Navigation helpers (BFS distance field on open cells) ----
  const distField = (tr: number, tc: number): number[][] => {
    const d: number[][] = Array.from({ length: N }, () => Array(N).fill(-1));
    const q: [number, number][] = [[tr, tc]];
    d[tr][tc] = 0;
    for (let i = 0; i < q.length; i++) {
      const [r, c] = q[i];
      for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N && grid[nr][nc] === 0 && d[nr][nc] === -1) {
          d[nr][nc] = d[r][c] + 1;
          q.push([nr, nc]);
        }
      }
    }
    return d;
  };

  const startCell: [number, number] = [N - 2, 1];
  const fromStart = distField(startCell[0], startCell[1]);
  const openCells: [number, number][] = [];
  for (let r = 1; r < N; r += 2) for (let c = 1; c < N; c += 2) if (grid[r][c] === 0) openCells.push([r, c]);

  // Spawn
  ctx.camera.position.set(cellX(startCell[1]), 1.68, cellZ(startCell[0]));
  ctx.camera.rotation.set(0, 0, 0);

  // ---- Lights ----
  ctx.scene.add(new THREE.HemisphereLight(0xfef08a, 0x2a2614, 0.7));
  const lights: THREE.PointLight[] = [];
  for (let i = 0; i < 7; i++) {
    const fl = new THREE.PointLight(0xfef08a, 1.5, 15, 1.3);
    ctx.scene.add(fl);
    lights.push(fl);
  }
  // Re-position the lights every frame to the cells nearest the player (cheap "light follows you")
  const lightAnchor = (px: number, pz: number) => {
    const [pr, pc] = toCell(px, pz);
    let i = 0;
    for (const [dr, dc] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [-2, -2]]) {
      const r = Math.max(1, Math.min(N - 2, pr + dr));
      const c = Math.max(1, Math.min(N - 2, pc + dc));
      lights[i++].position.set(cellX(c), 3.0, cellZ(r));
    }
  };

  // ---- Place interactive content on well-separated open cells ----
  const farCells = openCells
    .filter(([r, c]) => fromStart[r][c] > 8)
    .sort(() => Math.random() - 0.5);
  const picked: [number, number][] = [];
  for (const cell of farCells) {
    const ok = picked.every(([pr, pc]) => Math.hypot(pr - cell[0], pc - cell[1]) > 5);
    if (ok) picked.push(cell);
    if (picked.length >= 8) break;
  }
  const relayCells = picked.slice(0, 5);
  const polCell = picked[5] ?? farCells[0];
  const vhsCell = [...openCells].sort((a, b) => fromStart[b[0]][b[1]] - fromStart[a[0]][a[1]])[0];

  ctx.showDialogue(
    'BAELON',
    {
      tr: 'Bu duvarlar... binanın planında böyle bir kat yoktu. 5 güç rölesini açıp kuzeydoğudaki servis asansörüne ulaşmalıyım. Dolaplara [E] ile saklanabilirim. Bir şey beni arıyor...',
      en: 'These walls... none of this was on the blueprint. I need 5 power relays to open the service elevator in the north-east. I can hide in lockers with [E]. Something is searching for me...',
    },
    undefined,
    8
  );

  // ---- Lockers (hiding spots) ----
  const lockerCells = [...openCells].sort(() => Math.random() - 0.5).slice(0, 9);
  for (const [r, c] of lockerCells) {
    const locker = ModelLibrary.createLocker();
    locker.position.set(cellX(c) + 1.35, 0, cellZ(r));
    locker.rotation.y = -Math.PI / 2;
    ctx.scene.add(locker);
    ctx.interactables.push({
      id: `locker_${r}_${c}`,
      mesh: locker,
      prompt: { tr: 'Dolaba Saklan / Çık [E]', en: 'Hide / Exit Locker [E]' },
      enabled: true,
      onInteract: () => {
        ctx.isHiding = !ctx.isHiding;
        ctx.playSound('interact');
      },
    });
  }

  // ---- Relays ----
  let relaysOn = 0;
  const relayMeshes: THREE.Group[] = [];
  relayCells.forEach(([r, c], idx) => {
    const box = ModelLibrary.createFuseBox();
    box.position.set(cellX(c), 1.25, cellZ(r));
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 0.3), metalMat);
    post.position.set(cellX(c), 0.5, cellZ(r));
    ctx.scene.add(post);
    ctx.scene.add(box);
    relayMeshes.push(box);
    const inter = {
      id: `relay_${idx}`,
      mesh: box,
      prompt: { tr: `Güç Rölesini Aç (${idx + 1}/5)`, en: `Activate Power Relay (${idx + 1}/5)` },
      enabled: true,
      onInteract: () => {
        inter.enabled = false;
        relaysOn++;
        ctx.playSound('interact');
        const led = box.getObjectByName('led') as THREE.Mesh | undefined;
        if (led) {
          (led.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
          (led.material as THREE.MeshStandardMaterial).emissive.setHex(0x22c55e);
        }
        ctx.setObjective({
          tr: `Güç rölesi ${relaysOn}/5 açıldı. ${relaysOn < 5 ? 'Devam et — Avcılar sesi duydu!' : 'Asansöre git!'}`,
          en: `Power relay ${relaysOn}/5 online. ${relaysOn < 5 ? 'Keep going — the Hunters heard that!' : 'Reach the elevator!'}`,
        });

        // Each relay makes noise: nearest hunter gets pulled toward the player's cell
        noiseAt = new THREE.Vector3(cellX(c), 0, cellZ(r));
        noiseTimer = 8;

        if (relaysOn === 2) spawnSecondHunter();
        if (relaysOn >= 5) {
          ctx.playSound('powerout');
          ctx.setObjective(T.objectives.c4_elevator);
          ctx.interactables.push({
            id: 'service_elevator',
            mesh: elevator,
            maxDist: 5.0,
            prompt: { tr: 'Servis Asansörüne Bin (Yüzeye Çık)', en: 'Board Service Elevator (Surface)' },
            enabled: true,
            onInteract: () => {
              ctx.triggerFade(() => onEnterFinale());
            },
          });
        }
      },
    };
    ctx.interactables.push(inter);
  });

  // ---- Collectibles ----
  const pol3 = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.03, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xf59e0b, emissiveIntensity: 0.35 })
  );
  pol3.position.set(cellX(polCell[1]), 0.05, cellZ(polCell[0]));
  ctx.scene.add(pol3);
  ctx.interactables.push({
    id: 'polaroid_3',
    mesh: pol3,
    prompt: { tr: 'Polaroid #3 (Kayıp İşçi) İncele', en: 'Inspect Polaroid #3 (Missing Worker)' },
    enabled: true,
    onInteract: () => {
      pol3.visible = false;
      ctx.polaroidsCollected++;
      ctx.playSound('stinger');
      ctx.showNote(T.notes.polaroid_3.title, T.notes.polaroid_3.body);
    },
  });

  const vhs3 = ModelLibrary.createVHSTape();
  vhs3.position.set(cellX(vhsCell[1]), 0.05, cellZ(vhsCell[0]));
  ctx.scene.add(vhs3);
  ctx.interactables.push({
    id: 'vhs_3',
    mesh: vhs3,
    prompt: { tr: 'VHS Kaset #3 (İtiraf) Al & İzle', en: 'Take & Watch VHS Tape #3' },
    enabled: true,
    onInteract: () => {
      vhs3.visible = false;
      ctx.vhsCollected++;
      ctx.playSound('interact');
      ctx.showNote(T.notes.vhs_3.title, T.notes.vhs_3.body);
    },
  });

  // ---- Hunters with real pathfinding ----
  let noiseAt: THREE.Vector3 | null = null;
  let noiseTimer = 0;

  const makeHunter = (id: string, cell: [number, number], patrolSpeed: number, chaseSpeed: number): EnemyAI => {
    const mesh = ModelLibrary.createStalkerEntity();
    mesh.position.set(cellX(cell[1]), 0, cellZ(cell[0]));
    ctx.scene.add(mesh);

    let patrolTarget: [number, number] = cell;
    let field = distField(cell[0], cell[1]);
    let fieldKey = `${cell[0]},${cell[1]}`;
    const pickPatrol = () => {
      patrolTarget = openCells[Math.floor(Math.random() * openCells.length)];
    };
    pickPatrol();

    const enemy: EnemyAI = {
      id,
      mesh,
      position: mesh.position,
      speed: chaseSpeed,
      stunTimer: 0,
      active: !ctx.exploreMode,
      patrolPoints: [new THREE.Vector3()],
      patrolIdx: 0,
      aggroRange: 12,
      navigate: (dt, chasing, target) => {
        const cur = toCell(mesh.position.x, mesh.position.z);
        let goal: [number, number];
        if (chasing) goal = toCell(target.x, target.z);
        else if (noiseTimer > 0 && noiseAt) goal = toCell(noiseAt.x, noiseAt.z);
        else {
          if (cur[0] === patrolTarget[0] && cur[1] === patrolTarget[1]) pickPatrol();
          goal = patrolTarget;
        }
        // The goal must be an open cell: snap walls to nearest odd cell
        if (grid[goal[0]][goal[1]] === 1) {
          goal = [goal[0] | 1, goal[1] | 1];
          goal = [Math.min(N - 2, goal[0]), Math.min(N - 2, goal[1])];
          if (grid[goal[0]][goal[1]] === 1) goal = cur;
        }
        const key = `${goal[0]},${goal[1]}`;
        if (key !== fieldKey) {
          field = distField(goal[0], goal[1]);
          fieldKey = key;
        }

        const speed = chasing ? chaseSpeed : patrolSpeed;
        let tx = target.x;
        let tz = target.z;
        if (!(chasing && cur[0] === goal[0] && cur[1] === goal[1])) {
          // step to the neighbour with the smallest distance to the goal
          let best = cur;
          let bestD = field[cur[0]]?.[cur[1]] ?? 9999;
          if (bestD < 0) bestD = 9999;
          for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nr = cur[0] + dr;
            const nc = cur[1] + dc;
            if (nr < 0 || nr >= N || nc < 0 || nc >= N || grid[nr][nc] === 1) continue;
            const dd = field[nr][nc];
            if (dd >= 0 && dd < bestD) {
              bestD = dd;
              best = [nr, nc];
            }
          }
          tx = cellX(best[1]);
          tz = cellZ(best[0]);
          // keep to the corridor centre line to avoid clipping corners
          const cx = cellX(cur[1]);
          const cz = cellZ(cur[0]);
          if (best[0] !== cur[0] && Math.abs(mesh.position.x - cx) > 0.2) {
            tx = cx;
            tz = mesh.position.z;
          } else if (best[1] !== cur[1] && Math.abs(mesh.position.z - cz) > 0.2) {
            tx = mesh.position.x;
            tz = cz;
          }
        }
        const dx = tx - mesh.position.x;
        const dz = tz - mesh.position.z;
        const len = Math.hypot(dx, dz);
        if (len > 0.05) {
          const step = Math.min(len, speed * dt);
          mesh.position.x += (dx / len) * step;
          mesh.position.z += (dz / len) * step;
          mesh.lookAt(mesh.position.x + dx, 0, mesh.position.z + dz);
        }
      },
    };
    return enemy;
  };

  // Hunter #1 starts in the middle of the maze (far from spawn)
  const mid = [...openCells].sort(
    (a, b) => Math.hypot(a[0] - N / 2, a[1] - N / 2) - Math.hypot(b[0] - N / 2, b[1] - N / 2)
  )[0];
  ctx.enemies.push(makeHunter('maze_hunter_1', mid, 1.9, 3.1));

  let secondSpawned = false;
  const spawnSecondHunter = () => {
    if (secondSpawned) return;
    secondSpawned = true;
    ctx.playSound('stinger');
    ctx.triggerJumpscare(500);
    ctx.showDialogue(
      'BAELON',
      {
        tr: 'İkinci bir ayak sesi... Bu sefer iki tane var. Saklanmayı unutma!',
        en: 'A second set of footsteps... there are two of them now. Remember to hide!',
      },
      undefined,
      5
    );
    // Spawn the second hunter on the opposite side of the maze from the player
    const far = [...openCells].sort(
      (a, b) =>
        Math.hypot(b[0] - toCell(ctx.camera.position.x, ctx.camera.position.z)[0], b[1] - toCell(ctx.camera.position.x, ctx.camera.position.z)[1]) -
        Math.hypot(a[0] - toCell(ctx.camera.position.x, ctx.camera.position.z)[0], a[1] - toCell(ctx.camera.position.x, ctx.camera.position.z)[1])
    )[0];
    ctx.enemies.push(makeHunter('maze_hunter_2', far, 2.1, 3.3));
  };

  ctx.zoneTick = (dt: number, time: number) => {
    lightAnchor(ctx.camera.position.x, ctx.camera.position.z);
    if (noiseTimer > 0) noiseTimer -= dt;
    // Subtle fluorescent flicker
    const f = Math.sin(time * 37) * Math.sin(time * 11) > 0.93 ? 0.35 : 1;
    for (const l of lights) l.intensity = 1.5 * f;
  };
}
