import './style.css';
import './yon.js';
import { baslatGokyuzu, gokyuzuHazir } from './gokyuzu.js';
import { supabase } from './supabase.js';
import { t, dil, dilDegistir, hataMetni } from './dil.js';
import { ciftKanali } from './baglanti.js';
import { sohbetiBaslat, sohbetiKapat, sohbetGorunur, sohbetOdada } from './sohbet.js';
import {
  ALBUM_SINIRI,
  albumListele,
  albumOnbellegi,
  fotografBaglantisi,
  fotografEkle,
  fotografSil,
} from './album.js';
import { avatar, profilKaldir, profilSikayet, profilYukle } from './profil.js';
import { efektAcKapa, muzikAcKapa, muzikKis, sesAyarlari, sesCal } from './ses.js';
import { gunlukBaglam, gunlukAnaEkran, gunlukMesaj, bildirimPaneli } from './gunluk.js';
import { tanitimGoster } from './tanitim.js';
import { magazaBaglam, magazaEkrani, magazaMesaj, secimleriUygula } from './magaza.js';
import { OZEL_SORU_SINIRI, SIK_UZUNLUK, SORU_UZUNLUK, ozelSoruEkle, ozelSoruSil, ozelSorulariListele } from './ozelSorular.js';

// Günlük özellikler (bahçe, günün sorusu, kapsül) ekran yardımcılarını buradan alır
gunlukBaglam({
  ciz: (html, f) => ciz(html, f),
  ana: () => anaEkran(aktifCiftId),
  kanal: () => kanal,
  partnerAdi: () => partnerAdi,
  ekranAdi: () => ekranAdi,
  ekranAdiAyarla: (ad) => {
    ekranAdi = ad;
    sohbetGorunur(true);
  },
  hataGoster: (e) => hataGoster(e),
  magaza: () => magazaEkrani(),
});
magazaBaglam({
  ciz: (html, f) => ciz(html, f),
  ana: () => anaEkran(aktifCiftId),
  kanal: () => kanal,
  partnerAdi: () => partnerAdi,
  ekranAdi: () => ekranAdi,
  ekranAdiAyarla: (ad) => {
    ekranAdi = ad;
    sohbetGorunur(true);
  },
  hataGoster: (e) => hataGoster(e),
  premiumTanitim: () => premiumTanitim('magaza'),
});
// Uygulamaya geri dönünce (ör. ertesi gün) ana ekrandaki günlük kartlar tazelensin
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ekranAdi === 'ana') gunlukAnaEkran();
});

// Oda açıkken arka plandaki gökyüzü durdurulur, böylece tek oyun çizilir ve takılma olmaz
const gokyuzu = baslatGokyuzu('oyun');

const ekran = document.getElementById('ekran');
let bekleyici = null; // partner beklerken çalışan zamanlayıcı
let sonEkran = null; // dil değişince aynı ekranı yeniden çizmek için

// ---------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------

// Ses düğmeleri: her ekranda sabit (müzik ve efekt ayrı ayrı açılıp kapanır)
const sesKontrol = document.createElement('div');
sesKontrol.id = 'sesKontrol';
sesKontrol.innerHTML = `<button id="muzikBtn">🎵</button><button id="efektBtn">🔊</button>`;
document.body.append(sesKontrol);
function sesDugmeleriniGuncelle() {
  const a = sesAyarlari();
  const m = document.getElementById('muzikBtn');
  const e = document.getElementById('efektBtn');
  m.classList.toggle('kapali', !a.muzik);
  e.classList.toggle('kapali', !a.efekt);
  e.textContent = a.efekt ? '🔊' : '🔇';
  m.setAttribute('aria-pressed', String(a.muzik));
  e.setAttribute('aria-pressed', String(a.efekt));
  m.title = t('muzik');
  e.title = t('efektler');
  m.setAttribute('aria-label', t('muzik'));
  e.setAttribute('aria-label', t('efektler'));
}
document.getElementById('muzikBtn').onclick = () => {
  muzikAcKapa();
  sesDugmeleriniGuncelle();
};
document.getElementById('efektBtn').onclick = () => {
  efektAcKapa();
  sesDugmeleriniGuncelle();
  sesCal('tik');
};
sesDugmeleriniGuncelle();

// Bütün düğmelerde hafif bir tık sesi
document.addEventListener('click', (e) => {
  const b = e.target.closest('button, label.dugme');
  if (b && !b.disabled && !sesKontrol.contains(b)) sesCal('tik');
});

function ciz(html, ekranFonksiyonu) {
  clearInterval(bekleyici);
  document.body.classList.remove('odada');
  sesDugmeleriniGuncelle(); // dil değişince başlıklar da değişsin
  bekleyici = null;
  sonEkran = ekranFonksiyonu;
  ekranAdi = '';
  sohbetGorunur(false);
  sohbetOdada(false);
  ekran.innerHTML = `
    <button class="dil-btn" id="dilBtn">${dil() === 'tr' ? 'EN' : 'TR'}</button>
    <div class="kart">${html}</div>
  `;
  document.getElementById('dilBtn').onclick = () => {
    dilDegistir();
    sonEkran?.();
  };
}

function hataGoster(hata) {
  const kutu = document.getElementById('hata');
  if (kutu) kutu.textContent = hataMetni(hata);
}

// İşlem sürerken butonu kilitler, bitince geri açar
async function islem(buton, fonksiyon) {
  const eskiMetin = buton.textContent;
  buton.disabled = true;
  buton.textContent = t('bekleyin');
  try {
    await fonksiyon();
  } catch (hata) {
    hataGoster(hata);
  } finally {
    if (buton.isConnected) {
      buton.disabled = false;
      buton.textContent = eskiMetin;
    }
  }
}

// ---------------------------------------------------------
// Yönlendirme: kullanıcının durumuna göre doğru ekranı açar
// ---------------------------------------------------------

// ---------------------------------------------------------
// Davet bağlantısı: https://.../?davet=ABC123
// Kod saklanır; kişi kayıt olup giriş yapınca otomatik eşleşir.
// ---------------------------------------------------------
const DAVET_ANAHTARI = 'ctyDavetKodu';
(() => {
  const q = new URLSearchParams(location.search);
  const kod = (q.get('davet') || '').trim().toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(kod)) {
    try {
      localStorage.setItem(DAVET_ANAHTARI, kod);
    } catch {
      /* gizli sekme: yalnızca bu oturum için bellekte */
    }
    window.__davetKodu = kod;
    q.delete('davet');
    history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash);
  }
})();
function davetKodu() {
  try {
    return localStorage.getItem(DAVET_ANAHTARI) || window.__davetKodu || null;
  } catch {
    return window.__davetKodu || null;
  }
}
function davetKoduSil() {
  window.__davetKodu = null;
  try {
    localStorage.removeItem(DAVET_ANAHTARI);
  } catch {
    /* sorun değil */
  }
}
function davetBaglantisi(kod) {
  return `${location.origin}/?davet=${encodeURIComponent(kod)}`;
}
// E-posta onay bağlantısı da davet kodunu taşısın (başka tarayıcıda açılırsa kaybolmasın)
function donusAdresi() {
  const kod = davetKodu();
  return kod ? davetBaglantisi(kod) : location.origin;
}

async function yonlendir() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  // E-postadaki "şifreni yenile" bağlantısından gelindiyse
  if (new URLSearchParams(location.search).get('sifre') === 'yeni') {
    return session ? yeniSifreEkrani() : sifremiUnuttumEkrani('', t('sifreBaglantiGecersiz'));
  }
  if (!session) return girisEkrani();

  // Play Store'daki "hesap silme" bağlantısından gelindiyse doğrudan silme ekranı
  if (location.hash === '#hesap-sil') return hesapSilEkrani();

  // İsmini henüz kendisi yazmamış kullanıcı (eski hesaplar) önce isim seçer
  const { data: profil } = await supabase
    .from('kullanicilar')
    .select('ad, ad_secildi')
    .eq('id', session.user.id)
    .maybeSingle();
  if (profil && !profil.ad_secildi) return adEkrani();

  gunlukTemizlik();
  const { data: ciftId, error } = await supabase.rpc('aktif_cift_id');
  if (error) throw error;
  if (!ciftId) {
    const kod = davetKodu();
    if (kod) {
      davetKoduSil();
      const { error: eslesmeHatasi } = await supabase.rpc('kodla_eslesme', { kod });
      if (!eslesmeHatasi) return yonlendir();
      await eslesmeEkrani();
      const kutu = document.getElementById('hata');
      if (kutu) kutu.textContent = `${t('davetGecersiz')} ${hataMetni(eslesmeHatasi)}`;
      return;
    }
    return eslesmeEkrani();
  }
  return anaEkran(ciftId);
}

// ---------------------------------------------------------
// 1. Giriş ekranı
// ---------------------------------------------------------

// Gizlilik politikası ve kullanım şartları bağlantıları (kayıtta kabul notu ile)
function yasalBaglantilar(kayit = false) {
  const linkler = `<a href="/gizlilik.html" target="_blank" rel="noopener">${t('gizlilik')}</a> · <a href="/gizlilik.html#sartlar" target="_blank" rel="noopener">${t('kullanimSartlari')}</a>`;
  return `<p class="yasal">${kayit ? `${t('kayitKabul')}<br>` : ''}${linkler}</p>`;
}

let kayitModu = false; // giriş ekranı: false = giriş yap, true = kayıt ol

