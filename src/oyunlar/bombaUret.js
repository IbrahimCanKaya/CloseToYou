// Bomba İmha: tohumdan bomba üretimi, kılavuz tabloları ve modül mantığı.
// Bomba iki tarafta da aynı tohumdan birebir aynı üretilir. Hamleleri sadece bombayı gören
// (imhacı) taraf doğrular; kılavuzu okuyan taraf sadece kuralları ve bombanın durumunu görür.

export const MODULLER = ['kablolar', 'dugme', 'salter', 'kadran', 'sembol', 'sifre', 'labirent', 'isik', 'mors'];
const KOLAY_HAVUZ = ['kablolar', 'dugme', 'sembol', 'salter', 'kadran'];

export const AYAR = {
  kolay: { modul: 3, sure: 180, kapak: 0 },
  orta: { modul: 5, sure: 270, kapak: 0 },
  zor: { modul: 7, sure: 360, kapak: 2 },
};
export const HATA_HAKKI = 2; // üçüncü hatada patlar

// ------------------------------------------------------------ kılavuz tabloları (sabit)

export const KABLO_RENK = ['kirmizi', 'mavi', 'sari', 'beyaz', 'siyah'];
export const KABLO_HEX = { kirmizi: '#e2525a', mavi: '#4f8fd6', sari: '#f2c14e', beyaz: '#f7f3ec', siyah: '#3a3a46' };

export const DUGME_RENK = ['pembe', 'mavi', 'sari', 'beyaz'];
export const DUGME_HEX = { pembe: '#ec8fb0', mavi: '#7fb4e4', sari: '#f2c14e', beyaz: '#f4efe6' };
export const DUGME_ETIKET = ['STOP', 'START', 'OK', 'HOLD'];
export const SERIT_RENK = ['mavi', 'beyaz', 'sari', 'pembe'];
export const SERIT_HEX = { mavi: '#4f8fd6', beyaz: '#ffffff', sari: '#f2c14e', pembe: '#ec8fb0' };
export const SERIT_RAKAM = { mavi: 4, beyaz: 1, sari: 5, pembe: 1 };

export const SALTER_LED = ['kirmizi', 'yesil', 'mavi', 'sari', 'mor'];
export const SALTER_HEX = { kirmizi: '#e2525a', yesil: '#5fc77f', mavi: '#4f8fd6', sari: '#f2c14e', mor: '#a98be0' };
// true = yukarı
export const SALTER_TABLO = {
  kirmizi: [true, false, true, true],
  yesil: [false, false, true, false],
  mavi: [true, true, false, false],
  sari: [false, true, true, false],
  mor: [true, false, false, true],
};

export const KADRAN_SEMBOL = ['♥', '♠', '♣', '♦', '★', '●', '▲', '■'];
export const KADRAN_TABLO = { '♥': 3, '♠': 7, '♣': 1, '♦': 5, '★': 8, '●': 2, '▲': 6, '■': 4 };

export const SEMBOL_SUTUN = [
  ['⭐', '💗', '🌙', '🍀', '🌸', '🔥'],
  ['💧', '⭐', '⚡', '🎈', '🌙', '🍒'],
  ['🎵', '☀️', '💗', '❄️', '🐚', '⚡'],
  ['🦋', '🍄', '🎈', '☀️', '🌈', '🔔'],
  ['🎁', '🔥', '🧁', '🦋', '💧', '🎵'],
];

export const SIFRE_KELIME = [
  'TANGO', 'SALSA', 'OPERA', 'PANDA', 'KOALA', 'ZEBRA', 'MANGO', 'PIZZA',
  'VIDEO', 'SUSHI', 'LOTUS', 'DELTA', 'GAMMA', 'SIGMA', 'OMEGA', 'NINJA',
];

export const ISIK_RENK = ['kirmizi', 'mavi', 'yesil', 'sari'];
export const ISIK_HEX = { kirmizi: '#e2525a', mavi: '#4f8fd6', yesil: '#5fc77f', sari: '#f2c14e' };
// Pil sayısı çiftse / tekse: yanan renk -> basılacak renk
export const ISIK_TABLO = {
  cift: { kirmizi: 'mavi', mavi: 'sari', yesil: 'kirmizi', sari: 'yesil' },
  tek: { kirmizi: 'sari', mavi: 'yesil', yesil: 'mavi', sari: 'kirmizi' },
};

