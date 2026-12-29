import { ElevatorGame } from './elevator/ElevatorGame';
import { Difficulty, DualVisitorState, EndingKind, GameStats, VisitorProfile } from './elevator/types';

const container = document.getElementById('game-container')!;
const mainMenu = document.getElementById('main-menu')!;
const hud = document.getElementById('hud')!;
const endingScreen = document.getElementById('ending-screen')!;
const dangerVignette = document.getElementById('danger-vignette')!;
const hitFlash = document.getElementById('hit-flash')!;
const hitmarker = document.getElementById('hitmarker')!;
const cinematicOverlay = document.getElementById('cinematic-overlay')!;
const easBox = document.getElementById('eas-box')!;
const btnSkipCinematic = document.getElementById('btn-skip-cinematic')!;

const hudFloor = document.getElementById('hud-floor')!;
const hudZone = document.getElementById('hud-zone')!;
const hudSaved = document.getElementById('hud-saved')!;
const hudLocked = document.getElementById('hud-locked')!;
const hudAmmo = document.getElementById('hud-ammo')!;
const hudBattery = document.getElementById('hud-battery')!;
const subtitleBox = document.getElementById('subtitle-box')!;
const radioBox = document.getElementById('radio-box')!;
const radioSender = document.getElementById('radio-sender')!;
const radioBadge = document.getElementById('radio-badge')!;
const radioMsg = document.getElementById('radio-msg')!;
const btnLeftDoor = document.getElementById('btn-left-door')!;
const btnCloseDoor = document.getElementById('btn-close-door')!;
const btnRightDoor = document.getElementById('btn-right-door')!;
const btnShoot = document.getElementById('btn-shoot')!;
const btnFlashlight = document.getElementById('btn-flashlight')!;
const btnMute = document.getElementById('btn-mute')!;
const repairPromptBtn = document.getElementById('repair-prompt-btn')!;

const repairPanel = document.getElementById('repair-panel')!;
const repairLeft = document.getElementById('repair-left')!;
const repairTimerBar = document.getElementById('repair-timer-bar')!;
const wireLeftCol = document.getElementById('wire-left-col')!;
const wireRightCol = document.getElementById('wire-right-col')!;
const wireSvg = document.getElementById('wire-svg')!;

const WIRE_DEFS = [
  { id: 0, label: 'KIRMIZI', color: '#e53935' },
  { id: 1, label: 'SARI', color: '#fbc02d' },
  { id: 2, label: 'MAVİ', color: '#1e88e5' },
];
let selectedLeftWire: number | null = null;
let connectedWires = new Set<number>();
let wireBoardInitialized = false;

function initWireBoard(): void {
  selectedLeftWire = null;
  connectedWires.clear();
  wireSvg.innerHTML = '';
  wireLeftCol.innerHTML = '';
  wireRightCol.innerHTML = '';

  const rightOrder = [0, 1, 2].sort(() => Math.random() - 0.5);

  WIRE_DEFS.forEach((w, rowIdx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wire-node';
    btn.textContent = w.label;
    btn.style.background = w.color;
    btn.dataset.row = String(rowIdx);
    btn.addEventListener('click', () => {
      btn.blur();
      if (connectedWires.has(w.id)) return;
      selectedLeftWire = w.id;
      Array.from(wireLeftCol.children).forEach((c) => c.classList.remove('selected'));
      btn.classList.add('selected');
    });
    wireLeftCol.appendChild(btn);
  });

  rightOrder.forEach((id, rowIdx) => {
    const w = WIRE_DEFS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wire-node';
    btn.textContent = w.label;
    btn.style.background = w.color;
    btn.dataset.row = String(rowIdx);
    btn.addEventListener('click', () => {
      btn.blur();
      if (selectedLeftWire === null || selectedLeftWire !== id || connectedWires.has(id)) return;
      connectedWires.add(id);

      const leftBtn = wireLeftCol.children[id] as HTMLElement;
      leftBtn.classList.remove('selected');
      leftBtn.classList.add('connected');
      btn.classList.add('connected');

      // Draw glowing SVG wire between left row (id) and right row (rowIdx)
      const y1 = 22 + id * 52;
      const y2 = 22 + rowIdx * 52;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      line.setAttribute('d', `M 76 ${y1} C 160 ${y1}, 220 ${y2}, 304 ${y2}`);
      line.setAttribute('stroke', w.color);
      line.setAttribute('stroke-width', '6');
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke-linecap', 'round');
      wireSvg.appendChild(line);

      selectedLeftWire = null;
      game.flipRepairSwitch(id);
    });
    wireRightCol.appendChild(btn);
  });
}