let davetKarsilandi = false;
function girisEkrani() {
  if (davetKodu() && !davetKarsilandi) {
    davetKarsilandi = true;
    kayitModu = true;
  }
  ciz(
    `
    <h1>CloseToYou</h1>
    <p class="alt">${t('slogan')}</p>
    ${davetKodu() ? `<div class="davet-karsilama">💌 ${t('davetKarsilama')}</div>` : ''}
    ${kayitModu ? `<input id="ad" maxlength="20" placeholder="${t('adin')}" autocomplete="given-name" />` : ''}
    <input id="eposta" type="email" placeholder="${t('eposta')}" autocomplete="email" />
    <input id="sifre" type="password" placeholder="${t('sifre')}" autocomplete="${kayitModu ? 'new-password' : 'current-password'}" />
    <button id="anaBtn">${t(kayitModu ? 'kayitOl' : 'girisYap')}</button>
    <p id="hata" class="hata"></p>
    <button id="modBtn" class="metin-btn">${t(kayitModu ? 'hesapVar' : 'hesapYok')}</button>
    ${kayitModu ? '' : `<button id="unuttumBtn" class="metin-btn kucuk-link">${t('sifremiUnuttum')}</button>`}
    <button id="tekrarGonderBtn" class="metin-btn kucuk-link" hidden>${t('onayTekrarGonder')}</button>
    ${yasalBaglantilar(kayitModu)}
  `,
    girisEkrani,
  );

  document.getElementById('unuttumBtn')?.addEventListener('click', () =>
    sifremiUnuttumEkrani(document.getElementById('eposta').value.trim()),
  );
  // E-postasını henüz onaylamamış kullanıcı onay e-postasını yeniden isteyebilir
  document.getElementById('tekrarGonderBtn').onclick = (e) =>
    islem(e.target, async () => {
      const email = document.getElementById('eposta').value.trim();
      if (!email) throw new Error(t('hataBos'));
      const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: donusAdresi() } });
      if (error) throw error;
      document.getElementById('hata').textContent = t('onayGonderildi');
    });

  document.getElementById('modBtn').onclick = () => {
    kayitModu = !kayitModu;
    girisEkrani();
  };

  const bilgiler = () => {
    const email = document.getElementById('eposta').value.trim();
    const password = document.getElementById('sifre').value;
    if (!email || !password) throw new Error(t('hataBos'));
    return { email, password };
  };

  document.getElementById('anaBtn').onclick = (e) =>
    islem(e.target, async () => {
      if (!kayitModu) {
        const { error } = await supabase.auth.signInWithPassword(bilgiler());
        if (error?.message?.includes('Email not confirmed')) {
          document.getElementById('tekrarGonderBtn').hidden = false;
        }
        if (error) throw error;
        return yonlendir();
      }
      const ad = document.getElementById('ad').value.trim().replace(/\s+/g, ' ');
      const giris = bilgiler();
      if (!ad) throw new Error(t('hataBos'));
      if (ad.length < 2 || ad.length > 20) throw new Error(t('hataAd'));
      // İsim kayıt bilgisine eklenir, veritabanı profili bununla oluşturur
      const { data, error } = await supabase.auth.signUp({
        ...giris,
        options: { data: { ad }, emailRedirectTo: donusAdresi() },
      });
      if (error) throw error;
      // E-posta onayı açıksa oturum hemen açılmaz
      if (!data.session) {
        document.getElementById('hata').textContent = t('epostaOnay');
        return;
      }
      await yonlendir();
    });
}

// Şifremi unuttum: e-postaya şifre yenileme bağlantısı gönderilir
function sifremiUnuttumEkrani(onerilen = '', uyari = '') {
  ekranAdi = 'sifreUnuttum';
  ciz(
    `
    <h2>${t('sifremiUnuttum')}</h2>
    <p class="alt">${t('sifreUnuttumAciklama')}</p>
    <input id="eposta" type="email" placeholder="${t('eposta')}" autocomplete="email" />
    <button id="gonderBtn">${t('sifreBaglantisiGonder')}</button>
    <p id="hata" class="hata" aria-live="polite"></p>
    <button id="geriBtn" class="metin-btn">${t('giriseDon')}</button>
  `,
    () => sifremiUnuttumEkrani(document.getElementById('eposta')?.value ?? onerilen),
  );
  const kutu = document.getElementById('eposta');
  kutu.value = onerilen;
  if (uyari) document.getElementById('hata').textContent = uyari;
  document.getElementById('geriBtn').onclick = () => {
    history.replaceState(null, '', location.pathname);
    kayitModu = false;
    girisEkrani();
  };
  document.getElementById('gonderBtn').onclick = (e) =>
    islem(e.target, async () => {
      const email = kutu.value.trim();
      if (!email || !email.includes('@')) throw new Error(t('hataEposta'));
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${location.origin}/?sifre=yeni`,
      });
      if (error) throw error;
      // Güvenlik: hesap var mı yok mu söylenmez, her durumda aynı mesaj
      const hata = document.getElementById('hata');
      hata.classList.add('basari');
      hata.textContent = t('sifreBaglantisiGonderildi');
    });
}

// E-postadaki bağlantıyla gelen kullanıcı yeni şifresini belirler
function yeniSifreEkrani() {
  ekranAdi = 'yeniSifre';
  ciz(`
    <h2>${t('yeniSifreBaslik')}</h2>
    <p class="alt">${t('yeniSifreAciklama')}</p>
    <input id="sifre1" type="password" placeholder="${t('yeniSifre')}" autocomplete="new-password" />
    <input id="sifre2" type="password" placeholder="${t('yeniSifreTekrar')}" autocomplete="new-password" />
    <button id="kaydetBtn">${t('sifreyiKaydet')}</button>
    <p id="hata" class="hata" aria-live="polite"></p>
  `);
  document.getElementById('kaydetBtn').onclick = (e) =>
    islem(e.target, async () => {
      const s1 = document.getElementById('sifre1').value;
      const s2 = document.getElementById('sifre2').value;
      if (s1.length < 6) throw new Error(t('hataSifre'));
      if (s1 !== s2) throw new Error(t('sifrelerAyniDegil'));
      const { error } = await supabase.auth.updateUser({ password: s1 });
      if (error) throw error;
      history.replaceState(null, '', location.pathname);
      ekranAdi = 'sifreYenilendi';
      ciz(`
        <h2>${t('sifreYenilendi')}</h2>
        <p class="alt">${t('sifreYenilendiAciklama')}</p>
        <button id="devamBtn">${t('devam')}</button>
      `);
      document.getElementById('devamBtn').onclick = () => yonlendir();
    });
}

// Supabase bağlantıdan şifre yenileme oturumu açınca (bazı akışlarda adres parametresi kaybolabilir)
supabase.auth.onAuthStateChange((olay) => {
  if (olay === 'PASSWORD_RECOVERY' && ekranAdi !== 'yeniSifre') setTimeout(yeniSifreEkrani, 0);
});

// Eski hesaplar için bir kerelik isim seçimi
function adEkrani(onerilen = '') {
  ciz(
    `
    <h2>${t('adBaslik')}</h2>
    <p class="alt">${t('adAciklama')}</p>
    <input id="ad" maxlength="20" placeholder="${t('adin')}" autocomplete="given-name" />
    <button id="kaydetBtn">${t('kaydet')}</button>
    <p id="hata" class="hata"></p>
    <button id="cikisBtn" class="metin-btn">${t('cikis')}</button>
    <button class="metin-btn hesap-sil-btn">${t('hesabimiSil')}</button>
    ${yasalBaglantilar()}
  `,
    () => adEkrani(document.getElementById('ad')?.value ?? onerilen),
  );
  const kutu = document.getElementById('ad');
  kutu.value = onerilen; // kullanıcı verisi: value ile, HTML olarak değil
  document.getElementById('cikisBtn').onclick = cikisYap;
  document.getElementById('kaydetBtn').onclick = (e) =>
    islem(e.target, async () => {
      const ad = kutu.value.trim().replace(/\s+/g, ' ');
      if (ad.length < 2 || ad.length > 20) throw new Error(t('hataAd'));
      const { error } = await supabase.rpc('ad_kaydet', { p_ad: ad });
      if (error) throw error;
      await yonlendir();
    });
}

// ---------------------------------------------------------
// 2. Eşleşme ekranı
// ---------------------------------------------------------

async function eslesmeEkrani() {
  ciz(
    `
    <h2>${t('eslesmeBaslik')}</h2>
    <p class="alt">${t('eslesmeAciklama')}</p>

    <div id="ayrilikBilgi"></div>
    <div id="kodAlani">
      <button id="kodBtn">${t('kodOlustur')}</button>
    </div>

    <div class="ayrac"><span>${t('veya')}</span></div>

    <input id="kodGir" maxlength="6" placeholder="${t('kodGir')}" autocomplete="off" />
    <button id="eslesBtn">${t('eslesBtn')}</button>

    <p id="hata" class="hata"></p>
    <button id="cikisBtn" class="metin-btn">${t('cikis')}</button>
    <button class="metin-btn hesap-sil-btn">${t('hesabimiSil')}</button>
    ${yasalBaglantilar()}
  `,
    eslesmeEkrani,
  );

  document.getElementById('kodBtn').onclick = (e) =>
    islem(e.target, async () => {
      const { data: kod, error } = await supabase.rpc('kod_olustur');
      if (error) throw error;
      koduGoster(kod);
    });

  document.getElementById('eslesBtn').onclick = (e) =>
    islem(e.target, async () => {
      const kod = document.getElementById('kodGir').value.trim();
      if (!kod) throw new Error(t('hataBos'));
      const { error } = await supabase.rpc('kodla_eslesme', { kod });
      if (error) throw error;
      await yonlendir();
    });

  document.getElementById('cikisBtn').onclick = cikisYap;
  ayrilikBilgisiGoster();
  tanitimGoster();

  // Daha önce oluşturulmuş ve hâlâ bekleyen bir kod varsa onu göster
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: bekleyen } = await supabase
    .from('ciftler')
    .select('partner_kodu')
    .eq('kullanici1', user.id)
    .is('kullanici2', null)
    .maybeSingle();
  if (bekleyen?.partner_kodu && document.getElementById('kodAlani')) {
    koduGoster(bekleyen.partner_kodu);
  }
}

function koduGoster(kod) {
  const alan = document.getElementById('kodAlani');
  alan.innerHTML = `
    <p class="etiket">${t('kodunuz')}</p>
    <div class="kod"></div>
    <p class="alt">${t('baglantiPaylas')}</p>
    <div class="paylas-dugmeler">
      <button id="paylasBtn">📤 ${t('davetGonder')}</button>
      <a id="whatsappBtn" class="dugme whatsapp" target="_blank" rel="noopener">WhatsApp</a>
      <button id="kopyalaBtn" class="ikincil">🔗 ${t('baglantiKopyala')}</button>
    </div>
    <p class="bekleniyor">${t('partnerBekleniyor')}</p>
  `;
  alan.querySelector('.kod').textContent = kod;
  const baglanti = davetBaglantisi(kod);
  const metin = t('davetMetni');
  document.getElementById('whatsappBtn').href = `https://wa.me/?text=${encodeURIComponent(`${metin} ${baglanti}`)}`;
  const paylas = document.getElementById('paylasBtn');
  if (navigator.share) {
    paylas.onclick = () => navigator.share({ title: 'CloseToYou', text: metin, url: baglanti }).catch(() => {});
  } else paylas.hidden = true;
  document.getElementById('kopyalaBtn').onclick = async (e) => {
    try {
      await navigator.clipboard.writeText(baglanti);
    } catch {
      prompt(t('baglantiKopyala'), baglanti);
    }
    e.target.textContent = `✓ ${t('kopyalandi')}`;
    setTimeout(() => e.target.isConnected && (e.target.textContent = `🔗 ${t('baglantiKopyala')}`), 2000);
  };

  // Partner kodu girdi mi diye 3 saniyede bir kontrol et
  clearInterval(bekleyici);
  bekleyici = setInterval(async () => {
    const { data: ciftId } = await supabase.rpc('aktif_cift_id');
    if (ciftId) yonlendir();
  }, 3000);
}

// ---------------------------------------------------------
// 3. Ana ekran: partner durumu, oyun listesi, davetler
// ---------------------------------------------------------

let kanal = null; // çiftin gerçek zamanlı kanalı
let kanalCiftId = null;
let partnerAdi = '?';
let aktifCiftId = null;
let benimId = null;
let partnerId = null;
let odaDurumu = null; // açık oyun odası
let ekranAdi = ''; // 'ana' | 'oda' | diğer
let aktifOyun = null; // { oyun, tohum, foto }  foto: albümdeki fotoğrafın yolu ya da null
let premium = false; // çiftin premium üyeliği (biri alınca ikisine de açılır)
let profilYolu = null; // çiftin ortak profil fotoğrafı (Storage yolu)
let benimAdim = '';
let yeniYildizId = null; // ana ekrana dönünce gelişi canlandırılacak yıldız
let yeniYildizDeger = 1; // o yıldızın değeri (zor puzzle: 3)
let yildizSozu = null; // yıldız kaydı sürüyorsa bitmesini beklemek için
// Bitiş ekranındaki "tekrar oyna" durumu: kim istedi, partner gitti mi
let tekrar = { benimTohum: null, partnerTohum: null, benimFoto: null, partnerFoto: null, partnerGitti: false };
let bekleyenDavet = null; // ana ekran dışındayken gelen davet

const OYUNLAR = [
  { id: 'puzzle', ad: 'oyunPuzzle', hazir: true },
  { id: 'cizim', ad: 'oyunCizim', hazir: true },
  { id: 'tanima', ad: 'oyunTanima', hazir: true },
  { id: 'bumu', ad: 'oyunBumu', hazir: true },
  { id: 'labirent', ad: 'oyunLabirent', hazir: true },
  { id: 'kayik', ad: 'oyunKayik', hazir: true },
  { id: 'bomba', ad: 'oyunBomba', hazir: true },
  { id: 'yolcu', ad: 'oyunYolcu', hazir: true },
];

// profilBilgisi: partnerden az önce gelen profil yolu (veritabanını beklemeden kullanılır)
async function anaEkran(ciftId, profilBilgisi) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: cift, error } = await supabase
    .from('ciftler')
    .select('kullanici1, kullanici2, premium, profil_yolu, secimler')
    .eq('id', ciftId)
    .single();
  if (error) throw error;
  premium = !!cift.premium;
  secimleriUygula(cift.secimler);
  profilYolu = profilBilgisi !== undefined ? profilBilgisi : cift.profil_yolu || null;

  benimId = user.id;
  partnerId = cift.kullanici1 === user.id ? cift.kullanici2 : cift.kullanici1;
  const { data: partner } = await supabase
    .from('kullanicilar')
    .select('ad')
    .eq('id', partnerId)
    .single();
  partnerAdi = partner?.ad || '?';
  const { data: ben } = await supabase.from('kullanicilar').select('ad').eq('id', user.id).single();
  benimAdim = ben?.ad || '';
  aktifCiftId = ciftId;

  // Kanalı sadece bir kez aç (dil değişince yeniden açılmasın)
  if (kanalCiftId !== ciftId) {
    kanal?.kapat();
    kanal = ciftKanali(ciftId, user.id);
    kanalCiftId = ciftId;
    kanal.durumDinle(durumuGuncelle);
    kanal.dinle(anaMesajlar);
  }

  ciz(
    `
    <button id="bildirimBtn" class="bildirim-dugme" aria-label="${t('bildirimler')}">🔔</button>
    <button id="profilBtn" class="profil-dugme" aria-label="${t('ciftProfili')}"></button>
    <h2 id="bagliMetni"></h2>
    <p class="durum"><span id="durumNokta" class="nokta"></span><span id="durumMetni"></span></p>
    <p id="yildizMetni" class="alt"></p>
    <div id="davetAlani"></div>
    <div id="gunlukAlani" class="gunluk"></div>
    <div class="oyunlar">
      ${OYUNLAR.map(
        (o) => `<button class="oyun-kart" data-oyun="${o.id}" ${o.hazir ? '' : 'disabled'}>
          ${t(o.ad)}${o.hazir ? '' : ` <small>· ${t('yakinda')}</small>`}
        </button>`,
      ).join('')}
    </div>
    <div class="ana-alt">
      <button id="siralamaBtn" class="ikincil siralama-btn">${t('siralama')}</button>
      <button id="albumBtn" class="ikincil siralama-btn">${t(premium ? 'album' : 'albumKilitli')}</button>
      <button id="magazaBtn" class="ikincil siralama-btn">🛍️ ${t('magaza')}</button>
    </div>
    <p id="hata" class="hata"></p>
    <button id="cikisBtn" class="metin-btn">${t('cikis')}</button>
    <button class="metin-btn eslesme-bitir-btn">${t('eslesmeyiBitir')}</button>
    <button class="metin-btn hesap-sil-btn">${t('hesabimiSil')}</button>
    ${yasalBaglantilar()}
  `,
    () => anaEkran(ciftId),
  );
  ekranAdi = 'ana';
  sohbetiBaslat({ kanal, benimId, partnerAdi, ciftId });
  sohbetGorunur(true);

  // Kullanıcının yazdığı isim innerHTML ile değil textContent ile eklenir (güvenlik)
  document.getElementById('bagliMetni').textContent = t('bagli', { ad: partnerAdi });
  document.getElementById('cikisBtn').onclick = cikisYap;
  document.getElementById('siralamaBtn').onclick = () => liderlikEkrani('hafta');
  const profilBtn = document.getElementById('profilBtn');
  profilBtn.append(avatar(profilYolu, ciftAdi(), 'buyuk'));
  profilBtn.classList.toggle('foto', !!profilYolu);
  if (!profilYolu) profilBtn.append(Object.assign(document.createElement('span'), { className: 'profil-arti', textContent: '+' }));
  profilBtn.onclick = () => profilEkrani();
  document.getElementById('albumBtn').onclick = () => albumEkrani();
  document.getElementById('magazaBtn').onclick = () => magazaEkrani();
  document.querySelectorAll('.oyun-kart[data-oyun]').forEach((btn) => {
    btn.onclick = () => davetEt(btn.dataset.oyun);
  });
  durumuGuncelle(kanal.partnerCevrimici);
  // Sıralama ekranındayken gelen davet kaybolmasın
  if (bekleyenDavet) {
    davetGoster(bekleyenDavet.oyun, bekleyenDavet.tohum, bekleyenDavet.foto, bekleyenDavet.zorluk);
    bekleyenDavet = null;
  }
  ekran.querySelector('.kart').classList.add('ana');
  document.getElementById('bildirimBtn').onclick = () => bildirimPaneli();
  tanitimGoster();
  gunlukAnaEkran();
  await yildizlariGoster(ciftId);
}