export const MORS = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---',
  K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-',
  U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
};
export const MORS_KELIME = [
  { k: 'LUNA', f: '3.505' }, { k: 'NOVA', f: '3.515' }, { k: 'STAR', f: '3.522' }, { k: 'ROSA', f: '3.532' },
  { k: 'MIRA', f: '3.535' }, { k: 'VEGA', f: '3.542' }, { k: 'LYRA', f: '3.545' }, { k: 'ORION', f: '3.552' },
];
export const MORS_FREKANS = MORS_KELIME.map((m) => m.f);

// ------------------------------------------------------------ rastgele

export function rastgele(tohum) {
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
const sec = (r, l) => l[Math.floor(r() * l.length)];
function karistir(r, l) {
  const a = l.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ------------------------------------------------------------ mini labirent haritaları (sabit, 6x6)
// sag[y][x]: (x,y) ile (x+1,y) arasında duvar; alt[y][x]: (x,y) ile (x,y+1) arasında duvar
export const LAB_N = 6;
const LAB_ISARET = [
  [{ x: 0, y: 1 }, { x: 5, y: 2 }],
  [{ x: 1, y: 3 }, { x: 4, y: 1 }],
  [{ x: 3, y: 3 }, { x: 5, y: 3 }],
  [{ x: 0, y: 0 }, { x: 0, y: 3 }],
];
function labUret(tohum) {
  const r = rastgele(tohum);
  const N = LAB_N;
  const sag = Array.from({ length: N }, () => Array(N).fill(true));
  const alt = Array.from({ length: N }, () => Array(N).fill(true));
  const gor = Array.from({ length: N }, () => Array(N).fill(false));
  const yigin = [{ x: 0, y: 0 }];
  gor[0][0] = true;
  while (yigin.length) {
    const c = yigin[yigin.length - 1];
    const k = karistir(r, [[1, 0], [-1, 0], [0, 1], [0, -1]]).find(([dx, dy]) => {
      const x = c.x + dx, y = c.y + dy;
      return x >= 0 && y >= 0 && x < N && y < N && !gor[y][x];
    });
    if (!k) { yigin.pop(); continue; }
    const [dx, dy] = k;
    const n = { x: c.x + dx, y: c.y + dy };
    if (dx === 1) sag[c.y][c.x] = false;
    if (dx === -1) sag[n.y][n.x] = false;
    if (dy === 1) alt[c.y][c.x] = false;
    if (dy === -1) alt[n.y][n.x] = false;
    gor[n.y][n.x] = true;
    yigin.push(n);
  }
  // Birkaç ek geçit: tek yol olmasın
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(r() * (N - 1)), y = Math.floor(r() * N);
    sag[y][x] = false;
  }
  return { sag, alt };
}
export const LAB_HARITA = [0, 1, 2, 3].map((i) => ({ ...labUret(`bomba-lab-${i}`), isaret: LAB_ISARET[i] }));

export function labGecilir(h, x, y, dx, dy) {
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || ny < 0 || nx >= LAB_N || ny >= LAB_N) return false;
  if (dx === 1) return !h.sag[y][x];
  if (dx === -1) return !h.sag[y][nx];
  if (dy === 1) return !h.alt[y][x];
  if (dy === -1) return !h.alt[ny][x];
  return false;
}
function labMesafe(h, a, b) {
  const q = [[a.x, a.y, 0]];
  const gor = new Set([`${a.x},${a.y}`]);
  while (q.length) {
    const [x, y, d] = q.shift();
    if (x === b.x && y === b.y) return d;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!labGecilir(h, x, y, dx, dy)) continue;
      const k = `${x + dx},${y + dy}`;
      if (gor.has(k)) continue;
      gor.add(k);
      q.push([x + dx, y + dy, d + 1]);
    }
  }
  return -1;
}

// ------------------------------------------------------------ kurallar (kılavuzda yazanın kodu)

