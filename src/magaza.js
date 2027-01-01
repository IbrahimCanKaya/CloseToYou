// Kozmetik mağazası: saksılar, gökyüzü temaları, yıldız şekilleri, özel tohumlar.
// Para birimi çiftin yıldızları; harcamak gökyüzünden yıldız silmez. Biri alır, ikisi de kullanır.
import { supabase } from './supabase.js';
import { t, dil } from './dil.js';
import { sesCal } from './ses.js';
import { gokyuzuHazir } from './gokyuzu.js';
import { bitkiSvg } from './bitki.js';

// Fiyatlar sunucuda da aynı (18_magaza.sql → katalog()); geçerli olan sunucudaki.
export const KATALOG = [
  { id: 'saksi_terakota', tip: 'saksi', fiyat: 0, ad: ['Terakota', 'Terracotta'] },
  { id: 'saksi_pembe', tip: 'saksi', fiyat: 20, ad: ['Pembe', 'Pink'] },
  { id: 'saksi_lavanta', tip: 'saksi', fiyat: 20, ad: ['Lavanta', 'Lavender'] },
  { id: 'saksi_mavi', tip: 'saksi', fiyat: 20, ad: ['Gök mavisi', 'Sky blue'] },
  { id: 'saksi_nane', tip: 'saksi', fiyat: 20, ad: ['Nane', 'Mint'] },
  { id: 'saksi_kalpli', tip: 'saksi', fiyat: 40, ad: ['Kalpli', 'Hearts'] },
  { id: 'saksi_yildizli', tip: 'saksi', fiyat: 40, ad: ['Yıldızlı gece', 'Starry night'] },
  { id: 'saksi_altin', tip: 'saksi', fiyat: 60, ad: ['Altın', 'Gold'] },
  { id: 'gok_gece', tip: 'gokyuzu', fiyat: 0, ad: ['Gece', 'Night'], onizleme: 'linear-gradient(180deg,#2b2d42,#2b2d42)' },
  { id: 'gok_gunbatimi', tip: 'gokyuzu', fiyat: 50, ad: ['Gün batımı', 'Sunset'], onizleme: 'linear-gradient(180deg,#2a2340 35%,#b86a7a 80%,#d98f6f)' },
  { id: 'gok_aurora', tip: 'gokyuzu', fiyat: 80, ad: ['Kuzey ışıkları', 'Aurora'], onizleme: 'radial-gradient(120% 40% at 50% 30%,rgba(127,224,184,.55),transparent 60%),linear-gradient(180deg,#0f2236,#1c4a50)' },
  { id: 'gok_sakura', tip: 'gokyuzu', fiyat: 80, ad: ['Sakura', 'Sakura'], onizleme: 'radial-gradient(circle at 30% 70%,#f9b8cf 0 3px,transparent 4px),radial-gradient(circle at 70% 40%,#f9b8cf 0 3px,transparent 4px),linear-gradient(180deg,#35263f,#8a5470)' },
  { id: 'yildiz_dort', tip: 'yildiz', fiyat: 0, ad: ['Klasik', 'Classic'], simge: '✦' },
  { id: 'yildiz_bes', tip: 'yildiz', fiyat: 30, ad: ['Beş köşe', 'Five-point'], simge: '★' },
  { id: 'yildiz_elmas', tip: 'yildiz', fiyat: 45, ad: ['Elmas', 'Diamond'], simge: '◆' },
  { id: 'yildiz_kalp', tip: 'yildiz', fiyat: 60, ad: ['Kalp', 'Heart'], simge: '♥' },
  { id: 'tohum_kalp', tip: 'tohum', premium: true, tur: 6, ad: ['Kalp çiçeği tohumu', 'Heart flower seed'] },
  { id: 'tohum_yildiz', tip: 'tohum', premium: true, tur: 7, ad: ['Yıldız çiçeği tohumu', 'Star flower seed'] },
];
export const VARSAYILAN = { saksi: 'saksi_terakota', gokyuzu: 'gok_gece', yildiz: 'yildiz_dort' };
const SEKMELER = ['saksi', 'gokyuzu', 'yildiz', 'tohum'];

