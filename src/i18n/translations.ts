export type Lang = 'tr' | 'en';

export interface LocalizedText {
  tr: string;
  en: string;
}

export const T = {
  seriesPill: {
    tr: 'BAELON SERİSİ // MACERA BÖLÜM 01',
    en: 'BAELON CHRONICLES // EPISODE 01',
  },
  sequelTeaser: {
    tr: 'DEVAM EDECEK — BÖLÜM 2: BAELON & BATIK İZLER (Yeni Macera)',
    en: 'TO BE CONTINUED — EPISODE 2: BAELON & THE SUNKEN TRACE',
  },
  title: { tr: 'BAELON: GECE VARDİYASI', en: 'BAELON: NIGHT SHIFT' },
  subtitle: {
    tr: 'Baelon\'un Hikayesi — Aquarius Termal & Gece Lokantası',
    en: 'Baelon\'s Adventure — Aquarius Thermal & Night Diner',
  },
  newGame: { tr: 'YENİ OYUN', en: 'NEW GAME' },
  continueGame: { tr: 'DEVAM ET', en: 'CONTINUE' },
  chapterSelect: { tr: 'BÖLÜM SEÇ / CHAPTERS', en: 'CHAPTER SELECT' },
  loreCodex: { tr: 'BAELON EVRENİ / LORE CODEX', en: 'BAELON UNIVERSE / LORE CODEX' },
  exploreMode: {
    tr: 'KEŞİF MODU (TEHLİKESİZ)',
    en: 'EXPLORATION MODE (NO DANGER)',
  },
  settings: { tr: 'AYARLAR', en: 'SETTINGS' },
  codexEntries: [
    {
      tag: { tr: 'FAZ 1 // ANA KAHRAMAN (BÖLÜM 1)', en: 'PHASE 1 // ORIGIN HERO (EPISODE 1)' },
      title: { tr: 'BAELON — İKİ DÜNYANIN GEZGİNİ', en: 'BAELON — WALKER OF TWO WORLDS' },
      body: {
        tr: 'Hasta kardeşi Mira için gece vardiyasına giren Baelon, 1998 Aquarius felaketinden sağ kurtulan ve Rüya Alemi ile Gerçek Dünya arasındaki dengeyi (Mavi-Altın-Kızıl Mühürler) ilk kez kıran kişidir. Evinin patlatılmasından sonra ekibin kurucu üyesi olur.',
        en: 'Taking the night shift for his sister Mira, Baelon is the first survivor to break the 2-World Balance seals in the Dream Realm. After his apartment is bombed, he becomes the founding member of the Taskforce.',
      },
    },
    {
      tag: { tr: 'FAZ 1 // YENİ KAHRAMAN (BÖLÜM 2)', en: 'PHASE 1 // NEW HERO (EPISODE 2)' },
      title: { tr: 'DEDEKTİF ARYA — BATIK İZLER', en: 'DETECTIVE ARYA — THE SUNKEN TRACE' },
      body: {
        tr: '1998\'de mühürlenen belediye dosyalarını gizlice soruşturan dedektif. Baelon\'un dairesindeki patlamayı ve lokanta altındaki Sektör-B sızıntısını araştırırken Baelon\'u ekibe katar. Kendi solo bölümü: "Bölüm 2: Batık İzler".',
        en: 'A detective secretly investigating the sealed 1998 city files. While tracking the bombing at Baelon\'s apartment and Sector-B leaks, she recruits Baelon. Her solo chapter: "Episode 2: The Sunken Trace".',
      },
    },
    {
      tag: { tr: 'FAZ 1 // GİZEMLİ MÜTTEFİK (BÖLÜM 3)', en: 'PHASE 1 // MYSTERY ALLY (EPISODE 3)' },
      title: { tr: 'ELİF — RÜYA ALEMİNDEKİ KAYIP İŞÇİ', en: 'ELIF — LOST IN THE DREAM REALM' },
      body: {
        tr: 'Baelon\'dan önceki gece bekçisi. Fiziksel bedeni kayıp olsa da zihni Rüya Alemi\'nde hayatta kalmıştır. VHS kasetleri ve aynalar üzerinden Baelon ile Arya\'ya rehberlik eder; ekibin 3. kilit üyesidir.',
        en: 'The night worker before Baelon. Though her physical body vanished, her mind survived inside the Dream Realm. She guides Baelon and Arya through VHS tapes and mirrors as the 3rd key team member.',
      },
    },
    {
      tag: { tr: 'FAZ 1 // DESTEK & MAHALLE MÜTTEFİKİ', en: 'PHASE 1 // STREET ALLIES' },
      title: { tr: 'MİRA, TARIK & KEMAL AMCA', en: 'MIRA, TARIK & OLD MAN KEMAL' },
      body: {
        tr: 'Kardeşi Mira\'nın umudu, benzinlik görevlisi Tarık\'ın istihbaratı ve duraktaki Kemal Amca\'nın eski şehir efsaneleri Baelon\'un hayatta kalmasını sağlar.',
        en: 'Mira\'s hope, gas attendant Tarik\'s street intel, and Old Man Kemal\'s 1998 legends keep Baelon alive.',
      },
    },
    {
      tag: { tr: 'FAZ 1 // BAŞ DÜŞMAN (SENDİKA)', en: 'PHASE 1 // MAIN ANTAGONIST' },
      title: { tr: 'KEREM BEY & TAKİPÇİ', en: 'MR. KEREM & THE STALKER' },
      body: {
        tr: 'Şehir altındaki termal rezervuarları kontrol eden gizli Sendika\'nın görünen yüzü. Her ay yeni bir işçiyi Sektör-B\'ye kurban verir. Takipçi ise Rüya Alemi ile gerçeklik arasındaki bekçisidir.',
        en: 'The public face of the Syndicate controlling the city\'s sealed thermal reservoirs. He feeds a new worker to Sector-B each month, guarded by the towering Stalker.',
      },
    },
  ],
  paused: { tr: 'DURAKLATILDI', en: 'PAUSED' },
  resume: { tr: 'DEVAM ET', en: 'RESUME' },
  switchLang: { tr: 'DİL: TÜRKÇE -> ENGLISH', en: 'LANGUAGE: ENGLISH -> TÜRKÇE' },
  quitMenu: { tr: 'ANA MENÜ', en: 'MAIN MENU' },
  ok: { tr: 'TAMAM', en: 'OK' },
  closeNote: { tr: 'KAPAT [ESC / E]', en: 'CLOSE [ESC / E]' },
  objectiveLabel: { tr: 'GÖREV', en: 'OBJECTIVE' },
  stamina: { tr: 'DAYANIKLILIK', en: 'STAMINA' },
  sanity: { tr: 'AKIL SAĞLIĞI', en: 'SANITY' },
  flash: { tr: 'FLAŞ [F / SAĞ TIK]', en: 'FLASH [F / RMB]' },
  slotHand: { tr: 'El / Boş', en: 'Empty Hand' },
  slotFlashlight: { tr: 'El Feneri', en: 'Flashlight' },
  slotCamera: { tr: 'Kamera', en: 'Camera' },
  slotSolaris: { tr: 'SOLARIS', en: 'SOLARIS' },
  interactDefault: { tr: 'Etkileşime Geç', en: 'Interact' },
  cineSkip: { tr: 'ATLA [SPACE]', en: 'SKIP [SPACE]' },
  introShots: [
    {
      title: { tr: 'GECE 23:55 — AQUARIUS BULVARI', en: '11:55 PM — AQUARIUS BOULEVARD' },
      text: {
        tr: 'Kardeşinin ameliyat ve ilaç masrafları birikirken başka çaren kalmamıştı. Eski komşun Kerem Bey, şehrin en sessiz sokağındaki 24 saat açık lokantada gece vardiyası teklif etti.',
        en: 'With your sister\'s medical bills piling up, you had no other choice. Your old neighbor Mr. Kerem offered you the night shift at his 24-hour diner on the quietest street in town.',
      },
    },
    {
      title: { tr: 'ESKİ TERMAL TESİSİN ÜZERİNDE', en: 'BUILT OVER THE OLD THERMAL BATHS' },
      text: {
        tr: 'Burası sıradan bir lokanta değil. Alt katta 1998\'de mühürlenen belediye termal havuzları var. Kerem Bey tek bir şart koştu: "Sektör-B kapısını asla açma ve saat 02:00\'den sonra cama bakanlara aldırma."',
        en: 'This is no ordinary diner. Beneath it lie the city thermal pools sealed off in 1998. Mr. Kerem gave one strict rule: "Never open the Sector-B door, and ignore anyone staring through the glass after 2 AM."',
      },
    },
    {
      title: { tr: 'VARDİYA BAŞLIYOR...', en: 'THE SHIFT BEGINS...' },
      text: {
        tr: 'Sokaktaki neonlar hala yanıyor ama gölgeler çoktan seni izlemeye başladı. Sabah 06:00\'ya kadar hayatta kal ve gerçeği ortaya çıkar.',
        en: 'The street neon still glows, yet the shadows are already watching you. Survive until 6:00 AM and uncover what lies beneath.',
      },
    },
  ],
  endingShots: {
    true: [
      {
        title: { tr: 'SABAH 06:00 — TAHLİYE KAPILARI AÇILDI', en: '06:00 AM — FLOODGATES OPENED' },
        text: {
          tr: 'Acil tahliye vanası açılırken Sektör-B\'nin karanlık suları çekildi. Topladığın VHS kasetler tüm şehri sarsacak gerçeği gün ışığına çıkardı.',
          en: 'As the emergency floodgates opened, the dark waters of Sector-B drained away. The VHS tapes you recovered brought the truth into the light of dawn.',
        },
      },
      {
        title: { tr: 'GÜN DOĞUMU — EKİP KURULUYOR (EK SAHNE)', en: 'DAWN — POST-CREDITS: THE TASKFORCE' },
        text: {
          tr: 'Sabah sisine adım attığında siyah bir araç durur. İçinden Dedektif Arya iner: "Daireni patlatanları ve 1998 dosyasını biliyorum Baelon. Rüya Alemi\'nden sağ çıktın... Şimdi benimle bir ekip kurma zamanı."',
          en: 'As you step into the dawn fog, a black sedan pulls up. Detective Arya steps out: "I know who bombed your apartment and what happened in 1998, Baelon. You survived the Dream Realm... Now it\'s time to build a team."',
        },
      },
    ],
    survival: [
      {
        title: { tr: 'SABAH 05:45 — SİSİN İÇİNE KAÇIŞ', en: '05:45 AM — INTO THE MORNING FOG' },
        text: {
          tr: 'Lokantanın kapısını itip sabah sisine doğru koştun. Hayattasın... ama arkanda bıraktığın sırlar hala suyun altında nefes alıyor.',
          en: 'You pushed past the diner door into the dawn fog. You survived... yet the secrets behind you are still breathing beneath the water.',
        },
      },
    ],
    dark: [
      {
        title: { tr: 'SAAT 06:00 — VARDİYA HİÇ BİTMEDİ', en: '06:00 AM — THE SHIFT NEVER ENDED' },
        text: {
          tr: 'Karanlık sular seni geri çekti. Artık Aquarius Lokantası\'nın camından dışarı bakan yeni gölge sensin, Baelon...',
          en: 'The dark waters pulled you back under. Now you are the shadow watching from behind the glass of Aquarius Diner, Baelon...',
        },
      },
    ],
  },
  chapters: {
    1: { tr: 'BÖLÜM 1: GECE VARDİYASI', en: 'CHAPTER 1: THE NIGHT SHIFT' },
    2: { tr: 'BÖLÜM 2: KESİNTİ VE İZLER', en: 'CHAPTER 2: BLACKOUT & INTRUSION' },
    3: { tr: 'BÖLÜM 3: LİMİNAL HAVUZLAR', en: 'CHAPTER 3: THE POOLROOMS' },
    4: { tr: 'BÖLÜM 4: ARŞİV KORİDORLARI', en: 'CHAPTER 4: THE ARCHIVE CORRIDORS' },
    5: { tr: 'BÖLÜM 5: DEĞİŞEN LABİRENT', en: 'CHAPTER 5: THE SHIFTING MAZE' },
    6: { tr: 'BÖLÜM 6: YÜZEY VE KARAR', en: 'CHAPTER 6: THE SURFACE' },
  },
  objectives: {
    c1_read_note: {
      tr: 'Tezgahtaki vardiya notunu oku.',
      en: 'Read the shift checklist on the counter.',
    },
    c1_prep: {
      tr: 'Mutfak ızgarasını aç, kahve makinesini çalıştır ve 3 kirli masayı temizle.',
      en: 'Turn on the grill, start the coffee machine, and clean 3 dirty tables.',
    },
    c1_serve: {
      tr: 'Gece müşterilerine servis yap ve siparişlerini teslim et.',
      en: 'Serve the late-night customers at the counter.',
    },
    c1_go_home: {
      tr: 'Vardiya bitti! Sokaktan sağdaki evine (Baelon\'un Dairesi) git ve yatağında uyu.',
      en: 'Shift over! Go to your apartment on the right side of the street and sleep in your bed.',
    },
    c1_dream: {
      tr: 'RÜYA BOYUTU: Koridorun sonundaki uyanış kapısına ulaş! (Kabus yaklaşıyor!)',
      en: 'DREAM DIMENSION: Reach the awakening door at the end of the corridor! (The Nightmare approaches!)',
    },
    c2_escape_car: {
      tr: 'EVİN PATLADI! Dışarıdaki arabana koş ve [E] ile binip kaç!',
      en: 'YOUR APARTMENT EXPLODED! Run to your car outside and press [E] to escape!',
    },
    c2_power: {
      tr: 'Elektrik kesildi! Kayıp eşya kutusundan feneri ve kamerayı al.',
      en: 'Power is out! Grab the flashlight and camera from the lost & found box.',
    },
    c2_breakers: {
      tr: 'Arka sokağa çık ve 3 sigorta kutusunu aç (Takipçiye dikkat et!).',
      en: 'Go to the back alley and flip 3 circuit breakers (Watch out for the Stalker!).',
    },
    c2_phone: {
      tr: 'Lokantaya dön ve çalan telefonu yanıtla.',
      en: 'Return inside the diner and answer the ringing phone.',
    },
    c2_enter_b: {
      tr: 'Kazan Dairesi / Sektör-B kapısından aşağı in.',
      en: 'Descend through the Boiler Room / Sector-B door.',
    },
    c3_valves: {
      tr: 'Havuzlardaki 4 su vanasını bul ve çevir. (Karanlıkta Flaş [F] kullan!)',
      en: 'Find and turn 4 water valves in the Poolrooms. (Use Camera Flash [F] in the dark!)',
    },
    c3_gate: {
      tr: 'Tahliye edilen ana havuz kapısından Labirente geç.',
      en: 'Enter the Maze through the drained main pool gate.',
    },
    c4_relays: {
      tr: 'Labirentte 5 güç rölesini aktif et (iki Avcı seni arayacak!) ve asansörün kilidini aç.',
      en: 'Activate 5 power relays in the Maze (two Hunters are searching!) and unlock the service elevator.',
    },
    c4_clues: {
      tr: 'Arşiv odalarından 4 rakam ipucunu bul, koridor sonundaki kod kilidine gir.',
      en: 'Find 4 digit clues in the archive rooms and enter them at the corridor keypad.',
    },
    c4_keypad: {
      tr: 'Tüm rakamlar bulundu! Kuzey kapısındaki kod kilidine 4 haneli kodu gir.',
      en: 'All digits found! Enter the 4-digit code on the north door keypad.',
    },
    c4_elevator: {
      tr: 'Kuzey koridorundaki servis asansörüne bin.',
      en: 'Board the service elevator in the north corridor.',
    },
    c5_confront: {
      tr: 'Çıkışa ulaş ve Kerem / Takipçi ile yüzleş.',
      en: 'Reach the exit and confront Kerem / The Stalker.',
    },
  },
  notes: {
    newspaper_1998: {
      title: { tr: 'GAZETE KÜPÜRÜ (14 KASIM 1998)', en: 'NEWSPAPER CLIPPING (NOV 14, 1998)' },
      body: {
        tr: '"AQUARIUS TERMAL HAVUZLARI MÜHÜRLENDİ"\nYeraltı rezervuarından sızan siyah su ve kaybolan 2 bakım görevlisinin ardından belediye Sektör-B\'yi betonla kapattı. Tesisin üst katı 2004 yılında gece lokantasına dönüştürüldü.',
        en: '"AQUARIUS THERMAL BATHS SEALED OFF"\nFollowing black water leaks from the underground reservoir and the disappearance of 2 maintenance workers, the city sealed Sector-B. The upper floor was converted into a night diner in 2004.',
      },
    },
    shift_checklist: {
      title: { tr: 'VARDİYA NOTU — KEREM BEY', en: 'SHIFT CHECKLIST — MR. KEREM' },
      body: {
        tr: `Baelon, gece vardiyasına hoş geldin. Kardeşinin ilaç parası için bu işe ihtiyacın olduğunu biliyorum.\n\nKurallar basit:\n1. Mutfak ızgarasını ve kahve makinesini aç.\n2. Masalardaki kirli tabakları topla.\n3. Gelen müşterilere servis yap.\n4. SAAT 02:00'DEN SONRA CAMA VURAN OLURSA BAKMA.\n5. Kazan Dairesi (Sektör-B) kapısını ASLA açma. Eski termal havuzlar su sızdırıyor.`,
        en: `Baelon, welcome to the night shift. I know you need this pay for your sister's medicine.\n\nRules are simple:\n1. Turn on the kitchen grill and coffee machine.\n2. Clear the dirty dishes from the tables.\n3. Serve the night customers.\n4. DO NOT LOOK IF SOMEONE TAPS ON THE GLASS AFTER 02:00 AM.\n5. NEVER open the Boiler Door (Sector-B). The old thermal pools are leaking.`,
      },
    },
    polaroid_1: {
      title: { tr: 'POLAROİD #1 — ARKA SOKAK', en: 'POLAROID #1 — BACK ALLEY' },
      body: {
        tr: 'Fotoğrafta dün gece kendi yatak odanda uyurken görülüyorsun. Arkadaki camda uzun boylu bir siluet var. Arkasında el yazısıyla yazılmış: "Vardiyan hiç bitmeyecek."',
        en: 'The photo shows you sleeping in your own bedroom last night. A tall silhouette stands outside your window. Handwritten on the back: "Your shift never ends."',
      },
    },
    polaroid_2: {
      title: { tr: 'POLAROİD #2 — UNUTULMUŞ HAVUZ', en: 'POLAROID #2 — FORGOTTEN POOL' },
      body: {
        tr: 'Turkuaz fayanslı, sonsuz gibi görünen su dolu bir salon. Suyun altında kameraya bakan solgun bir yüz var. Not: "Flaş ışığı onu sadece birkaç saniye durdurur."',
        en: 'An endless hall of turquoise tiles filled with shallow water. Beneath the surface, a pale face stares into the lens. Note: "The camera flash only stuns it for a few seconds."',
      },
    },
    polaroid_3: {
      title: { tr: 'POLAROİD #3 — KAYIP İŞÇİ', en: 'POLAROID #3 — MISSING WORKER' },
      body: {
        tr: 'Senden önceki gece bekçisi Elif\'in kimlik kartı ve fotoğrafı. Tarih: 14 gün önce. Fotoğrafın köşesinde siyah su lekeleri var.',
        en: 'The ID badge and photo of Elif, the night worker before you. Date: 14 days ago. Black water stains cover the corner of the print.',
      },
    },
    vhs_1: {
      title: { tr: 'VHS KASET #1 — KAMERA KAYDI 04', en: 'VHS TAPE #1 — CAM 04 LOG' },
      body: {
        tr: '[KAYIT OYNATILIYOR]\nKerem Bey: "Sektör-B\'deki su seviyesi yine yükseliyor. Rezervuardaki şey aç. Lokantaya yeni bir gece işçisi aldım. Kapıyı 02:30\'da kilitleyin."\n[STATİK PARAZİT]',
        en: '[PLAYING TAPE]\nMr. Kerem: "Water levels in Sector-B are rising again. The thing in the reservoir is hungry. I hired a new night worker for the diner. Lock the front door at 02:30."\n[STATIC]',
      },
    },
    vhs_2: {
      title: { tr: 'VHS KASET #2 — HAVUZ DENEYİ', en: 'VHS TAPE #2 — POOL EXPERIMENT' },
      body: {
        tr: '[KAYIT OYNATILIYOR]\n"1998\'de belediye bu termal tesisi neden kapattı sanıyorsun? Suyun altındaki koridorlar binanın planında yoktu. Oraya girenler sadece flaş ışığında görünüyor."\n[BOĞUK ÇIĞLIK]',
        en: '[PLAYING TAPE]\n"Why do you think the city shut down this thermal bath in 1998? The corridors beneath the water weren\'t on any blueprint. Those who enter only appear in camera flashes."\n[MUFFLED SCREAM]',
      },
    },
    vhs_3: {
      title: { tr: 'VHS KASET #3 — İTİRAF', en: 'VHS TAPE #3 — CONFESSION' },
      body: {
        tr: '[KAYIT OYNATILIYOR]\nElif\'in sesi: "Eğer bunu izliyorsan Kerem seni de tuzağa düşürdü. Vana odasının yanındaki acil tahliye şalterini bul. Suyu boşaltırsan onu yüzeye çıkarırsın ama polisler gelene kadar hayatta kal!"',
        en: '[PLAYING TAPE]\nElif\'s voice: "If you\'re watching this, Kerem trapped you too. Find the emergency floodgate switch near the exit. If you drain the reservoir, you expose everything—just survive!"',
      },
    },
  },
  endings: {
    true: {
      tag: { tr: 'GERÇEK SON (A)', en: 'TRUE ENDING (A)' },
      title: { tr: 'GÜN YÜZÜ / EXPOSED', en: 'EXPOSED AT DAWN' },
      desc: {
        tr: 'Topladığın 3 VHS kaseti ve Polaroid kanıtlarıyla acil tahliye vanasını açtın. Sular çekilirken Sektör-B\'deki korkunç gerçek gün ışığına çıktı. Kerem tutuklandı, kardeşin güvende ve sen kabustan sağ çıktın.',
        en: 'With all 3 VHS tapes and Polaroid evidence, you triggered the emergency floodgate. As the water drained, the horror beneath Sector-B was exposed. Kerem was arrested, your sister is safe, and you survived the night.',
      },
    },
    survival: {
      tag: { tr: 'HAYATTA KALMA SONU (B)', en: 'SURVIVAL ENDING (B)' },
      title: { tr: 'VARDİYA BİTTİ', en: 'THE SHIFT ENDS' },
      desc: {
        tr: 'Ön kapıdan sabah sisine doğru koşarak kaçmayı başardın. Hayattasın, ancak kanıtların eksik olduğu için lokanta ertesi gece yeni bir işçi aramaya devam edecek...',
        en: 'You sprinted out the front door into the dawn fog. You survived, but without enough evidence, the diner will simply post another night-shift ad tomorrow...',
      },
    },
    dark: {
      tag: { tr: 'KARANLIK SON (C)', en: 'DARK ENDING (C)' },
      title: { tr: 'BATIK', en: 'SUBMERGED' },
      desc: {
        tr: 'Karanlık sular seni geri çekti. Saat 06:00 oldu ama senin vardiyan hiç bitmedi. Artık camın arkasından yeni işçileri izleyen siluet sensin.',
        en: 'The dark waters pulled you back under. 06:00 AM arrived, yet your shift never ended. Now you are the silhouette watching the next worker through the glass.',
      },
    },
  },
};

export function txt(loc: LocalizedText, lang: Lang): string {
  return loc[lang];
}