// Çiftin gökyüzündeki yıldızlarını yükleyip arka plana çizer
async function yildizlariGoster(ciftId) {
  // Oyun yeni bittiyse önce yıldızın kaydedilmesini bekle
  if (yildizSozu) {
    await yildizSozu;
    yildizSozu = null;
  }
  const { data: yildizlar, error } = await supabase
    .from('yildizlar')
    .select('id, oyun, x, y, deger')
    .eq('cift_id', ciftId)
    .order('id');
  if (error) return hataGoster(error);

  const sahne = await gokyuzuHazir;
  sahne.ciftYildizlariniCiz(yildizlar, yeniYildizId);
  if (yeniYildizId) setTimeout(() => sesCal('yildiz'), 350); // yeni yıldız gökyüzüne gelirken

  const metin = document.getElementById('yildizMetni');
  if (metin) {
    const toplam = yildizlar.reduce((a, y) => a + (y.deger || 1), 0);
    metin.textContent = yeniYildizId
      ? yeniYildizDeger > 1
        ? t('yildizEklendiN', { n: yeniYildizDeger })
        : t('yildizEklendi')
      : toplam
        ? t('yildizSayisi', { n: toplam })
        : t('ilkYildiz');
  }
  yeniYildizId = null;
}

function durumuGuncelle(cevrimici) {
  // Bitiş ekranındayken partner uygulamadan çıkarsa "tekrar oyna" kapanır
  if (ekranAdi === 'bitis' && !cevrimici) return partnerBitistenAyrildi();
  if (ekranAdi !== 'ana') return;
  document.getElementById('durumNokta')?.classList.toggle('acik', cevrimici);
  const metin = document.getElementById('durumMetni');
  if (metin) metin.textContent = t(cevrimici ? 'cevrimici' : 'cevrimdisi', { ad: partnerAdi });
  // Partner çevrimdışıyken davet gönderilemez
  document.querySelectorAll('.oyun-kart[data-oyun]').forEach((btn) => {
    const oyun = OYUNLAR.find((o) => o.id === btn.dataset.oyun);
    btn.disabled = !oyun.hazir || !cevrimici;
  });
}

function oyunAdi(id) {
  return t(OYUNLAR.find((o) => o.id === id)?.ad || id);
}

async function davetEt(oyun) {
  if (oyun === 'tanima') return tanimaSecimi();
  if (oyun === 'labirent') return labirentSecimi();
  if (oyun === 'kayik') return labirentSecimi('kayik');
  if (oyun === 'bomba') return labirentSecimi('bomba');
  if (oyun === 'yolcu') return yolcuSecimi();
  if (oyun === 'puzzle') {
    // Premium çift puzzle'ı albümündeki bir fotoğrafla da oynayabilir
    let liste = [];
    if (premium) {
      const alan = document.getElementById('davetAlani');
      alan.innerHTML = `<p class="bekleniyor">${t('bekleyin')}</p>`;
      try {
        liste = await albumListele(aktifCiftId);
      } catch {
        /* albüm açılamazsa rastgele fotoğrafla devam */
      }
      if (ekranAdi !== 'ana') return;
    }
    return puzzleSecimi(liste);
  }
  davetGonder(oyun, null);
}