let secimler = {};
let sahip = [];

export function esyaAdi(id) {
  const e = KATALOG.find((k) => k.id === id);
  return e ? e.ad[dil() === 'tr' ? 0 : 1] : id;
}
export function secili(tip) {
  return secimler?.[tip] || VARSAYILAN[tip];
}
export function sahipMi(id) {
  return sahip.includes(id);
}

// Çiftin seçimlerini uygula (gökyüzü teması ve yıldız şekli hemen değişir)
export function secimleriUygula(yeni) {
  secimler = yeni || {};
  gokyuzuHazir.then((s) => {
    s.temaUygula?.(secili('gokyuzu'));
    s.yildizSekliAyarla?.(secili('yildiz'));
  });
}

// Bahçe ekranı için: çiftin aldığı özel tohumlar
export async function sahipOlunanlar() {
  try {
    const { data } = await supabase.rpc('magaza_durum');
    if (data) {
      sahip = data.sahip || [];
      secimler = data.secimler || {};
    }
  } catch {
    /* sorun değil */
  }
  return sahip;
}

let c = null; // { ciz, ana, kanal, ekranAdiAyarla, ekranAdi, hataGoster, premiumTanitim, partnerAdi }
export function magazaBaglam(b) {
  c = b;
}

let sekme = 'saksi';
let durum = null;

