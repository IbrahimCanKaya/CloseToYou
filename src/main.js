import './style.css';
import { baslatGokyuzu } from './gokyuzu.js';
import { supabase } from './supabase.js';
import { t, dil, dilDegistir, hataMetni } from './dil.js';

baslatGokyuzu('oyun');

const ekran = document.getElementById('ekran');
let bekleyici = null; // partner beklerken çalışan zamanlayıcı
let sonEkran = null; // dil değişince aynı ekranı yeniden çizmek için

// ---------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------

function ciz(html, ekranFonksiyonu) {
  clearInterval(bekleyici);
  bekleyici = null;
  sonEkran = ekranFonksiyonu;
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

async function yonlendir() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return girisEkrani();

  const { data: ciftId, error } = await supabase.rpc('aktif_cift_id');
  if (error) throw error;
  if (!ciftId) return eslesmeEkrani();
  return anaEkran(ciftId);
}

// ---------------------------------------------------------
// 1. Giriş ekranı
// ---------------------------------------------------------

function girisEkrani() {
  ciz(
    `
    <h1>CloseToYou</h1>
    <p class="alt">${t('slogan')}</p>
    <input id="eposta" type="email" placeholder="${t('eposta')}" autocomplete="email" />
    <input id="sifre" type="password" placeholder="${t('sifre')}" autocomplete="current-password" />
    <button id="girisBtn">${t('girisYap')}</button>
    <button id="kayitBtn" class="ikincil">${t('kayitOl')}</button>
    <p id="hata" class="hata"></p>
  `,
    girisEkrani,
  );

  const bilgiler = () => {
    const email = document.getElementById('eposta').value.trim();
    const password = document.getElementById('sifre').value;
    if (!email || !password) throw new Error(t('hataBos'));
    return { email, password };
  };

  document.getElementById('girisBtn').onclick = (e) =>
    islem(e.target, async () => {
      const { error } = await supabase.auth.signInWithPassword(bilgiler());
      if (error) throw error;
      await yonlendir();
    });

  document.getElementById('kayitBtn').onclick = (e) =>
    islem(e.target, async () => {
      const { data, error } = await supabase.auth.signUp(bilgiler());
      if (error) throw error;
      // E-posta onayı açıksa oturum hemen açılmaz
      if (!data.session) {
        document.getElementById('hata').textContent = t('epostaOnay');
        return;
      }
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

    <div id="kodAlani">
      <button id="kodBtn">${t('kodOlustur')}</button>
    </div>

    <div class="ayrac"><span>${t('veya')}</span></div>

    <input id="kodGir" maxlength="6" placeholder="${t('kodGir')}" autocomplete="off" />
    <button id="eslesBtn">${t('eslesBtn')}</button>

    <p id="hata" class="hata"></p>
    <button id="cikisBtn" class="metin-btn">${t('cikis')}</button>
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
    <p class="alt">${t('koduPaylas')}</p>
    <p class="bekleniyor">${t('partnerBekleniyor')}</p>
  `;
  alan.querySelector('.kod').textContent = kod;

  // Partner kodu girdi mi diye 3 saniyede bir kontrol et
  clearInterval(bekleyici);
  bekleyici = setInterval(async () => {
    const { data: ciftId } = await supabase.rpc('aktif_cift_id');
    if (ciftId) yonlendir();
  }, 3000);
}

// ---------------------------------------------------------
// 3. Ana ekran (şimdilik sadece kiminle bağlı olduğunu gösteriyor)
// ---------------------------------------------------------

async function anaEkran(ciftId) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: cift, error } = await supabase
    .from('ciftler')
    .select('kullanici1, kullanici2')
    .eq('id', ciftId)
    .single();
  if (error) throw error;

  const partnerId = cift.kullanici1 === user.id ? cift.kullanici2 : cift.kullanici1;
  const { data: partner } = await supabase
    .from('kullanicilar')
    .select('ad')
    .eq('id', partnerId)
    .single();

  ciz(
    `
    <div class="kalp">♥</div>
    <h2 id="bagliMetni"></h2>
    <p class="alt">${t('yakinda')}</p>
    <button id="cikisBtn" class="metin-btn">${t('cikis')}</button>
  `,
    () => anaEkran(ciftId),
  );

  // Kullanıcının yazdığı isim innerHTML ile değil textContent ile eklenir (güvenlik)
  document.getElementById('bagliMetni').textContent = t('bagli', { ad: partner?.ad || '?' });
  document.getElementById('cikisBtn').onclick = cikisYap;
}

async function cikisYap() {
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
