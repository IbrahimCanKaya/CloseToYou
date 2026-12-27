// Oyunun sesleri: arka plan müziği (döngü) ve efektler.
// Efektler dosya olmadan Web Audio ile üretilir (uygulama büyümez, telif yok).
// Tarayıcılar sesi ilk dokunuştan önce çalmaya izin vermez: ilk dokunuşta ses motoru açılır.

const MUZIK_ADRESI = '/muzik.mp3';
const MUZIK_SURESI = 50.5263; // döngünün tam uzunluğu (sn), dongu.py ile aynı
const MUZIK_SES = 0.32;
const EFEKT_SES = 0.55;

let ctx = null;
let ana = null; // efektlerin ana ses düğümü
let muzikKazanc = null;
let muzikKaynak = null;
let muzikTampon = null;
let muzikYukleniyor = null;
let cikis = null; // bütün seslerin hoparlöre giden son düğümü
let akisHedefi = null; // sesli sohbet sırasında: sesleri <audio> üzerinden çalmak için
let akisCalar = null;

const ayar = {
  muzik: oku('ctyMuzik', true),
  efekt: oku('ctyEfekt', true),
};

function oku(anahtar, varsayilan) {
  try {
    const v = localStorage.getItem(anahtar);
    return v === null ? varsayilan : v === '1';
  } catch {
    return varsayilan;
  }
}

function yaz(anahtar, deger) {
  try {
    localStorage.setItem(anahtar, deger ? '1' : '0');
  } catch {
    /* gizli sekme vb. */
  }
}

function motor() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  cikis = ctx.createGain();
  cikis.connect(ctx.destination);
  ana = ctx.createGain();
  ana.gain.value = EFEKT_SES;
  ana.connect(cikis);
  muzikKazanc = ctx.createGain();
  muzikKazanc.gain.value = 0;
  muzikKazanc.connect(cikis);
  // Bazı telefonlar (özellikle mikrofon açılınca) ses motorunu duraklatır: sayfa açıksa uyandır
  ctx.onstatechange = () => {
    if (ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume().catch(() => {});
  };
  return ctx;
}

// Sesli sohbetin konuşma göstergesi de aynı ses motorunu kullanır (ikinci motor açılmasın)
export function sesMotoru() {
  return motor();
}

// İlk dokunuşta ses motorunu aç ve (açıksa) müziği başlat
function ilkDokunus() {
  const c = motor();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  if (ayar.muzik) muzikBaslat();
}
['pointerdown', 'keydown', 'touchstart'].forEach((o) => window.addEventListener(o, ilkDokunus, { passive: true }));

// Uygulama arka plana alınınca sus (pil), geri gelince devam et
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend();
  else ctx.resume();
});

// ---------------------------------------------------------------- müzik

async function muzikYukle() {
  if (muzikTampon) return muzikTampon;
  if (!muzikYukleniyor) {
    muzikYukleniyor = fetch(MUZIK_ADRESI)
      .then((r) => r.arrayBuffer())
      .then((b) => new Promise((coz, red) => ctx.decodeAudioData(b, coz, red)))
      .then((t) => (muzikTampon = t))
      .catch(() => (muzikYukleniyor = null));
  }
  return muzikYukleniyor;
}

// MP3 başına sessizlik ekler: döngü sınırlarını gerçek sesin başladığı yere göre ayarla
function sessizlikBasi(t) {
  const v = t.getChannelData(0);
  let i = 0;
  while (i < v.length && Math.abs(v[i]) < 1e-4 && i < t.sampleRate * 0.2) i++;
  return i / t.sampleRate;
}

async function muzikBaslat() {
  if (!ctx || muzikKaynak) return;
  const t = await muzikYukle();
  if (!t || muzikKaynak || !ayar.muzik) return;
  const bas = sessizlikBasi(t);
  muzikKaynak = ctx.createBufferSource();
  muzikKaynak.buffer = t;
  muzikKaynak.loop = true;
  muzikKaynak.loopStart = bas;
  muzikKaynak.loopEnd = Math.min(t.duration, bas + MUZIK_SURESI);
  muzikKaynak.connect(muzikKazanc);
  muzikKaynak.start(0, bas);
  const s = ctx.currentTime;
  muzikKazanc.gain.cancelScheduledValues(s);
  muzikKazanc.gain.setValueAtTime(0, s);
  muzikKazanc.gain.linearRampToValueAtTime(MUZIK_SES, s + 2.5);
}

