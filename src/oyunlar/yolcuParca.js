// İki Yolcu: sınırsız, tek ekranlık katlı bölüm üretici.
// Bölüm alttan üste katlardan oluşur; her kat bir koridordur ve yön değiştirerek (zikzak) yukarı çıkılır.
// Katlar eğik rampayla, iki kişilik asansörle ya da rüzgâr bacasıyla bağlanır. Kapılar en üst katta.
// Bölüm numarası (seviye) büyüdükçe bölüm büyür, yeni düzenekler açılır ve parkur zorlaşır.
// Her parça kendi çözüm adımlarını da üretir; testte iki bot bu adımlarla bölümü baştan sona oynar.
//
// Kat i: bant satırı b (oyuncu ayağı y = b), koridor b-5 .. b-1 satırları (5 satır yüksek).

// Gezen platformun o andaki konumu (iki uç arasında yumuşak gidip gelme)
export function gezenKonum(g, zaman) {
  const f = (1 - Math.cos((zaman / g.per + (g.faz || 0)) * Math.PI * 2)) / 2;
  return { x: g.x + (g.x2 - g.x) * f, y: g.y + (g.y2 - g.y) * f };
}

const K = 5; // koridor yüksekliği
const ayakta = (o, r, x, y) => !!o[r] && Math.abs(o[r].x - x) < 0.6 && Math.abs(o[r].y - y) < 0.2 && o[r].yerde;
const SU = { pembe: '~', mavi: '=' };
const DIGER = { pembe: 'mavi', mavi: 'pembe' };
const ELMAS = { pembe: '*', mavi: '+' };

