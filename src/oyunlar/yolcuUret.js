import { bolumUret, gezenKonum } from './yolcuParca.js';

export { gezenKonum };

// İki Yolcu: bölümler ve fizik (Phaser'dan bağımsız, testte node ile de çalışır).
// Birim: 1 kare = 1 birim, y aşağı doğru artar. Her oyuncu kendi karakterini hesaplar.
//
// Harita işaretleri:
//   #  duvar / zemin          .  boşluk
//   /  \  rampa (eğik zemin; '/' sağa doğru yükselir)
//   P  Pembe başlangıç        M  Mavi başlangıç
//   p  Pembe çıkış kapısı     m  Mavi çıkış kapısı
//   ~  pembe su (Mavi için tehlikeli)   =  mavi su (Pembe için tehlikeli)   x  mor bataklık (ikisi için)
//   a b c d  basınç düğmesi: üstünde biri (ya da kutu) durdukça A B C D kapısı açılır
//   g h      zamanlı düğme: basınca G H kapısı birkaç saniye açık kalır
//   e f      kaldıraç: dokununca E/F kapısını açar-kapar, u/v köprüsünü indirir-kaldırır
//   u v      köprü: e/f kaldıracı açıkken katı zemin
//   o        çöken taş: üstüne basınca az sonra düşer, biraz sonra geri gelir
//   w        rüzgâr: üstündeki boşlukta yukarı doğru hava akımı (içinde süzülünür)
//   k        itilebilir kutu (başlangıç yeri)
//   *  pembe elmas (Pembe toplar)   +  mavi elmas (Mavi toplar)
// Haritanın yanında hareketli gövdeler:
//   asansor: [{x, y, w, y2, tetik}]          tetik düğmesine basılınca y2'ye çıkar
//   gezen:   [{x, y, w, x2, y2, per}]        iki nokta arasında sürekli gidip gelir (per saniyede bir tur)
//   terazi:  [{a:{x,y,w}, b:{x,y,w}, ra, rb}] birinci kefeye basılınca o ra kadar iner, ikincisi rb kadar kalkar
//   kopru:   [{x, y, w, tetik}]               tetik açıkken (düğme basılı / kaldıraç açık) görünen köprü
//   sure:    {g: sn, h: sn}                   zamanlı düğmelerin açık kalma süresi

export const G = 40; // yerçekimi
export const ZIPLAMA = 16; // ≈ 3.2 kare yükseklik
export const HIZ = 6.2;
export const EN = 0.72;
export const BOY = 0.88;
const ASANSOR_HIZ = 3.2;
const TERAZI_HIZ = 0.45; // kefe oranı (0-1) / sn
export const KALINLIK = 0.35; // hareketli gövdelerin kalınlığı
export const SU_YUZEY = 0.62; // (eski haritalar) su yüzeyinin karedeki yüksekliği
// Havuzlar zemin bandının içine oyulmuştur: sıvı hücresinin üst yarısı sıvı, alt yarısı taş (havuzun dibi).
export const SIVI = new Set(['~', '=', 'x']);
export const SIVI_YUZEY = 0.05; // sıvı yüzeyi zeminle aynı hizada (ayak bunun altına inerse yanar)
export const HAVUZ_DIBI = 0.35; // sığ havuzun dibi hücrenin üstünden bu kadar aşağıda
const ITME_HIZ = 3.4;
export const COKME_GECIKME = 0.7;
export const COKUK_SURE = 3.2;
const RUZGAR_HIZ = 7;

// Her oyunda tohumdan yeni, benzersiz bir bölüm üretilir (aynı tohum iki tarafta aynı bölümü verir).
// seviye: bölüm numarası (1, 2, 3, ...) — ilerledikçe bölümler büyür ve yeni düzenekler gelir.
export function bolumSec(tohum, seviye) {
  return bolumUret(tohum, seviye);
}