function muzikDurdur() {
  if (!ctx || !muzikKaynak) return;
  const k = muzikKaynak;
  muzikKaynak = null;
  const s = ctx.currentTime;
  muzikKazanc.gain.cancelScheduledValues(s);
  muzikKazanc.gain.setValueAtTime(muzikKazanc.gain.value, s);
  muzikKazanc.gain.linearRampToValueAtTime(0, s + 0.6);
  k.stop(s + 0.65);
}

// Oyun sırasında müziği biraz kıs (efektler öne çıksın)
let muzikKisikMi = false;
let sesliAktif = false;

export function muzikKis(kisik) {
  muzikKisikMi = kisik;
  muzikSeviyesi();
}

// Sesli sohbet sürerken müzik iyice kısılır, konuşma rahat duyulsun.
// Ayrıca telefonlar mikrofon açıkken ses motorunun doğrudan çıkışını kısıp susturabiliyor;
// bu yüzden sohbet boyunca efektler ve müzik, karşı tarafın sesinin çaldığı yoldan
// (bir <audio> öğesi üzerinden) çalınır.
export function muzikSesli(aktif) {
  sesliAktif = aktif;
  const c = motor();
  if (c) {
    c.resume().catch(() => {});
    if (aktif && !akisHedefi && c.createMediaStreamDestination) {
      akisHedefi = c.createMediaStreamDestination();
      akisCalar = document.createElement('audio');
      akisCalar.autoplay = true;
      akisCalar.setAttribute('playsinline', '');
      akisCalar.srcObject = akisHedefi.stream;
      document.body.append(akisCalar);
      akisCalar
        .play()
        .then(() => {
          // <audio> gerçekten çalıyorsa doğrudan çıkışı kapat (iki kez duyulmasın)
          if (!akisHedefi) return;
          cikis.disconnect();
          cikis.connect(akisHedefi);
        })
        .catch(() => {
          /* çalamazsa doğrudan çıkış devam eder */
        });
    } else if (!aktif && akisHedefi) {
      cikis.disconnect();
      cikis.connect(c.destination);
      akisCalar.srcObject = null;
      akisCalar.remove();
      akisCalar = null;
      akisHedefi = null;
    }
  }
  muzikSeviyesi();
}

function muzikSeviyesi() {
  if (!ctx || !muzikKaynak) return;
  const s = ctx.currentTime;
  const hedef = MUZIK_SES * (sesliAktif ? 0.25 : muzikKisikMi ? 0.6 : 1);
  muzikKazanc.gain.cancelScheduledValues(s);
  muzikKazanc.gain.setValueAtTime(muzikKazanc.gain.value, s);
  muzikKazanc.gain.linearRampToValueAtTime(hedef, s + 0.8);
}

// ---------------------------------------------------------------- efektler

// Tek bir ton: frekans, başlama gecikmesi, süre, dalga, ses, (isteğe bağlı) bitiş frekansı
function ton(f, gecikme, sure, dalga = 'sine', ses = 0.3, fBitis = null) {
  const s = ctx.currentTime + gecikme;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = dalga;
  o.frequency.setValueAtTime(f, s);
  if (fBitis) o.frequency.exponentialRampToValueAtTime(fBitis, s + sure);
  g.gain.setValueAtTime(0, s);
  g.gain.linearRampToValueAtTime(ses, s + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, s + sure);
  o.connect(g).connect(ana);
  o.start(s);
  o.stop(s + sure + 0.05);
}

// Zil: temel ton + hafif üst harmonik (çan rengi)
function zil(f, gecikme, sure = 0.9, ses = 0.22) {
  ton(f, gecikme, sure, 'sine', ses);
  ton(f * 2.76, gecikme, sure * 0.35, 'sine', ses * 0.25);
}

