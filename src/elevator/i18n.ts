export type Lang = 'tr' | 'en';

const STORAGE_KEY = 'tesis09_lang';

export function getLang(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === 'en' ? 'en' : 'tr';
}

export function setLang(lang: Lang): void {
  localStorage.setItem(STORAGE_KEY, lang);
}

export const UI_TEXT: Record<
  Lang,
  {
    eyebrow: string;
    titleMain: string;
    titleAccent: string;
    sub: string;
    tabPlay: string;
    tabGuide: string;
    desc: string;
    diffNormal: string;
    diffNormalSub: string;
    diffNightmare: string;
    diffNightmareSub: string;
    startBtn: string;
    volumeLabel: string;
    ctrlLook: string;
    ctrlDoors: string;
    ctrlGun: string;
    ctrlFlash: string;
    recTag: string;
    recHint: string;
    floorLabel: string;
    savedLabel: string;
    lockedLabel: string;
    ammoLabel: string;
    flashLabel: string;
    leftOpen: string;
    leftClosed: string;
    frontDoor: string;
    rightOpen: string;
    rightClosed: string;
    shootBtn: string;
    flashBtn: string;
    repairPrompt: string;
    easBar: string;
    easLead: string;
    easP1: string;
    easP2: string;
    easFooter: string;
    skipBtn: string;
    retryBtn: string;
    menuBtn: string;
    endStatSaved: string;
    endStatLocked: string;
    endStatBlocked: string;
    endStatInnocents: string;
    goodBadge: string;
    goodTitle: string;
    goodDesc: string;
    arrestedBadge: string;
    arrestedTitle: string;
    arrestedDesc: (shots: number) => string;
    guiltBadge: string;
    guiltTitle: string;
    guiltDesc: string;
    deadBadge: string;
    deadTitle: (floor: number) => string;
    deadDesc: string;
  }
