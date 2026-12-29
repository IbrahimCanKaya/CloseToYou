// İki Kürekçi: tohumdan nehir üretimi ve kayık fiziği.
// Nehir iki tarafta da aynı tohumdan birebir aynı üretilir.
// Fizik sadece ev sahibi tarafta (küçük kimlik) çalışır, diğer taraf gelen durumu çizer;
// yine de fizik burada durur ki test edilebilsin ve gerekirse iki taraf da kullanabilsin.
//
// Koordinatlar: nehir z = 0'dan z = -uzunluk'a akar. x yatay. Kayığın açısı a = 0 iken
// burnu -z yönüne (akıntı yönüne) bakar.

export const AYARLAR = {
  // uzunluk: nehrin boyu, yari: nehrin yarı genişliği, akinti: akıntı hızı,
  // kivrim: nehrin kıvrılma miktarı, bosluk: kaya duvarlarındaki geçidin genişliği,
  // duvarOran: kaya sıralarının diğer engellere oranı, par: iyi sayılan süre (sn)
  kolay: { uzunluk: 160, yari: 6.4, akinti: 0.7, kivrim: 0, bosluk: 4.4, duvarOran: 0.3, aralik: [11, 15], par: 45 },
  orta: { uzunluk: 240, yari: 6, akinti: 0.95, kivrim: 3.2, bosluk: 3.8, duvarOran: 0.45, aralik: [10, 13], par: 70 },
  zor: { uzunluk: 320, yari: 5.6, akinti: 1.2, kivrim: 4.6, bosluk: 3.3, duvarOran: 0.55, aralik: [9, 12], par: 100 },
};

// Kayık gövdesi: burun, orta ve kıçta üç daire
export const GOVDE_R = 0.55;
export const GOVDE_BOY = 0.85;

const ITKI = 1.6; // tek kürek tam güçte ileri itki
const TORK = 2.0; // tek kürek tam güçte dönme
const ILERI_DIRENC = 0.55; // ileri yönde suyun direnci (az)
const YAN_DIRENC = 3.2; // yana kaymaya direnç (omurga etkisi)
const DONUS_DIRENC = 2.2;
const SEKME = 0.25; // çarpınca geri sekme (0 hiç, 1 tam)
const SURTUNME = 0.35; // kayaya sürtünürken kayma direnci
const KUTLE = 1;
const ATALET = 0.9;

