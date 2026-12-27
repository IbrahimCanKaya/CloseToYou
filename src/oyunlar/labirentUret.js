// Kör labirent: tohumdan labirent üretimi (iki tarafta da birebir aynı çıkar).
//
// Labirent yukarıdan aşağıya bölgelere ayrılır. İki bölge arasında tam bir duvar sırası
// vardır ve bu sırada 3 kapı bulunur. Her kapının üstünde renkli ve sembollü bir fener
// durur; sadece biri açılır. Fenerleri Yürüyen görür, doğru rengi Haritacı bilir.
//
// Izgara: 0 = yol, 1 = duvar, 2 = kapı. Hücreler tek sayılı koordinatlarda durur.

export const RENKLER = [
  { id: 'pembe', sembol: 'kalp', hex: '#ED93B1', koyu: '#993556' },
  { id: 'mavi', sembol: 'ay', hex: '#85B7EB', koyu: '#185FA5' },
  { id: 'sari', sembol: 'yildiz', hex: '#FAC775', koyu: '#854F0B' },
  { id: 'yesil', sembol: 'yaprak', hex: '#97C459', koyu: '#3B6D11' },
];

// Zorluğa göre boyut: bölge genişliği/yüksekliği (hücre) ve bölge sayısı
export const BOYUTLAR = {
  kolay: { gen: 5, yuk: 4, bolge: 2 },
  orta: { gen: 6, yuk: 4, bolge: 3 },
  zor: { gen: 7, yuk: 4, bolge: 4 },
};

// Yön: 0 yukarı (kuzey), 1 sağ, 2 aşağı, 3 sol
export const YONLER = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

// Küçük, hızlı, tohumlu rastgele sayı üreteci (her tarayıcıda aynı sonucu verir)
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

export function labirentUret(tohum, zorluk = 'kolay') {
  const r = rastgele(String(tohum));
  const tamsayi = (n) => Math.floor(r() * n);
  const karistir = (dizi) => {
    for (let i = dizi.length - 1; i > 0; i--) {
      const j = tamsayi(i + 1);
      [dizi[i], dizi[j]] = [dizi[j], dizi[i]];
    }
    return dizi;
  };

  const { gen, yuk, bolge } = BOYUTLAR[zorluk] || BOYUTLAR.kolay;
  const G = gen * 2 + 1; // ızgara genişliği
  const Y = bolge * yuk * 2 + 1; // ızgara yüksekliği
  const izgara = Array.from({ length: Y }, () => Array(G).fill(1));

  // Her bölgeyi kendi içinde bağımsız bir labirent olarak oy (geri izlemeli arama)
  for (let b = 0; b < bolge; b++) {
    const ust = b * yuk * 2 + 1;
    const alt = ust + yuk * 2 - 2;
    const sx = 1 + 2 * tamsayi(gen);
    const sy = ust + 2 * tamsayi(yuk);
    izgara[sy][sx] = 0;
    const yigin = [[sx, sy]];
    while (yigin.length) {
      const [x, y] = yigin[yigin.length - 1];
      const komsular = karistir([
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2],
      ]).filter(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        return nx >= 1 && nx <= G - 2 && ny >= ust && ny <= alt && izgara[ny][nx] === 1;
      });
      if (!komsular.length) {
        yigin.pop();
        continue;
      }
      const [dx, dy] = komsular[0];
      izgara[y + dy / 2][x + dx / 2] = 0;
      izgara[y + dy][x + dx] = 0;
      yigin.push([x + dx, y + dy]);
    }
    // Biraz döngü ekle: tek yol olmasın, Haritacı da düşünmek zorunda kalsın
    let delik = Math.max(1, Math.round(gen * yuk * 0.12));
    for (let deneme = 0; delik > 0 && deneme < 300; deneme++) {
      const x = 1 + tamsayi(G - 2);
      const y = ust + tamsayi(alt - ust + 1);
      const araDuvar = (x % 2 === 0 && y % 2 === 1) || (x % 2 === 1 && y % 2 === 0);
      if (araDuvar && izgara[y][x] === 1) {
        izgara[y][x] = 0;
        delik--;
      }
    }
  }

  // Bölgeler arası geçitler: tam duvar sırasında 3 kapı, renkleri farklı, biri doğru
  const kapilar = [];
  const gecitler = [];
  for (let b = 1; b < bolge; b++) {
    const sira = b * yuk * 2;
    const sutunlar = karistir(Array.from({ length: gen }, (_, i) => 1 + 2 * i));
    // Kapılar birbirine yapışık olmasın
    const secilen = [];
    for (const s of sutunlar) {
      if (secilen.every((x) => Math.abs(x - s) >= 4)) secilen.push(s);
      if (secilen.length === 3) break;
    }
    for (const s of sutunlar) {
      if (secilen.length === 3) break;
      if (!secilen.includes(s)) secilen.push(s);
    }
    secilen.sort((a, b2) => a - b2);
    const renkler = karistir(RENKLER.map((x) => x.id)).slice(0, 3);
    const dogruSira = tamsayi(3);
    secilen.forEach((x, i) => {
      izgara[sira][x] = 2; // kapı
      kapilar.push({ x, y: sira, renk: renkler[i], dogru: i === dogruSira, gecit: b - 1, acik: false });
    });
    gecitler.push({ sira, dogru: renkler[dogruSira], giris: { x: secilen[dogruSira], y: sira + 1 } });
  }

  const baslangic = { x: 1, y: 1, yon: izgara[1][2] === 0 ? 1 : 2 };
  const cikis = { x: G - 2, y: Y - 2 };
  izgara[cikis.y][cikis.x] = 0;

  return { izgara, G, Y, kapilar, gecitler, baslangic, cikis, zorluk };
}

// Bir hücrenin hangi bölgede olduğu (0'dan başlar)
export function bolgeNo(lab, y) {
  const yuk = (BOYUTLAR[lab.zorluk] || BOYUTLAR.kolay).yuk * 2;
  return Math.min(Math.floor((y - 1) / yuk), lab.gecitler.length);
}

// Bu bölgede yanlış kapıya girilirse dönülecek yer
export function bolgeGirisi(lab, bolge) {
  if (bolge <= 0) return { x: lab.baslangic.x, y: lab.baslangic.y };
  return lab.gecitler[bolge - 1].giris;
}

export function kapiBul(lab, x, y) {
  return lab.kapilar.find((k) => k.x === x && k.y === y) || null;
}