> = {
  tr: {
    eyebrow: 'CAM 04 • TESİS-09 YERALTI BİYO-LAB',
    titleMain: 'TESİS-09',
    titleAccent: 'ASANSÖR',
    sub: 'DENEK KAÇIŞI × TELSİZ DOĞRULAMA × FNAF KONTROLÜ',
    tabPlay: 'OYNA',
    tabGuide: 'REHBER & YARATIKLAR',
    desc: 'Yeraltı biyo-laboratuvarında patlama oldu. Kaçan DENEK\'ler insan kılığına giriyor! Sabit kabinden A/D ile sağa-sola bak, telsizden gelen yaka numaralarını doğrula ve 1 / SPACE / 2 ile kapıları yönet.',
    diffNormal: 'NORMAL',
    diffNormalSub: '50 → 1. kat, dengeli tempo',
    diffNightmare: 'KABUS (100. KAT)',
    diffNightmareSub: '100 → 1. kat, zifiri koridor & hızlı tehditler',
    startBtn: 'ASANSÖRÜ ÇALIŞTIR',
    volumeLabel: 'Ses Seviyesi',
    ctrlLook: '<b>A/D</b> Bak',
    ctrlDoors: '<b>1 / SPACE / 2</b> Kapılar',
    ctrlGun: '<b>Q</b> Tüfek',
    ctrlFlash: '<b>F</b> Flaş',
    recTag: '● REC • KARANTİNA İHLALİ • TESİS-09',
    recHint: 'Kabin İçi Kamera • Hareket Algılandı',
    floorLabel: 'KAT',
    savedLabel: 'KURTARILAN',
    lockedLabel: 'DIŞARIDA KALAN',
    ammoLabel: 'MERMİ',
    flashLabel: 'FLAŞ',
    leftOpen: 'SOL KAPI [1]',
    leftClosed: 'SOL KAPALI [1]',
    frontDoor: 'ÖN KAPI [SPACE]',
    rightOpen: 'SAĞ KAPI [2]',
    rightClosed: 'SAĞ KAPALI [2]',
    shootBtn: 'ATEŞ ET [Q]',
    flashBtn: 'FLAŞ [F]',
    repairPrompt: '⚠ ASANSÖR ARIZALANDI — SİGORTA KUTUSUNU AÇ [R / TIKLA]',
    easBar: '⚠ TESİS-09 ACİL KARANTİNA YAYINI • BİYOLOJİK PATLAMA ⚠',
    easLead: 'TÜM TESİS-09 PERSONELİNİN DİKKATİNE',
    easP1: 'Yeraltı deney sektöründe patlama meydana geldi. Kaçan <b>"DENEK"</b> vakaları personel kılığına girebilmektedir.',
    easP2: 'Acil tahliye asansörüne binin. <b>A/D</b> ile yan kapıları kontrol edin, <b>Şef Kemal\'in</b> telsiz listesiyle yaka numaralarını karşılaştırın!',
    easFooter: 'YAYIN SONU • TAHLİYE BAŞLIYOR...',
    skipBtn: 'GEÇ [SPACE]',
    retryBtn: 'TEKRAR OYNA',
    menuBtn: 'ANA MENÜ',
    endStatSaved: 'Kurtarılan Personel',
    endStatLocked: 'Dışarıda Kilitlenen',
    endStatBlocked: 'Engellenen / Vurulan Denek',
    endStatInnocents: 'Vurulan Masum',
    goodBadge: 'İYİ SON • TESİS-09 TAHLİYESİ BAŞARILI',
    goodTitle: 'ÇIKIŞ TÜNELİNE ULAŞTIN',
    goodDesc: 'Polis ve karantina ekipleri kapıda bekliyor. Telsiz kayıtlarına sadık kaldın, masumlara ateş etmedin ve personeli kurtardın.',
    arrestedBadge: 'TUTUKLANDIN • KARANTİNA İHLALİ',
    arrestedTitle: 'POLİSLER TARAFINDAN YAKALANDIN',
    arrestedDesc: (shots) => `Panikle ${shots} masum TESİS-09 personelini tüfekle vurdun. Çıkış tünelinde polisler seni kelepçeledi.`,
    guiltBadge: 'ŞÜPHELİ SON • GÖZALTI',
    guiltTitle: 'HAYATTA KALDIN... AMA ŞÜPHELİSİN',
    guiltDesc: 'Çıkış tüneline ulaştın ama çok fazla personeli dışarıda kilitledin. Karantina ekibi ifaden sırasında sana şüpheyle bakıyor.',
    deadBadge: 'ÖLÜM • YAKALANDIN',
    deadTitle: (floor) => `${floor}. KATTA SONA ERDİ`,
    deadDesc: 'Kapıyı zamanında kapatamadın. Asansörün ışıkları sönerken içeri giren şey insan değildi.',
  },
  en: {
    eyebrow: 'CAM 04 • FACILITY-09 UNDERGROUND BIO-LAB',
    titleMain: 'FACILITY-09',
    titleAccent: 'ELEVATOR',
    sub: 'SUBJECT BREACH × RADIO VERIFY × FNAF CONTROLS',
    tabPlay: 'PLAY',
    tabGuide: 'GUIDE & ENTITIES',
    desc: 'An explosion hit the underground bio-lab. Escaped SUBJECTS disguise themselves as staff! Look left/right with A/D, verify badge IDs over the radio, and control the doors with 1 / SPACE / 2.',
    diffNormal: 'NORMAL',
    diffNormalSub: 'Floor 50 → 1, balanced pace',
    diffNightmare: 'NIGHTMARE (FLOOR 100)',
    diffNightmareSub: 'Floor 100 → 1, pitch-dark & fast threats',
    startBtn: 'START ELEVATOR',
    volumeLabel: 'Master Volume',
    ctrlLook: '<b>A/D</b> Look',
    ctrlDoors: '<b>1 / SPACE / 2</b> Doors',
    ctrlGun: '<b>Q</b> Shotgun',
    ctrlFlash: '<b>F</b> Light',
    recTag: '● REC • CONTAINMENT BREACH • FACILITY-09',
    recHint: 'Cab Security Cam • Motion Detected',
    floorLabel: 'FLOOR',
    savedLabel: 'SAVED',
    lockedLabel: 'LOCKED OUT',
    ammoLabel: 'AMMO',
    flashLabel: 'LIGHT',
    leftOpen: 'LEFT GATE [1]',
    leftClosed: 'LEFT SHUT [1]',
    frontDoor: 'FRONT DOOR [SPACE]',
    rightOpen: 'RIGHT GATE [2]',
    rightClosed: 'RIGHT SHUT [2]',
    shootBtn: 'SHOOT [Q]',
    flashBtn: 'LIGHT [F]',
    repairPrompt: '⚠ ELEVATOR FAILURE — OPEN FUSE BOX [R / CLICK]',
    easBar: '⚠ FACILITY-09 EMERGENCY QUARANTINE • BIO-LAB EXPLOSION ⚠',
    easLead: 'ATTENTION ALL FACILITY-09 PERSONNEL',
    easP1: 'An explosion occurred in the underground test sector. Escaped <b>"SUBJECT"</b> entities can mimic human staff.',
    easP2: 'Board the emergency elevator. Check side gates with <b>A/D</b> and cross-check badge IDs with <b>Chief Kemal\'s</b> radio manifest!',
    easFooter: 'END OF BROADCAST • EVACUATION STARTING...',
    skipBtn: 'SKIP [SPACE]',
    retryBtn: 'PLAY AGAIN',
    menuBtn: 'MAIN MENU',
    endStatSaved: 'Staff Rescued',
    endStatLocked: 'Locked Out',
    endStatBlocked: 'Subjects Blocked / Shot',
    endStatInnocents: 'Innocents Shot',
    goodBadge: 'GOOD ENDING • FACILITY-09 EVACUATION SUCCESS',
    goodTitle: 'REACHED THE EXIT TUNNEL',
    goodDesc: 'Police and quarantine teams are waiting outside. You trusted the radio manifest, spared the innocent, and saved the staff.',
    arrestedBadge: 'ARRESTED • QUARANTINE VIOLATION',
    arrestedTitle: 'ARRESTED BY POLICE',
    arrestedDesc: (shots) => `You panicked and shot ${shots} innocent Facility-09 staff members. Police handcuffed you at the exit tunnel.`,
    guiltBadge: 'SUSPICIOUS ENDING • DETAINED',
    guiltTitle: 'SURVIVED... BUT UNDER SUSPICION',
    guiltDesc: 'You reached the exit tunnel, but locked out too many staff members. The quarantine team is questioning your decisions.',
    deadBadge: 'KILLED IN ACTION • BREACH',
    deadTitle: (floor) => `ENDED ON FLOOR ${floor}`,
    deadDesc: 'You failed to seal the door in time. As the cab lights died, what stepped inside was not human.',
  },
};
