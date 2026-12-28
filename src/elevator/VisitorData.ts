import { VisitorProfile } from './types';

export const VISITOR_PROFILES: VisitorProfile[] = [
  {
    name: 'Selim (42. Kat Sakini)',
    isHuman: true,
    openingLine: 'Lütfen... kapıyı kapatma. Dairemdeki radyatör patladı, her yer duman oldu.',
    inspectClue: 'Gözleri normal, elleri hafifçe titriyor ve nefes nefese kalmış.',
    questions: [
      {
        prompt: 'Hangi dairede oturuyorsun?',
        answer: '42 numara, asansörün hemen solundaki kapı. İstersen kapı numaramı kontrol et.',
      },
      {
        prompt: 'Koridorda başka kimseyi gördün mü?',
        answer: 'Hayır, sadece üst kattan gelen garip sürtünme sesleri duydum... acele edelim!',
      },
      {
        prompt: 'Ellerinde neden iz var?',
        answer: 'Karanlıkta kapı kolunu ararken duvara çarptım, acele et lütfen!',
      },
    ],
  },
  {
    name: 'Meral (Komşu?)',
    isHuman: false,
    openingLine: 'İyi akşamlar. Aşağı mı iniyorsunuz? Ben de inecektim.',
    inspectClue: 'Gözlerini hiç kırpmıyor. Boynu hafifçe yana eğik ve cildi soluk.',
    questions: [
      {
        prompt: 'Hangi dairede oturuyorsun?',
        answer: 'Daire... 52. Hayır, 38. Bu binada kapı numaraları pek önemli değil zaten.',
      },
      {
        prompt: 'Neden bu kadar sakinsin?',
        answer: 'Çünkü... artık korkacak bir şey kalmadı. Kapıyı açık tutman yeterli.',
      },
      {
        prompt: 'Işıklar gitti, karanlıkta nasıl geldin?',
        answer: 'Görmek için ışığa ihtiyacım yok. Seni çok net duyuyorum.',
      },
    ],
  },
  {
    name: 'Emre (Gece Vardiyası)',
    isHuman: true,
    openingLine: 'Kardeşim dur! Merdiven boşluğu kilitli, aşağı inmem lazım!',
    inspectClue: 'Alnında ter damlaları var, gözbebekleri ışığa normal tepki veriyor.',
    questions: [
      {
        prompt: 'Merdivenler neden kilitli?',
        answer: '30. katta yangın kapısı sıkışmış ya da birileri içeriden kilitlemiş!',
      },
      {
        prompt: 'Elindeki ne?',
        answer: 'Apartman görevlisinin yedek anahtarı, ama hiçbir kapıyı açmadı.',
      },
    ],
  },
  {
    name: 'Yabancı (Paltolu Adam)',
    isHuman: false,
    openingLine: 'İçeride kaç kişi var? Sıcak mı orası?',
    inspectClue: 'Flaş vurduğunda dişleri normalden fazla ve keskin görünüyor. Nefes almıyor.',
    questions: [
      {
        prompt: 'Bu binada mı oturuyorsun?',
        answer: 'Evet. Uzun zamandır... duvarların içindeydim. Artık dışarı çıkmak istiyorum.',
      },
      {
        prompt: 'Yüzün neden gölgede?',
        answer: 'Işığın gözlerimi yakıyor. Kapat onu ve beni içeri al.',
      },
    ],
  },
  {
    name: 'Zeynep (Öğrenci)',
    isHuman: true,
    openingLine: 'Bekle! Telefonumun şarjı bitti, karanlıkta tek başıma kaldım!',
    inspectClue: 'Kalp atışı hızlı görünüyor, sesi titrek ama mantıklı konuşuyor.',
    questions: [
      {
        prompt: 'Nereden geliyorsun?',
        answer: '24. kattaki ablamın evinden. Aşağıda sesler duyunca hemen asansöre koştum.',
      },
      {
        prompt: 'Arkamda bir şey var mı?',
        answer: 'Bilmiyorum, koridorun sonundaki kapı az önce kendiliğinden açıldı!',
      },
    ],
  },
  {
    name: 'Tanıdık Ses (?)',
    isHuman: false,
    openingLine: 'Beni hatırlamadın mı? Dün asansörde konuşmuştuk.',
    inspectClue: 'Gülümsemesi yüzüne yapışmış gibi, omuzları ise normalden biraz daha geniş.',
    questions: [
      {
        prompt: 'Adın neydi?',
        answer: 'Adım... senin adınla aynı. Biz zaten komşuyuz, aç kapıyı.',
      },
      {
        prompt: 'Neden kıpırdamıyorsun?',
        answer: 'İçeri girmek için davet bekliyorum. Sadece evet de.',
      },
    ],
  },
  {
    name: 'Hakan Bey (Emekli Öğretmen)',
    isHuman: true,
    openingLine: 'Evladım lütfen! Astım ilacım aşağıda arabada kaldı, nefesim daralıyor!',
    inspectClue: 'Elinde gerçekten bir anahtarlık var, elleri yaşlılıktan ve korkudan titriyor.',
    questions: [
      {
        prompt: 'Kaçıncı katta oturuyordun?',
        answer: '19. kat, daire 4. Yıllardır buradayım, beni tanırsın!',
      },
      {
        prompt: 'Koridorda ne duydun?',
        answer: 'Üst kattaki kapıların teker teker vurulduğunu duydum, çok korkunçtu!',
      },
    ],
  },
  {
    name: 'Elif (?)',
    isHuman: false,
    openingLine: 'Merhaba. Yukarı mı çıkıyorsun? Benim katım hep aynı.',
    inspectClue: 'Tırnakları kapkara ve parmakları normalden bir boğum daha uzun.',
    questions: [
      {
        prompt: 'Asansör aşağı iniyor, farkında değil misin?',
        answer: 'Yukarı... aşağı... fark etmez. Sen de benimle kalacaksın.',
      },
      {
        prompt: 'Neden karanlıkta bekliyordun?',
        answer: 'Işıklar yanarken yaklaşamıyorum. Şimdi binmek istiyorum.',
      },
    ],
  },
  {
    name: 'Kurye (Can)',
    isHuman: true,
    openingLine: 'Abi Allah aşkına tut kapıyı! Sipariş bırakmaya geldim, bina kilitlendi!',
    inspectClue: 'Üzerinde ıslak yağmurluk var, terlemiş ve gerçekten panik halinde.',
    questions: [
      {
        prompt: 'Kime sipariş getirdin?',
        answer: '32. katta Daire 7! Kimse kapıyı açmadı, sonra elektrikler kesildi!',
      },
      {
        prompt: 'Yanında başka biri var mı?',
        answer: 'Merdivenlerin orada uzun bir gölge gördüm, koşarak buraya geldim!',
      },
    ],
  },
];

export function pickRandomVisitor(): VisitorProfile {
  return VISITOR_PROFILES[Math.floor(Math.random() * VISITOR_PROFILES.length)];
}