// Tohumdan bölüm numarası: tohum = numara * 1e9 + rastgele
export function tohumdanSeviye(tohum) {
  const n = Math.floor(Number(tohum) / 1e9);
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

// Bölüm numarasına göre yıldız tavanı (sunucudaki kuralla aynı)
export function seviyeZorluk(n) {
  return n <= 4 ? 'kolay' : n <= 10 ? 'orta' : 'zor';
}

// Haritayı çözümle
export function bolumKur(b) {
  const harita = b.harita.map((s) => s.split(''));
  const yuk = harita.length;
  const gen = Math.max(...harita.map((r) => r.length));
  const bul = (ch) => {
    const l = [];
    harita.forEach((r, y) => r.forEach((c, x) => c === ch && l.push({ x, y })));
    return l;
  };
  const d = {
    b,
    harita,
    gen,
    yuk,
    bas: { pembe: bul('P')[0], mavi: bul('M')[0] },
    kapi: { pembe: bul('p')[0], mavi: bul('m')[0] },
    elmas: [...bul('*').map((e) => ({ ...e, renk: 'pembe' })), ...bul('+').map((e) => ({ ...e, renk: 'mavi' }))],
    dugme: {},
    kaldirac: {},
    asansor: (b.asansor || []).map((a) => ({ ...a })),
    gezen: (b.gezen || []).map((a) => ({ ...a })),
    terazi: (b.terazi || []).map((a) => ({ ra: a.r ?? 1, rb: a.r ?? 1, ...a })),
    kopru: (b.kopru || []).map((a) => ({ ...a })),
    sure: { g: 4, h: 4, ...(b.sure || {}) },
    kutuBas: bul('k'),
    coken: bul('o'),
    ruzgar: [],
  };
  d.elmas.forEach((e, i) => (e.i = i));
  for (const ch of 'abcdgh') d.dugme[ch] = bul(ch);
  for (const ch of 'ef') d.kaldirac[ch] = bul(ch)[0] || null;
  for (const k of d.kutuBas) harita[k.y][k.x] = '.';
  // Rüzgâr sütunları: rüzgâr taşının üstünde, ilk katı hücreye kadar
  for (const w of bul('w')) {
    let ust = w.y;
    while (ust - 1 >= 0 && !'#'.includes(harita[ust - 1][w.x]) && !'ABCDEFGH'.includes(harita[ust - 1][w.x])) ust--;
    d.ruzgar.push({ x: w.x, alt: w.y, ust });
  }
  return d;
}

export function yeniDurum(d) {
  return {
    zaman: 0,
    basili: { a: false, b: false, c: false, d: false, g: false, h: false },
    acikKadar: { g: -1, h: -1 },
    kaldirac: { e: false, f: false },
    asansor: d.asansor.map((a) => a.y),
    terazi: d.terazi.map(() => 0),
    kutu: d.kutuBas.map((k) => ({ x: k.x, y: k.y, vy: 0, son: -9 })),
    coken: Object.fromEntries(d.coken.map((c) => [`${c.x},${c.y}`, { t: 0, hal: 0 }])), // hal 0 sağlam, 1 titriyor, 2 düştü
    alinan: new Set(),
  };
}

const KATI = new Set(['#', 'w']);
export function hucre(d, x, y) {
  if (y < 0 || y >= d.yuk || x < 0 || x >= d.gen) return '#';
  return d.harita[y][x] || '#';
}

export function tetikAcik(ch, dur) {
  if ('abcd'.includes(ch)) return !!dur.basili[ch];
  if ('ef'.includes(ch)) return !!dur.kaldirac[ch];
  if ('gh'.includes(ch)) return dur.zaman < dur.acikKadar[ch];
  return false;
}

export function kapiAcik(ch, dur) {
  if ('ABCD'.includes(ch)) return !!dur.basili[ch.toLowerCase()];
  if ('EF'.includes(ch)) return !!dur.kaldirac[ch.toLowerCase()];
  if ('GH'.includes(ch)) return dur.zaman < dur.acikKadar[ch.toLowerCase()];
  return true;
}

// Bu hücre şu an katı mı? (kapalı kapılar katıdır; su, düğme ve kaldıraç zemin hizasında katı değil, altları katıdır)
export function kati(d, dur, x, y) {
  const c = hucre(d, x, y);
  if (KATI.has(c)) return true;
  if ('ABCDEFGH'.includes(c)) return !kapiAcik(c, dur);
  if (c === 'u') return !!dur.kaldirac.e;
  if (c === 'v') return !!dur.kaldirac.f;
  if (c === 'o') return dur.coken[`${x},${y}`]?.hal !== 2;
  return false;
}

// Ölünce doğulacak yer: öldüğü katın başı (kontrol noktası yoksa bölüm başı)
export function dogmaYeri(d, renk, y) {
  const l = d.b.kontrol || [];
  const k = l.find((q) => y <= q.b + 0.6 && y > q.b - 5.4);
  return k ? { x: k[renk], y: k.b } : null;
}

export function yeniOyuncu(d, renk, yer = null) {
  const s = d.bas[renk];
  if (yer) return { renk, x: yer.x, y: yer.y, vx: 0, vy: 0, yerde: true, yon: 1, olum: 0, zipBuf: 0, koyote: 0, asansorde: -1, ruzgarda: false };
  return { renk, x: s.x + 0.5, y: s.y + 1, vx: 0, vy: 0, yerde: true, yon: 1, olum: 0, zipBuf: 0, koyote: 0, asansorde: -1, ruzgarda: false };
}

// Hareketli gövdeler: [x0, y0, x1, y1] (asansörler, gezen platformlar, terazi kefeleri — bu sırayla)
export function govdeler(d, dur) {
  const l = [];
  d.asansor.forEach((a, i) => l.push([a.x, dur.asansor[i], a.x + a.w, dur.asansor[i] + KALINLIK]));
  d.gezen.forEach((g) => {
    const p = gezenKonum(g, dur.zaman);
    l.push([p.x, p.y, p.x + g.w, p.y + KALINLIK]);
  });
  d.terazi.forEach((t, i) => {
    const s = dur.terazi[i];
    l.push([t.a.x, t.a.y + s * t.ra, t.a.x + t.a.w, t.a.y + s * t.ra + KALINLIK]);
    l.push([t.b.x, t.b.y - s * t.rb, t.b.x + t.b.w, t.b.y - s * t.rb + KALINLIK]);
  });
  // Köprüler: tetik kapalıyken haritanın çok üstünde (dokunulmaz) durur
  d.kopru.forEach((k) => {
    const y = tetikAcik(k.tetik, dur) ? k.y : -50;
    l.push([k.x, y, k.x + k.w, y + KALINLIK]);
  });
  return l;
}


function ustunde(o, k) {
  return o && o.olum <= 0 && o.x + EN / 2 > k[0] + 0.05 && o.x - EN / 2 < k[2] - 0.05 && Math.abs(o.y - k[1]) < 0.08;
}
function kutuUstunde(b, k) {
  return b.x + 1 > k[0] + 0.05 && b.x < k[2] - 0.05 && Math.abs(b.y + 1 - k[1]) < 0.08;
}

// Bütün hareketli gövdeleri ilerlet; her gövdenin bu adımdaki kaymasını [dx, dy] döndürür
// korunan: ezilmesi engellenecek oyuncular (çevrimiçi oyunda yalnızca kendi karakterin;
// partnerin kendi ekranında korunur, gecikmeli görüntüsü iki tarafın gövdelerini ayrıştırmasın)
export function govdeAdimi(d, dur, dt, oyuncular = [], korunan = oyuncular) {
  const once = govdeler(d, dur);
  const ezme = (k, adim) =>
    adim > 0 && korunan.some((o) => o && o.olum <= 0 && o.x + EN / 2 > k[0] && o.x - EN / 2 < k[2] && o.y > k[1] + KALINLIK && o.y - BOY < k[1] + KALINLIK + adim + 0.02);
  d.asansor.forEach((a, i) => {
    const hedef = dur.basili[a.tetik] ? a.y2 : a.y;
    const y = dur.asansor[i];
    let adim = Math.sign(hedef - y) * Math.min(Math.abs(hedef - y), ASANSOR_HIZ * dt);
    if (ezme(once[i], adim)) adim = 0;
    dur.asansor[i] = y + adim;
  });
  dur.zaman += dt;
  let j = d.asansor.length + d.gezen.length;
  d.terazi.forEach((t, i) => {
    const ka = once[j];
    const kb = once[j + 1];
    const agirlik = (k) => oyuncular.filter((o) => ustunde(o, k)).length + dur.kutu.filter((b) => kutuUstunde(b, k)).length;
    const wa = agirlik(ka);
    const wb = agirlik(kb);
    const s = dur.terazi[i];
    let hedef = s;
    if (wa > 0 && wa >= wb) hedef = 1;
    else if (wb > wa) hedef = 0;
    let adim = Math.sign(hedef - s) * Math.min(Math.abs(hedef - s), TERAZI_HIZ * dt);
    // a kefesi inerken (adim>0) ya da b kefesi inerken (adim<0) altındakini ezmesin
    if (ezme(ka, adim * t.ra) || ezme(kb, -adim * t.rb)) adim = 0;
    dur.terazi[i] = s + adim;
    j += 2;
  });
  const sonra = govdeler(d, dur);
  return sonra.map((k, i) => {
    const dy = k[1] - once[i][1];
    return Math.abs(dy) > 5 ? [0, 0] : [k[0] - once[i][0], dy];
  });
}
// Eski ad (geriye uyum)
export const asansorAdimi = govdeAdimi;

function kutuCakisir(dur, x0, y0, x1, y1, haric = -1) {
  return dur.kutu.some((b, i) => i !== haric && x1 > b.x + 1e-4 && x0 < b.x + 1 - 1e-4 && y1 > b.y + 1e-4 && y0 < b.y + 1 - 1e-4);
}

function hucreCarpar(d, dur, x0, y0, x1, y1, kendi) {
  for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-6); y++) {
    for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-6); x++) {
      // Havuzun dibi: hücrenin alt yarısı katı
      if (SIVI.has(hucre(d, x, y))) {
        if (y1 > y + HAVUZ_DIBI + 1e-6) return true;
        continue;
      }
      if (kati(d, dur, x, y)) {
        // Kapanan kapı (ya da geri gelen taş) içindeki oyuncuyu sıkıştırmasın
        if (kendi && 'ABCDEFGHuvo'.includes(hucre(d, x, y)) && kendi.icinde?.(x, y)) continue;
        return true;
      }
    }
  }
  return false;
}