const strugglePanel = document.getElementById('struggle-panel')!;
const struggleLabel = document.getElementById('struggle-label')!;
const struggleBar = document.getElementById('struggle-bar')!;

const dualVisitorPanel = document.getElementById('dual-visitor-panel')!;
const dualTimerBar = document.getElementById('dual-timer-bar')!;
const dualLeftName = document.getElementById('dual-left-name')!;
const dualLeftSpeech = document.getElementById('dual-left-speech')!;
const dualLeftClue = document.getElementById('dual-left-clue')!;
const dualRightName = document.getElementById('dual-right-name')!;
const dualRightSpeech = document.getElementById('dual-right-speech')!;
const dualRightClue = document.getElementById('dual-right-clue')!;

const visitorPanel = document.getElementById('visitor-panel')!;
const visitorName = document.getElementById('visitor-name')!;
const visitorSpeech = document.getElementById('visitor-speech')!;
const visitorClue = document.getElementById('visitor-clue')!;
const visitorQuestions = document.getElementById('visitor-questions')!;
const btnInspectVisitor = document.getElementById('btn-inspect-visitor')!;

const endingBadge = document.getElementById('ending-badge')!;
const endingRank = document.getElementById('ending-rank')!;
const endingTitle = document.getElementById('ending-title')!;
const endingDesc = document.getElementById('ending-desc')!;
const endSaved = document.getElementById('end-saved')!;
const endLocked = document.getElementById('end-locked')!;
const endBlocked = document.getElementById('end-blocked')!;
const endInnocents = document.getElementById('end-innocents')!;

const bestRecordPill = document.getElementById('best-record-pill')!;
const bestRankVal = document.getElementById('best-rank-val')!;
const bestSavedVal = document.getElementById('best-saved-val')!;

let selectedDifficulty: Difficulty = 'normal';
let activeVisitor: VisitorProfile | null = null;

function syncBestRecord(): void {
  const bestRank = localStorage.getItem('last_elevator_best_rank');
  const bestSaved = localStorage.getItem('last_elevator_best_saved');
  if (bestRank && bestSaved) {
    bestRankVal.textContent = bestRank;
    bestSavedVal.textContent = bestSaved;
    bestRecordPill.classList.remove('hidden');
  }
}
syncBestRecord();