const SESLI = /[AEIOU]/;
export function kabloKesilecek(renkler, b) {
  const n = renkler.length;
  const say = (c) => renkler.filter((x) => x === c).length;
  const son = (c) => renkler.lastIndexOf(c);
  const ilk = (c) => renkler.indexOf(c);
  const sonRakam = +b.seri[b.seri.length - 1];
  if (n === 3) {
    if (!say('kirmizi')) return 1;
    if (renkler[0] === 'beyaz') return 0;
    return son('kirmizi');
  }
  if (n === 4) {
    if (b.pil >= 2 && say('sari')) return ilk('sari');
    if (say('mavi') === 2) return son('mavi');
    return 2;
  }
  if (n === 5) {
    if (sonRakam % 2 === 0 && !say('siyah')) return 3;
    if (say('beyaz') >= 2) return son('beyaz');
    return 0;
  }
  // 6
  if (!say('kirmizi')) return 4;
  if (say('sari') === 1) return ilk('sari');
  if (SESLI.test(b.seri)) return 5;
  return 1;
}

export function dugmeTutulur(renk, etiket, b) {
  if (etiket === 'STOP' && b.pil >= 2) return false;
  if (renk === 'sari') return true;
  if (etiket === 'START' && b.pil >= 3) return false;
  if (renk === 'beyaz') return true;
  return etiket === 'HOLD';
}

export function kadranHedef(sembol, b) {
  let n = KADRAN_TABLO[sembol];
  if (b.pil >= 3) n += 2;
  return ((n - 1) % 8) + 1;
}

export function isikKarsilik(renk, b) {
  return ISIK_TABLO[b.pil % 2 === 0 ? 'cift' : 'tek'][renk];
}

// ------------------------------------------------------------ üretim

function seriUret(r) {
  const H = 'ABCDEFGHJKLMNPRSTUVYZ';
  const h = () => H[Math.floor(r() * H.length)];
  const d = () => Math.floor(r() * 10);
  return `${h()}${h()}${d()}${h()}${d()}${d()}`;
}

