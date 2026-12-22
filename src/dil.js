// Türkçe ve İngilizce metinler. Yeni bir metin eklerken iki dile de ekle.
const metinler = {
  tr: {
    slogan: 'Uzakta olsanız da birlikte oynayın',
    eposta: 'E-posta',
    sifre: 'Şifre',
    girisYap: 'Giriş yap',
    kayitOl: 'Kayıt ol',
    cikis: 'Çıkış',
    bekleyin: 'Bekleyin...',
    epostaOnay: 'Kayıt tamam. E-postana gelen bağlantıya tıkla, sonra giriş yap.',
    adin: 'İsim',
    hesapYok: 'Hesabın yok mu? Kayıt ol',
    hesapVar: 'Zaten hesabın var mı? Giriş yap',
    adBaslik: 'Sana ne diyelim?',
    adAciklama: 'Partnerin ve sıralama tablosu bu ismi görecek.',
    kaydet: 'Kaydet',
    siralama: '🏆 Sıralama',
    siralamaBaslik: 'Sıralama',
    haftalik: 'Bu hafta',
    tumZamanlar: 'Tüm zamanlar',
    siralamaBos: 'Henüz kimse yıldız toplamadı. İlk siz olun!',
    biziYok: 'Bu dönemde henüz yıldızınız yok. Bir oyun oynayın!',
    yildizKisa: '{n} ✦',
    geri: '← Geri',
    haftaSifirlanir: 'Haftalık sıralama her pazartesi sıfırlanır.',
    album: '📷 Albümümüz',
    albumKilitli: '📷 Albüm ✦',
    albumBaslik: 'Albümümüz',
    albumAciklama: 'Fotoğraflar sadece ikinizin arasında kalır. Puzzle davetinde buradan seçebilirsiniz.',
    albumSayi: '{n} / {max} fotoğraf',
    fotoEkle: '+ Fotoğraf ekle',
    albumBos: 'Henüz fotoğraf yok. İlk anınızı ekleyin!',
    albumDolu: 'Albüm dolu. Yeni fotoğraf için birini silin.',
    fotoSil: 'Fotoğrafı sil',
    silEmin: 'Sil?',
    yukleniyorSayi: 'Yükleniyor {i}/{n}…',
    premiumBaslik: 'Kendi fotoğraflarınızla oynayın',
    premiumAciklama: 'Premium ile ortak albümünüze fotoğraf yükleyin, puzzle\'ı kendi anılarınızla çözün. Biriniz alınca ikinize de açılır.',
    premiumYakinda: 'Premium çok yakında ✦',
    resimSec: 'Hangi resimle oynayalım?',
    rastgele: '🎲 Rastgele',
    buFotograf: 'Bu fotoğrafla oyna',
    vazgec: 'Vazgeç',
    hataYukleme: 'Fotoğraf yüklenemedi. Tekrar dene.',
    hataResimDosya: 'Bu dosya bir resim değil.',

    eslesmeBaslik: 'Partnerinle eşleş',
    eslesmeAciklama: 'Biriniz kod oluştursun, diğeriniz o kodu girsin.',
    kodOlustur: 'Kod oluştur',
    kodunuz: 'Kodun',
    koduPaylas: 'Bu kodu partnerine gönder. O kodu girince otomatik eşleşeceksiniz.',
    partnerBekleniyor: 'Partnerin bekleniyor...',
    veya: 'veya',
    kodGir: 'Partnerinin kodu',
    eslesBtn: 'Eşleş',

    bagli: '{ad} ile bağlısın',
    cevrimici: '{ad} çevrimiçi',
    cevrimdisi: '{ad} şu an çevrimdışı',
    oyunTest: 'Bağlantı testi',
    oyunPuzzle: 'Ortak Puzzle',
    oyunCizim: 'Çiz-Tahmin Et',
    yakinda: 'yakında',
    davetGonderildi: 'Davet gönderildi, {ad} bekleniyor...',
    davetGeldi: '{ad} seni "{oyun}" oyununa davet ediyor',
    katil: 'Katıl',
    simdiDegil: 'Şimdi değil',
    reddedildi: '{ad} şu an oynayamıyor.',
    odadanCik: '← Odadan çık',
    partnerCikti: '{ad} odadan çıktı.',
    testBaslik: 'Yıldızı birlikte sürükleyin',
    puzzleBaslik: 'Resmi birlikte tamamlayın',
    resimHazirlaniyor: 'Resim hazırlanıyor…',
    tamamlandi: 'Tamamladınız!',
    sure: 'Süre: {sure}',
    anaEkranaDon: 'Ana ekrana dön',
    tekrarOyna: 'Tekrar oyna',
    tekrarBekleniyor: '{ad} bekleniyor…',
    tekrarIstiyor: '{ad} tekrar oynamak istiyor!',
    partnerDondu: '{ad} ana ekrana döndü.',
    sohbet: 'Sohbet',
    kapat: 'Kapat',
    mesajYaz: 'Mesaj yaz...',
    gonder: 'Gönder',
    cizTur: 'Tur {n}/{toplam}',
    senCiz: 'Sen çiziyorsun',
    oCiziyor: '{ad} çiziyor',
    kelimeSec: 'Çizeceğin kelimeyi seç',
    kelimeSeciyor: '{ad} kelime seçiyor...',
    tahminYaz: 'Tahminini yaz...',
    tahminEt: 'Tahmin et',
    sen: 'Sen',
    sinSaniye: '{sn} saniyede bildin!',
    bildiSaniye: '{ad} {sn} saniyede bildi!',
    simsek: '⚡ Şimşek tahmin',
    ustaCizer: '🎨 Usta çizer',
    kazandin: 'Kazandın! 🏆',
    kazanan: 'Kazanan: {ad} 🏆',
    berabere: 'Berabere!',
    sureDoldu: 'Süre doldu! Kelime: {kelime}',
    temizle: 'Temizle',
    yildizSayisi: 'Gökyüzünüzde {n} yıldız var',
    ilkYildiz: 'Birlikte bir oyun bitirin, gökyüzünüze ilk yıldız gelsin.',
    yildizEklendi: 'Gökyüzünüze yeni bir yıldız eklendi ✦',

    hataGiris: 'E-posta veya şifre hatalı.',
    hataKayitli: 'Bu e-posta zaten kayıtlı. Giriş yapmayı dene.',
    hataSifre: 'Şifre en az 6 karakter olmalı.',
    hataZaten: 'Zaten bir partnerle eşleşmişsin.',
    hataKod: 'Bu kod bulunamadı. Harfleri kontrol et.',
    hataKendi: 'Kendi kodunu giremezsin.',
    hataBos: 'Lütfen tüm alanları doldur.',
    hataAd: 'İsim 2-20 karakter olmalı.',
  },
  en: {
    slogan: 'Play together, even when you are apart',
    eposta: 'Email',
    sifre: 'Password',
    girisYap: 'Log in',
    kayitOl: 'Sign up',
    cikis: 'Log out',
    bekleyin: 'Please wait...',
    epostaOnay: 'Signed up. Click the link in your email, then log in.',
    adin: 'Name',
    hesapYok: "Don't have an account? Sign up",
    hesapVar: 'Already have an account? Log in',
    adBaslik: 'What should we call you?',
    adAciklama: 'Your partner and the leaderboard will see this name.',
    kaydet: 'Save',
    siralama: '🏆 Leaderboard',
    siralamaBaslik: 'Leaderboard',
    haftalik: 'This week',
    tumZamanlar: 'All time',
    siralamaBos: 'No one has collected stars yet. Be the first!',
    biziYok: "You don't have any stars in this period yet. Play a game!",
    yildizKisa: '{n} ✦',
    geri: '← Back',
    haftaSifirlanir: 'The weekly leaderboard resets every Monday.',
    album: '📷 Our album',
    albumKilitli: '📷 Album ✦',
    albumBaslik: 'Our album',
    albumAciklama: 'Photos stay just between the two of you. Pick one from here when you invite to a puzzle.',
    albumSayi: '{n} / {max} photos',
    fotoEkle: '+ Add photos',
    albumBos: 'No photos yet. Add your first memory!',
    albumDolu: 'The album is full. Delete one to add a new photo.',
    fotoSil: 'Delete photo',
    silEmin: 'Delete?',
    yukleniyorSayi: 'Uploading {i}/{n}…',
    premiumBaslik: 'Play with your own photos',
    premiumAciklama: 'With Premium, upload photos to your shared album and solve puzzles made of your own memories. One of you buys, both get it.',
    premiumYakinda: 'Premium coming soon ✦',
    resimSec: 'Which picture should we play?',
    rastgele: '🎲 Random',
    buFotograf: 'Play with this photo',
    vazgec: 'Cancel',
    hataYukleme: 'Could not upload the photo. Try again.',
    hataResimDosya: 'This file is not an image.',

    eslesmeBaslik: 'Pair with your partner',
    eslesmeAciklama: 'One of you creates a code, the other enters it.',
    kodOlustur: 'Create code',
    kodunuz: 'Your code',
    koduPaylas: 'Send this code to your partner. You will be paired as soon as they enter it.',
    partnerBekleniyor: 'Waiting for your partner...',
    veya: 'or',
    kodGir: "Your partner's code",
    eslesBtn: 'Pair',

    bagli: 'You are connected with {ad}',
    cevrimici: '{ad} is online',
    cevrimdisi: '{ad} is offline right now',
    oyunTest: 'Connection test',
    oyunPuzzle: 'Co-op Puzzle',
    oyunCizim: 'Draw & Guess',
    yakinda: 'soon',
    davetGonderildi: 'Invite sent, waiting for {ad}...',
    davetGeldi: '{ad} invites you to "{oyun}"',
    katil: 'Join',
    simdiDegil: 'Not now',
    reddedildi: '{ad} cannot play right now.',
    odadanCik: '← Leave room',
    partnerCikti: '{ad} left the room.',
    testBaslik: 'Drag the star together',
    puzzleBaslik: 'Complete the picture together',
    resimHazirlaniyor: 'Preparing the picture…',
    tamamlandi: 'You did it!',
    sure: 'Time: {sure}',
    anaEkranaDon: 'Back to home',
    tekrarOyna: 'Play again',
    tekrarBekleniyor: 'Waiting for {ad}…',
    tekrarIstiyor: '{ad} wants to play again!',
    partnerDondu: '{ad} went back to home.',
    sohbet: 'Chat',
    kapat: 'Close',
    mesajYaz: 'Type a message...',
    gonder: 'Send',
    cizTur: 'Round {n}/{toplam}',
    senCiz: 'You are drawing',
    oCiziyor: '{ad} is drawing',
    kelimeSec: 'Pick a word to draw',
    kelimeSeciyor: '{ad} is picking a word...',
    tahminYaz: 'Type your guess...',
    tahminEt: 'Guess',
    sen: 'You',
    sinSaniye: 'You got it in {sn}s!',
    bildiSaniye: '{ad} got it in {sn}s!',
    simsek: '⚡ Lightning guess',
    ustaCizer: '🎨 Master artist',
    kazandin: 'You won! 🏆',
    kazanan: 'Winner: {ad} 🏆',
    berabere: "It's a tie!",
    sureDoldu: "Time's up! The word was: {kelime}",
    temizle: 'Clear',
    yildizSayisi: 'Your sky has {n} stars',
    ilkYildiz: 'Finish a game together to get your first star.',
    yildizEklendi: 'A new star was added to your sky ✦',

    hataGiris: 'Wrong email or password.',
    hataKayitli: 'This email is already registered. Try logging in.',
    hataSifre: 'Password must be at least 6 characters.',
    hataZaten: 'You are already paired with a partner.',
    hataKod: 'Code not found. Check the letters.',
    hataKendi: 'You cannot enter your own code.',
    hataBos: 'Please fill in all fields.',
    hataAd: 'Name must be 2-20 characters.',
  },
};