const game = new ElevatorGame(container, {
  onFloorChange: (floor, zoneName) => {
    hudFloor.textContent = floor < 10 ? `0${floor}` : `${floor}`;
    if (zoneName) hudZone.textContent = zoneName;
  },
  onStatsChange: (stats: GameStats) => {
    hudSaved.textContent = String(stats.savedCount);
    hudLocked.textContent = String(stats.lockedOutCount);
    hudAmmo.textContent = String(stats.ammo);
  },
  onBatteryChange: (pct, on) => {
    hudBattery.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    btnFlashlight.classList.toggle('on', on);
  },
  onSubtitle: (text, isWarning = false) => {
    if (!text) {
      subtitleBox.classList.add('hidden');
      subtitleBox.classList.remove('warning');
      return;
    }
    subtitleBox.textContent = text;
    subtitleBox.classList.remove('hidden');
    subtitleBox.classList.toggle('warning', isWarning);
  },
  onDoorStateChange: (canClose) => {
    btnCloseDoor.classList.toggle('ready', canClose);
  },
  onDangerLevel: (level) => {
    dangerVignette.style.opacity = String(level * 0.9);
  },
  onVisitorChange: (profile) => {
    activeVisitor = profile;
    if (!profile) {
      visitorPanel.classList.add('hidden');
      return;
    }
    visitorPanel.classList.remove('hidden');
    visitorName.textContent = `${profile.name} (${profile.badgeId})`;
    visitorSpeech.textContent = `"${profile.openingLine}"`;
    visitorClue.classList.add('hidden');
    visitorClue.textContent = profile.inspectClue;
    visitorQuestions.innerHTML = '';
    profile.questions.forEach((q) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'q-btn';
      btn.textContent = `❓ ${q.prompt}`;
      btn.addEventListener('click', () => {
        visitorSpeech.textContent = `"${q.answer}"`;
        btn.disabled = true;
        btn.style.opacity = '0.5';
      });
      visitorQuestions.appendChild(btn);
    });
  },
  onDualVisitorChange: (state: DualVisitorState | null) => {
    if (!state) {
      dualVisitorPanel.classList.add('hidden');
      return;
    }
    dualVisitorPanel.classList.remove('hidden');
    dualTimerBar.style.width = `${Math.max(0, Math.min(100, state.timeLeftPct))}%`;
    dualLeftName.textContent = `${state.left.name} (${state.left.badgeId})`;
    dualLeftSpeech.textContent = `"${state.left.openingLine}"`;
    dualLeftClue.textContent = `İpucu: ${state.left.inspectClue}`;
    dualRightName.textContent = `${state.right.name} (${state.right.badgeId})`;
    dualRightSpeech.textContent = `"${state.right.openingLine}"`;
    dualRightClue.textContent = `İpucu: ${state.right.inspectClue}`;
  },
  onRadioChange: (intel) => {
    if (!intel) {
      radioBox.classList.add('hidden');
      return;
    }
    radioBox.classList.remove('hidden');
    radioBox.classList.toggle('warning', Boolean(intel.warning));
    radioSender.textContent = intel.sender;
    radioMsg.textContent = intel.message;
    if (intel.verifiedBadge) {
      radioBadge.textContent = intel.verifiedBadge;
      radioBadge.classList.remove('hidden');
    } else {
      radioBadge.classList.add('hidden');
    }
  },
  onSideDoorsChange: (leftClosed, rightClosed) => {
    btnLeftDoor.classList.toggle('closed', leftClosed);
    btnLeftDoor.textContent = leftClosed ? 'SOL KAPALI [1]' : 'SOL KAPI [1]';
    btnRightDoor.classList.toggle('closed', rightClosed);
    btnRightDoor.textContent = rightClosed ? 'SAĞ KAPALI [2]' : 'SAĞ KAPI [2]';
  },
  onMuteChange: (muted) => {
    btnMute.textContent = muted ? '🔇 [M]' : '🔊 [M]';
  },
  onRepairStateChange: (active, switchesLeft, timeLeftPct) => {
    if (!active) {
      repairPanel.classList.add('hidden');
      wireBoardInitialized = false;
      return;
    }
    if (!wireBoardInitialized) {
      wireBoardInitialized = true;
      initWireBoard();
    }
    repairPanel.classList.remove('hidden');
    repairLeft.textContent = `${switchesLeft} Kablo Kaldı`;
    repairTimerBar.style.width = `${Math.max(0, Math.min(100, timeLeftPct))}%`;
  },
  onRepairPromptChange: (showPrompt) => {
    repairPromptBtn.classList.toggle('hidden', !showPrompt);
  },
  onStruggleChange: (active, label, progressPct) => {
    if (!active) {
      strugglePanel.classList.add('hidden');
      return;
    }
    strugglePanel.classList.remove('hidden');
    struggleLabel.textContent = label;
    struggleBar.style.width = `${Math.max(0, Math.min(100, progressPct))}%`;
  },
  onHitFeedback: () => {
    hitFlash.classList.add('active');
    hitmarker.classList.remove('hidden');
    setTimeout(() => {
      hitFlash.classList.remove('active');
      hitmarker.classList.add('hidden');
    }, 150);
  },
  onCinematicChange: (active, stage) => {
    if (!active) {
      cinematicOverlay.classList.add('hidden');
      cinematicOverlay.classList.remove('boarding-mode');
      hud.classList.remove('hidden');
      return;
    }
    hud.classList.add('hidden');
    cinematicOverlay.classList.remove('hidden');
    if (stage === 'broadcast') {
      cinematicOverlay.classList.remove('boarding-mode');
      easBox.classList.remove('hidden');
    } else {
      cinematicOverlay.classList.add('boarding-mode');
      easBox.classList.add('hidden');
    }
  },
  onEnding: (ending: EndingKind, stats: GameStats) => {
    hud.classList.add('hidden');
    visitorPanel.classList.add('hidden');
    repairPanel.classList.add('hidden');
    endingScreen.classList.remove('hidden');

    endSaved.textContent = String(stats.savedCount);
    endLocked.textContent = String(stats.lockedOutCount);
    endBlocked.textContent = String(stats.monstersBlocked + stats.monstersKilled);
    endInnocents.textContent = String(stats.innocentsShot);

    endingBadge.className = `ending-badge ${ending}`;
    let rank = 'F';
    if (ending === 'good') {
      rank = stats.lockedOutCount === 0 ? 'S' : 'A';
      endingBadge.textContent = 'İYİ SON • TESİS-09 TAHLİYESİ BAŞARILI';
      endingTitle.textContent = 'ÇIKIŞ TÜNELİNE ULAŞTIN';
      endingDesc.textContent =
        'Polis ve karantina ekipleri kapıda bekliyor. Telsiz kayıtlarına sadık kaldın, masumlara ateş etmedin ve personeli kurtardın.';
    } else if (ending === 'arrested') {
      rank = 'D';
      endingBadge.textContent = 'TUTUKLANDIN • KARANTİNA İHLALİ';
      endingTitle.textContent = 'POLİSLER TARAFINDAN YAKALANDIN';
      endingDesc.textContent =
        `Panikle ${stats.innocentsShot} masum TESİS-09 personelini tüfekle vurdun. Çıkış tünelinde polisler seni kelepçeledi.`;
    } else if (ending === 'guilt') {
      rank = stats.savedCount >= 2 ? 'B' : 'C';
      endingBadge.textContent = 'ŞÜPHELİ SON • GÖZALTI';
      endingTitle.textContent = 'HAYATTA KALDIN... AMA ŞÜPHELİSİN';
      endingDesc.textContent =
        'Çıkış tüneline ulaştın ama çok fazla personeli dışarıda kilitledin. Karantina ekibi ifaden sırasında sana şüpheyle bakıyor.';
    } else {
      rank = 'F';
      endingBadge.textContent = 'ÖLÜM • YAKALANDIN';
      endingTitle.textContent = `${stats.currentFloor}. KATTA SONA ERDİ`;
      endingDesc.textContent =
        'Kapıyı zamanında kapatamadın. Asansörün ışıkları sönerken içeri giren şey insan değildi.';
    }
    endingRank.textContent = `DERECE: ${rank}`;

    const prevSaved = Number(localStorage.getItem('last_elevator_best_saved') || '0');
    if (stats.savedCount >= prevSaved) {
      localStorage.setItem('last_elevator_best_saved', String(stats.savedCount));
      localStorage.setItem('last_elevator_best_rank', rank);
      syncBestRecord();
    }
  },
});