// Kısa gürültü patlaması (tık, fırça)
function gurultu(gecikme, sure, ses, filtre = 2000) {
  const s = ctx.currentTime + gecikme;
  const n = Math.floor(ctx.sampleRate * sure);
  const t = ctx.createBuffer(1, n, ctx.sampleRate);
  const v = t.getChannelData(0);
  for (let i = 0; i < n; i++) v[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const k = ctx.createBufferSource();
  k.buffer = t;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = filtre;
  const g = ctx.createGain();
  g.gain.value = ses;
  k.connect(f).connect(g).connect(ana);
  k.start(s);
}

const NOTA = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G6: 1568 };

const EFEKTLER = {
  // Düğme
  tik: () => ton(1400, 0, 0.05, 'sine', 0.08),
  // Puzzle parçasını tutmak
  al: () => {
    ton(520, 0, 0.09, 'triangle', 0.14, 700);
    gurultu(0, 0.03, 0.05, 3000);
  },
  // Parça yerine oturdu
  yerlesti: () => {
    gurultu(0, 0.04, 0.22, 1800);
    zil(NOTA.E6, 0.01, 0.5, 0.13);
  },
  // Partnerin parçası yerine oturdu (daha hafif)
  yerlestiPartner: () => {
    gurultu(0, 0.03, 0.12, 1800);
    zil(NOTA.C6, 0.01, 0.4, 0.07);
  },
  // Doğru cevap / bildi
  dogru: () => [NOTA.C5, NOTA.E5, NOTA.G5, NOTA.C6].forEach((f, i) => zil(f, i * 0.07, 0.8, 0.17)),
  // Yanlış / bilemedi (yumuşak, cezalandırmayan)
  yanlis: () => {
    ton(392, 0, 0.28, 'triangle', 0.13);
    ton(330, 0.14, 0.38, 'triangle', 0.12);
  },
  // Gökyüzüne yıldız eklendi: parıltı
  yildiz: () => [NOTA.G5, NOTA.C6, NOTA.E6, NOTA.G6, NOTA.E6 * 2].forEach((f, i) => zil(f, i * 0.06, 0.7, 0.1)),
  // Kalpler birleşti: sıcak akor + kalp atışı
  kalp: () => {
    [261.63, 329.63, 392, 493.88].forEach((f) => ton(f, 0, 2.2, 'sine', 0.09));
    [523.25, 659.25].forEach((f, i) => zil(f, 0.25 + i * 0.12, 1.6, 0.12));
    [0.9, 1.15, 1.7, 1.95].forEach((g) => ton(90, g, 0.18, 'sine', 0.35, 50));
  },
  // Davet geldi: ding-dong
  davet: () => {
    zil(NOTA.E6, 0, 0.7, 0.2);
    zil(NOTA.C6, 0.18, 0.9, 0.2);
  },
  // Sohbet mesajı geldi: baloncuk
  mesaj: () => ton(600, 0, 0.12, 'sine', 0.16, 1200),
  // Yeni tur / yeni soru
  tur: () => {
    gurultu(0, 0.25, 0.05, 900);
    zil(NOTA.A5, 0.05, 0.5, 0.1);
  },
  // Son saniyeler: tik tak
  sayac: () => ton(1200, 0, 0.04, 'square', 0.035),
};

export function sesCal(ad) {
  if (!ayar.efekt || !ctx || ctx.state !== 'running') return;
  const f = EFEKTLER[ad];
  if (f) {
    try {
      f();
    } catch {
      /* ses çalınamazsa oyun etkilenmesin */
    }
  }
}

// ---------------------------------------------------------------- kontroller

export function sesAyarlari() {
  return { ...ayar };
}

export function muzikAcKapa() {
  ayar.muzik = !ayar.muzik;
  yaz('ctyMuzik', ayar.muzik);
  motor();
  if (ayar.muzik) muzikBaslat();
  else muzikDurdur();
  return ayar.muzik;
}

export function efektAcKapa() {
  ayar.efekt = !ayar.efekt;
  yaz('ctyEfekt', ayar.efekt);
  return ayar.efekt;
}