// Puzzle zorluğu: son seçilen hatırlanır
const ZORLUK_SIRASI = ['kolay', 'orta', 'zor'];
function sonZorluk() {
  try {
    const z = localStorage.getItem('ctyZorluk');
    return ZORLUK_SIRASI.includes(z) ? z : 'kolay';
  } catch {
    return 'kolay';
  }
}

function davetGonder(oyun, foto, zorluk = null, tohum = null) {
  // Tohum: iki tarafta da aynı oyun düzeninin (resim, parça dağılımı) oluşması için
  if (tohum === null) tohum = Math.floor(Math.random() * 1e9);
  kanal.gonder('davet', { oyun, tohum, foto, zorluk });
  const alan = document.getElementById('davetAlani');
  alan.innerHTML = '<p class="bekleniyor"></p>';
  alan.firstChild.textContent = t('davetGonderildi', { ad: partnerAdi });
}

// "Beni Ne Kadar Tanıyorsun?" davetinden önce: davet et ya da kendi sorularını yaz (premium)
async function tanimaSecimi() {
  const alan = document.getElementById('davetAlani');
  alan.innerHTML = `<p class="bekleniyor">${t('bekleyin')}</p>`;
  let liste = [];
  try {
    if (premium) liste = await ozelSorulariListele(aktifCiftId);
  } catch {
    /* sorular yüklenemezse yine de davet edilebilir */
  }
  if (ekranAdi !== 'ana') return;
  const benim = liste.filter((q) => q.yazan === benimId).length;
  const onun = liste.length - benim;
  alan.innerHTML = `
    <div class="davet tanima-secimi">
      <p>${t(premium ? 'tanimaSecimBaslik' : 'tanimaSecimPremiumsuz')}</p>
      <p class="alt kucuk" id="ozelBilgi"></p>
      <div class="davet-butonlar">
        <button id="tanimaDavetBtn">${t('davetEt')}</button>
        <button id="sorularimBtn" class="ikincil">${premium ? t('sorularim', { n: benim }) : t('sorularimKilitli')}</button>
      </div>
      <button id="vazgecBtn" class="metin-btn">${t('vazgec')}</button>
    </div>
  `;
  if (premium && onun) document.getElementById('ozelBilgi').textContent = t('ozelBilgi', { ad: partnerAdi, n: onun });
  document.getElementById('tanimaDavetBtn').onclick = () => davetGonder('tanima', null);
  document.getElementById('sorularimBtn').onclick = () => (premium ? sorularEkrani() : premiumTanitim('soru'));
  document.getElementById('vazgecBtn').onclick = () => (alan.innerHTML = '');
}

// Puzzle davetinden önce: rastgele fotoğraf mı, albümden bir fotoğraf mı?
// Puzzle davetinden önce: zorluk ve (albümü olan premium çiftte) fotoğraf seçimi
function puzzleSecimi(liste) {
  const oyun = 'puzzle';
  const alan = document.getElementById('davetAlani');
  let zorluk = sonZorluk();
  alan.innerHTML = `
    <div class="davet resim-secimi">
      <p>${t('zorlukSec')}</p>
      <div class="zorluk-secimi" role="radiogroup">
        ${ZORLUK_SIRASI.map(
          (z) => `<button role="radio" class="zorluk" data-z="${z}"><strong>${t('zorluk_' + z)}</strong><small>${t('parcaSayisi', { n: { kolay: 16, orta: 36, zor: 64 }[z] })}</small><small class="zorluk-yildiz">${'✦'.repeat({ kolay: 1, orta: 2, zor: 3 }[z])}</small></button>`,
        ).join('')}
      </div>
      ${
        liste.length
          ? `<p>${t('resimSec')}</p>
      <div class="foto-izgara secim">
        <button class="foto-kutu rastgele" data-foto="">${t('rastgele')}</button>
      </div>`
          : `<button id="puzzleDavetBtn">${t('davetEt')}</button>`
      }
      <button id="vazgecBtn" class="metin-btn">${t('vazgec')}</button>
    </div>
  `;
  const zorlukDugmeleri = alan.querySelectorAll('.zorluk');
  const zorlukGoster = () =>
    zorlukDugmeleri.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.z === zorluk)));
  zorlukDugmeleri.forEach((b) => {
    b.onclick = () => {
      zorluk = b.dataset.z;
      try {
        localStorage.setItem('ctyZorluk', zorluk);
      } catch {
        /* önemli değil */
      }
      zorlukGoster();
    };
  });
  zorlukGoster();
  document.getElementById('vazgecBtn').onclick = () => (alan.innerHTML = '');
  const davetBtn = document.getElementById('puzzleDavetBtn');
  if (davetBtn) davetBtn.onclick = () => davetGonder(oyun, null, zorluk);
  const izgara = alan.querySelector('.foto-izgara');
  if (!izgara) return;
  for (const f of liste) {
    const btn = document.createElement('button');
    btn.className = 'foto-kutu';
    btn.dataset.foto = f.yol;
    btn.setAttribute('aria-label', t('buFotograf'));
    const img = document.createElement('img');
    img.src = f.url;
    img.alt = '';
    img.loading = 'lazy';
    btn.append(img);
    izgara.append(btn);
  }
  izgara.querySelectorAll('.foto-kutu').forEach((btn) => {
    btn.onclick = () => davetGonder(oyun, btn.dataset.foto || null, zorluk);
  });
}

// İki Yolcu: bölüm numarası. Tohum = numara * 1e9 + rastgele (iki taraf aynı bölümü üretir)
let yolcuEnYuksek = 1;
const yolcuTohumu = (n) => n * 1e9 + Math.floor(Math.random() * 1e9);
const yolcuSeviyesi = (tohum) => Math.max(1, Math.floor(Number(tohum) / 1e9) || 1);
const yolcuZorlugu = (n) => (n <= 4 ? 'kolay' : n <= 10 ? 'orta' : 'zor');

async function yolcuSecimi() {
  const alan = document.getElementById('davetAlani');
  alan.innerHTML = `<p class="bekleniyor">${t('bekleyin')}</p>`;
  try {
    const { data, error } = await supabase.rpc('yolcu_durum');
    if (!error && Number.isInteger(data)) yolcuEnYuksek = Math.max(1, data);
  } catch {
    /* ilerleme okunamazsa bilinenle devam */
  }
  if (ekranAdi !== 'ana') return;
  let n = yolcuEnYuksek;
  alan.innerHTML = `
    <div class="davet resim-secimi yolcu-secim">
      <p>${t('yolcuBolumBaslik')}</p>
      <div class="yolcu-bolum-sec">
        <button class="ikincil yolcu-ok" id="yolcuGeri" aria-label="${t('yolcuBolumGeri')}">◀</button>
        <strong id="yolcuNo"></strong>
        <button class="ikincil yolcu-ok" id="yolcuIleri" aria-label="${t('yolcuBolumIleri')}">▶</button>
      </div>
      <p class="alt kucuk">${t('yolcuBolumAcik')}</p>
      <button id="labDavetBtn">${t('davetEt')}</button>
      <button id="vazgecBtn" class="metin-btn">${t('vazgec')}</button>
    </div>
  `;
  const goster = () => {
    document.getElementById('yolcuNo').textContent = t('yolcuBolumNo', { n });
    document.getElementById('yolcuGeri').disabled = n <= 1;
    document.getElementById('yolcuIleri').disabled = n >= yolcuEnYuksek;
  };
  document.getElementById('yolcuGeri').onclick = () => {
    n = Math.max(1, n - 1);
    goster();
  };
  document.getElementById('yolcuIleri').onclick = () => {
    n = Math.min(yolcuEnYuksek, n + 1);
    goster();
  };
  goster();
  document.getElementById('vazgecBtn').onclick = () => (alan.innerHTML = '');
  document.getElementById('labDavetBtn').onclick = () => davetGonder('yolcu', null, yolcuZorlugu(n), yolcuTohumu(n));
}

// Kör labirent ve İki Kürekçi: zorluk seçimi (her oyun için son seçilen hatırlanır)
function labirentSecimi(oyun = 'labirent') {
  const kayit = { kayik: 'ctyKayikZorluk', bomba: 'ctyBombaZorluk', yolcu: 'ctyYolcuZorluk' }[oyun] || 'ctyLabZorluk';
  const aciklama = { kayik: 'kayikZorluk_', bomba: 'bombaZorluk_', yolcu: 'yolcuZorluk_' }[oyun] || 'labZorluk_';
  const alan = document.getElementById('davetAlani');
  let zorluk = 'kolay';
  try {
    const z = localStorage.getItem(kayit);
    if (ZORLUK_SIRASI.includes(z)) zorluk = z;
  } catch {
    /* önemli değil */
  }
  alan.innerHTML = `
    <div class="davet resim-secimi">
      <p>${t('zorlukSec')}</p>
      <div class="zorluk-secimi" role="radiogroup">
        ${ZORLUK_SIRASI.map(
          (z) => `<button role="radio" class="zorluk" data-z="${z}"><strong>${t('zorluk_' + z)}</strong><small>${t(aciklama + z)}</small><small class="zorluk-yildiz">${'✦'.repeat({ kolay: 1, orta: 2, zor: 3 }[z])}</small></button>`,
        ).join('')}
      </div>
      <button id="labDavetBtn">${t('davetEt')}</button>
      <button id="vazgecBtn" class="metin-btn">${t('vazgec')}</button>
    </div>
  `;
  const dugmeler = alan.querySelectorAll('.zorluk');
  const goster = () => dugmeler.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.z === zorluk)));
  dugmeler.forEach((b) => {
    b.onclick = () => {
      zorluk = b.dataset.z;
      try {
        localStorage.setItem(kayit, zorluk);
      } catch {
        /* önemli değil */
      }
      goster();
    };
  });
  goster();
  document.getElementById('vazgecBtn').onclick = () => (alan.innerHTML = '');
  document.getElementById('labDavetBtn').onclick = () => davetGonder(oyun, null, zorluk);
}

