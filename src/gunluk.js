// Her gün geri gelmek için: ortak bahçe, günün sorusu, buluşma geri sayımı + zaman kapsülü, bildirimler.
// main.js ekran yardımcılarını gunlukBaglam() ile verir.
import { supabase } from './supabase.js';
import { t, dil } from './dil.js';
import { sesCal } from './ses.js';
import { bitkiSvg, asamaBul, BITKI_ADLARI } from './bitki.js';
import { GUNUN_SORULARI } from './gununSorulari.js';
import { secili, sahipOlunanlar, esyaAdi } from './magaza.js';

let c = null; // { ciz, ana, kanal, partnerAdi, premium, ekranAdi, ekranAdiAyarla, hataGoster, premiumTanitim }
let ozet = null;

export function gunlukBaglam(baglam) {
  c = baglam;
}

async function rpc(ad, arg) {
  const { data, error } = await supabase.rpc(ad, arg);
  if (error) throw error;
  return data;
}

// ------------------------------------------------------------ yardımcılar

function el(etiket, sinif, metin) {
  const e = document.createElement(etiket);
  if (sinif) e.className = sinif;
  if (metin != null) e.textContent = metin; // kullanıcı metni her zaman textContent ile
  return e;
}

export function kalanYazi(ms, kisa = false) {
  if (ms <= 0) return '0';
  const s = Math.floor(ms / 1000);
  const g = Math.floor(s / 86400);
  const sa = Math.floor((s % 86400) / 3600);
  const dk = Math.floor((s % 3600) / 60);
  const sn = s % 60;
  if (kisa) {
    if (g > 0) return `${g} ${t('gun')} ${sa} ${t('saat')}`;
    if (sa > 0) return `${sa} ${t('saat')} ${dk} ${t('dakika')}`;
    return `${dk} ${t('dakika')} ${sn} ${t('saniye')}`;
  }
  const iki = (n) => String(n).padStart(2, '0');
  return g > 0 ? `${g} ${t('gun')} ${iki(sa)}:${iki(dk)}:${iki(sn)}` : `${iki(sa)}:${iki(dk)}:${iki(sn)}`;
}

function tarihYazi(d, saatli = false) {
  const x = new Date(d);
  const o = { day: 'numeric', month: 'long', year: 'numeric' };
  if (saatli) Object.assign(o, { hour: '2-digit', minute: '2-digit' });
  return x.toLocaleDateString(dil() === 'tr' ? 'tr-TR' : 'en-GB', o);
}

function onceYazi(d) {
  const dk = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (dk < 1) return t('simdi');
  if (dk < 60) return t('dkOnce', { n: dk });
  if (dk < 1440) return t('saOnce', { n: Math.floor(dk / 60) });
  return t('gunOnce', { n: Math.floor(dk / 1440) });
}

// Sayaçlar: data-hedef (ms) taşıyan her öğe saniyede bir güncellenir
setInterval(() => {
  document.querySelectorAll('[data-hedef]').forEach((e) => {
    const kalan = +e.dataset.hedef - Date.now();
    e.textContent = kalan > 0 ? kalanYazi(kalan, e.dataset.kisa === '1') : e.dataset.bitti || '';
  });
}, 1000);

// Kısa bilgi balonu (partnerden gelen haber vb.)
let balonZaman = null;
export function balon(metin) {
  let b = document.getElementById('gBalon');
  if (!b) {
    b = el('div', 'g-balon');
    b.id = 'gBalon';
    b.onclick = () => b.classList.remove('acik');
    document.body.append(b);
  }
  b.textContent = metin;
  b.classList.add('acik');
  clearTimeout(balonZaman);
  balonZaman = setTimeout(() => b.classList.remove('acik'), 4000);
}

function tarayiciBildirimi(metin) {
  try {
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('CloseToYou', { body: metin, icon: '/favicon.svg', tag: 'closetoyou' });
    }
  } catch {
    /* desteklenmiyorsa sorun değil */
  }
}

function bitkiAdi(tur) {
  return BITKI_ADLARI[dil()]?.[tur] || BITKI_ADLARI.tr[tur];
}