// Menu Tabs
const tabPlay = document.getElementById('tab-play')!;
const tabGuide = document.getElementById('tab-guide')!;
const panelPlay = document.getElementById('panel-play')!;
const panelGuide = document.getElementById('panel-guide')!;

tabPlay.addEventListener('click', () => {
  tabPlay.classList.add('active');
  tabGuide.classList.remove('active');
  panelPlay.classList.remove('hidden');
  panelGuide.classList.add('hidden');
});

tabGuide.addEventListener('click', () => {
  tabGuide.classList.add('active');
  tabPlay.classList.remove('active');
  panelGuide.classList.remove('hidden');
  panelPlay.classList.add('hidden');
});

const diffNormalBtn = document.getElementById('diff-normal')!;
const diffNightmareBtn = document.getElementById('diff-nightmare')!;

diffNormalBtn.addEventListener('click', () => {
  selectedDifficulty = 'normal';
  diffNormalBtn.classList.add('active');
  diffNightmareBtn.classList.remove('active');
});

diffNightmareBtn.addEventListener('click', () => {
  selectedDifficulty = 'nightmare';
  diffNightmareBtn.classList.add('active');
  diffNormalBtn.classList.remove('active');
});

function startRun(): void {
  (document.activeElement as HTMLElement | null)?.blur?.();
  mainMenu.classList.add('hidden');
  endingScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  game.start(selectedDifficulty);
}

document.getElementById('btn-start')?.addEventListener('click', startRun);
document.getElementById('btn-retry')?.addEventListener('click', startRun);

document.getElementById('btn-menu')?.addEventListener('click', () => {
  endingScreen.classList.add('hidden');
  hud.classList.add('hidden');
  mainMenu.classList.remove('hidden');
  game.returnToMenu();
});

btnLeftDoor.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnLeftDoor.blur();
  game.toggleSideDoor('left');
});
btnCloseDoor.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnCloseDoor.blur();
  game.triggerCloseDoor();
});
btnRightDoor.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnRightDoor.blur();
  game.toggleSideDoor('right');
});
btnShoot.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnShoot.blur();
  game.shootWeapon();
});
btnFlashlight.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnFlashlight.blur();
  game.toggleFlashlight();
});
btnMute.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  btnMute.blur();
  game.toggleMute();
});
repairPromptBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  repairPromptBtn.blur();
  game.openRepairBox();
});

btnSkipCinematic.addEventListener('click', () => {
  btnSkipCinematic.blur();
  game.skipCinematic();
});

btnInspectVisitor.addEventListener('click', () => {
  if (activeVisitor) {
    visitorClue.classList.remove('hidden');
  }
});

document.getElementById('btn-admit-visitor')?.addEventListener('click', () => game.admitVisitor());
document.getElementById('btn-reject-visitor')?.addEventListener('click', () => game.triggerCloseDoor());
document.getElementById('btn-choose-left')?.addEventListener('click', () => game.chooseDualVisitor('left'));
document.getElementById('btn-choose-right')?.addEventListener('click', () => game.chooseDualVisitor('right'));

document.getElementById('opt-volume')?.addEventListener('input', (e) => {
  game.setVolume(Number((e.target as HTMLInputElement).value));
});