export function magazaEkrani() {
  c.ciz(
    `
    <h2>🛍️ ${t('magaza')}</h2>
    <p class="magaza-cuzdan" id="cuzdan">&nbsp;</p>
    <p class="alt kucuk">${t('magazaAciklama')}</p>
    <div class="magaza-sekmeler">${SEKMELER.map((s) => `<button class="magaza-sekme" data-s="${s}">${t('magazaSekme_' + s)}</button>`).join('')}</div>
    <div class="magaza-izgara" id="magazaIzgara"><p class="alt">${t('bekleyin')}</p></div>
    <p id="hata" class="hata"></p>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    magazaEkrani,
  );
  c.ekranAdiAyarla('magaza');
  document.querySelector('#ekran .kart').classList.add('gunluk-kart', 'magaza-kart');
  document.getElementById('geriBtn').onclick = () => c.ana();
  document.querySelectorAll('.magaza-sekme').forEach((b) => {
    b.onclick = () => {
      sekme = b.dataset.s;
      izgaraCiz();
    };
  });
  magazaYukle();
}

export async function magazaYukle() {
  const { data, error } = await supabase.rpc('magaza_durum');
  if (error) return c.hataGoster(error);
  durum = data;
  sahip = data.sahip || [];
  secimleriUygula(data.secimler);
  if (c.ekranAdi() === 'magaza') izgaraCiz();
}

function izgaraCiz() {
  if (!durum) return;
  document.getElementById('cuzdan').textContent = t('magazaCuzdan', { n: durum.cuzdan });
  document.querySelectorAll('.magaza-sekme').forEach((b) => b.classList.toggle('aktif', b.dataset.s === sekme));
  const izgara = document.getElementById('magazaIzgara');
  izgara.innerHTML = '';
  KATALOG.filter((k) => k.tip === sekme).forEach((k) => izgara.append(esyaKarti(k)));
  if (sekme === 'tohum') {
    const p = document.createElement('p');
    p.className = 'alt kucuk magaza-not';
    p.textContent = t('magazaTohumNot');
    izgara.append(p);
  }
}

function onizleme(k) {
  const d = document.createElement('div');
  d.className = `magaza-onizleme o-${k.tip}`;
  if (k.tip === 'saksi') d.innerHTML = bitkiSvg(3, 3, { saksi: k.id });
  else if (k.tip === 'tohum') d.innerHTML = bitkiSvg(k.tur, 5);
  else if (k.tip === 'gokyuzu') {
    d.style.background = k.onizleme;
    d.innerHTML = '<i>✦</i><i>✦</i><i>✦</i>';
  } else d.textContent = k.simge;
  return d;
}

function esyaKarti(k) {
  const var_ = k.fiyat === 0 && !k.premium ? true : sahip.includes(k.id);
  const kullaniliyor = k.tip !== 'tohum' && secili(k.tip) === k.id;
  const kart = document.createElement('div');
  kart.className = `magaza-esya${kullaniliyor ? ' secili' : ''}`;
  kart.append(onizleme(k));
  const ad = document.createElement('b');
  ad.textContent = k.ad[dil() === 'tr' ? 0 : 1];
  kart.append(ad);
  const btn = document.createElement('button');
  if (kullaniliyor) {
    btn.textContent = `✓ ${t('magazaKullaniliyor')}`;
    btn.disabled = true;
    btn.className = 'ikincil';
  } else if (var_) {
    if (k.tip === 'tohum') {
      btn.textContent = `✓ ${t('magazaSende')}`;
      btn.disabled = true;
      btn.className = 'ikincil';
    } else {
      btn.textContent = t('magazaKullan');
      btn.onclick = () => sec(k, btn);
    }
  } else if (k.premium) {
    btn.textContent = durum.premium ? t('magazaPremiumAl') : `💎 ${t('magazaPremium')}`;
    btn.className = durum.premium ? '' : 'premium-btn';
    btn.onclick = () => (durum.premium ? al(k, btn) : c.premiumTanitim());
  } else {
    btn.textContent = `${t('magazaAl')} · ✦${k.fiyat}`;
    if (durum.cuzdan < k.fiyat) btn.classList.add('yetersiz');
    btn.onclick = () => al(k, btn);
  }
  kart.append(btn);
  return kart;
}

async function al(k, btn) {
  document.getElementById('hata').textContent = '';
  if (!k.premium && durum.cuzdan < k.fiyat) {
    document.getElementById('hata').textContent = t('magazaYetersiz', { n: k.fiyat - durum.cuzdan });
    return;
  }
  btn.disabled = true;
  const { data, error } = await supabase.rpc('esya_al', { p_esya: k.id });
  if (error) {
    btn.disabled = false;
    const m = String(error.message);
    document.getElementById('hata').textContent = m.includes('YILDIZ_YETERSIZ')
      ? t('magazaYetersiz', { n: k.fiyat - durum.cuzdan })
      : m.includes('PREMIUM_GEREKLI')
        ? t('magazaPremium')
        : m;
    return;
  }
  durum = data;
  sahip = data.sahip || [];
  sesCal('imha');
  haberVer({ esya: k.id });
  // Alınan eşya hemen kullanılsın (tohum hariç)
  if (k.tip !== 'tohum') await sec(k, null, true);
  else izgaraCiz();
}

async function sec(k, btn, sessiz = false) {
  if (btn) btn.disabled = true;
  const { data, error } = await supabase.rpc('esya_sec', { p_tip: k.tip, p_esya: k.id });
  if (error) {
    if (btn) btn.disabled = false;
    return c.hataGoster(error);
  }
  durum = data;
  secimleriUygula(data.secimler);
  if (!sessiz) sesCal('tik');
  haberVer({ secimler: data.secimler });
  izgaraCiz();
}

function haberVer(veri) {
  try {
    c.kanal()?.gonder('magaza', veri);
  } catch {
    /* sorun değil */
  }
}

// Partner bir şey aldı ya da değiştirdi
export function magazaMesaj(veri) {
  if (veri.secimler) secimleriUygula(veri.secimler);
  if (c.ekranAdi() === 'magaza') magazaYukle();
  return veri.esya ? t('bildirimEsya', { ad: c.partnerAdi(), esya: esyaAdi(veri.esya) }) : null;
}
