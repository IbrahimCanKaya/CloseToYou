import { supabase } from './supabase.js';
import { t } from './dil.js';
import { sesCal, muzikSesli, sesMotoru } from './ses.js';

// Sesli sohbet (WebRTC). Ses iki cihaz arasında doğrudan gider; doğrudan bağlanamayan
// ağlarda Cloudflare'in aktarıcı (TURN) sunucusundan geçer. Bağlantı kurulurken gereken
// küçük mesajlar çiftin mevcut Supabase kanalından iletilir.
//
// Durumlar:
//  kapali      sesli sohbet yok
//  bekliyor    ben başlattım, partner katılsın diye bekliyorum
//  davetli     partner başlattı, ben henüz katılmadım
//  baglaniyor  ikimiz de katıldık, bağlantı kuruluyor
//  bagli       konuşuyoruz
//
// Mesajlar:
//  ses_ac {}           mikrofonum açık, konuşmak istiyorum
//  ses_katil {}        davetine katıldım
//  ses_ret {}          davetini reddettim
//  ses_teklif {sdp}    bağlantı teklifi (id'si küçük olan gönderir)
//  ses_cevap {sdp}     teklife cevap
//  ses_aday {aday}     ağ adresi adayı (ICE)
//  ses_bitti {}        sesli sohbetten çıktım

const YEDEK_SUNUCULAR = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];

let s = null; // { kanal, benimId, partnerId, partnerAdi, durum, pc, mikrofon, ... }
let sunucular = null; // TURN bilgileri (24 saat geçerli, oturum boyunca saklanır)
let sunucuZamani = 0;

export function sesliBaslat({ kanal, benimId, partnerId, partnerAdi }) {
  if (s && s.kanal === kanal) {
    s.partnerAdi = partnerAdi;
    return;
  }
  sesliKapat();
  s = { kanal, benimId, partnerId, partnerAdi, durum: 'kapali', bekleyenAdaylar: [] };
  s.dinlemeyiBirak = kanal.dinle(mesajAl);
  s.durumuBirak = kanal.durumDinle((cevrimici) => {
    // Partner uygulamadan çıktıysa sesli sohbet de biter
    if (!cevrimici && s && s.durum !== 'kapali') {
      clearTimeout(s.cikisZamani);
      s.cikisZamani = setTimeout(() => {
        if (s && !s.kanal.partnerCevrimici) bitir(false, t('sesliPartnerAyrildi', { ad: s.partnerAdi }));
      }, 8000);
    }
  });
  arayuzKur();
  ciz();
}

export function sesliKapat() {
  if (!s) return;
  bitir(true);
  s.dinlemeyiBirak?.();
  s.durumuBirak?.();
  s.kok?.remove();
  s.davetKutusu?.remove();
  s = null;
}

// ------------------------------------------------------------------ arayüz

function arayuzKur() {
  const kok = document.createElement('div');
  kok.className = 'sesli';
  kok.innerHTML = `
    <button class="sesli-btn" id="sesliBtn"></button>
    <button class="sesli-btn kapat" id="sesliKapatBtn" aria-label="${t('sesliKapat')}" hidden>✕</button>
  `;
  // Müzik ve efekt düğmelerinin yanına yerleşir
  (document.getElementById('sesKontrol') || document.body).append(kok);
  s.kok = kok;
  kok.querySelector('#sesliBtn').onclick = anaDugme;
  kok.querySelector('#sesliKapatBtn').onclick = () => bitir(true);
}

function anaDugme() {
  if (!s) return;
  if (s.durum === 'kapali') return baslat();
  if (s.durum === 'davetli') return katil();
  if (s.durum === 'bagli' || s.durum === 'baglaniyor' || s.durum === 'bekliyor') return sessizAcKapa();
}

