import { ElevatorGame } from './elevator/ElevatorGame';
import { getLang, Lang, setLang, UI_TEXT } from './elevator/i18n';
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
let currentLang: Lang = getLang();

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
    const t = UI_TEXT[currentLang];
    btnLeftDoor.classList.toggle('closed', leftClosed);
    btnLeftDoor.textContent = leftClosed ? t.leftClosed : t.leftOpen;
    btnRightDoor.classList.toggle('closed', rightClosed);
    btnRightDoor.textContent = rightClosed ? t.rightClosed : t.rightOpen;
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
    const t = UI_TEXT[currentLang];
    let rank = 'F';
    if (ending === 'good') {
      rank = stats.lockedOutCount === 0 ? 'S' : 'A';
      endingBadge.textContent = t.goodBadge;
      endingTitle.textContent = t.goodTitle;
      endingDesc.textContent = t.goodDesc;
    } else if (ending === 'arrested') {
      rank = 'D';
      endingBadge.textContent = t.arrestedBadge;
      endingTitle.textContent = t.arrestedTitle;
      endingDesc.textContent = t.arrestedDesc(stats.innocentsShot);
    } else if (ending === 'guilt') {
      rank = stats.savedCount >= 2 ? 'B' : 'C';
      endingBadge.textContent = t.guiltBadge;
      endingTitle.textContent = t.guiltTitle;
      endingDesc.textContent = t.guiltDesc;
    } else {
      rank = 'F';
      endingBadge.textContent = t.deadBadge;
      endingTitle.textContent = t.deadTitle(stats.currentFloor);
      endingDesc.textContent = t.deadDesc;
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

const langTrBtn = document.getElementById('lang-tr')!;
const langEnBtn = document.getElementById('lang-en')!;

function applyLanguage(lang: Lang): void {
  currentLang = lang;
  setLang(lang);
  game.setLanguage(lang);
  langTrBtn.classList.toggle('active', lang === 'tr');
  langEnBtn.classList.toggle('active', lang === 'en');

  const t = UI_TEXT[lang];
  const setText = (id: string, val: string) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  const setHtml = (id: string, val: string) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = val;
  };

  setText('menu-eyebrow-text', t.eyebrow);
  setHtml('menu-title', `${t.titleMain} <span>${t.titleAccent}</span>`);
  setText('menu-sub', t.sub);
  setText('tab-play', t.tabPlay);
  setText('tab-guide', t.tabGuide);
  setText('menu-desc', t.desc);
  setText('diff-normal-title', t.diffNormal);
  setText('diff-normal-sub', t.diffNormalSub);
  setText('diff-night-title', t.diffNightmare);
  setText('diff-night-sub', t.diffNightmareSub);
  setText('btn-start', t.startBtn);
  setText('lbl-volume', t.volumeLabel);
  setHtml('ctrl-look', t.ctrlLook);
  setHtml('ctrl-doors', t.ctrlDoors);
  setHtml('ctrl-gun', t.ctrlGun);
  setHtml('ctrl-flash', t.ctrlFlash);
  setText('live-cam-tag', t.recTag);
  setText('live-cam-hint', t.recHint);

  setText('lbl-floor', t.floorLabel);
  setText('lbl-saved', t.savedLabel);
  setText('lbl-locked', t.lockedLabel);
  setText('lbl-ammo', t.ammoLabel);
  setText('lbl-flash', t.flashLabel);
  setText('btn-left-door', t.leftOpen);
  setText('btn-close-door', t.frontDoor);
  setText('btn-right-door', t.rightOpen);
  setText('btn-shoot', t.shootBtn);
  setText('btn-flashlight', t.flashBtn);
  setText('repair-prompt-btn', t.repairPrompt);

  setText('eas-bar', t.easBar);
  setText('eas-lead', t.easLead);
  setHtml('eas-p1', t.easP1);
  setHtml('eas-p2', t.easP2);
  setText('eas-footer', t.easFooter);
  setText('btn-skip-cinematic', t.skipBtn);

  setText('btn-retry', t.retryBtn);
  setText('btn-menu', t.menuBtn);
  setText('lbl-end-saved', t.endStatSaved);
  setText('lbl-end-locked', t.endStatLocked);
  setText('lbl-end-blocked', t.endStatBlocked);
  setText('lbl-end-innocents', t.endStatInnocents);
}

langTrBtn.addEventListener('click', () => applyLanguage('tr'));
langEnBtn.addEventListener('click', () => applyLanguage('en'));
applyLanguage(currentLang);