function kutuCarpar(d, dur, x0, y0, x1, y1, kendi) {
  return hucreCarpar(d, dur, x0, y0, x1, y1, kendi) || kutuCakisir(dur, x0, y0, x1, y1, kendi?.kutu ?? -1);
}

// Çarpan katı hücrelerin en üstteki satırı (küçük basamağa adım atmak için)
function engelUstu(d, dur, x0, y0, x1, y1) {
  let ust = null;
  for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-6); y++) {
    for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-6); x++) {
      let u = null;
      if (SIVI.has(hucre(d, x, y))) u = y1 > y + HAVUZ_DIBI + 1e-6 ? y + HAVUZ_DIBI : null;
      else if (kati(d, dur, x, y)) u = y;
      if (u !== null) ust = ust === null ? u : Math.min(ust, u);
    }
  }
  return ust;
}

export const EGIM = new Set(['/', '\\']);
// Eğik hücrenin (rampa) o x'teki yüzeyi: '/' sağa doğru yükselir, '\\' sola doğru yükselir
export function egimYuzeyi(c, x, r) {
  const fx = x - Math.floor(x);
  return c === '/' ? r + 1 - fx : r + fx;
}

// Kutular: yerçekimi ile düşer, kareye oturur
export function kutuAdimi(d, dur, dt) {
  const kl = govdeler(d, dur);
  dur.kutu.forEach((b, i) => {
    b.vy = Math.min(b.vy + G * dt, 20);
    let ny = b.y + b.vy * dt;
    const carp = (yy) => hucreCarpar(d, dur, b.x + 0.02, yy, b.x + 0.98, yy + 1) || kutuCakisir(dur, b.x + 0.02, yy, b.x + 0.98, yy + 1, i);
    if (carp(ny)) {
      ny = Math.floor(ny + 1) - 1;
      while (carp(ny) && ny > b.y - 1) ny -= 1;
      b.vy = 0;
    }
    for (const k of kl) {
      if (b.x + 0.98 > k[0] && b.x + 0.02 < k[2] && b.y + 1 <= k[1] + 0.05 && ny + 1 >= k[1]) {
        ny = k[1] - 1;
        b.vy = 0;
      }
    }
    b.y = ny;
    if (b.y > d.yuk + 2) {
      // Haritadan düştüyse başladığı yere dönsün
      b.x = d.kutuBas[i].x;
      b.y = d.kutuBas[i].y;
      b.vy = 0;
    }
  });
}