function ciz() {
  if (!s?.kok) return;
  const btn = s.kok.querySelector('#sesliBtn');
  const kapat = s.kok.querySelector('#sesliKapatBtn');
  const d = s.durum;
  btn.className = `sesli-btn d-${d}${s.sessiz ? ' sessiz' : ''}`;
  btn.textContent = s.sessiz ? '🔇' : '🎤';
  const etiket = {
    kapali: t('sesliBaslat'),
    bekliyor: t('sesliBekleniyor', { ad: s.partnerAdi }),
    davetli: t('sesliKatil'),
    baglaniyor: t('sesliBaglaniyor'),
    bagli: s.sessiz ? t('sesliSesiAc') : t('sesliSessizeAl'),
  }[d];
  btn.setAttribute('aria-label', etiket);
  btn.title = etiket;
  kapat.hidden = d === 'kapali' || d === 'davetli';
}

// Ekranın üstünde kısa bilgi ya da davet kutusu
function bilgi(metin, sure = 3500) {
  davetKutusunuKaldir();
  const k = document.createElement('div');
  k.className = 'sesli-bilgi';
  k.textContent = metin;
  document.body.append(k);
  s.davetKutusu = k;
  setTimeout(() => k.remove(), sure);
}

function davetKutusuGoster() {
  davetKutusunuKaldir();
  const k = document.createElement('div');
  k.className = 'sesli-bilgi davet';
  k.innerHTML = `<span></span><button class="kucuk" id="sesliKatilBtn">${t('sesliKatilKisa')}</button><button class="kucuk ikincil" id="sesliRetBtn">${t('sesliHayir')}</button>`;
  k.querySelector('span').textContent = t('sesliDavet', { ad: s.partnerAdi });
  k.querySelector('#sesliKatilBtn').onclick = katil;
  k.querySelector('#sesliRetBtn').onclick = reddet;
  document.body.append(k);
  s.davetKutusu = k;
}

function davetKutusunuKaldir() {
  s?.davetKutusu?.remove();
  if (s) s.davetKutusu = null;
}

// ------------------------------------------------------------------ akış

async function mikrofonuAc() {
  if (s.mikrofon) return true;
  try {
    s.mikrofon = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    s.sessiz = false;
    sesMotoru()?.resume().catch(() => {});
    return true;
  } catch {
    bilgi(t('sesliMikrofonYok'), 5000);
    return false;
  }
}

async function baslat() {
  if (!(await mikrofonuAc()) || !s) return;
  s.durum = 'bekliyor';
  sesCal('davet');
  ciz();
  s.kanal.gonder('ses_ac');
  // Partner bir süre cevap vermezse vazgeç
  clearTimeout(s.davetZamani);
  s.davetZamani = setTimeout(() => {
    if (s?.durum === 'bekliyor') bitir(true, t('sesliCevapYok', { ad: s.partnerAdi }));
  }, 45000);
}

async function katil() {
  davetKutusunuKaldir();
  if (!(await mikrofonuAc()) || !s) {
    s?.kanal.gonder('ses_ret');
    if (s) s.durum = 'kapali';
    ciz();
    return;
  }
  s.kanal.gonder('ses_katil');
  baglantiKur();
}

function reddet() {
  davetKutusunuKaldir();
  s.kanal.gonder('ses_ret');
  s.durum = 'kapali';
  ciz();
}

function sessizAcKapa() {
  if (!s.mikrofon) return;
  s.sessiz = !s.sessiz;
  s.mikrofon.getAudioTracks().forEach((tr) => (tr.enabled = !s.sessiz));
  ciz();
}

function bitir(haberVer, mesaj) {
  if (!s) return;
  const aktifti = s.durum !== 'kapali';
  if (haberVer && aktifti) s.kanal.gonder('ses_bitti');
  clearTimeout(s.davetZamani);
  clearTimeout(s.teklifZamani);
  clearTimeout(s.cikisZamani);
  clearTimeout(s.kopmaZamani);
  cancelAnimationFrame(s.seviyeDongusu);
  s.pc?.close();
  s.pc = null;
  s.mikrofon?.getTracks().forEach((tr) => tr.stop());
  s.mikrofon = null;
  if (s.uzakSes) {
    s.uzakSes.srcObject = null;
    s.uzakSes.remove();
    s.uzakSes = null;
  }
  s.analizKaynak?.disconnect();
  s.analizKaynak = null;
  s.bekleyenAdaylar = [];
  s.durum = 'kapali';
  s.sessiz = false;
  muzikSesli(false);
  if (aktifti && mesaj) bilgi(mesaj);
  else if (aktifti && haberVer !== undefined) davetKutusunuKaldir();
  ciz();
}