function rastgeleUret(tohum) {
  let h = 1779033703 ^ String(tohum).length;
  for (const ch of String(tohum)) {
    h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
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

// Hangi düzenek hangi bölümde açılır
export const ACILIS = [
  ['havuz', 1],
  ['tumsek', 1],
  ['cifte', 2],
  ['kapi', 3],
  ['bataklik', 4],
  ['parkur', 4],
  ['kaldirac', 5],
  ['asansor', 5],
  ['kutu', 6],
  ['gezen', 7],
  ['zamanli', 8],
  ['terazi', 9],
  ['kopru', 10],
  ['ruzgar', 10],
  ['coken', 11],
];
const BAGLANTI = new Set(['asansor', 'ruzgar']);

function ayarlar(n) {
  const acik = ACILIS.filter(([, s]) => s <= n).map(([a]) => a);
  const yeni = ACILIS.filter(([, s]) => s === n).map(([a]) => a);
  const zor = Math.min(1, Math.max(0, (n - 4) / 26)); // 0 → 1
  return {
    n,
    zor,
    kat: n <= 2 ? 2 : n <= 5 ? 3 : n <= 11 ? 4 : 5,
    gen: Math.min(40, 28 + Math.floor(n * 0.7)),
    parcalar: acik.filter((a) => !BAGLANTI.has(a)),
    baglantilar: ['rampa', ...acik.filter((a) => BAGLANTI.has(a))],
    yeni,
    isbirligi: n < 3 ? 0 : n < 8 ? 1 : n < 16 ? 2 : 3,
  };
}

const AD = {
  tr: [['Gizli', 'Işıltılı', 'Kayıp', 'Pembe', 'Mavi', 'Yıldızlı', 'Sessiz', 'Altın', 'Büyülü', 'Unutulmuş'], ['Tapınak', 'Geçit', 'Vadi', 'Mağara', 'Bahçe', 'Kule', 'Köprü', 'Orman', 'Saray', 'Koridor']],
  en: [['Hidden', 'Shining', 'Lost', 'Rosy', 'Azure', 'Starry', 'Silent', 'Golden', 'Enchanted', 'Forgotten'], ['Temple', 'Passage', 'Valley', 'Cave', 'Garden', 'Tower', 'Bridge', 'Forest', 'Palace', 'Hall']],
};

export function bolumUret(tohum, seviye = 1) {
  // Eski sürümden kalan zorluk adları
  if (typeof seviye === 'string') seviye = { kolay: 1, orta: 6, zor: 12 }[seviye] || parseInt(seviye, 10) || 1;
  seviye = Math.max(1, Math.floor(seviye));
  const r = rastgeleUret(`${tohum}:${seviye}`);
  const A = ayarlar(seviye);
  for (let deneme = 0; deneme < 60; deneme++) {
    const sonuc = dene(r, A, tohum, deneme);
    if (sonuc) return sonuc;
  }
  throw new Error('Bölüm üretilemedi');
}

function dene(r, A, tohum, deneme) {
  const n = A.kat;
  const W = A.gen;
  const H = (K + 1) * n + 1;
  const L = W - 2; // kat içi uzunluk (duvarlar hariç)
  const g = Array.from({ length: H }, () => Array(W).fill('#'));
  const bant = (i) => H - 1 - (K + 1) * i;
  for (let i = 0; i < n; i++) for (let y = bant(i) - K; y <= bant(i) - 1; y++) for (let x = 1; x <= W - 2; x++) g[y][x] = '.';
  const cozum = { pembe: [], mavi: [] };
  const asansor = [];
  const gezen = [];
  const terazi = [];
  const kopru = [];
  const sure = {};
  const H_ = { tut: ['a', 'b', 'c', 'd'], kol: ['e', 'f'], zaman: ['g', 'h'] };
  let isbirligi = 0;
  const kullanilan = new Set();
  let kutuSay = 0;

  // Bağlantılar: son açılan bağlantı bu bölümde yeniyse mutlaka bir kez kullanılsın
  const baglanti = [];
  for (let i = 0; i < n - 1; i++) {
    const l = A.baglantilar;
    baglanti.push(r() < 0.45 ? 'rampa' : l[Math.floor(r() * l.length)]);
  }
  for (const y of A.yeni) if (BAGLANTI.has(y) && !baglanti.includes(y)) baglanti[Math.floor(r() * baglanti.length)] = y;
  // Yeni açılan parçayı hangi katta mutlaka kullanacağız
  const yeniParca = A.yeni.filter((y) => !BAGLANTI.has(y));
  const zorunluKat = Math.floor(r() * n);

  const kontrol = []; // her katın başlangıç noktası (ölünce o katın başında doğulur)
  let gelis = 'baslangic';
  for (let i = 0; i < n; i++) {
    const yon = i % 2 === 0 ? 1 : -1;
    const b = bant(i);
    const yur = b - 1;
    const hx = (j) => (yon > 0 ? 1 + j : W - 2 - j);
    const px = (u) => (yon > 0 ? 1 + u : W - 1 - u);
    // Oyuncu bu kattaysa ve ileri koordinatta u'yu geçtiyse
    // (üst kata çıkmışsa da geçmiş sayılır)
    const ileride = (o, u) => !!o && o.y <= b + 0.1 && (o.y < b - K - 0.5 || (yon > 0 ? o.x > px(u) : o.x < px(u)));
    const koy = (j, y, ch) => (g[y][hx(j)] = ch);
    const adim = (renk, ...l) => {
      for (const s of l) {
        const m = { ...s };
        for (const a of ['git', 'kos', 'zip']) if (m[a] !== undefined) m[a] = px(m[a]);
        cozum[renk].push(m);
      }
    };
    const ikisi = (...l) => {
      adim('pembe', ...l);
      adim('mavi', ...l);
    };
    const ham = (renk, ...l) => cozum[renk].push(...l);

    // --- kat başı
    let j0;
    if (gelis === 'baslangic') {
      const ilk = r() < 0.5 ? 'P' : 'M';
      koy(0, yur, ilk);
      koy(1, yur, ilk === 'P' ? 'M' : 'P');
      kontrol.push({ b, pembe: px(ilk === 'P' ? 0.5 : 1.5), mavi: px(ilk === 'P' ? 1.5 : 0.5) });
      j0 = 3;
    } else {
      const yer = { rampa: [3.8, 4.6], ruzgar: [4.4, 5.2], asansor: [3.3, 3.8] }[gelis];
      kontrol.push({ b, pembe: px(yer[0]), mavi: px(yer[1]) });
    }
    if (gelis === 'baslangic') {
      /* yukarıda */
    } else if (gelis === 'rampa') {
      // Alttan köşe basamaklarıyla gelindi: delik 1-2'de, j=3.7'ye inildi
      j0 = 6;
    } else if (gelis === 'ruzgar') {
      // Rüzgârla yukarı süzülüp kat başına in (0-1 boşluk, rüzgâr 1-2'de)
      j0 = 6;
    } else {
      // Asansörle gelindi: 0-2 kuyu, 4 üst düğme (asansör adımları alt katta yazıldı)
      j0 = 6;
    }

    // --- kat sonu
    let son = i === n - 1 ? 'kapilar' : baglanti[i];
    // Asansör için bir düğme harfi ayır (parçalar hepsini kullanmasın)
    let asansorHarf = null;
    if (son === 'asansor') {
      asansorHarf = H_.tut.pop() || null;
      if (!asansorHarf) son = 'rampa';
    }
    const jSon = son === 'rampa' ? L - 10 : son === 'asansor' ? L - 6 : son === 'ruzgar' ? L - 5 : L - 5;

    // --- parçalar
    let j = j0;
    let sonParca = '';
    let koruma = 0;
    const istek = i === zorunluKat ? [...yeniParca] : [];
    while (koruma++ < 50) {
      let ad;
      if (istek.length) ad = istek[0];
      else ad = A.parcalar[Math.floor(r() * A.parcalar.length)];
      if (!istek.length && ad === sonParca && koruma < 40) continue;
      const kalan = jSon - j;
      const k = { r, A, j, kalan, yur, b, yon, koy, adim, ikisi, ham, px, hx, ileride, H_, asansor, gezen, terazi, kopru, sure, kutuNo: kutuSay, W };
      const sonuc = parcaKur(ad, k);
      if (sonuc === null) {
        if (istek.length && istek[0] === ad) {
          // Sığmadıysa bu denemeyi bırak (yeni parça mutlaka görünsün)
          if (kalan >= 14) istek.shift();
          else break;
        }
        if (kalan < 5) break;
        continue;
      }
      if (istek[0] === ad) istek.shift();
      j += sonuc.w;
      isbirligi += sonuc.isbirligi || 0;
      kutuSay += sonuc.kutu || 0;
      kullanilan.add(ad);
      sonParca = ad;
      if (jSon - j < 4) break;
    }
    ikisi({ kos: jSon - 0.5 });

    // --- kat sonu bağlantısı
    if (son === 'kapilar') {
      const sira = r() < 0.5 ? ['p', 'm'] : ['m', 'p'];
      koy(L - 4, yur, sira[0]);
      koy(L - 2, yur, sira[1]);
      adim('pembe', { git: (sira[0] === 'p' ? L - 4 : L - 2) + 0.5 });
      adim('mavi', { git: (sira[0] === 'm' ? L - 4 : L - 2) + 0.5 });
      gelis = 'bitti';
      continue;
    }
    const tur = son;
    if (tur === 'rampa') {
      // Köşe basamakları: kat sonunda kısa eğimlerle iki kat yüksel, düzlük, iki kat daha, sonra
      // üst kattaki iki karelik delikten zıplayarak yukarı çık. Aşağı inmek için delikten düşülür.
      //   j=L-9,L-8: eğim 0→2 · L-7,L-6: düzlük (2) · L-5,L-4: eğim 2→4 · L-3..L-1: düzlük (4)
      const egik = yon > 0 ? '/' : '\\';
      const sutun = (jj, h) => {
        for (let y = yur - h + 1; y <= yur; y++) koy(jj, y, '#');
      };
      const egim = (jj, h) => {
        // h: eğimin altındaki dolu yükseklik
        sutun(jj, h);
        koy(jj, yur - h, egik);
      };
      egim(L - 9, 0);
      egim(L - 8, 1);
      sutun(L - 7, 2);
      sutun(L - 6, 2);
      egim(L - 5, 2);
      egim(L - 4, 3);
      for (const jj of [L - 3, L - 2, L - 1]) sutun(jj, 4);
      const ub = bant(i + 1);
      koy(L - 3, ub, '.');
      koy(L - 2, ub, '.');
      const ustPx = (u) => (yon > 0 ? W - 1 - u : 1 + u);
      ikisi({ kos: L - 2.6 }, { git: L - 2 });
      for (const renk of ['pembe', 'mavi']) ham(renk, { zip: ustPx(3.7) }, { bekle: ({ o }) => o[renk].yerde && Math.abs(o[renk].y - ub) < 0.1 });
    } else if (tur === 'ruzgar') {
      // Rüzgâr bacası: kat sonunda iki rüzgâr taşı, üst bantta iki kare delik
      const ub = bant(i + 1);
      for (const jj of [L - 3, L - 2]) {
        koy(jj, b, 'w');
        koy(jj, ub, '.');
      }
      koy(L - 1, yur, '.');
      // Üst katta ileri yön ters: üst katın j=4'üne in
      const ustPx = (u) => (yon > 0 ? W - 1 - u : 1 + u);
      for (const renk of ['pembe', 'mavi']) {
        adim(renk, { kos: L - 2 });
        ham(renk, { bekle: ({ o }) => o[renk].y < ub - 2.5 && o[renk].ruzgarda }, { kos: ustPx(4.6) }, { bekle: ({ o }) => o[renk].yerde && Math.abs(o[renk].y - ub) < 0.1 });
      }
    } else {
      // Asansör: kuyu L-3..L-1, alt düğme L-5; üst katta düğme kuyunun yanında
      const T = asansorHarf;
      koy(L - 5, yur, T);
      const ub = bant(i + 1);
      for (const jj of [L - 3, L - 2, L - 1]) koy(jj, ub, '.');
      koy(L - 5, ub - 1, T);
      const x0 = Math.min(hx(L - 3), hx(L - 1));
      const dinlen = b - 0.35;
      const ai = asansor.push({ x: x0, y: dinlen, w: 3, y2: ub, tetik: T }) - 1;
      const R = r() < 0.5 ? 'pembe' : 'mavi';
      const S = DIGER[R];
      const kuyuda = (o, q) => !!o[q] && o[q].x > x0 + 0.3 && o[q].x < x0 + 2.7 && o[q].yerde;
      const ustPx = (u) => (yon > 0 ? W - 1 - u : 1 + u);
      // R alt düğmenin üstünden atlayıp asansöre biner; S sonra düğmeye basar ve R yukarı çıkar.
      // R üstte inince S düğmeden çekilir, asansör iner, S atlayıp biner; R üst düğmeye basar.
      adim(R, { kos: L - 5.7 }, { zip: L - 1.5 });
      ham(
        R,
        { bekle: ({ dur }) => dur.asansor[ai] <= ub + 0.01 },
        { git: ustPx(3.5) },
        { bekle: ({ o, dur }) => kuyuda(o, S) && Math.abs(o[S].y - dinlen) < 0.15 && dur.asansor[ai] >= dinlen - 0.01 },
        { git: ustPx(4.5) },
        { bekle: ({ o }) => Math.abs(o[S].y - ub) < 0.1 && o[S].yerde && !kuyuda(o, S) },
      );
      adim(S, { git: L - 6.5 });
      ham(S, { bekle: ({ o }) => kuyuda(o, R) && Math.abs(o[R].y - dinlen) < 0.15 });
      adim(S, { git: L - 4.5 });
      ham(S, { bekle: ({ o }) => Math.abs(o[R].y - ub) < 0.1 && o[R].yerde && !kuyuda(o, R) });
      adim(S, { git: L - 6.5 });
      ham(S, { bekle: ({ dur }) => dur.asansor[ai] >= dinlen - 0.01 });
      adim(S, { kos: L - 5.7 }, { zip: L - 1.5 });
      ham(S, { bekle: ({ dur }) => dur.asansor[ai] <= ub + 0.01 }, { git: ustPx(3.5) });
      isbirligi++;
      kullanilan.add('asansor');
    }
    if (tur === 'ruzgar') kullanilan.add('ruzgar');
    gelis = tur;
  }
  // Yeni açılan düzenek bu bölümde görünmediyse ya da işbirliği azsa yeniden dene
  if (deneme < 55) {
    if (A.yeni.some((y) => !kullanilan.has(y))) return null;
    if (isbirligi < A.isbirligi) return null;
  }

  const harita = g.map((s) => s.join(''));
  const i1 = Math.floor(r() * AD.tr[0].length);
  const i2 = Math.floor(r() * AD.tr[1].length);
  return {
    id: `u-${tohum}`,
    seviye: A.n,
    zorluk: A.n <= 4 ? 'kolay' : A.n <= 10 ? 'orta' : 'zor',
    ad: [`${AD.tr[0][i1]} ${AD.tr[1][i2]}`, `${AD.en[0][i1]} ${AD.en[1][i2]}`],
    par: Math.round(12 + n * W * 0.5 + isbirligi * 8 + kutuSay * 6),
    harita,
    asansor,
    gezen,
    terazi,
    kopru,
    sure,
    kontrol,
    yeni: A.yeni,
    tema: Math.floor((A.n - 1) / 3) % 3,
    tekEkran: true,
    cozum,
  };
}

// Kat içindeki parçalar (ileri koordinatta). Sığmazsa null.
function parcaKur(ad, k) {
  const { r, A, j, kalan, yur, b, koy, adim, ikisi, ham, px, hx, ileride, H_ } = k;
  const zor = A.zor;
  const renk = () => (r() < 0.5 ? 'pembe' : 'mavi');
  const elmasY = b - 3;
  if (ad === 'havuz') {
    const pw = r() < 0.5 + zor * 0.3 ? 3 : 2;
    const w = pw + 4;
    if (kalan < w) return null;
    const sahip = renk();
    for (let i = 0; i < pw; i++) koy(j + 2 + i, b, SU[sahip]);
    if (r() < 0.7) koy(j + 2 + Math.floor(pw / 2), elmasY, ELMAS[DIGER[sahip]]);
    adim(sahip, { kos: j + w - 0.2 });
    adim(DIGER[sahip], { kos: j + 1.3 }, { zip: j + 2 + pw + 0.9 }, { kos: j + w - 0.2 });
    return { w };
  }
  if (ad === 'cifte') {
    const w = 11;
    if (kalan < w) return null;
    const ilk = renk();
    for (const d of [2, 3]) koy(j + d, b, SU[ilk]);
    for (const d of [6, 7]) koy(j + d, b, SU[DIGER[ilk]]);
    if (r() < 0.6) koy(j + 2, elmasY, ELMAS[DIGER[ilk]]);
    if (r() < 0.6) koy(j + 7, elmasY, ELMAS[ilk]);
    adim(ilk, { kos: j + 5 }, { kos: j + 5.3 }, { zip: j + 8.9 }, { kos: j + w - 0.2 });
    adim(DIGER[ilk], { kos: j + 1.3 }, { zip: j + 4.8 }, { kos: j + w - 0.2 });
    return { w };
  }
  if (ad === 'bataklik') {
    const bw = r() < 0.3 + zor * 0.5 ? 3 : 2;
    const w = bw + 5;
    if (kalan < w) return null;
    for (let i = 0; i < bw; i++) koy(j + 2 + i, b, 'x');
    if (r() < 0.6) koy(j + 2 + Math.floor(bw / 2), elmasY, ELMAS[renk()]);
    ikisi({ kos: j + 1.3 }, { zip: j + 2 + bw + 0.9 }, { kos: j + w - 0.2 });
    return { w };
  }
  if (ad === 'tumsek') {
    // Eğik çıkış, düz tepe, eğik iniş (1 ya da 2 kat yüksek)
    const h = r() < 0.55 ? 1 : 2;
    const duz = 1 + Math.floor(r() * 3);
    const w = 2 * h + duz + 2;
    if (kalan < w) return null;
    const sagaYuksel = px(1) > px(0);
    const cik = sagaYuksel ? '/' : '\\';
    const in_ = sagaYuksel ? '\\' : '/';
    for (let q = 0; q < h; q++) {
      koy(j + 1 + q, yur - q, cik);
      for (let y = yur - q + 1; y <= yur; y++) koy(j + 1 + q, y, '#');
    }
    for (let d = 0; d < duz; d++) for (let y = yur - h + 1; y <= yur; y++) koy(j + 1 + h + d, y, '#');
    for (let q = 0; q < h; q++) {
      const jj = j + 1 + h + duz + q;
      koy(jj, yur - (h - 1 - q), in_);
      for (let y = yur - (h - 1 - q) + 1; y <= yur; y++) koy(jj, y, '#');
    }
    if (r() < 0.7) koy(j + 1 + h + Math.floor(duz / 2), yur - h - 2, ELMAS[renk()]);
    ikisi({ kos: j + w - 0.2 });
    return { w };
  }
  if (ad === 'parkur' || ad === 'coken') {
    // Bataklık üstünde taş basamaklar: her atlayışta bir taştan diğerine. Çöken türünde taşlar basınca düşer.
    const tas = ad === 'coken' ? 'o' : '#';
    const adet = 2 + Math.floor(r() * (2 + zor * 2));
    const bosluk = () => 2 + (r() < 0.25 + zor * 0.5 ? 1 : 0);
    const plan = [];
    let u = 2;
    for (let i = 0; i < adet; i++) {
      u += bosluk();
      const h = 1;
      const gen = ad === 'coken' ? 1 : r() < 0.6 - zor * 0.4 ? 2 : 1;
      plan.push({ u, h, gen });
      u += gen;
    }
    u += bosluk();
    const w = u + 2;
    if (kalan < w) return null;
    for (let q = 2; q < u; q++) koy(j + q, b, 'x');
    const renkler = ['pembe', 'mavi'];
    let onceSon = 1.7;
    const yol = [];
    for (const t of plan) {
      for (let q = 0; q < t.gen; q++) {
        koy(j + t.u + q, yur, tas);
        if (tas === '#') koy(j + t.u + q, b, '#'); // taş, oyuğun dibinden yükselen sütun
        if (t.h === 2) koy(j + t.u + q, yur - 1, tas);
      }
      if (r() < 0.45) koy(j + t.u, yur - t.h - 2, ELMAS[renkler[Math.floor(r() * 2)]]);
      // Atlayış: önceki taşın ucundan bu taşın ortasına
      // Çöken taşta durmadan zıplayarak devam et (taş düşmeden): her taşın ön ucuna in, hemen zıpla
      if (ad === 'coken') yol.push(...(yol.length ? [] : [{ kos: onceSon }]), { zip: t.u + 0.7 });
      else yol.push(yol.length ? { git: onceSon } : { kos: onceSon }, { zip: t.u + t.gen / 2 });
      onceSon = t.u + t.gen - 0.3;
    }
    if (ad === 'coken') yol.push({ zip: u + 1.0 }, { kos: w - 0.2 });
    else yol.push({ git: onceSon }, { zip: u + 1.0 }, { kos: w - 0.2 });
    // Taşlar tek kişilik olabilir: ikinci oyuncu birincinin geçmesini bekler (çökmede de aynı taşa basmasın)
    const ilk = renk();
    const ikinci = DIGER[ilk];
    const sira = () => yol.map((s) => Object.fromEntries(Object.entries(s).map(([a, v]) => [a, j + v])));
    adim(ilk, ...sira(ilk));
    adim(ikinci, { git: j + 1.2 });
    ham(ikinci, { bekle: ({ o }) => ileride(o[ilk], j + u + 0.3) && o[ilk].yerde });
    if (ad === 'coken') ham(ikinci, { bekle: ({ dur }) => plan.every((t) => [...Array(t.gen).keys()].every((q) => dur.coken[`${hx(j + t.u + q)},${yur}`]?.hal === 0)) });
    adim(ikinci, ...sira(ikinci));
    return { w };
  }
  if (ad === 'kapi') {
    const L = H_.tut.shift();
    if (!L) return null;
    const w = 9;
    if (kalan < w) {
      H_.tut.unshift(L);
      return null;
    }
    koy(j + 2, yur, L);
    for (let y = b - K; y <= yur; y++) koy(j + 4, y, L.toUpperCase());
    koy(j + 6, yur, L);
    const X = renk();
    const Y = DIGER[X];
    const x2 = px(j + 2.5);
    const x6 = px(j + 6.5);
    adim(X, { git: j + 2.5 });
    ham(X, { bekle: ({ o }) => ayakta(o, Y, x6, b) });
    adim(X, { kos: j + w - 0.2 });
    ham(Y, { bekle: ({ o }) => ayakta(o, X, x2, b) });
    adim(Y, { git: j + 6.5 });
    ham(Y, { bekle: ({ o }) => ileride(o[X], j + 5.2) });
    adim(Y, { kos: j + w - 0.2 });
    return { w, isbirligi: 1 };
  }
  if (ad === 'kaldirac') {
    const L = H_.kol.shift();
    if (!L) return null;
    const w = 8;
    if (kalan < w) {
      H_.kol.unshift(L);
      return null;
    }
    koy(j + 2, yur, L);
    for (let y = b - K; y <= yur; y++) koy(j + 5, y, L.toUpperCase());
    const X = renk();
    adim(X, { git: j + 2.5 });
    ham(X, { kol: 1 });
    adim(X, { kos: j + w - 0.2 });
    adim(DIGER[X], { git: j + 3.5 });
    ham(DIGER[X], { bekle: ({ dur }) => dur.kaldirac[L] });
    adim(DIGER[X], { kos: j + w - 0.2 });
    return { w };
  }
  if (ad === 'kutu') {
    // Kutuyu düğmeye kadar it: kapı açılır, kutunun üstünden atlayıp geçilir
    const L = H_.tut.shift();
    if (!L) return null;
    const mesafe = 2 + Math.floor(r() * (2 + zor * 3));
    const kj = j + 2;
    const dj = kj + mesafe;
    const kapiJ = dj + 3;
    const w = kapiJ + 3 - j;
    if (kalan < w) {
      H_.tut.unshift(L);
      return null;
    }
    koy(kj, yur, 'k');
    koy(dj, yur, L);
    for (let y = b - K; y <= yur; y++) koy(kapiJ, y, L.toUpperCase());
    if (r() < 0.6) koy(dj + 1, elmasY, ELMAS[renk()]);
    const X = renk();
    const Y = DIGER[X];
    // İten: kutunun arkasından düğmeye kadar ittir
    adim(X, { git: kj - 0.5 }, { git: dj - 0.38 });
    ham(X, { bekle: ({ dur }) => dur.basili[L] });
    adim(X, { kos: dj - 0.65 }, { zip: dj + 1.9 }, { kos: j + w - 0.2 });
    adim(Y, { git: kj - 1.6 });
    ham(Y, { bekle: ({ dur, o }) => dur.basili[L] && ileride(o[X], dj + 1.2) });
    adim(Y, { kos: dj - 0.65 }, { zip: dj + 1.9 }, { kos: j + w - 0.2 });
    return { w, kutu: 1 };
  }
  if (ad === 'gezen') {
    // Geniş bataklığın üstünde gidip gelen platform: zamanlayıp bin, karşıda in
    const cw = 7 + Math.floor(r() * (2 + zor * 3));
    const w = cw + 4;
    if (kalan < w) return null;
    for (let q = 2; q < 2 + cw; q++) koy(j + q, b, 'x');
    const pw = zor > 0.6 && r() < 0.5 ? 1.8 : 2;
    const per = Math.max(3.2, 5.4 - zor * 2) + (cw - 7) * 0.35;
    // Platform ileri koordinatta u1..u2 arasında gezer (soldaki uç)
    const u1 = 2.15;
    const u2 = 2 + cw - pw - 0.15;
    const yy = b - 0.55;
    const x1 = k.yon > 0 ? px(j + u1) : px(j + u1) - pw;
    const x2 = k.yon > 0 ? px(j + u2) : px(j + u2) - pw;
    const gi = k.gezen.push({ x: x1, y: yy, w: pw, x2, y2: yy, per, faz: r() }) - 1;
    const G = k.gezen[gi];
    if (r() < 0.6) koy(j + 2 + Math.floor(cw / 2), b - 3, ELMAS[renk()]);
    // Platform yakın uca varmadan biraz önce zıpla: inişte tam uçta olsun
    const yakin = ({ dur }) => {
      const ph = (((dur.zaman / G.per + G.faz) % 1) + 1) % 1;
      const kalan = (1 - ph) * G.per;
      return kalan > 0.3 && kalan < 0.4;
    };
    const uzak = ({ dur }) => Math.abs(gezenKonum(G, dur.zaman).x - x2) < 0.12;
    const bin = j + u1 + pw / 2;
    const in_ = j + 2 + cw + 0.9;
    const ilk = renk();
    const ikinci = DIGER[ilk];
    for (const q of [ilk, ikinci]) {
      adim(q, { git: j + 1.3 });
      if (q === ikinci) ham(q, { bekle: ({ o }) => ileride(o[ilk], j + 2 + cw) && o[ilk].yerde });
      ham(q, { bekle: yakin });
      adim(q, { zip: bin });
      ham(q, { bekle: uzak });
      adim(q, { zip: in_ }, { kos: j + w - 0.2 });
    }
    return { w };
  }
  if (ad === 'zamanli') {
    // Zamanlı düğme: basınca kapı birkaç saniye açık kalır, koşarak yetiş
    const L = H_.zaman.shift();
    if (!L) return null;
    const engel = r() < 0.3 + zor * 0.6;
    const arasi = 5 + Math.floor(r() * 4) + (engel ? 3 : 0);
    const w = arasi + 5;
    if (kalan < w) {
      H_.zaman.unshift(L);
      return null;
    }
    koy(j + 2, yur, L);
    const kapiJ = j + 2 + arasi;
    for (let y = b - K; y <= yur; y++) koy(kapiJ, y, L.toUpperCase());
    const yol = [{ kos: j + 2.5 }];
    if (engel) {
      const e0 = j + 4 + Math.floor(r() * (arasi - 6));
      koy(e0, b, 'x');
      koy(e0 + 1, b, 'x');
      yol.push({ kos: e0 - 0.7 }, { zip: e0 + 2.6 });
    }
    yol.push({ kos: j + w - 0.2 });
    // Süre: koşarak geçiş süresi + pay (bölüm ilerledikçe pay azalır)
    const kosu = (arasi + 0.5) / 6.2 + (engel ? 0.35 : 0);
    k.sure[L] = +(kosu + 1.6 - zor * 0.9).toFixed(2);
    // İkisi de koşarak geçer; ikinci, birinci geçince düğmeye yeniden basar
    const ilk = renk();
    const ikinci = DIGER[ilk];
    adim(ilk, { git: j + 1.2 }, ...yol);
    adim(ikinci, { git: j + 0.6 });
    ham(ikinci, { bekle: ({ o }) => ileride(o[ilk], kapiJ - j + j + 0.8) });
    adim(ikinci, ...yol);
    if (r() < 0.6) koy(kapiJ - 1, elmasY, ELMAS[renk()]);
    return { w };
  }
  if (ad === 'terazi') {
    // Terazi: yakın kefeye biri basınca bataklığın ortasındaki kefe yükselir ve köprü olur.
    // Kefeye basan inince ortadaki kefe yerinde kalır; tek başına üstünde durulursa yavaşça batar.
    const cw = 7 + (r() < zor ? 1 : 0);
    const p0 = 5; // bataklığın başladığı yer
    const w = cw + p0 + 3;
    if (kalan < w) return null;
    for (let q = p0; q < p0 + cw; q++) koy(j + q, b, 'x');
    const aw = 2;
    const bw = 2;
    const au = 2.5;
    const bu = p0 + Math.floor((cw - bw) / 2);
    const ax = k.yon > 0 ? px(j + au) : px(j + au) - aw;
    const bx = k.yon > 0 ? px(j + bu) : px(j + bu) - bw;
    const ti = k.terazi.push({ a: { x: ax, y: b - 2, w: aw }, b: { x: bx, y: b + 0.3, w: bw }, ra: 1.65, rb: 1.3, r: 1 }) - 1;
    if (r() < 0.6) koy(j + bu, b - 3, ELMAS[renk()]);
    const X = renk();
    const Y = DIGER[X];
    const kalkik = ({ dur }) => dur.terazi[ti] >= 0.99;
    // X a kefesine çıkar ve bekler; Y köprüden geçer; sonra X iner, koşup ortadaki kefeden hızla geçer
    adim(X, { git: j + 0.3 }, { zip: j + au + aw / 2 });
    ham(X, { bekle: ({ o }) => ileride(o[Y], j + p0 + cw + 0.4) && o[Y].yerde });
    const gec = [{ kos: j + au + aw + 0.05 }, { zip: j + bu + bw / 2 }, { kos: j + bu + bw - 0.35 }, { zip: j + p0 + cw + 0.9 }, { kos: j + w - 0.2 }];
    adim(X, ...gec);
    adim(Y, { git: j + 0.9 });
    ham(Y, { bekle: kalkik });
    adim(Y, ...gec);
    return { w, isbirligi: 1 };
  }
  if (ad === 'kopru') {
    // Düğmeli köprü: biri düğmede durdukça köprü çıkar; karşıya geçen diğer düğmeye basıp arkadaşını geçirir
    const L = H_.tut.shift();
    if (!L) return null;
    const cw = 7 + Math.floor(r() * 2);
    const w = cw + 6;
    if (kalan < w) {
      H_.tut.unshift(L);
      return null;
    }
    for (let q = 3; q < 3 + cw; q++) koy(j + q, b, 'x');
    koy(j + 1, yur, L);
    koy(j + 3 + cw + 1, yur, L);
    const kx = Math.min(hx(j + 3), hx(j + 2 + cw));
    k.kopru.push({ x: kx, y: b - 0.45, w: cw, tetik: L });
    if (r() < 0.6) koy(j + 3 + Math.floor(cw / 2), b - 3, ELMAS[renk()]);
    const X = renk();
    const Y = DIGER[X];
    const d1 = px(j + 1.5);
    const d2 = px(j + 4 + cw + 0.5);
    adim(X, { git: j + 1.5 });
    ham(X, { bekle: ({ o }) => ayakta(o, Y, d2, b) });
    adim(X, { kos: j + w - 0.2 });
    ham(Y, { bekle: ({ o, dur }) => ayakta(o, X, d1, b) && dur.basili[L] });
    adim(Y, { git: j + 4 + cw + 0.5 });
    ham(Y, { bekle: ({ o }) => ileride(o[X], j + 3 + cw + 0.3) });
    adim(Y, { kos: j + w - 0.2 });
    return { w, isbirligi: 1 };
  }
  return null;
}