function rastgele(tohum) {
  let h = 1779033703 ^ tohum.length;
  for (let i = 0; i < tohum.length; i++) {
    h = Math.imul(h ^ tohum.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function nehirUret(tohum, zorluk = 'kolay') {
  const A = AYARLAR[zorluk] || AYARLAR.kolay;
  const r = rastgele(`kayik-${tohum}`);
  const ara = (a, b) => a + r() * (b - a);

  // Kıvrımlar: iki sinüsün toplamı, başlangıçta düz başlar
  const k1 = ara(0.028, 0.04);
  const k2 = ara(0.06, 0.085);
  const f1 = r() * Math.PI * 2;
  const f2 = r() * Math.PI * 2;
  const ham = (z) => A.kivrim * (Math.sin(-z * k1 + f1) * 0.75 + Math.sin(-z * k2 + f2) * 0.35);
  const ham0 = ham(0);
  const yumusak = (z) => {
    const s = Math.min(1, Math.max(0, -z / 25));
    return s * s * (3 - 2 * s);
  };
  const merkez = (z) => (ham(z) - ham0) * yumusak(z);

  const kayalar = [];
  const nilufer = [];
  const kaya = (x, z, yaricap) => kayalar.push({ x, z, r: yaricap });

  let z = -16;
  const son = -A.uzunluk + 10;
  while (z > son) {
    const m = merkez(z);
    if (r() < A.duvarOran) {
      // Kaya duvarı: nehri boydan boya keser, tek bir geçit bırakır
      const yarim = A.bosluk / 2;
      const gecit = ara(-A.yari + yarim + 0.6, A.yari - yarim - 0.6);
      for (let x = -A.yari + 0.3; x <= A.yari - 0.3; x += 1.45) {
        const uzak = Math.abs(x - gecit);
        if (uzak < yarim + 0.75) continue;
        kaya(m + x + ara(-0.2, 0.2), z + ara(-0.45, 0.45), ara(0.72, 0.95));
      }
      // Geçidin biraz ötesinde ödül nilüferi (cesur olan alır)
      if (r() < 0.6) nilufer.push({ x: m + gecit + ara(-0.6, 0.6), z: z - ara(2.2, 3.2) });
    } else {
      // Dağınık kayalar: aralarında kayığın geçebileceği kadar boşluk kalır
      const n = 1 + Math.floor(r() * (zorluk === 'kolay' ? 2 : 3));
      const yerler = [];
      for (let i = 0; i < n; i++) {
        const yr = ara(0.75, zorluk === 'kolay' ? 1.1 : 1.35);
        let x = 0;
        let uygun = false;
        for (let deneme = 0; deneme < 10 && !uygun; deneme++) {
          x = ara(-A.yari + 1.2, A.yari - 1.2);
          uygun = yerler.every((y) => Math.abs(y.x - x) >= y.r + yr + 2.3);
        }
        if (!uygun) continue;
        yerler.push({ x, r: yr });
        kaya(m + x, z + ara(-1.5, 1.5), yr);
      }
      // Kayaların arasına ya da kenarına nilüfer
      if (r() < 0.75) {
        let x;
        let deneme = 0;
        do x = ara(-A.yari + 1, A.yari - 1);
        while (yerler.some((y) => Math.abs(y.x - x) < y.r + 1) && ++deneme < 8);
        nilufer.push({ x: m + x, z: z - ara(3, 5) });
      }
    }
    z -= ara(A.aralik[0], A.aralik[1]);
  }

  return {
    zorluk,
    ...A,
    merkez,
    kayalar,
    nilufer: nilufer.filter((n) => n.z > -A.uzunluk + 4),
    bitis: -A.uzunluk,
  };
}

// Merkez çizgisinin eğimi (dx/dz)
function egim(nehir, z) {
  return (nehir.merkez(z - 0.5) - nehir.merkez(z + 0.5)) / -1;
}

// Akıntı: nehir boyunca, kıvrımları takip eder
export function akinti(nehir, z) {
  const d = egim(nehir, z);
  const n = Math.hypot(d, 1);
  return { x: (-d / n) * nehir.akinti, z: (-1 / n) * nehir.akinti };
}

export function yeniKayik(nehir) {
  return { x: nehir.merkez(0), z: 0, a: 0, vx: 0, vz: 0, w: 0 };
}

// Bir temas noktasında itme: o kayığın merkezine göre nokta, n temas yönü (kayıktan dışarı değil, engelden kayığa)
function temas(k, ox, oz, nx, nz, derinlik, olay) {
  k.x += nx * derinlik;
  k.z += nz * derinlik;
  const vpx = k.vx + k.w * oz;
  const vpz = k.vz - k.w * ox;
  const vn = vpx * nx + vpz * nz;
  if (vn >= 0) return;
  const kol = oz * nx - ox * nz;
  const j = (-(1 + SEKME) * vn) / (1 / KUTLE + (kol * kol) / ATALET);
  k.vx += (j * nx) / KUTLE;
  k.vz += (j * nz) / KUTLE;
  k.w += (j * kol) / ATALET;
  // Sürtünme: yüzey boyunca kayma yavaşlar
  const tx = -nz;
  const tz = nx;
  const vt = vpx * tx + vpz * tz;
  const kolT = oz * tx - ox * tz;
  let jt = -vt / (1 / KUTLE + (kolT * kolT) / ATALET);
  const sinir = SURTUNME * j;
  jt = Math.max(-sinir, Math.min(sinir, jt));
  k.vx += (jt * tx) / KUTLE;
  k.vz += (jt * tz) / KUTLE;
  k.w += (jt * kolT) / ATALET;
  if (-vn > olay.sert) olay.sert = -vn;
}

// Tek fizik adımı. g0: sol kürek gücü, g1: sağ kürek gücü (0-1).
// Dönen olay: { sert: en sert çarpma hızı, temas: kayaya/kıyıya değiyor mu }
export function fizikAdimi(k, nehir, g0, g1, dt) {
  const olay = { sert: 0, temas: false };
  const adim = Math.max(1, Math.ceil(dt / (1 / 90)));
  const h = dt / adim;
  for (let s = 0; s < adim; s++) {
    const fx = -Math.sin(k.a);
    const fz = -Math.cos(k.a);
    const rx = Math.cos(k.a);
    const rz = -Math.sin(k.a);
    // Kürekler: ikisi birlikte ileri, tek kürek döndürür (sol kürek sağa döndürür)
    k.vx += fx * (g0 + g1) * ITKI * h;
    k.vz += fz * (g0 + g1) * ITKI * h;
    k.w += (g1 - g0) * TORK * h;
    // Suya göre bağıl hız: ileri az, yana çok direnç
    const ak = akinti(nehir, k.z);
    const ux = k.vx - ak.x;
    const uz = k.vz - ak.z;
    const uf = ux * fx + uz * fz;
    const ur = ux * rx + uz * rz;
    k.vx -= (fx * uf * ILERI_DIRENC + rx * ur * YAN_DIRENC) * h;
    k.vz -= (fz * uf * ILERI_DIRENC + rz * ur * YAN_DIRENC) * h;
    k.w -= k.w * DONUS_DIRENC * h;
    k.x += k.vx * h;
    k.z += k.vz * h;
    k.a += k.w * h;

    // Çarpışmalar (iki tur: köşeye sıkışınca da düzgün ayrılsın)
    for (let it = 0; it < 2; it++) {
      const f2x = -Math.sin(k.a);
      const f2z = -Math.cos(k.a);
      for (const b of [1, -1, 0]) {
        const ox = f2x * GOVDE_BOY * b;
        const oz = f2z * GOVDE_BOY * b;
        const qx = k.x + ox;
        const qz = k.z + oz;
        for (const c of nehir.kayalar) {
          if (Math.abs(c.z - qz) > 2.5) continue;
          const dx = qx - c.x;
          const dz = qz - c.z;
          const d = Math.hypot(dx, dz);
          const R = c.r + GOVDE_R;
          if (d >= R || d === 0) continue;
          olay.temas = true;
          temas(k, ox, oz, dx / d, dz / d, R - d, olay);
        }
        // Kıyılar
        const m = nehir.merkez(qz);
        const sinir = nehir.yari - GOVDE_R;
        if (qx - m > sinir) {
          olay.temas = true;
          temas(k, ox, oz, -1, 0, qx - m - sinir, olay);
        } else if (m - qx > sinir) {
          olay.temas = true;
          temas(k, ox, oz, 1, 0, m - qx - sinir, olay);
        }
        // Başlangıcın gerisine kaçmasın
        if (qz > 6) temas(k, ox, oz, 0, -1, qz - 6, olay);
      }
    }
  }
  return olay;
}

// Bitişteki performans: 1-3 (sunucu zorluğa göre ayrıca sınırlar)
// Her nilüfer süreden 1 saniye düşer
export function performans(nehir, sureMs, carpma, nilufer) {
  const sure = Math.max(0, sureMs / 1000 - nilufer);
  if (sure <= nehir.par && carpma <= 3) return 3;
  if (sure <= nehir.par * 1.5 && carpma <= 8) return 2;
  return 1;
}