function davetGoster(oyun, tohum, foto = null, zorluk = null) {
  const alan = document.getElementById('davetAlani');
  if (!alan) return;
  sesCal('davet');
  alan.innerHTML = `
    <div class="davet">
      <p id="davetMetni"></p>
      <div class="davet-butonlar">
        <button id="katilBtn">${t('katil')}</button>
        <button id="redBtn" class="ikincil">${t('simdiDegil')}</button>
      </div>
    </div>
  `;
  document.getElementById('davetMetni').textContent = t('davetGeldi', {
    ad: partnerAdi,
    oyun:
      oyun === 'yolcu'
        ? `${oyunAdi(oyun)} · ${t('yolcuBolumNo', { n: yolcuSeviyesi(tohum) })}`
        : zorluk
          ? `${oyunAdi(oyun)} · ${t('zorluk_' + zorluk)}`
          : oyunAdi(oyun),
  });
  document.getElementById('katilBtn').onclick = () => {
    kanal.gonder('kabul', { oyun, tohum, foto, zorluk });
    odaAc(oyun, tohum, foto, zorluk);
  };
  document.getElementById('redBtn').onclick = () => {
    kanal.gonder('ret', { oyun });
    alan.innerHTML = '';
  };
}

// Ana ekran ve oda dışındaki genel mesajlar
function anaMesajlar(tip, veri) {
  if (tip === 'hesapSilindi') return partnerHesabiSildi();
  if (tip === 'eslesmeBitti') return partnerEslesmeyiBitirdi();
  if (tip === 'davet' && ekranAdi === 'ana') davetGoster(veri.oyun, veri.tohum, veri.foto, veri.zorluk);
  if (tip === 'davet' && ['liderlik', 'album', 'sorular', 'profil', 'bahce', 'soru', 'kapsul', 'magaza'].includes(ekranAdi)) bekleyenDavet = veri;
  if (tip === 'gunluk') gunlukMesaj(veri);
  if (tip === 'magaza') {
    const haber = magazaMesaj(veri);
    if (haber) gunlukMesaj({ tur: 'esya', metin: haber });
    if (ekranAdi === 'ana' && veri.secimler) gunlukAnaEkran();
  }
  // Partner profil fotoğrafını değiştirdiyse ana ekranı tazele
  if (tip === 'profilDegisti') {
    profilYolu = veri.yol || null;
    if (ekranAdi === 'ana') anaEkran(aktifCiftId, profilYolu);
  }
  if (tip === 'ret' || tip === 'odadanCikti') bekleyenDavet = null;
  if (tip === 'kabul' && ekranAdi === 'ana') odaAc(veri.oyun, veri.tohum, veri.foto, veri.zorluk);
  if (tip === 'ret' && ekranAdi === 'ana') {
    document.getElementById('davetAlani').innerHTML = '';
    document.getElementById('hata').textContent = t('reddedildi', { ad: partnerAdi });
  }
  if (tip === 'tekrarIstek') tekrarIstegiGeldi(veri);
  if (tip === 'tekrarKabul' && ekranAdi === 'bitis') tekrarBaslat(veri.tohum, veri.foto);
  if (tip === 'bitistenCikti') partnerBitistenAyrildi();
  if (tip === 'odadanCikti' && ekranAdi === 'oda') {
    odadanCik(false).then(() => {
      document.getElementById('hata').textContent = t('partnerCikti', { ad: partnerAdi });
    });
  }
}

// ---------------------------------------------------------
// Sorularım: "Beni Ne Kadar Tanıyorsun?" için kendi soruları
// ---------------------------------------------------------

async function sorularEkrani() {
  if (!premium) return premiumTanitim('soru');
  ciz(
    `
    <h2>${t('sorularimBaslik')}</h2>
    <p class="alt" id="sorularAciklama"></p>
    <form id="soruForm" class="soru-form">
      <input id="soruMetni" maxlength="${SORU_UZUNLUK}" placeholder="${t('soruYaz')}" autocomplete="off" />
      <div class="sik-izgara">
        ${[1, 2, 3, 4]
          .map(
            (n) =>
              `<input class="sik-girdi" maxlength="${SIK_UZUNLUK}" placeholder="${t(n <= 2 ? 'sikN' : 'sikIstege', { n })}" autocomplete="off" />`,
          )
          .join('')}
      </div>
      <button id="soruEkleBtn" type="submit">${t('soruEkle')}</button>
    </form>
    <p id="hata" class="hata"></p>
    <p id="soruSayi" class="alt kucuk"></p>
    <ul id="soruListesi" class="soru-listesi"><li class="liste-bilgi">${t('bekleyin')}</li></ul>
    <p id="partnerSoru" class="alt kucuk"></p>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    sorularEkrani,
  );
  ekranAdi = 'sorular';
  ekran.querySelector('.kart').classList.add('sorular');
  document.getElementById('sorularAciklama').textContent = t('sorularimAciklama', { ad: partnerAdi });
  document.getElementById('geriBtn').onclick = () => anaEkran(aktifCiftId);

  let benimkiler = [];
  const yenile = async () => {
    let liste = [];
    try {
      liste = await ozelSorulariListele(aktifCiftId);
    } catch (hata) {
      hataGoster(hata);
    }
    if (ekranAdi !== 'sorular') return;
    benimkiler = liste.filter((q) => q.yazan === benimId).reverse(); // en yeni üstte
    const onun = liste.length - benimkiler.length;
    document.getElementById('soruSayi').textContent = t('soruSayi', { n: benimkiler.length, max: OZEL_SORU_SINIRI });
    document.getElementById('partnerSoru').textContent = onun ? t('partnerSoruSayisi', { ad: partnerAdi, n: onun }) : '';
    document.getElementById('soruEkleBtn').disabled = benimkiler.length >= OZEL_SORU_SINIRI;
    listeyiCiz();
  };

  const listeyiCiz = () => {
    const ul = document.getElementById('soruListesi');
    ul.innerHTML = '';
    if (!benimkiler.length) {
      ul.innerHTML = `<li class="liste-bilgi">${t('sorularimBos')}</li>`;
      return;
    }
    for (const q of benimkiler) {
      const li = document.createElement('li');
      li.className = 'soru-satir';
      const metin = document.createElement('div');
      const baslik = document.createElement('strong');
      baslik.textContent = q.soru; // kullanıcı metni: sadece textContent
      const siklar = document.createElement('small');
      siklar.textContent = q.siklar.join(' · ');
      metin.append(baslik, siklar);
      const sil = document.createElement('button');
      sil.className = 'soru-sil';
      sil.textContent = '×';
      sil.setAttribute('aria-label', t('soruSil'));
      sil.onclick = async () => {
        if (!sil.classList.contains('emin')) {
          sil.classList.add('emin');
          sil.textContent = t('silEmin');
          setTimeout(() => {
            if (sil.isConnected && !sil.disabled) {
              sil.classList.remove('emin');
              sil.textContent = '×';
            }
          }, 3000);
          return;
        }
        sil.disabled = true;
        try {
          await ozelSoruSil(q.id);
          await yenile();
        } catch (hata) {
          hataGoster(hata);
          sil.disabled = false;
        }
      };
      li.append(metin, sil);
      ul.append(li);
    }
  };

  document.getElementById('soruForm').onsubmit = (e) => {
    e.preventDefault();
    const btn = document.getElementById('soruEkleBtn');
    islem(btn, async () => {
      const temiz = (v) => v.trim().replace(/\s+/g, ' ');
      const soru = temiz(document.getElementById('soruMetni').value);
      const siklar = [...document.querySelectorAll('.sik-girdi')].map((g) => temiz(g.value)).filter(Boolean);
      if (soru.length < 3 || siklar.length < 2) throw new Error(t('hataSoru'));
      await ozelSoruEkle(aktifCiftId, benimId, soru, siklar);
      document.getElementById('soruForm').reset();
      document.getElementById('hata').textContent = '';
      await yenile();
      document.getElementById('soruMetni')?.focus();
    });
  };

  await yenile();
}

// ---------------------------------------------------------
// Albüm: çiftin ortak fotoğrafları (premium)
// ---------------------------------------------------------

// Premium olmayan çifte gösterilen tanıtım: hangi özellikten gelindiyse onu öne çıkarır
function premiumTanitim(nereden) {
  const soru = nereden === 'soru';
  ciz(
    `
    <div class="kalp">${soru ? '✏️' : '📷'}</div>
    <h2>${t(soru ? 'soruPremiumBaslik' : 'premiumBaslik')}</h2>
    <p class="alt">${t(soru ? 'soruPremiumAciklama' : 'premiumAciklama')}</p>
    <ul class="premium-liste">
      <li>📷 ${t('premiumAlbum')}</li>
      <li>✏️ ${t('premiumSorular')}</li>
      <li>🌸 ${t('premiumTohum')}</li>
      <li>💌 ${t('premiumMektup')}</li>
      <li>💞 ${t('premiumIkiniz')}</li>
    </ul>
    <button disabled>${t('premiumYakinda')}</button>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    () => premiumTanitim(nereden),
  );
  ekranAdi = 'album'; // sıralama/albüm gibi: gelen davet ana ekrana dönünce gösterilir
  document.getElementById('geriBtn').onclick = () => (nereden === 'magaza' ? magazaEkrani() : anaEkran(aktifCiftId));
}