// Çöken taşlar: oyuncu üstüne basınca titrer, düşer, sonra (boşsa) geri gelir
export function cokenAdimi(d, dur, dt, oyuncular) {
  for (const c of d.coken) {
    const s = dur.coken[`${c.x},${c.y}`];
    if (s.hal === 0) {
      const basan = oyuncular.some((o) => o && o.olum <= 0 && Math.abs(o.y - c.y) < 0.08 && o.x + EN / 2 > c.x + 0.02 && o.x - EN / 2 < c.x + 0.98);
      if (basan) {
        s.hal = 1;
        s.t = COKME_GECIKME;
      }
    } else if (s.hal === 1) {
      s.t -= dt;
      if (s.t <= 0) {
        s.hal = 2;
        s.t = COKUK_SURE;
      }
    } else {
      s.t -= dt;
      const dolu = oyuncular.some((o) => o && o.olum <= 0 && o.x + EN / 2 > c.x && o.x - EN / 2 < c.x + 1 && o.y > c.y && o.y - BOY < c.y + 1);
      if (s.t <= 0 && !dolu) s.hal = 0;
    }
  }
}

// Bir oyuncuyu dt kadar ilerlet. girdi: {sol, sag, zipla(basili)}
export function oyuncuAdimi(d, dur, o, girdi, dt, govdeHareket = []) {
  if (o.olum > 0) return null;
  const yarim = EN / 2;
  // Hareketli gövdenin üstündeyse onunla birlikte taşınır
  const tasi = o.asansorde >= 0 ? govdeHareket[o.asansorde] : null;
  if (tasi) {
    if (tasi[0] && !kutuCarpar(d, dur, o.x + tasi[0] - yarim, o.y - BOY, o.x + tasi[0] + yarim, o.y - 0.02, null)) o.x += tasi[0];
    o.y += tasi[1];
  }

  const yonGirdi = (girdi.sag ? 1 : 0) - (girdi.sol ? 1 : 0);
  const hedefVx = yonGirdi * HIZ;
  const ivme = o.yerde ? 60 : 34;
  o.vx += Math.sign(hedefVx - o.vx) * Math.min(Math.abs(hedefVx - o.vx), ivme * dt);
  if (yonGirdi) o.yon = yonGirdi;

  // Zıplama tamponu ve koyote süresi (kenardan az sonra da zıplanabilsin)
  if (girdi.zipla && !o.zipOnce) o.zipBuf = 0.12;
  o.zipOnce = !!girdi.zipla;
  o.zipBuf = Math.max(0, o.zipBuf - dt);
  o.koyote = o.yerde ? 0.09 : Math.max(0, o.koyote - dt);
  let zipladi = false;
  if (o.zipBuf > 0 && o.koyote > 0) {
    o.vy = -ZIPLAMA;
    o.zipBuf = 0;
    o.koyote = 0;
    o.yerde = false;
    zipladi = true;
  }
  // Rüzgâr: sütunun içinde yukarı süzül, tepesinde asılı kal
  o.ruzgarda = false;
  for (const r of d.ruzgar) {
    if (o.x > r.x - 0.05 && o.x < r.x + 1.05 && o.y > r.ust + 0.2 && o.y - BOY < r.alt) {
      o.ruzgarda = true;
      const tepe = r.ust + BOY + 0.35; // ayağın süzüleceği yükseklik
      const hedef = o.y > tepe ? -RUZGAR_HIZ : 0;
      o.vy += Math.sign(hedef - o.vy) * Math.min(Math.abs(hedef - o.vy), 70 * dt);
      o.vy -= G * dt; // aşağıdaki yerçekimini dengele
    }
  }
  // Tuş erken bırakılırsa daha alçak zıplar
  if (!girdi.zipla && o.vy < -ZIPLAMA * 0.45 && !o.ruzgarda) o.vy = -ZIPLAMA * 0.45;
  o.vy = Math.min(o.vy + G * dt, 22);

  const kendi = { icinde: (x, y) => o.x + yarim > x && o.x - yarim < x + 1 && o.y > y && o.y - BOY < y + 1 };
  const kutular = govdeler(d, dur);

  // Yatay
  let nx = o.x + o.vx * dt;
  let itilen = -1;
  const tasCarpar = kutuCarpar(d, dur, nx - yarim, o.y - BOY, nx + yarim, o.y, kendi);
  const govdeCarpan = kutular.find((k) => nx + yarim > k[0] && nx - yarim < k[2] && o.y > k[1] + 0.02 && o.y - BOY < k[3]);
  if (tasCarpar || govdeCarpan) {
    let adim = null;
    let itti = false;
    // Kutu itme: yerdeyken önündeki kutuyu yavaşça it
    if (o.yerde && !govdeCarpan && !hucreCarpar(d, dur, nx - yarim, o.y - BOY, nx + yarim, o.y, kendi)) {
      const dx = nx - o.x;
      const i = dur.kutu.findIndex((b) => nx + yarim > b.x && nx - yarim < b.x + 1 && o.y > b.y + 0.02 && o.y - BOY < b.y + 1);
      const b = dur.kutu[i];
      if (b && Math.abs(b.y + 1 - o.y) < 0.3 && Math.sign(b.x + 0.5 - o.x) === Math.sign(dx) && b.vy === 0) {
        const sdx = Math.sign(dx) * Math.min(Math.abs(dx), ITME_HIZ * dt);
        const bx = b.x + sdx;
        const bos = !hucreCarpar(d, dur, bx + 0.02, b.y + 0.02, bx + 0.98, b.y + 0.98) && !kutuCakisir(dur, bx, b.y, bx + 1, b.y + 1, i);
        if (bos) {
          b.x = bx;
          b.son = dur.zaman;
          nx = o.x + sdx;
          if (kutuCakisir(dur, nx - yarim, o.y - BOY, nx + yarim, o.y, -1)) nx = sdx > 0 ? b.x - yarim - 1e-3 : b.x + 1 + yarim + 1e-3;
          o.vx = Math.sign(o.vx) * Math.min(Math.abs(o.vx), ITME_HIZ);
          itilen = i;
          itti = true;
        }
      }
    }
    if (!itti) {
      // Yerdeyken yarım kareden alçak basamağa (rampa dibi, asansör) kendiliğinden çık
      if (o.yerde && !govdeCarpan) {
        const ust = engelUstu(d, dur, nx - yarim, o.y - BOY, nx + yarim, o.y);
        if (ust !== null && o.y - ust > 0 && o.y - ust <= 0.6) adim = ust;
      } else if (o.yerde && govdeCarpan && !tasCarpar && o.y - govdeCarpan[1] <= 0.6) adim = govdeCarpan[1];
      if (adim !== null && !kutuCarpar(d, dur, nx - yarim, adim - BOY, nx + yarim, adim, kendi)) {
        o.y = adim;
      } else {
        nx = o.x;
        o.vx = 0;
      }
    }
  }
  o.x = nx;

  // Dikey
  let ny = o.y + o.vy * dt;
  o.asansorde = -1;
  const eskiYerde = o.yerde;
  o.yerde = false;
  if (o.vy >= 0) {
    // Zemin: ayak hücresi ya da kutu
    if (kutuCarpar(d, dur, o.x - yarim, o.y - BOY, o.x + yarim, ny, kendi)) {
      // Kutunun üstü de tam sayı değilse (düşen kutu) onun üstüne otur
      const k = dur.kutu.find((b) => o.x + yarim > b.x && o.x - yarim < b.x + 1 && b.y >= o.y - 0.05 && b.y <= ny);
      if (k) ny = k.y;
      else {
        // Ayağın altındaki en üst katı yüzey (tam kare ya da havuz dibi)
        const ust = engelUstu(d, dur, o.x - yarim, o.y - 0.05, o.x + yarim, ny);
        if (ust !== null && ust >= o.y - 0.06) ny = ust;
        else {
          ny = Math.floor(ny);
          while (kutuCarpar(d, dur, o.x - yarim, ny - BOY, o.x + yarim, ny, kendi) && ny > o.y - 1) ny -= 1;
        }
      }
      o.vy = 0;
      o.yerde = true;
    }
    // Hareketli gövde üstü
    kutular.forEach((k, i) => {
      if (o.x + yarim > k[0] && o.x - yarim < k[2] && o.y <= k[1] + 0.05 && ny >= k[1]) {
        ny = k[1];
        o.vy = 0;
        o.yerde = true;
        o.asansorde = i;
      }
    });
  } else {
    if (kutuCarpar(d, dur, o.x - yarim, ny - BOY, o.x + yarim, o.y, kendi) || kutular.some((k) => o.x + yarim > k[0] && o.x - yarim < k[2] && ny - BOY < k[3] && o.y - BOY >= k[3] - 0.05)) {
      ny = o.y;
      o.vy = 0;
    }
  }
  o.y = ny;
  // Rampa: ayağın altındaki eğik hücrenin yüzeyine otur (yokuş aşağı inerken de yapışık kal)
  if (o.vy >= 0) {
    const cx = Math.floor(o.x);
    for (const r of [Math.floor(o.y - 0.5), Math.floor(o.y - 0.5) + 1]) {
      const c = hucre(d, cx, r);
      if (!EGIM.has(c)) continue;
      const yz = egimYuzeyi(c, o.x, r);
      // Yerdeyken yalnızca küçük farkta yapış (rampanın altından geçerken yukarı çekilmesin)
      if ((o.y >= yz - 0.01 && o.y <= yz + (eskiYerde ? 0.3 : 0.75)) || (eskiYerde && o.y < yz && yz - o.y < 0.55)) {
        o.y = yz;
        o.vy = 0;
        o.yerde = true;
        break;
      }
    }
  }
  const indi = o.yerde && !eskiYerde;

  // Tehlike: ayağının değdiği hücreler (su zemin hizasında)
  // Su yüzeyi karenin alt kısmındadır: ayak yüzeye değince (üstünden zıplarken değil)
  // Tehlike: ayak, oyuğun içindeki sıvının yüzeyinin altına indiyse
  let olum = false;
  const ayakY = Math.floor(o.y - 0.02);
  if (o.y > ayakY + SIVI_YUZEY) {
    for (const x of [Math.floor(o.x - 0.1), Math.floor(o.x + 0.1)]) {
      const c = hucre(d, x, ayakY);
      if (c === 'x' || (c === '~' && o.renk === 'mavi') || (c === '=' && o.renk === 'pembe')) olum = true;
    }
  }
  if (o.y > d.yuk + 2) olum = true;
  if (olum) o.olum = 1.1;
  return { zipladi, indi, olum, itilen };
}