function modulUret(tip, r, b, zorluk) {
  if (tip === 'kablolar') {
    const n = 3 + Math.floor(r() * 4);
    const renkler = Array.from({ length: n }, () => sec(r, KABLO_RENK));
    return { renkler, kesilecek: kabloKesilecek(renkler, b) };
  }
  if (tip === 'dugme') {
    const renk = sec(r, DUGME_RENK);
    const etiket = sec(r, DUGME_ETIKET);
    const serit = sec(r, SERIT_RENK);
    return { renk, etiket, serit, tut: dugmeTutulur(renk, etiket, b), rakam: SERIT_RAKAM[serit] };
  }
  if (tip === 'salter') {
    const led = sec(r, SALTER_LED);
    const hedef = SALTER_TABLO[led];
    let bas;
    do bas = [0, 1, 2, 3].map(() => r() < 0.5);
    while (bas.every((v, i) => v === hedef[i]));
    return { led, baslangic: bas, hedef };
  }
  if (tip === 'kadran') {
    const sembol = sec(r, KADRAN_SEMBOL);
    const hedef = kadranHedef(sembol, b);
    let bas;
    do bas = 1 + Math.floor(r() * 8);
    while (bas === hedef);
    return { sembol, hedef, baslangic: bas };
  }
  if (tip === 'sembol') {
    const sutun = Math.floor(r() * SEMBOL_SUTUN.length);
    const dort = karistir(r, [0, 1, 2, 3, 4, 5]).slice(0, 4).sort((a, c) => a - c); // sütundaki sıraları
    const semboller = karistir(r, dort.map((i) => SEMBOL_SUTUN[sutun][i]));
    // basılacak sıra: sütundaki sıraya göre tuş numaraları
    const sira = dort.map((i) => semboller.indexOf(SEMBOL_SUTUN[sutun][i]));
    return { semboller, sira, sutun };
  }
  if (tip === 'sifre') {
    const kelime = sec(r, SIFRE_KELIME);
    const HARF = 'ABCDEGHIKLMNOPRSTUVYZ';
    for (let deneme = 0; deneme < 50; deneme++) {
      const halkalar = [...kelime].map((h) => {
        const digerleri = karistir(r, [...HARF].filter((x) => x !== h)).slice(0, 4);
        return karistir(r, [h, ...digerleri]);
      });
      // Başka bir listedeki kelime de yazılabiliyorsa yeniden dene
      const baska = SIFRE_KELIME.some((k) => k !== kelime && [...k].every((h, i) => halkalar[i].includes(h)));
      // Başlangıç: doğru kelime görünmesin
      const baslangic = halkalar.map((hl) => Math.floor(r() * hl.length));
      const gorunen = halkalar.map((hl, i) => hl[baslangic[i]]).join('');
      if (!baska && gorunen !== kelime) return { kelime, halkalar, baslangic };
    }
    const halkalar = [...kelime].map((h) => [h, 'Z', 'Y', 'V', 'U'].filter((x, i, a) => a.indexOf(x) === i).slice(0, 5));
    return { kelime, halkalar, baslangic: halkalar.map(() => 1) };
  }
  if (tip === 'labirent') {
    const harita = Math.floor(r() * LAB_HARITA.length);
    const h = LAB_HARITA[harita];
    let bas, hedef;
    for (let deneme = 0; deneme < 100; deneme++) {
      bas = { x: Math.floor(r() * LAB_N), y: Math.floor(r() * LAB_N) };
      hedef = { x: Math.floor(r() * LAB_N), y: Math.floor(r() * LAB_N) };
      if (labMesafe(h, bas, hedef) >= 6) break;
    }
    return { harita, baslangic: bas, hedef };
  }
  if (tip === 'isik') {
    const n = zorluk === 'zor' ? 5 : zorluk === 'orta' ? 4 : 3;
    const dizi = Array.from({ length: n }, () => sec(r, ISIK_RENK));
    return { dizi, cevap: dizi.map((c) => isikKarsilik(c, b)) };
  }
  if (tip === 'mors') {
    const i = Math.floor(r() * MORS_KELIME.length);
    let bas;
    do bas = Math.floor(r() * MORS_FREKANS.length);
    while (bas === i);
    return { kelime: MORS_KELIME[i].k, hedef: i, baslangic: bas };
  }
  throw new Error('modül? ' + tip);
}

export function bombaUret(tohum, zorluk = 'kolay') {
  const A = AYAR[zorluk] || AYAR.kolay;
  const r = rastgele(`bomba-${tohum}`);
  const b = { zorluk, sure: A.sure, seri: seriUret(r), pil: 1 + Math.floor(r() * 4) };
  let tipler;
  if (zorluk === 'kolay') tipler = ['kablolar', ...karistir(r, KOLAY_HAVUZ.filter((x) => x !== 'kablolar')).slice(0, A.modul - 1)];
  else tipler = ['kablolar', ...karistir(r, MODULLER.filter((x) => x !== 'kablolar')).slice(0, A.modul - 1)];
  tipler = karistir(r, tipler);
  // Yuvalar: önde 3 (sol üstte sayaç), arkada 4. Zorda arkadaki iki modül vidalı kapak altında
  const yuvalar = [
    { yuz: 0, x: 1, y: 0 }, { yuz: 0, x: 0, y: 1 }, { yuz: 0, x: 1, y: 1 },
    { yuz: 1, x: 0, y: 0 }, { yuz: 1, x: 1, y: 0 }, { yuz: 1, x: 0, y: 1 }, { yuz: 1, x: 1, y: 1 },
  ];
  const kapakli = new Set(A.kapak ? karistir(r, [3, 4, 5, 6].slice(0, tipler.length - 3)).slice(0, A.kapak) : []);
  b.moduller = tipler.map((tip, i) => ({ tip, yuva: yuvalar[i], kapak: kapakli.has(i), ...modulUret(tip, r, b, zorluk) }));
  return b;
}

// ------------------------------------------------------------ mantık (sadece imhacıda çalışır)
// eylem(i, ad, veri) -> { sonuc: 'yok' | 'ilerle' | 'hata' | 'cozuldu', ... }