async function albumEkrani() {
  if (!premium) return premiumTanitim('album');

  ciz(
    `
    <h2>${t('albumBaslik')}</h2>
    <p class="alt">${t('albumAciklama')}</p>
    <p id="albumSayi" class="alt kucuk"></p>
    <label class="dugme" id="ekleEtiket">
      <input id="fotoDosya" type="file" accept="image/*" multiple hidden />
      <span>${t('fotoEkle')}</span>
    </label>
    <div id="albumIzgara" class="foto-izgara"><p class="liste-bilgi">${t('bekleyin')}</p></div>
    <p id="hata" class="hata"></p>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    albumEkrani,
  );
  ekranAdi = 'album';
  ekran.querySelector('.kart').classList.add('album');
  document.getElementById('geriBtn').onclick = () => anaEkran(aktifCiftId);

  const dosyaKutusu = document.getElementById('fotoDosya');
  const etiket = document.getElementById('ekleEtiket');
  let liste = [];

  const yenile = async () => {
    try {
      liste = await albumListele(aktifCiftId);
    } catch (hata) {
      hataGoster(hata);
      liste = [];
    }
    if (ekranAdi !== 'album') return;
    albumuCiz();
  };

  const albumuCiz = () => {
    const izgara = document.getElementById('albumIzgara');
    if (!izgara) return;
    document.getElementById('albumSayi').textContent = t('albumSayi', { n: liste.length, max: ALBUM_SINIRI });
    const dolu = liste.length >= ALBUM_SINIRI;
    etiket.classList.toggle('kapali', dolu);
    dosyaKutusu.disabled = dolu;
    izgara.innerHTML = '';
    if (!liste.length) {
      izgara.innerHTML = `<p class="liste-bilgi">${t('albumBos')}</p>`;
      return;
    }
    for (const f of liste) {
      const kutu = document.createElement('div');
      kutu.className = 'foto-kutu';
      const img = document.createElement('img');
      img.src = f.url;
      img.alt = '';
      img.loading = 'lazy';
      // Silmek için iki dokunuş: önce "Sil?" görünür, sonra silinir
      const sil = document.createElement('button');
      sil.className = 'foto-sil';
      sil.textContent = '×';
      sil.setAttribute('aria-label', t('fotoSil'));
      sil.onclick = async () => {
        if (!sil.classList.contains('emin')) {
          sil.classList.add('emin');
          sil.textContent = t('silEmin');
          setTimeout(() => {
            if (sil.isConnected && sil.classList.contains('emin') && !sil.disabled) {
              sil.classList.remove('emin');
              sil.textContent = '×';
            }
          }, 3000);
          return;
        }
        sil.disabled = true;
        try {
          await fotografSil(f.yol);
          await yenile();
        } catch (hata) {
          hataGoster(hata);
          sil.disabled = false;
        }
      };
      kutu.append(img, sil);
      izgara.append(kutu);
    }
    if (dolu) document.getElementById('hata').textContent = t('albumDolu');
  };

  dosyaKutusu.onchange = async () => {
    const dosyalar = [...dosyaKutusu.files].slice(0, ALBUM_SINIRI - liste.length);
    dosyaKutusu.value = '';
    if (!dosyalar.length) return;
    const yazi = etiket.querySelector('span');
    etiket.classList.add('kapali');
    document.getElementById('hata').textContent = '';
    let hataVar = null;
    for (let i = 0; i < dosyalar.length; i++) {
      yazi.textContent = t('yukleniyorSayi', { i: i + 1, n: dosyalar.length });
      try {
        await fotografEkle(aktifCiftId, dosyalar[i]);
      } catch (hata) {
        hataVar = hata;
      }
    }
    if (ekranAdi !== 'album') return;
    yazi.textContent = t('fotoEkle');
    etiket.classList.remove('kapali');
    await yenile();
    if (hataVar) {
      document.getElementById('hata').textContent = t(
        String(hataVar.message).includes('resim-degil') ? 'hataResimDosya' : 'hataYukleme',
      );
    }
  };

  await yenile();
}

// ---------------------------------------------------------
// Çift profili: ortak fotoğraf ve çift kodu (sıralamada herkese görünür)
// ---------------------------------------------------------

function ciftAdi() {
  return `${benimAdim} & ${partnerAdi}`;
}

function profilEkrani() {
  ciz(
    `
    <h2>${t('ciftProfili')}</h2>
    <div id="profilOnizleme" class="profil-onizleme"></div>
    <p class="cift-adi" id="profilAd"></p>
    <label class="dugme" id="profilEtiket">
      <input id="profilDosya" type="file" accept="image/*" hidden />
      <span>${t(profilYolu ? 'profilDegistir' : 'profilSec')}</span>
    </label>
    ${profilYolu ? `<button id="profilKaldirBtn" class="ikincil">${t('profilKaldir')}</button>` : ''}
    <p class="alt kucuk">${t('profilUyari')}</p>
    <p id="hata" class="hata"></p>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    profilEkrani,
  );
  ekranAdi = 'profil';
  ekran.querySelector('.kart').classList.add('profil');
  document.getElementById('profilOnizleme').append(avatar(profilYolu, ciftAdi(), 'dev'));
  document.getElementById('profilAd').textContent = ciftAdi();
  document.getElementById('geriBtn').onclick = () => anaEkran(aktifCiftId);

  const etiket = document.getElementById('profilEtiket');
  const dosya = document.getElementById('profilDosya');
  dosya.onchange = async () => {
    const f = dosya.files[0];
    dosya.value = '';
    if (!f) return;
    etiket.classList.add('kapali');
    etiket.querySelector('span').textContent = t('bekleyin');
    try {
      profilYolu = await profilYukle(aktifCiftId, f, profilYolu);
      kanal.gonder('profilDegisti', { yol: profilYolu });
      profilEkrani();
    } catch (hata) {
      etiket.classList.remove('kapali');
      etiket.querySelector('span').textContent = t(profilYolu ? 'profilDegistir' : 'profilSec');
      document.getElementById('hata').textContent = String(hata.message).includes('resim-degil')
        ? t('hataResimDosya')
        : String(hata.message).includes('kapalı') || String(hata.message).includes('row-level')
          ? t('profilKapali')
          : t('hataYukleme');
    }
  };
  const kaldir = document.getElementById('profilKaldirBtn');
  if (kaldir) {
    kaldir.onclick = (e) =>
      islem(e.target, async () => {
        await profilKaldir(profilYolu);
        profilYolu = null;
        kanal.gonder('profilDegisti', { yol: null });
        profilEkrani();
      });
  }
}

// ---------------------------------------------------------
// Sıralama: haftalık ve tüm zamanlar
// ---------------------------------------------------------

async function liderlikEkrani(donem) {
  ciz(
    `
    <h2>${t('siralamaBaslik')}</h2>
    <div class="sekmeler" role="tablist">
      <button role="tab" class="sekme" data-donem="hafta" aria-selected="${donem === 'hafta'}">${t('haftalik')}</button>
      <button role="tab" class="sekme" data-donem="tum" aria-selected="${donem === 'tum'}">${t('tumZamanlar')}</button>
    </div>
    <ol id="liste" class="liste"><li class="liste-bilgi">${t('bekleyin')}</li></ol>
    <p class="alt kucuk">${donem === 'hafta' ? t('haftaSifirlanir') : ''}</p>
    <p id="hata" class="hata"></p>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    () => liderlikEkrani(donem),
  );
  ekranAdi = 'liderlik';
  ekran.querySelector('.kart').classList.add('liderlik');
  document.getElementById('geriBtn').onclick = () => anaEkran(aktifCiftId);
  document.querySelectorAll('.sekme').forEach((btn) => {
    btn.onclick = () => btn.dataset.donem !== donem && liderlikEkrani(btn.dataset.donem);
  });

  const { data: satirlar, error } = await supabase.rpc('liderlik', { p_donem: donem });
  const liste = document.getElementById('liste');
  if (!liste || ekranAdi !== 'liderlik') return; // bu arada başka ekrana geçildi
  if (error) {
    liste.innerHTML = '';
    return hataGoster(error);
  }

  liste.innerHTML = '';
  if (!satirlar.length) {
    liste.innerHTML = `<li class="liste-bilgi">${t('siralamaBos')}</li>`;
    return;
  }
  let oncekiSira = 0;
  for (const s of satirlar) {
    // İlk 50'nin dışındaysak araya "…" koy
    if (s.sira > oncekiSira + 1) {
      const bosluk = document.createElement('li');
      bosluk.className = 'liste-bilgi';
      bosluk.textContent = '…';
      liste.append(bosluk);
    }
    oncekiSira = s.sira;
    const li = document.createElement('li');
    li.className = 'satir' + (s.biz ? ' biz' : '') + (s.sira <= 3 ? ` ilk${s.sira}` : '');
    const sira = document.createElement('span');
    sira.className = 'sira';
    sira.textContent = s.sira <= 3 ? ['🥇', '🥈', '🥉'][s.sira - 1] : s.sira;
    const ad = document.createElement('span');
    ad.className = 'cift';
    const adMetni = document.createElement('span');
    adMetni.textContent = s.cift_adi; // kullanıcıların yazdığı isimler: sadece textContent
    const kod = document.createElement('small');
    kod.textContent = s.etiket ? `#${s.etiket}` : '';
    ad.append(adMetni, kod);
    const yildiz = document.createElement('span');
    yildiz.className = 'yildiz';
    yildiz.textContent = t('yildizKisa', { n: s.yildiz });
    li.append(sira, avatar(s.profil, s.cift_adi), ad, yildiz);
    // Başkasının fotoğrafını şikâyet et (iki dokunuş)
    if (s.profil && !s.biz) {
      const sik = document.createElement('button');
      sik.className = 'sikayet';
      sik.textContent = '⚑';
      sik.title = t('sikayetEt');
      sik.setAttribute('aria-label', t('sikayetEt'));
      sik.onclick = async () => {
        if (!sik.classList.contains('emin')) {
          sik.classList.add('emin');
          sik.textContent = t('sikayetEmin');
          setTimeout(() => {
            if (sik.isConnected && !sik.disabled) {
              sik.classList.remove('emin');
              sik.textContent = '⚑';
            }
          }, 3000);
          return;
        }
        sik.disabled = true;
        try {
          await profilSikayet(s.etiket);
          sik.textContent = '✓';
          sik.title = t('sikayetAlindi');
        } catch (hata) {
          hataGoster(hata);
          sik.disabled = false;
        }
      };
      li.append(sik);
    }
    liste.append(li);
  }
  if (!satirlar.some((s) => s.biz)) {
    const bilgi = document.createElement('li');
    bilgi.className = 'liste-bilgi';
    bilgi.textContent = t('biziYok');
    liste.append(bilgi);
  }
  liste.querySelector('.biz')?.scrollIntoView({ block: 'nearest' });
}

// ---------------------------------------------------------
// 4. Oyun odası
// ---------------------------------------------------------