function kayitliDil() {
  try {
    return localStorage.getItem('dil');
  } catch {
    return null;
  }
}

let aktifDil = kayitliDil() || (navigator.language.startsWith('tr') ? 'tr' : 'en');
document.documentElement.lang = aktifDil;

// t('bagli', { ad: 'Ayşe' }) gibi değişkenli de kullanılabilir
export function t(anahtar, degerler = {}) {
  let metin = metinler[aktifDil][anahtar] ?? anahtar;
  for (const [k, v] of Object.entries(degerler)) metin = metin.replaceAll(`{${k}}`, v);
  return metin;
}

export function dil() {
  return aktifDil;
}

export function dilDegistir() {
  aktifDil = aktifDil === 'tr' ? 'en' : 'tr';
  document.documentElement.lang = aktifDil;
  try {
    localStorage.setItem('dil', aktifDil);
  } catch {
    /* tarayıcı izin vermezse sorun değil */
  }
}

// Supabase'den gelen hata mesajlarını kullanıcının diline çevirir
export function hataMetni(hata) {
  const m = hata?.message || String(hata);
  if (m.includes('Invalid login credentials')) return t('hataGiris');
  if (m.includes('already registered')) return t('hataKayitli');
  if (m.includes('at least 6')) return t('hataSifre');
  if (m.includes('Zaten bir partnerle')) return t('hataZaten');
  if (m.includes('Kod bulunamadı')) return t('hataKod');
  if (m.includes('Kendi kodunu')) return t('hataKendi');
  if (m.includes('2-20 karakter')) return t('hataAd');
  return m;
}