export function mantikKur(b) {
  const durum = b.moduller.map((m) => {
    if (m.tip === 'kablolar') return { kesik: m.renkler.map(() => false) };
    if (m.tip === 'salter') return { s: m.baslangic.slice() };
    if (m.tip === 'kadran') return { k: m.baslangic };
    if (m.tip === 'sembol') return { ilerleme: 0, basili: [false, false, false, false] };
    if (m.tip === 'sifre') return { k: m.baslangic.slice() };
    if (m.tip === 'labirent') return { x: m.baslangic.x, y: m.baslangic.y };
    if (m.tip === 'isik') return { asama: 1, girilen: 0 };
    if (m.tip === 'mors') return { k: m.baslangic };
    return {};
  });
  const cozuldu = b.moduller.map(() => false);
  const kapak = b.moduller.map((m) => (m.kapak ? 4 : 0)); // kalan vida
  let hata = 0;

  function eylem(i, ad, v = {}) {
    const m = b.moduller[i];
    const d = durum[i];
    if (!m || cozuldu[i]) return { sonuc: 'yok' };
    if (ad === 'vida') {
      if (kapak[i] <= 0) return { sonuc: 'yok' };
      kapak[i]--;
      return { sonuc: 'ilerle', kalanVida: kapak[i] };
    }
    if (kapak[i] > 0) return { sonuc: 'yok' };
    const sonuc = (s, ek = {}) => {
      if (s === 'hata') hata++;
      if (s === 'cozuldu') cozuldu[i] = true;
      return { sonuc: s, ...ek };
    };
    switch (m.tip) {
      case 'kablolar':
        if (ad !== 'kes' || d.kesik[v.i]) return { sonuc: 'yok' };
        d.kesik[v.i] = true;
        return sonuc(v.i === m.kesilecek ? 'cozuldu' : 'hata');
      case 'dugme':
        if (ad !== 'birak') return { sonuc: 'yok' };
        if (!m.tut) return sonuc(v.sure < 700 ? 'cozuldu' : 'hata');
        return sonuc(v.sure >= 700 && String(v.saat).includes(String(m.rakam)) ? 'cozuldu' : 'hata');
      case 'salter':
        if (ad === 'cevir') {
          d.s[v.i] = !d.s[v.i];
          return { sonuc: 'ilerle', s: d.s.slice() };
        }
        if (ad === 'onay') return sonuc(d.s.every((x, j) => x === m.hedef[j]) ? 'cozuldu' : 'hata');
        return { sonuc: 'yok' };
      case 'kadran':
        if (ad === 'cevir') {
          d.k = ((d.k - 1 + v.y + 8) % 8) + 1;
          return { sonuc: 'ilerle', k: d.k };
        }
        if (ad === 'onay') return sonuc(d.k === m.hedef ? 'cozuldu' : 'hata');
        return { sonuc: 'yok' };
      case 'sembol':
        if (ad !== 'bas' || d.basili[v.i]) return { sonuc: 'yok' };
        if (m.sira[d.ilerleme] === v.i) {
          d.basili[v.i] = true;
          d.ilerleme++;
          return d.ilerleme === 4 ? sonuc('cozuldu') : { sonuc: 'ilerle', basili: d.basili.slice() };
        }
        return sonuc('hata');
      case 'sifre':
        if (ad === 'cevir') {
          const n = m.halkalar[v.i].length;
          d.k[v.i] = (d.k[v.i] + v.y + n) % n;
          return { sonuc: 'ilerle', k: d.k.slice() };
        }
        if (ad === 'onay') {
          const yazi = m.halkalar.map((h, j) => h[d.k[j]]).join('');
          return sonuc(yazi === m.kelime ? 'cozuldu' : 'hata');
        }
        return { sonuc: 'yok' };
      case 'labirent': {
        if (ad !== 'yon') return { sonuc: 'yok' };
        const h = LAB_HARITA[m.harita];
        if (!labGecilir(h, d.x, d.y, v.dx, v.dy)) return sonuc('hata');
        d.x += v.dx;
        d.y += v.dy;
        if (d.x === m.hedef.x && d.y === m.hedef.y) return sonuc('cozuldu', { x: d.x, y: d.y });
        return { sonuc: 'ilerle', x: d.x, y: d.y };
      }
      case 'isik': {
        if (ad !== 'bas') return { sonuc: 'yok' };
        if (m.cevap[d.girilen] !== v.renk) {
          d.girilen = 0;
          return sonuc('hata', { asama: d.asama });
        }
        d.girilen++;
        if (d.girilen < d.asama) return { sonuc: 'ilerle', asama: d.asama, girilen: d.girilen };
        if (d.asama === m.dizi.length) return sonuc('cozuldu');
        d.asama++;
        d.girilen = 0;
        return { sonuc: 'ilerle', asama: d.asama, girilen: 0, yeniAsama: true };
      }
      case 'mors':
        if (ad === 'cevir') {
          d.k = (d.k + v.y + MORS_FREKANS.length) % MORS_FREKANS.length;
          return { sonuc: 'ilerle', k: d.k };
        }
        if (ad === 'gonder') return sonuc(d.k === m.hedef ? 'cozuldu' : 'hata');
        return { sonuc: 'yok' };
    }
    return { sonuc: 'yok' };
  }

  return {
    eylem,
    durum,
    cozuldu,
    kapak,
    get hata() {
      return hata;
    },
    bitti: () => cozuldu.every(Boolean),
  };
}