async function odaAc(oyun, tohum, foto = null, zorluk = null) {
  clearInterval(bekleyici);
  aktifOyun = { oyun, tohum, foto, zorluk };
  // Başlangıç saati sunucuda tutulur (yıldız hilesine karşı). İki taraf da çağırır, ilki geçerli.
  // Zorluk da kaydedilir: yıldız değerini sunucu belirler
  supabase
    .rpc('oturum_baslat', {
      p_oyun: oyun,
      p_oturum: String(tohum),
      p_zorluk: ['puzzle', 'labirent', 'kayik', 'bomba', 'yolcu'].includes(oyun) ? zorluk || 'kolay' : null,
    })
    .then(() => {});
  tekrar = { benimTohum: null, partnerTohum: null, benimFoto: null, partnerFoto: null, partnerGitti: false };
  sohbetOdada(true);
  ekranAdi = 'oda';
  sonEkran = null;
  ekran.innerHTML = `<button class="cik-btn" id="odaCikBtn">${t('odadanCik')}</button>`;
  document.body.classList.add('odada'); // ses düğmeleri sol üste, sohbetin yanına
  muzikKis(true);
  document.getElementById('odaCikBtn').onclick = () => odadanCik(true);

  // Oyun kodu sadece gerektiğinde yüklenir
  let odaBaslat;
  try {
    ({ odaBaslat } = await import('./oda.js'));
  } catch (hata) {
    return odaYuklenemedi(hata);
  }
  // Albümden seçilen fotoğrafın geçici bağlantısı (alınamazsa puzzle rastgele fotoğrafa döner)
  let fotoUrl = null;
  if (foto) fotoUrl = await fotografBaglantisi(foto).catch(() => null);
  // Çiftin takımyıldızı oyun ekranının üstüne binmesin: gizle, bir kare çizilsin, sonra gökyüzünü durdur
  const gokSahnesi = await gokyuzuHazir;
  gokSahnesi.ciftKatmani?.setVisible(false);
  await new Promise((coz) => setTimeout(coz, 60));
  gokyuzu.pause();
  try {
    odaDurumu = await odaBaslat('oda', oyun, {
    kanal,
    benimId,
    partnerId,
    partnerAdi,
    tohum,
    ciftId: aktifCiftId,
    premium,
    zorluk,
    fotoUrl,
    bitti: oyunBitti,
  });
  } catch (hata) {
    gokyuzu.resume();
    odaYuklenemedi(hata);
  }
}

// Site yeni sürümle yayınlanınca, önceden açık kalmış sekme eski oyun dosyalarını bulamaz.
// Böyle olursa sayfayı bir kez kendiliğinden yenile (yeni dosyalar gelir); yine olmazsa düğme göster.
function odaYuklenemedi(hata) {
  console.error('Oyun yüklenemedi', hata);
  if (ekranAdi !== 'oda' || document.querySelector('.oda-hata')) return;
  const son = Number(sessionStorage.getItem('ctyYenilendi')) || 0;
  const yenile = () => {
    sessionStorage.setItem('ctyYenilendi', String(Date.now()));
    location.reload();
  };
  ekran.insertAdjacentHTML(
    'beforeend',
    `<div class="kart oda-hata"><p>${t('odaYuklenemedi')}</p><button id="odaYenileBtn">${t('odaYenile')}</button></div>`,
  );
  document.getElementById('odaYenileBtn').onclick = yenile;
  if (Date.now() - son > 30000) setTimeout(yenile, 1200);
}

// Vite: dinamik yüklenen bir parçanın bağımlılığı bulunamadı (yine eski sürüm) → aynı çözüm
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault();
  odaYuklenemedi(e.payload);
});

