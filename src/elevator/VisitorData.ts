import { VisitorProfile } from './types';

export const VISITOR_PROFILES: VisitorProfile[] = [
  {
    name: 'Dr. Selin Kaya',
    badgeId: '#402',
    isHuman: true,
    openingLine: 'Aç kapıyı! Yaka kartım #402, Biyo-Lab patlamasından son anda çıktım!',
    inspectClue: 'Yaka kartı #402 gerçek, elleri titriyor ve nefes nefese kalmış.',
    questions: [
      {
        prompt: 'Patlama nerede oldu?',
        answer: '3. Sektör Biyo-Reaktörde! Denek-14 kafesinden fırladı, acele et!',
      },
      {
        prompt: 'Güvenlik şifren ne?',
        answer: 'Telsizdeki Şef Kemal beni onayladı — Kart #402, Dr. Selin Kaya!',
      },
    ],
  },
  {
    name: 'Teknisyen Bora (?)',
    badgeId: '#999',
    isHuman: false,
    openingLine: 'Selam... Ben Teknisyen Bora. Kartım #999. Beni de yukarı/aşağı al.',
    inspectClue: 'Yaka kartı #999 sahte (telsiz listesinde yok!), gözlerini hiç kırpmıyor.',
    questions: [
      {
        prompt: 'Hangi laboratuvarda çalışıyorsun?',
        answer: 'Sektör... 99. Hayır 12. Numaralar önemli değil, kapıyı aç.',
      },
      {
        prompt: 'Neden nefes almıyorsun?',
        answer: 'Havaya ihtiyacım kalmadı. Sadece içeri girmek istiyorum.',
      },
    ],
  },
  {
    name: 'Güvenlik Emre',
    badgeId: '#118',
    isHuman: true,
    openingLine: 'Dur! Ben Güvenlik #118 Emre! Tahliye asansörüne yetişmem lazım!',
    inspectClue: 'Üzerinde Tesis-09 güvenlik kartı #118 var, alnında ter damlaları görünüyor.',
    questions: [
      {
        prompt: 'Diğer güvenlikler nerede?',
        answer: 'Acil kapıları kilitlediler ama Denek-07 duvarı deldi!',
      },
      {
        prompt: 'Telsizde adın var mı?',
        answer: 'Evet! Şef Kemal beni listeye ekledi, #118 Emre!',
      },
    ],
  },
  {
    name: 'Araştırmacı (?)',
    badgeId: '#000',
    isHuman: false,
    openingLine: 'Dışarısı çok soğuk. Asansörün içi sıcak mı?',
    inspectClue: 'Flaş vurduğunda dişleri keskin ve simsiyah görünüyor. Kart numarası silinmiş (#000).',
    questions: [
      {
        prompt: 'Adın ve kart numaran ne?',
        answer: 'Benim adım... senin adın. Denek odasından yeni çıktım.',
      },
      {
        prompt: 'Neden karanlıkta saklanıyorsun?',
        answer: 'Işıklar gözlerimi yakıyor. Kapat onu ve kapıyı aç.',
      },
    ],
  },
  {
    name: 'Asistan Zeynep',
    badgeId: '#305',
    isHuman: true,
    openingLine: 'Bekle! Ben Asistan Zeynep (#305), karantina kapısı arkamdan kapandı!',
    inspectClue: 'Kart #305 listede kayıtlı, nabzı hızlı ve sesi gerçekten korkmuş.',
    questions: [
      {
        prompt: 'Hangi ekiptensin?',
        answer: 'Dr. Selin ile aynı ekipteyim, Biyo-Lab 2. kat!',
      },
      {
        prompt: 'Arkamda bir şey var mı?',
        answer: 'Koridorun ucunda bir gölge hareket etti, lütfen çabuk ol!',
      },
    ],
  },
  {
    name: 'Denek-14 (Taklitçi)',
    badgeId: '#404',
    isHuman: false,
    openingLine: 'Beni hatırlamadın mı? Az önce laboratuvarda yan yanaydık.',
    inspectClue: 'Tırnakları kapkara ve kolları normalden uzun. Kart #404 listede YOK!',
    questions: [
      {
        prompt: 'Kart numaran kaç?',
        answer: 'Dört... sıfır... dört. Seninle gelmek istiyorum, aç kapıyı.',
      },
      {
        prompt: 'Neden başın yana eğik?',
        answer: 'Boynum biraz ağrıyor. İçeri girince düzelir.',
      },
    ],
  },
];

export function pickRandomVisitor(): VisitorProfile {
  return VISITOR_PROFILES[Math.floor(Math.random() * VISITOR_PROFILES.length)];
}