async function iceSunuculari() {
  if (sunucular && Date.now() - sunucuZamani < 12 * 3600 * 1000) return sunucular;
  try {
    // Supabase'teki küçük fonksiyon Cloudflare'den geçici TURN bilgisi alır (gizli anahtar orada)
    const istek = supabase.functions.invoke('turn', { method: 'POST' });
    const zamanAsimi = new Promise((_, ret) => setTimeout(() => ret(new Error('zaman')), 4000));
    const { data, error } = await Promise.race([istek, zamanAsimi]);
    if (error || !data?.iceServers?.length) throw error || new Error('bos');
    // 53 numaralı port tarayıcılarda engellenir, o adresleri atla
    sunucular = data.iceServers.map((x) => ({
      ...x,
      urls: [].concat(x.urls).filter((u) => !/:53\b/.test(u)),
    }));
    sunucuZamani = Date.now();
    return sunucular;
  } catch {
    // TURN alınamazsa sadece STUN ile dene (ağların çoğunda yeterli)
    return YEDEK_SUNUCULAR;
  }
}

// Aynı anda iki kurulum olmasın (teklif, kurulum sürerken gelebilir)
function baglantiKur() {
  if (!s) return Promise.resolve();
  s.kurulum = kur();
  return s.kurulum;
}

async function kur() {
  if (!s || !s.mikrofon) return;
  s.pc?.close();
  s.durum = 'baglaniyor';
  davetKutusunuKaldir();
  clearTimeout(s.davetZamani);
  ciz();

  const pc = new RTCPeerConnection({ iceServers: await iceSunuculari() });
  if (!s || !s.mikrofon) return pc.close();
  s.pc = pc;
  s.mikrofon.getTracks().forEach((tr) => pc.addTrack(tr, s.mikrofon));

  pc.onicecandidate = (e) => {
    if (e.candidate && s?.pc === pc) s.kanal.gonder('ses_aday', { aday: e.candidate.toJSON() });
  };
  pc.ontrack = (e) => uzakSesiBagla(e.streams[0] || new MediaStream([e.track]));
  pc.onconnectionstatechange = () => {
    if (s?.pc !== pc) return;
    const d = pc.connectionState;
    if (d === 'connected') {
      clearTimeout(s.kopmaZamani);
      clearTimeout(s.teklifZamani);
      if (s.durum !== 'bagli') {
        s.durum = 'bagli';
        sesCal('dogru');
        muzikSesli(true);
        bilgi(t('sesliBaglandi', { ad: s.partnerAdi }), 2500);
      }
      ciz();
    } else if (d === 'disconnected' || d === 'failed') {
      // Kısa kopmalarda bekle; uzun sürerse yeniden bağlanmayı dene
      s.durum = 'baglaniyor';
      ciz();
      clearTimeout(s.kopmaZamani);
      s.kopmaZamani = setTimeout(() => {
        if (s?.pc === pc && pc.connectionState !== 'connected') yenidenBaglan();
      }, d === 'failed' ? 500 : 6000);
    }
  };

  // Teklifi id'si küçük olan yapar; cevap gelmezse birkaç kez yeniler
  if (s.benimId < s.partnerId) teklifYap(0);
}

async function teklifYap(deneme, iceYenile = false) {
  const pc = s?.pc;
  if (!pc) return;
  const teklif = await pc.createOffer(iceYenile ? { iceRestart: true } : undefined);
  await pc.setLocalDescription(teklif);
  s.kanal.gonder('ses_teklif', { sdp: pc.localDescription.toJSON() });
  clearTimeout(s.teklifZamani);
  s.teklifZamani = setTimeout(() => {
    if (s?.pc !== pc || pc.connectionState === 'connected') return;
    if (deneme < 3) teklifYap(deneme + 1, true);
    else bitir(true, t('sesliBaglanamadi'));
  }, 7000);
}