// Oyun bitince sonuç kartını göster
function oyunBitti(sureMs, ozet = '', skor = null) {
  if (ekranAdi !== 'oda') return;
  ekranAdi = 'bitis';
  const sn = Math.round(sureMs / 1000);
  const sure = `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
  ekran.innerHTML = `
    <div class="kart bitis">
      <h2>${t('tamamlandi')}</h2>
      <p class="alt">${t('sure', { sure })}</p>
      <p class="alt" id="ozet"></p>
      <p class="yildiz-kazanc" id="yildizKazanc"></p>
      <p class="tekrar-durum" id="tekrarDurum"></p>
      <button id="tekrarBtn">${t('tekrarOyna')}</button>
      <button id="donBtn" class="ikincil">${t('anaEkranaDon')}</button>
    </div>
  `;
  document.getElementById('ozet').textContent = ozet; // isim içerebilir, güvenli ekle
  document.getElementById('tekrarBtn').onclick = tekrarIste;
  // Oyun bittiğinde çıkış partnere "odadan çıktı" diye bildirilmez,
  // ama bitiş ekranında bekliyorsa "tekrar oyna" düğmesi kapansın diye haber verilir
  document.getElementById('donBtn').onclick = () => {
    kanal.gonder('bitistenCikti');
    odadanCik(false);
  };
  // Partner bizden önce bitirip bir şey yaptıysa ekrana yansıt
  tekrarDurumunuCiz();

  // İki Yolcu: bölüm geçildi, ilerleme kaydedilsin (iki oyuncu da çağırır, sunucu bir kez sayar)
  if (aktifOyun.oyun === 'yolcu') {
    const gecilen = yolcuSeviyesi(aktifOyun.tohum);
    yolcuEnYuksek = Math.max(yolcuEnYuksek, gecilen + 1);
  }
  // İlerleme, yıldızdan önce kaydedilir (yıldız eklenince oturum kaydı silinir)
  const ilerleme =
    aktifOyun.oyun === 'yolcu'
      ? supabase
          .rpc('yolcu_ilerle', { p_oturum: String(aktifOyun.tohum) })
          .then(({ data, error }) => {
            if (!error && Number.isInteger(data)) yolcuEnYuksek = Math.max(yolcuEnYuksek, data);
          })
          .catch(() => {})
      : Promise.resolve();

  // Gökyüzüne yıldız ekle (iki oyuncu da çağırır, veritabanı tek yıldız tutar)
  const oyunAdiKayit = aktifOyun.oyun;
  const oturumKayit = String(aktifOyun.tohum);
  yildizSozu = ilerleme
    .then(() => supabase.rpc('yildiz_ekle', {
      p_oyun: oyunAdiKayit,
      p_oturum: oturumKayit,
      p_sure_ms: Math.round(sureMs),
      p_skor: Number.isInteger(skor) ? skor : null,
    }))
    .then(({ data, error }) => {
      // Kurallara uymayan oyun (çok kısa, günlük sınır...) yıldız vermez: data boş gelir
      if (!error && data?.id) {
        yeniYildizId = data.id;
        yeniYildizDeger = data.deger || 1;
        const kutu = document.getElementById('yildizKazanc');
        if (kutu && ekranAdi === 'bitis') kutu.textContent = t('yildizKazanc', { n: yeniYildizDeger });
      }
    });
}

// ---------------------------------------------------------
// Tekrar oyna: ana ekrana dönmeden aynı oyunun yeni turunu başlatır
// ---------------------------------------------------------

function tekrarIste() {
  if (tekrar.partnerGitti || tekrar.benimTohum) return;
  // Partner zaten istediyse bu bir kabuldür: onun turuyla başla
  if (tekrar.partnerTohum) {
    kanal.gonder('tekrarKabul', { tohum: tekrar.partnerTohum, foto: tekrar.partnerFoto });
    return tekrarBaslat(tekrar.partnerTohum, tekrar.partnerFoto);
  }
  tekrar.benimTohum = aktifOyun.oyun === 'yolcu' ? yolcuTohumu(yolcuSeviyesi(aktifOyun.tohum) + 1) : Math.floor(Math.random() * 1e9);
  tekrar.benimFoto = siradakiAlbumFotografi();
  kanal.gonder('tekrarIstek', { oyun: aktifOyun.oyun, tohum: tekrar.benimTohum, foto: tekrar.benimFoto });
  tekrarDurumunuCiz();
}

// Albümden oynandıysa yeni turda albümden başka bir fotoğraf; değilse rastgele fotoğraf
function siradakiAlbumFotografi() {
  if (!aktifOyun?.foto) return null;
  const liste = (albumOnbellegi(aktifCiftId) || []).filter((f) => f.yol !== aktifOyun.foto);
  if (!liste.length) return aktifOyun.foto;
  return liste[Math.floor(Math.random() * liste.length)].yol;
}

function tekrarIstegiGeldi({ oyun, tohum, foto = null }) {
  // Sadece aynı oyunun bitişindeyken (ya da efekt bitmek üzereyken) geçerli
  if (!aktifOyun || oyun !== aktifOyun.oyun) return;
  if (ekranAdi !== 'bitis' && ekranAdi !== 'oda') return;
  tekrar.partnerTohum = tohum;
  tekrar.partnerFoto = foto;
  if (ekranAdi === 'bitis' && !tekrar.benimTohum) sesCal('davet');
  // İkimiz aynı anda bastıysak: iki taraf da küçük tohumu (ve onun fotoğrafını) seçer, ek mesaj gerekmez
  if (ekranAdi === 'bitis' && tekrar.benimTohum) {
    return tekrar.benimTohum < tohum
      ? tekrarBaslat(tekrar.benimTohum, tekrar.benimFoto)
      : tekrarBaslat(tohum, foto);
  }
  if (ekranAdi === 'bitis') tekrarDurumunuCiz();
}

function partnerBitistenAyrildi() {
  if (ekranAdi !== 'bitis' && ekranAdi !== 'oda') return;
  tekrar.partnerGitti = true;
  if (ekranAdi === 'bitis') tekrarDurumunuCiz();
}

// İki Yolcu'da "tekrar oyna" bir sonraki bölümü açar
function tekrarYazisi() {
  return aktifOyun?.oyun === 'yolcu' ? t('yolcuSonraki') : t('tekrarOyna');
}

function tekrarDurumunuCiz() {
  const btn = document.getElementById('tekrarBtn');
  const durum = document.getElementById('tekrarDurum');
  if (!btn || !durum) return;
  durum.classList.remove('istek');
  if (tekrar.partnerGitti) {
    btn.disabled = true;
    btn.textContent = tekrarYazisi();
    durum.textContent = t('partnerDondu', { ad: partnerAdi });
  } else if (tekrar.benimTohum) {
    btn.disabled = true;
    btn.textContent = t('tekrarBekleniyor', { ad: partnerAdi });
    durum.textContent = '';
  } else if (tekrar.partnerTohum) {
    btn.disabled = false;
    btn.textContent = tekrarYazisi();
    durum.textContent = t('tekrarIstiyor', { ad: partnerAdi });
    durum.classList.add('istek');
  } else {
    btn.disabled = false;
    btn.textContent = tekrarYazisi();
    durum.textContent = '';
  }
}

async function tekrarBaslat(tohum, foto = null) {
  if (ekranAdi !== 'bitis') return;
  ekranAdi = 'gecis'; // çift tıklama / çift mesajla iki kez başlamasın
  odaDurumu?.kapat();
  odaDurumu = null;
  const zorluk = aktifOyun.oyun === 'yolcu' ? yolcuZorlugu(yolcuSeviyesi(tohum)) : aktifOyun.zorluk;
  await odaAc(aktifOyun.oyun, tohum, foto, zorluk);
}

async function odadanCik(partnereHaberVer) {
  if (partnereHaberVer) kanal.gonder('odadanCikti');
  odaDurumu?.kapat();
  odaDurumu = null;
  gokyuzu.resume();
  muzikKis(false);
  await anaEkran(aktifCiftId);
}

// ---------------------------------------------------------
// Eşleşmeyi bitirme: veriler 30 gün saklanır, aynı iki kişi tekrar eşleşirse geri gelir
// ---------------------------------------------------------

document.addEventListener('click', (e) => {
  if (e.target.closest?.('.eslesme-bitir-btn')) eslesmeBitirEkrani();
});

function eslesmeBitirEkrani() {
  ekranAdi = 'eslesmeBitir';
  sohbetGorunur(false);
  ciz(
    `
    <h2>${t('eslesmeBitirBaslik')}</h2>
    <p class="alt" id="eslesmeBitirAciklama"></p>
    <ul class="hesap-sil-liste">
      <li>${t('eslesmeBitirMadde1')}</li>
      <li id="eslesmeBitirMadde2"></li>
      <li>${t('eslesmeBitirMadde3')}</li>
    </ul>
    <button id="eslesmeBitirBtn" class="tehlike">${t('eslesmeBitirDugme')}</button>
    <p id="hata" class="hata" aria-live="polite"></p>
    <button id="vazgecBtn" class="metin-btn">${t('vazgec')}</button>
  `,
    eslesmeBitirEkrani,
  );
  // Partnerin adı kullanıcı yazısı: textContent ile
  document.getElementById('eslesmeBitirAciklama').textContent = t('eslesmeBitirAciklama', { ad: partnerAdi });
  document.getElementById('eslesmeBitirMadde2').textContent = t('eslesmeBitirMadde2', { ad: partnerAdi });
  document.getElementById('vazgecBtn').onclick = () => yonlendir();
  document.getElementById('eslesmeBitirBtn').onclick = (e) => islem(e.currentTarget, eslesmeyiBitir);
}

async function eslesmeyiBitir() {
  const { error } = await supabase.rpc('eslesmeyi_bitir');
  if (error) throw error;
  try {
    kanal?.gonder('eslesmeBitti');
    await new Promise((coz) => setTimeout(coz, 300));
  } catch {
    /* partner kapalıysa bir dahaki girişinde görür */
  }
  await eslesmeyiYereldeKapat();
  ayrilikEkrani(t('eslesmeBittiBen', { ad: partnerAdi }));
}

// Partner eşleşmeyi bitirdi (açıkken haber geldi)
async function partnerEslesmeyiBitirdi() {
  await eslesmeyiYereldeKapat();
  ayrilikEkrani(t('eslesmeBittiPartner', { ad: partnerAdi }));
}

// Kanal, oda, sohbet ve çiftin yıldızları kapatılır; kullanıcı hesabında kalır
async function eslesmeyiYereldeKapat() {
  sohbetiKapat();
  (await gokyuzuHazir).ciftYildizlariniTemizle();
  odaDurumu?.kapat();
  odaDurumu = null;
  gokyuzu.resume();
  muzikKis(false);
  await kanal?.kapat();
  kanal = null;
  kanalCiftId = null;
  aktifCiftId = null;
  premium = false;
}

function ayrilikEkrani(metin) {
  ekranAdi = 'ayrilik';
  ciz(`
    <h2>${t('partnerSildiBaslik')}</h2>
    <p class="alt" id="ayrilikMetin"></p>
    <p class="alt kucuk">${t('eslesmeBittiGeri')}</p>
    <button id="tamamBtn">${t('tamam')}</button>
  `);
  document.getElementById('ayrilikMetin').textContent = metin;
  document.getElementById('tamamBtn').onclick = () => setTimeout(yonlendir, 200);
}

// Eşleşme ekranında: son 30 günde biten eşleşme varsa barışma hatırlatması
async function ayrilikBilgisiGoster() {
  try {
    const { data } = await supabase.rpc('son_ayrilik');
    const a = Array.isArray(data) ? data[0] : data;
    const kutu = document.getElementById('ayrilikBilgi');
    if (!a || !kutu) return;
    kutu.innerHTML = `<div class="ayrilik-kutu"><span aria-hidden="true">💞</span><p></p></div>`;
    kutu.querySelector('p').textContent = t('ayrilikBilgi', { ad: a.partner_ad || '?', gun: a.kalan_gun });
  } catch {
    /* bilgi gösterilemezse önemli değil */
  }
}

// Süresi dolan ayrılıkların fotoğraflarını silen sunucu fonksiyonu: cihaz başına günde bir kez
function gunlukTemizlik() {
  try {
    const bugun = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem('ctyTemizlik') === bugun) return;
    localStorage.setItem('ctyTemizlik', bugun);
    supabase.functions.invoke('temizlik').catch(() => {});
  } catch {
    /* önemli değil */
  }
}

// ---------------------------------------------------------
// Hesap silme (Google Play şartı): hesabı ve bağlı bütün verileri kalıcı siler
// ---------------------------------------------------------

document.addEventListener('click', (e) => {
  if (e.target.closest?.('.hesap-sil-btn')) hesapSilEkrani();
});

function hesapSilEkrani() {
  ekranAdi = 'hesapSil';
  const onay = t('hesapSilOnayKelime');
  ciz(
    `
    <h2>${t('hesapSilBaslik')}</h2>
    <p class="alt">${t('hesapSilAciklama')}</p>
    <ul class="hesap-sil-liste">
      <li>${t('hesapSilMadde1')}</li>
      <li>${t('hesapSilMadde2')}</li>
      <li>${t('hesapSilMadde3')}</li>
    </ul>
    <p class="hesap-sil-uyari">${t('hesapSilGeriAlinamaz')}</p>
    <label for="hesapSilOnay" class="alt">${t('hesapSilYaz', { kelime: onay })}</label>
    <input id="hesapSilOnay" autocomplete="off" autocapitalize="characters" placeholder="${onay}" />
    <button id="hesapSilBtn" class="tehlike">${t('hesapSilDugme')}</button>
    <p id="hata" class="hata" aria-live="polite"></p>
    <button id="vazgecBtn" class="metin-btn">${t('vazgec')}</button>
  `,
    hesapSilEkrani,
  );
  const girdi = document.getElementById('hesapSilOnay');
  girdi.oninput = () => (document.getElementById('hata').textContent = '');
  document.getElementById('vazgecBtn').onclick = () => {
    if (location.hash === '#hesap-sil') history.replaceState(null, '', location.pathname);
    yonlendir();
  };
  document.getElementById('hesapSilBtn').onclick = (e) => {
    const yazilan = girdi.value.trim().toLocaleUpperCase('tr');
    if (yazilan !== onay.toLocaleUpperCase('tr')) {
      document.getElementById('hata').textContent = t('hesapSilYanlis', { kelime: onay });
      girdi.focus();
      return;
    }
    islem(e.currentTarget, hesabiSil);
  };
}

async function hesabiSil() {
  const ciftId = aktifCiftId || (await supabase.rpc('aktif_cift_id')).data;
  // 1) Çiftin fotoğraf dosyaları (albüm ve profil) depodan silinir
  if (ciftId) {
    for (const kova of ['album', 'profil']) {
      try {
        const { data } = await supabase.storage.from(kova).list(ciftId, { limit: 1000 });
        const yollar = (data || []).filter((d) => d.name && d.id).map((d) => `${ciftId}/${d.name}`);
        if (yollar.length) await supabase.storage.from(kova).remove(yollar);
      } catch (hata) {
        console.warn('Dosyalar silinemedi', kova, hata);
      }
    }
  }
  // 2) Partner açıksa haberi olsun
  try {
    kanal?.gonder('hesapSilindi');
    await new Promise((coz) => setTimeout(coz, 300));
  } catch {
    /* önemli değil */
  }
  // 3) Hesap ve ona bağlı bütün kayıtlar sunucuda silinir
  const { error } = await supabase.rpc('hesabi_sil');
  if (error) throw error;

  // 4) Uygulamayı temizle
  sohbetiKapat();
  (await gokyuzuHazir).ciftYildizlariniTemizle();
  odaDurumu?.kapat();
  odaDurumu = null;
  await kanal?.kapat();
  kanal = null;
  kanalCiftId = null;
  aktifCiftId = null;
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  if (location.hash === '#hesap-sil') history.replaceState(null, '', location.pathname);
  ekranAdi = 'silindi';
  ciz(`
    <h2>${t('hesapSilindiBaslik')}</h2>
    <p class="alt">${t('hesapSilindiAciklama')}</p>
    <button id="tamamBtn">${t('tamam')}</button>
  `);
  document.getElementById('tamamBtn').onclick = girisEkrani;
}

// Partner hesabını sildi: eşleşme bitti, eşleşme ekranına dön
async function partnerHesabiSildi() {
  sohbetiKapat();
  (await gokyuzuHazir).ciftYildizlariniTemizle();
  odaDurumu?.kapat();
  odaDurumu = null;
  gokyuzu.resume();
  muzikKis(false);
  await kanal?.kapat();
  kanal = null;
  kanalCiftId = null;
  aktifCiftId = null;
  ekranAdi = 'partnerSildi';
  ciz(`
    <h2>${t('partnerSildiBaslik')}</h2>
    <p class="alt" id="partnerSildiMetin"></p>
    <button id="tamamBtn">${t('tamam')}</button>
  `);
  document.getElementById('partnerSildiMetin').textContent = t('partnerSildiAciklama', { ad: partnerAdi });
  // Silme sunucuda bitsin diye kısa bekleyip yönlendir
  document.getElementById('tamamBtn').onclick = () => setTimeout(yonlendir, 300);
}

async function cikisYap() {
  sohbetiKapat();
  (await gokyuzuHazir).ciftYildizlariniTemizle();
  odaDurumu?.kapat();
  odaDurumu = null;
  gokyuzu.resume();
  await kanal?.kapat();
  kanal = null;
  kanalCiftId = null;
  ekranAdi = '';
  await supabase.auth.signOut();
  girisEkrani();
}

// ---------------------------------------------------------
// Başlat
// ---------------------------------------------------------

yonlendir().catch((hata) => {
  girisEkrani();
  hataGoster(hata);
});