function soruMetni(no) {
  const s = GUNUN_SORULARI[no % GUNUN_SORULARI.length];
  return dil() === 'tr' ? s[0] : s[1];
}

// ------------------------------------------------------------ ana ekran kartları

let saatDilimiGonderildi = false;

export async function gunlukAnaEkran() {
  const alan = document.getElementById('gunlukAlani');
  if (!alan) return;
  if (!saatDilimiGonderildi) {
    saatDilimiGonderildi = true;
    try {
      await rpc('saat_dilimi_ayarla', { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    } catch {
      saatDilimiGonderildi = false;
    }
  }
  try {
    ozet = await rpc('gunluk_ozet');
  } catch (e) {
    console.warn(e);
    return;
  }
  if (!alan.isConnected) return;
  kartlariCiz(alan);
  bildirimRozeti(ozet.bildirim);
}

function kartlariCiz(alan) {
  const ad = c.partnerAdi();
  const b = ozet.bahce;
  const s = ozet.soru;
  alan.innerHTML = '';
  alan.className = 'gunluk';

  // Bahçe
  let bahceDurum;
  if (b.susuz >= 2) bahceDurum = t('gSusadi');
  else if (b.ben && b.o) bahceDurum = t('gBugunTamam');
  else if (b.ben) bahceDurum = t('gBekleniyor', { ad });
  else if (b.o) bahceDurum = t('gSiraSende', { ad });
  else bahceDurum = t('gSulamaZamani');
  const k1 = kart('bahce', t('gBahce'), bahceDurum, !b.ben);
  const gorsel = el('div', 'g-bitki');
  gorsel.innerHTML = bitkiSvg(b.bitki, asamaBul(b.buyume, b.hedef), { solgun: b.susuz >= 2, saksi: secili('saksi') });
  k1.prepend(gorsel);
  if (b.seri > 1) k1.append(el('span', 'g-seri', `🔥 ${b.seri}`));

  // Günün sorusu
  let soruDurum;
  if (s.benim && s.onun) soruDurum = t('gIkinizCevapladi');
  else if (s.benim) soruDurum = t('gOBekleniyor', { ad });
  else if (s.o_cevapladi) soruDurum = t('gOCevapladi', { ad });
  else soruDurum = t('gCevapla');
  const k2 = kart('soru', t('gSoru'), soruDurum, !s.benim || (s.benim && s.onun && !gorulduMu(s.gun)));
  k2.prepend(el('div', 'g-ikon', '💭'));

  // Buluşma
  const k3 = kart('kapsul', t('gBulusma'), '', ozet.mektup_yeni > 0);
  k3.prepend(el('div', 'g-ikon', '⏳'));
  const durum = k3.querySelector('.g-durum');
  const bul = ozet.bulusma ? new Date(ozet.bulusma).getTime() : null;
  if (bul && bul > Date.now()) {
    durum.dataset.hedef = bul;
    durum.dataset.kisa = '1';
    durum.dataset.bitti = t('gBugunBulusma');
    durum.textContent = kalanYazi(bul - Date.now(), true);
  } else if (bul && Date.now() - bul < 86400000) durum.textContent = t('gBugunBulusma');
  else durum.textContent = t('gTarihEkle');
  if (ozet.mektup_yeni > 0) k3.append(el('span', 'g-seri', t('gYeniMektup', { n: ozet.mektup_yeni })));

  alan.append(k1, k2, k3);
}

function kart(tip, baslik, durum, rozet) {
  const k = el('button', `g-kart g-${tip}`);
  k.dataset.g = tip;
  k.append(el('b', '', baslik), el('span', 'g-durum', durum));
  if (rozet) k.append(el('i', 'g-rozet'));
  k.onclick = () => ({ bahce: bahceEkrani, soru: soruEkrani, kapsul: kapsulEkrani })[tip]();
  return k;
}

// Cevapların açıldığı gün soru ekranına girildi mi (rozet için)
function gorulduMu(gun) {
  try {
    return localStorage.getItem('ctyGorulenSoru') === gun;
  } catch {
    return true;
  }
}
function gorulduYap(gun) {
  try {
    localStorage.setItem('ctyGorulenSoru', gun);
  } catch {
    /* sorun değil */
  }
}

// ------------------------------------------------------------ partnerden gelen haber

export function gunlukMesaj(veri) {
  const ad = c.partnerAdi();
  const metin = {
    sulama: veri.acti ? t('bildirimActi') : t('bildirimSulama', { ad }),
    cevap: t('bildirimCevap', { ad }),
    mektup: t('bildirimMektup', { ad }),
    bulusma: t('bildirimBulusma', { ad }),
    esya: veri.metin,
  }[veri.tur];
  if (!metin) return;
  const ekranda = { sulama: 'bahce', cevap: 'soru', mektup: 'kapsul', bulusma: 'kapsul', esya: 'magaza' }[veri.tur] === c.ekranAdi();
  if (!ekranda) {
    balon(metin);
    sesCal('bildirim');
  }
  tarayiciBildirimi(metin);
  if (veri.tur === 'esya') return;
  const e = c.ekranAdi();
  if (e === 'ana') gunlukAnaEkran();
  else if (e === 'bahce') bahceYukle();
  else if (e === 'soru') soruYukle();
  else if (e === 'kapsul') kapsulYukle();
}

function haberVer(tur, veri = {}) {
  try {
    c.kanal().gonder('gunluk', { tur, ...veri });
  } catch {
    /* partner çevrimdışıysa bildirim tablosundan görecek */
  }
}

// ------------------------------------------------------------ BAHÇE

export function bahceEkrani() {
  c.ciz(
    `
    <h2>${t('bahceBaslik')}</h2>
    <p class="alt bahce-alt" id="bahceAlt">&nbsp;</p>
    <div class="bahce-sahne" id="bahceSahne"><div class="bahce-bitki" id="bahceBitki"></div><div class="bahce-damlalar" id="bahceDamla"></div></div>
    <div id="tohumSecim" class="tohum-secim" hidden></div>
    <div class="bahce-cubuk"><div id="bahceCubuk"></div></div>
    <p class="alt kucuk" id="bahceKalan"></p>
    <div class="bahce-kisiler"><span id="bahceBen"></span><span id="bahceO"></span></div>
    <button id="sulaBtn" disabled>${t('bahceSula')}</button>
    <p class="bahce-seri" id="bahceSeri"></p>
    <p class="alt kucuk" id="bahceNot"></p>
    <h3 class="bahce-h3">${t('bahceKoleksiyon')}</h3>
    <div class="bahce-raf" id="bahceRaf"></div>
    <p class="alt kucuk">${t('bahceAciklama', { hedef: 14 })}</p>
    <p id="hata" class="hata"></p>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    bahceEkrani,
  );
  c.ekranAdiAyarla('bahce');
  document.querySelector('#ekran .kart').classList.add('gunluk-kart');
  document.getElementById('geriBtn').onclick = () => c.ana();
  document.getElementById('sulaBtn').onclick = sula;
  bahceYukle();
}

let bahce = null;

async function bahceYukle() {
  try {
    [bahce, ozelTohumlar] = await Promise.all([rpc('bahce_durum'), sahipOlunanlar()]);
  } catch (e) {
    return c.hataGoster(e);
  }
  bahceCiz();
}

function bahceCiz() {
  if (c.ekranAdi() !== 'bahce' || !bahce) return;
  const b = bahce;
  const ad = c.partnerAdi();
  const asama = asamaBul(b.buyume, b.hedef);
  const solgun = b.susuz >= 2;
  document.getElementById('bahceAlt').textContent = `${bitkiAdi(b.bitki)} · ${t('asama' + asama)}`;
  document.getElementById('bahceBitki').innerHTML = bitkiSvg(b.bitki, asama, { solgun, saksi: secili('saksi') });
  tohumSecimiCiz(b);
  document.getElementById('bahceCubuk').style.width = `${Math.round((b.buyume / b.hedef) * 100)}%`;
  document.getElementById('bahceKalan').textContent = t('bahceAcmasina', { n: b.hedef - b.buyume });
  const ben = document.getElementById('bahceBen');
  const o = document.getElementById('bahceO');
  ben.textContent = `${t('bahceSen')} ${b.ben ? '💧✓' : '⏳'}`;
  o.textContent = `${ad} ${b.o ? '💧✓' : '⏳'}`;
  ben.className = b.ben ? 'tamam' : '';
  o.className = b.o ? 'tamam' : '';
  const btn = document.getElementById('sulaBtn');
  btn.disabled = !!b.ben;
  btn.textContent = b.ben ? t('bahceSuladin') : t('bahceSula');
  document.getElementById('bahceSeri').textContent = b.seri > 0 ? `${t('bahceSeri', { n: b.seri })} · ${t('bahceEnUzun', { n: b.en_uzun })}` : b.en_uzun > 0 ? t('bahceEnUzun', { n: b.en_uzun }) : '';
  document.getElementById('bahceNot').textContent = solgun ? t('bahceSolgun') : b.ben && b.o ? t('bahceBuyudu') : t('bahceBekle');
  const raf = document.getElementById('bahceRaf');
  raf.innerHTML = '';
  if (!b.toplanan.length) raf.append(el('p', 'alt kucuk', t('bahceBos')));
  b.toplanan.forEach((tur) => {
    const k = el('div', 'bahce-raf-bitki');
    k.title = bitkiAdi(tur);
    k.innerHTML = bitkiSvg(tur, 5, { saksi: secili('saksi') });
    raf.append(k);
  });
}

// Bitki henüz tohumken türü seçilebilir; özel tohumlar mağazadan
let ozelTohumlar = [];
async function tohumSecimiCiz(b) {
  const k = document.getElementById('tohumSecim');
  if (!k) return;
  if (b.buyume !== 0) {
    k.hidden = true;
    return;
  }
  k.hidden = false;
  k.innerHTML = '';
  const baslik = el('p', 'alt kucuk', t('tohumSec'));
  k.append(baslik);
  const satir = el('div', 'tohum-satir');
  const turler = [0, 1, 2, 3, 4, 5];
  if (ozelTohumlar.includes('tohum_kalp')) turler.push(6);
  if (ozelTohumlar.includes('tohum_yildiz')) turler.push(7);
  turler.forEach((tur) => {
    const d = el('button', `tohum-dugme${tur === b.bitki ? ' secili' : ''}${tur >= 6 ? ' ozel' : ''}`);
    d.title = bitkiAdi(tur);
    d.innerHTML = bitkiSvg(tur, 5);
    d.onclick = async () => {
      if (tur === bahce.bitki) return;
      try {
        bahce = await rpc('bahce_tohum_sec', { p_tur: tur });
        sesCal('tik');
        bahceCiz();
      } catch (e) {
        c.hataGoster(e);
      }
    };
    satir.append(d);
  });
  k.append(satir);
}

async function sula() {
  const btn = document.getElementById('sulaBtn');
  btn.disabled = true;
  damlalar();
  sesCal('su');
  try {
    const r = await rpc('sula');
    const eski = bahce;
    bahce = r;
    if (r.acti) {
      bitkiActi(eski?.bitki ?? 0);
    } else setTimeout(bahceCiz, 650);
    if (!r.zaten) haberVer('sulama', { acti: !!r.acti });
  } catch (e) {
    c.hataGoster(e);
    btn.disabled = false;
  }
}

function damlalar() {
  const k = document.getElementById('bahceDamla');
  if (!k) return;
  k.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const d = el('i');
    d.style.left = `${38 + Math.random() * 24}%`;
    d.style.animationDelay = `${i * 0.06}s`;
    k.append(d);
  }
  document.getElementById('bahceSahne')?.classList.add('sulaniyor');
  setTimeout(() => document.getElementById('bahceSahne')?.classList.remove('sulaniyor'), 900);
}

function bitkiActi(tur) {
  // Önce açmış hâli göster, sonra yeni tohuma geç
  document.getElementById('bahceBitki').innerHTML = bitkiSvg(tur, 5, { saksi: secili('saksi') });
  document.getElementById('bahceSahne').classList.add('acti');
  sesCal('imha');
  const k = el('div', 'bahce-acti');
  k.append(el('b', '', t('bahceActi', { bitki: bitkiAdi(tur) })), el('span', '', t('bahceActiAlt')));
  document.getElementById('bahceSahne').append(k);
  setTimeout(() => {
    k.remove();
    document.getElementById('bahceSahne')?.classList.remove('acti');
    bahceCiz();
  }, 4200);
}

// ------------------------------------------------------------ GÜNÜN SORUSU

export function soruEkrani() {
  c.ciz(
    `
    <h2>${t('soruBaslik')}</h2>
    <p class="soru-metin" id="soruMetin">&nbsp;</p>
    <div id="soruAlan"></div>
    <p id="hata" class="hata"></p>
    <h3 class="bahce-h3">${t('soruGecmis')}</h3>
    <div id="soruGecmis" class="soru-gecmis"></div>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    soruEkrani,
  );
  c.ekranAdiAyarla('soru');
  document.querySelector('#ekran .kart').classList.add('gunluk-kart');
  document.getElementById('geriBtn').onclick = () => c.ana();
  soruYukle();
  gecmisYukle();
}

async function soruYukle() {
  let s;
  try {
    s = await rpc('gunun_sorusu');
  } catch (e) {
    return c.hataGoster(e);
  }
  if (c.ekranAdi() !== 'soru') return;
  const ad = c.partnerAdi();
  document.getElementById('soruMetin').textContent = soruMetni(s.soru);
  const alan = document.getElementById('soruAlan');
  alan.innerHTML = '';
  if (!s.benim) {
    const ta = el('textarea', 'soru-kutu');
    ta.maxLength = 300;
    ta.rows = 3;
    ta.placeholder = t('soruYer');
    const not = el('p', 'alt kucuk', s.o_cevapladi ? t('soruOBekliyor', { ad }) : t('soruIlkSen', { ad }));
    const btn = el('button', '', t('soruGonder'));
    btn.onclick = async () => {
      if (!ta.value.trim()) return ta.focus();
      btn.disabled = true;
      try {
        await rpc('gunluk_cevapla', { p_cevap: ta.value });
        sesCal('tik');
        haberVer('cevap');
        soruYukle();
      } catch (e) {
        c.hataGoster(e);
        btn.disabled = false;
      }
    };
    alan.append(ta, not, btn);
    return;
  }
  const baloncuk = (kim, metin, sinif) => {
    const b = el('div', `soru-cevap ${sinif}`);
    b.append(el('small', '', kim), el('p', '', metin));
    return b;
  };
  alan.append(baloncuk(t('bahceSen'), s.benim, 'ben'));
  if (s.onun) {
    alan.append(baloncuk(ad, s.onun, 'o acildi'));
    gorulduYap(s.gun);
  } else alan.append(baloncuk(ad, t('soruOYazmadi', { ad }), 'o bekliyor'));
  alan.append(el('p', 'alt kucuk', t('soruYarin')));
}

async function gecmisYukle() {
  let l = [];
  try {
    l = (await rpc('gecmis_cevaplar', { p_adet: 30 })) || [];
  } catch {
    /* geçmiş yüklenemezse boş kalsın */
  }
  const k = document.getElementById('soruGecmis');
  if (!k) return;
  k.innerHTML = '';
  if (!l.length) k.append(el('p', 'alt kucuk', t('soruGecmisBos')));
  const ad = c.partnerAdi();
  l.forEach((g) => {
    const d = el('details', 'soru-gecmis-oge');
    const s = el('summary');
    s.append(el('small', '', tarihYazi(g.gun)), el('span', '', soruMetni(g.soru)));
    const ic = el('div', 'soru-gecmis-ic');
    ic.append(el('p', '', `${t('bahceSen')}: ${g.benim}`), el('p', '', `${ad}: ${g.onun}`));
    d.append(s, ic);
    k.append(d);
  });
}

// ------------------------------------------------------------ BULUŞMA ve ZAMAN KAPSÜLÜ

export function kapsulEkrani() {
  const ad = c.partnerAdi();
  c.ciz(
    `
    <h2>${t('kapsulBaslik')}</h2>
    <div class="bulusma-kutu" id="bulusmaKutu"></div>
    <h3 class="bahce-h3">${t('mektupBaslik')}</h3>
    <p class="alt kucuk">${t('mektupAciklama', { ad: '<span id="adYer"></span>' })}</p>
    <button id="mektupAcBtn" class="ikincil">${t('mektupYaz')}</button>
    <div id="mektupForm" class="mektup-form" hidden>
      <textarea id="mektupMetin" maxlength="2000" rows="6"></textarea>
      <label class="alt kucuk" for="mektupZaman">${t('mektupNeZaman')}</label>
      <select id="mektupZaman"></select>
      <input id="mektupTarih" type="date" hidden />
      <button id="muhurleBtn">${t('mektupMuhurle')}</button>
    </div>
    <p id="hata" class="hata"></p>
    <div id="mektupListe" class="mektup-liste"></div>
    <button id="geriBtn" class="ikincil">${t('geri')}</button>
  `,
    kapsulEkrani,
  );
  c.ekranAdiAyarla('kapsul');
  document.querySelector('#ekran .kart').classList.add('gunluk-kart');
  document.getElementById('adYer').textContent = ad;
  document.getElementById('mektupMetin').placeholder = t('mektupYer', { ad });
  document.getElementById('geriBtn').onclick = () => c.ana();
  document.getElementById('mektupAcBtn').onclick = () => {
    const f = document.getElementById('mektupForm');
    f.hidden = !f.hidden;
    if (!f.hidden) document.getElementById('mektupMetin').focus();
  };
  const sec = document.getElementById('mektupZaman');
  sec.onchange = () => (document.getElementById('mektupTarih').hidden = sec.value !== 'ozel');
  const yarin = new Date(Date.now() + 86400000);
  document.getElementById('mektupTarih').min = yarin.toISOString().slice(0, 10);
  document.getElementById('muhurleBtn').onclick = mektupGonder;
  kapsulYukle();
}

let kapsul = { bulusma: null, liste: [] };

async function kapsulYukle() {
  try {
    const [bul, liste] = await Promise.all([rpc('bulusma_getir'), rpc('mektuplar_listele')]);
    kapsul = { bulusma: bul, liste: liste || [] };
  } catch (e) {
    return c.hataGoster(e);
  }
  if (c.ekranAdi() !== 'kapsul') return;
  bulusmaCiz();
  secenekleriCiz();
  listeCiz();
}

function bulusmaCiz() {
  const k = document.getElementById('bulusmaKutu');
  k.innerHTML = '';
  const bul = kapsul.bulusma ? new Date(kapsul.bulusma).getTime() : null;
  const formGoster = () => {
    k.innerHTML = '';
    k.append(el('p', 'bulusma-soru', t('bulusmaSoru')));
    const inp = el('input');
    inp.type = 'datetime-local';
    const yerel = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    inp.min = yerel(new Date());
    if (bul && bul > Date.now()) inp.value = yerel(new Date(bul));
    const kaydet = el('button', '', t('bulusmaKaydet'));
    kaydet.onclick = async () => {
      if (!inp.value) return inp.focus();
      kaydet.disabled = true;
      try {
        await rpc('bulusma_ayarla', { p_zaman: new Date(inp.value).toISOString() });
        haberVer('bulusma');
        kapsulYukle();
      } catch (e) {
        c.hataGoster(e);
        kaydet.disabled = false;
      }
    };
    k.append(inp, kaydet);
  };
  if (!bul || Date.now() - bul >= 86400000) {
    formGoster();
    if (bul) k.prepend(el('p', 'alt kucuk', t('bulusmaGecmis')));
    return;
  }
  if (bul <= Date.now()) {
    k.append(el('p', 'bulusma-sayac bugun', t('bulusmaGunu')));
  } else {
    k.append(el('p', 'alt kucuk', t('bulusmaKaldi')));
    const s = el('p', 'bulusma-sayac', kalanYazi(bul - Date.now()));
    s.dataset.hedef = bul;
    s.dataset.bitti = t('bulusmaGunu');
    k.append(s);
  }
  k.append(el('p', 'alt kucuk', tarihYazi(bul, true)));
  const satir = el('div', 'bulusma-dugmeler');
  const d1 = el('button', 'ikincil', t('bulusmaDegistir'));
  d1.onclick = formGoster;
  const d2 = el('button', 'ikincil', t('bulusmaKaldir'));
  d2.onclick = async () => {
    d2.disabled = true;
    try {
      await rpc('bulusma_ayarla', { p_zaman: null });
      kapsulYukle();
    } catch (e) {
      c.hataGoster(e);
    }
  };
  satir.append(d1, d2);
  k.append(satir);
}

function secenekleriCiz() {
  const sec = document.getElementById('mektupZaman');
  const onceki = sec.value;
  sec.innerHTML = '';
  const ekle = (v, m) => sec.append(Object.assign(el('option', '', m), { value: v }));
  const bul = kapsul.bulusma ? new Date(kapsul.bulusma).getTime() : 0;
  if (bul > Date.now() + 3600000) ekle('bulusma', `${t('mektupBulusmada')} · ${tarihYazi(bul)}`);
  ekle('7', t('mektup1Hafta'));
  ekle('30', t('mektup1Ay'));
  ekle('90', t('mektup3Ay'));
  ekle('365', t('mektup1Yil'));
  ekle('ozel', t('mektupOzel'));
  if ([...sec.options].some((o) => o.value === onceki)) sec.value = onceki;
  document.getElementById('mektupTarih').hidden = sec.value !== 'ozel';
}

async function mektupGonder() {
  const metin = document.getElementById('mektupMetin').value.trim();
  const v = document.getElementById('mektupZaman').value;
  const hata = document.getElementById('hata');
  hata.textContent = '';
  if (!metin) return document.getElementById('mektupMetin').focus();
  let acilis;
  if (v === 'bulusma') acilis = new Date(kapsul.bulusma);
  else if (v === 'ozel') {
    const d = document.getElementById('mektupTarih').value;
    if (!d) return document.getElementById('mektupTarih').focus();
    acilis = new Date(`${d}T09:00`);
  } else acilis = new Date(Date.now() + +v * 86400000);
  if (acilis.getTime() < Date.now() + 3600000) {
    hata.textContent = t('mektupTarihHata');
    return;
  }
  const btn = document.getElementById('muhurleBtn');
  btn.disabled = true;
  try {
    await rpc('mektup_yaz', { p_metin: metin, p_acilis: acilis.toISOString() });
    sesCal('yildiz');
    haberVer('mektup');
    document.getElementById('mektupMetin').value = '';
    document.getElementById('mektupForm').hidden = true;
    balon(t('mektupGonderildi', { tarih: tarihYazi(acilis) }));
    kapsulYukle();
  } catch (e) {
    if (String(e?.message).includes('MEKTUP_SINIRI')) hata.textContent = t('mektupSinir');
    else c.hataGoster(e);
  } finally {
    btn.disabled = false;
  }
}

function listeCiz() {
  const k = document.getElementById('mektupListe');
  k.innerHTML = '';
  const ad = c.partnerAdi();
  if (!kapsul.liste.length) k.append(el('p', 'alt kucuk', t('mektupYok')));
  kapsul.liste.forEach((m) => {
    const oge = el('button', 'mektup-oge');
    if (m.benim) {
      oge.classList.add('benim');
      oge.textContent = t('mektupBenim', { tarih: tarihYazi(m.acilis) });
      oge.onclick = () => mektupOku(m, t('bahceSen'));
    } else if (!m.acik) {
      oge.classList.add('kilitli');
      oge.textContent = t('mektupKilitli', { ad, tarih: tarihYazi(m.acilis) });
      const s = el('small', 'mektup-sayac');
      s.dataset.hedef = new Date(m.acilis).getTime();
      s.dataset.kisa = '1';
      s.textContent = kalanYazi(new Date(m.acilis).getTime() - Date.now(), true);
      oge.append(s);
      oge.disabled = true;
    } else {
      oge.classList.add('acik');
      oge.textContent = t('mektupAcik', { ad, tarih: tarihYazi(m.acilis) });
      if (!m.okundu) oge.append(el('i', 'mektup-yeni', t('mektupYeni')));
      oge.onclick = () => mektupOku(m, ad);
    }
    k.append(oge);
  });
}

function mektupOku(m, kimden) {
  const ort = el('div', 'mektup-ortu');
  const kagit = el('div', 'mektup-kagit');
  kagit.append(
    el('small', '', `${kimden} · ${tarihYazi(m.acilis)}`),
    el('p', 'mektup-yazi', m.metin),
  );
  if (m.benim && !m.acik) kagit.append(el('small', 'alt', t('mektupAcilacak', { tarih: tarihYazi(m.acilis, true) })));
  const kapat = el('button', 'ikincil', t('mektupKapat'));
  kapat.onclick = () => ort.remove();
  ort.onclick = (e) => e.target === ort && ort.remove();
  kagit.append(kapat);
  ort.append(kagit);
  document.body.append(ort);
  if (!m.benim && m.acik && !m.okundu) {
    m.okundu = true;
    sesCal('yildiz');
    rpc('mektup_okundu', { p_id: m.id }).then(listeCiz).catch(() => {});
  }
}

// ------------------------------------------------------------ BİLDİRİMLER

function bildirimRozeti(n) {
  const b = document.getElementById('bildirimBtn');
  if (!b) return;
  b.querySelector('i')?.remove();
  if (n > 0) b.append(el('i', 'g-sayi', n > 9 ? '9+' : String(n)));
}

export async function bildirimPaneli() {
  const ort = el('div', 'mektup-ortu bildirim-ortu');
  const kutu = el('div', 'bildirim-kutu');
  kutu.append(el('h3', '', t('bildirimler')));
  const liste = el('div', 'bildirim-liste');
  liste.append(el('p', 'alt kucuk', t('bekleyin')));
  kutu.append(liste);
  if ('Notification' in window && Notification.permission === 'default') {
    const izin = el('button', 'ikincil', t('bildirimIzin'));
    izin.onclick = async () => {
      try {
        await Notification.requestPermission();
      } catch {
        /* sorun değil */
      }
      izin.remove();
    };
    kutu.append(izin);
  }
  const kapat = el('button', 'ikincil', t('mektupKapat'));
  kapat.onclick = () => ort.remove();
  kutu.append(kapat);
  ort.append(kutu);
  ort.onclick = (e) => e.target === ort && ort.remove();
  document.body.append(ort);

  const { data, error } = await supabase.from('bildirimler').select('id, tip, veri, okundu, olusturma').order('id', { ascending: false }).limit(30);
  liste.innerHTML = '';
  if (error || !data?.length) liste.append(el('p', 'alt kucuk', t('bildirimYok')));
  const ad = c.partnerAdi();
  (data || []).forEach((b) => {
    const metin = {
      sulama: b.veri?.acti ? t('bildirimActi') : t('bildirimSulama', { ad }),
      cevap: t('bildirimCevap', { ad }),
      mektup: t('bildirimMektup', { ad }),
      bulusma: t('bildirimBulusma', { ad }),
      esya: t('bildirimEsya', { ad, esya: esyaAdi(b.veri?.esya) }),
    }[b.tip];
    if (!metin) return;
    const o = el('button', `bildirim-oge${b.okundu ? '' : ' yeni'}`);
    o.append(el('span', '', metin), el('small', '', onceYazi(b.olusturma)));
    o.onclick = () => {
      ort.remove();
      if (b.tip === 'esya') return c.magaza?.();
      ({ sulama: bahceEkrani, cevap: soruEkrani, mektup: kapsulEkrani, bulusma: kapsulEkrani })[b.tip]();
    };
    liste.append(o);
  });
  try {
    await rpc('bildirimleri_oku');
    bildirimRozeti(0);
  } catch {
    /* sorun değil */
  }
}