function yenidenBaglan() {
  if (!s?.pc) return;
  if (s.benimId < s.partnerId) teklifYap(0, true);
}

async function adaylariUygula() {
  const pc = s?.pc;
  if (!pc?.remoteDescription) return;
  const liste = s.bekleyenAdaylar;
  s.bekleyenAdaylar = [];
  for (const a of liste) await pc.addIceCandidate(a).catch(() => {});
}

function uzakSesiBagla(akis) {
  if (!s) return;
  if (!s.uzakSes) {
    s.uzakSes = document.createElement('audio');
    s.uzakSes.autoplay = true;
    s.uzakSes.setAttribute('playsinline', '');
    document.body.append(s.uzakSes);
  }
  s.uzakSes.srcObject = akis;
  s.uzakSes.play().catch(() => {});
  konusmaGostergesi(akis);
}

// Partner konuşurken mikrofon düğmesi parlar
function konusmaGostergesi(akis) {
  try {
    s.analizKaynak?.disconnect();
    const ctx = sesMotoru();
    if (!ctx) return;
    // Analiz düğümü hoparlöre bağlanmaz: sadece ölçer, karşı tarafın sesi <audio> öğesinden çalar
    const kaynak = ctx.createMediaStreamSource(akis);
    const analiz = ctx.createAnalyser();
    analiz.fftSize = 512;
    kaynak.connect(analiz);
    s.analizKaynak = kaynak;
    const veri = new Uint8Array(analiz.fftSize);
    const dongu = () => {
      if (!s?.kok) return;
      analiz.getByteTimeDomainData(veri);
      let top = 0;
      for (const v of veri) top += (v - 128) * (v - 128);
      const seviye = Math.sqrt(top / veri.length);
      s.kok.querySelector('#sesliBtn')?.classList.toggle('konusuyor', seviye > 6);
      s.seviyeDongusu = requestAnimationFrame(dongu);
    };
    dongu();
  } catch {
    /* gösterge olmadan da konuşma çalışır */
  }
}

async function mesajAl(tip, veri) {
  if (!s || !tip.startsWith('ses_')) return;
  if (tip === 'ses_ac') {
    if (s.durum === 'kapali') {
      s.durum = 'davetli';
      sesCal('davet');
      davetKutusuGoster();
      ciz();
    } else if (s.mikrofon) {
      // İkimiz aynı anda başlattık ya da partner sayfayı yenileyip yeniden başlattı
      baglantiKur();
    }
  } else if (tip === 'ses_katil') {
    if (s.mikrofon && s.durum !== 'kapali') baglantiKur();
  } else if (tip === 'ses_ret') {
    if (s.durum === 'bekliyor') bitir(false, t('sesliReddetti', { ad: s.partnerAdi }));
  } else if (tip === 'ses_bitti') {
    if (s.durum === 'davetli') {
      davetKutusunuKaldir();
      s.durum = 'kapali';
      ciz();
    } else bitir(false, t('sesliPartnerAyrildi', { ad: s.partnerAdi }));
  } else if (tip === 'ses_teklif') {
    if (!s.mikrofon) return;
    if (s.kurulum) await s.kurulum;
    if (!s?.pc) await baglantiKur();
    const pc = s?.pc;
    if (!pc) return;
    await pc.setRemoteDescription(veri.sdp);
    await adaylariUygula();
    const cevap = await pc.createAnswer();
    await pc.setLocalDescription(cevap);
    s.kanal.gonder('ses_cevap', { sdp: pc.localDescription.toJSON() });
  } else if (tip === 'ses_cevap') {
    const pc = s.pc;
    if (!pc || pc.signalingState !== 'have-local-offer') return;
    await pc.setRemoteDescription(veri.sdp);
    await adaylariUygula();
  } else if (tip === 'ses_aday') {
    // Bağlantı henüz kurulmadıysa aday sırada bekler
    s.bekleyenAdaylar.push(veri.aday);
    await adaylariUygula();
  }
}