// Su ve düğme hücreleri zemin hizasındadır: altındaki hücre katı olmalı. Görünüşte yüzey bir karenin alt kısmında.
export function dugmeleriHesapla(d, dur, oyuncular) {
  for (const ch of 'abcdgh') {
    dur.basili[ch] = d.dugme[ch].some(
      (h) =>
        oyuncular.some((o) => o && o.olum <= 0 && Math.floor(o.y - 0.1) === h.y && o.x + EN / 2 > h.x + 0.1 && o.x - EN / 2 < h.x + 0.9) ||
        dur.kutu.some((b) => Math.abs(b.y - h.y) < 0.1 && b.x + 1 > h.x + 0.1 && b.x < h.x + 0.9),
    );
  }
  // Zamanlı düğme: basılı kaldıkça süre baştan başlar
  for (const ch of 'gh') if (dur.basili[ch]) dur.acikKadar[ch] = dur.zaman + d.sure[ch];
}

// Kaldıraca yakın mı (dokunma ile çevrilir)
export function kaldiracYakin(d, o) {
  for (const ch of 'ef') {
    const k = d.kaldirac[ch];
    if (k && Math.abs(o.x - (k.x + 0.5)) < 1.2 && Math.abs(o.y - (k.y + 1)) < 1.3) return ch;
  }
  return null;
}

export function elmasAl(d, dur, o) {
  const l = [];
  for (const e of d.elmas) {
    if (dur.alinan.has(e.i) || e.renk !== o.renk) continue;
    if (Math.abs(o.x - (e.x + 0.5)) < 0.7 && Math.abs(o.y - BOY / 2 - (e.y + 0.5)) < 0.8) l.push(e.i);
  }
  return l;
}

export function kapida(d, o) {
  const k = d.kapi[o.renk];
  return o.olum <= 0 && o.yerde && Math.abs(o.x - (k.x + 0.5)) < 0.6 && Math.floor(o.y - 0.1) === k.y;
}

export function performans(b, sureMs, elmas, toplamElmas, olum) {
  const s = sureMs / 1000;
  let p = 1;
  if (s <= b.par * 1.6 && elmas >= Math.ceil(toplamElmas / 2)) p = 2;
  if (s <= b.par && elmas === toplamElmas && olum <= 2) p = 3;
  return p;
}