// Testler için: bir modülün doğru çözüm hamleleri
export function cozumHamleleri(b, i, saat = '0:41') {
  const m = b.moduller[i];
  const h = [];
  if (m.kapak) for (let k = 0; k < 4; k++) h.push(['vida', {}]);
  if (m.tip === 'kablolar') h.push(['kes', { i: m.kesilecek }]);
  if (m.tip === 'dugme') h.push(['birak', m.tut ? { sure: 1500, saat: `0:${m.rakam}${m.rakam}` } : { sure: 200, saat }]);
  if (m.tip === 'salter') {
    m.baslangic.forEach((v, j) => v !== m.hedef[j] && h.push(['cevir', { i: j }]));
    h.push(['onay', {}]);
  }
  if (m.tip === 'kadran') {
    const fark = (m.hedef - m.baslangic + 8) % 8;
    for (let k = 0; k < fark; k++) h.push(['cevir', { y: 1 }]);
    h.push(['onay', {}]);
  }
  if (m.tip === 'sembol') m.sira.forEach((j) => h.push(['bas', { i: j }]));
  if (m.tip === 'sifre') {
    m.halkalar.forEach((hl, j) => {
      const fark = (hl.indexOf(m.kelime[j]) - m.baslangic[j] + hl.length) % hl.length;
      for (let k = 0; k < fark; k++) h.push(['cevir', { i: j, y: 1 }]);
    });
    h.push(['onay', {}]);
  }
  if (m.tip === 'labirent') {
    const hr = LAB_HARITA[m.harita];
    const q = [[m.baslangic.x, m.baslangic.y]];
    const onceki = new Map([[`${m.baslangic.x},${m.baslangic.y}`, null]]);
    while (q.length) {
      const [x, y] = q.shift();
      if (x === m.hedef.x && y === m.hedef.y) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${x + dx},${y + dy}`;
        if (!labGecilir(hr, x, y, dx, dy) || onceki.has(k)) continue;
        onceki.set(k, [x, y, dx, dy]);
        q.push([x + dx, y + dy]);
      }
    }
    const yol = [];
    let k = `${m.hedef.x},${m.hedef.y}`;
    while (onceki.get(k)) {
      const [x, y, dx, dy] = onceki.get(k);
      yol.unshift(['yon', { dx, dy }]);
      k = `${x},${y}`;
    }
    h.push(...yol);
  }
  if (m.tip === 'isik') for (let a = 1; a <= m.dizi.length; a++) for (let g = 0; g < a; g++) h.push(['bas', { renk: m.cevap[g] }]);
  if (m.tip === 'mors') {
    const fark = (m.hedef - m.baslangic + MORS_FREKANS.length) % MORS_FREKANS.length;
    for (let k = 0; k < fark; k++) h.push(['cevir', { y: 1 }]);
    h.push(['gonder', {}]);
  }
  return h;
}
