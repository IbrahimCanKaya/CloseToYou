// Puzzle resimlerini kodla çizer (dosya gerekmez).
// Her oyunda tohuma göre farklı bir tema ve renk paleti seçilir.
// İleride bunların yerini gerçek çizimler ve çiftin kendi fotoğrafları alacak.

const PALETLER = [
  { ust: '#2b2d42', orta: '#6d5f99', alt: '#f4c2d7', tepe1: '#8f86b8', tepe2: '#5b5788' }, // gün batımı
  { ust: '#1f2a44', orta: '#4f6d9a', alt: '#bde0fe', tepe1: '#7d9cc4', tepe2: '#46628f' }, // şafak mavisi
  { ust: '#2a3340', orta: '#5e8c8a', alt: '#cdeccf', tepe1: '#86b3a8', tepe2: '#4d7a74' }, // nane
  { ust: '#3a2b42', orta: '#9a6d8f', alt: '#ffd6a5', tepe1: '#c49a9f', tepe2: '#8a6178' }, // şeftali
];

const TEMALAR = [kirmiziIp, ikiGezegen, denizFenerleri, balonlar];

export function puzzleResmiCiz(boyut, rastgele) {
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = boyut;
  const c = tuval.getContext('2d');
  const palet = rastgele.pick(PALETLER);
  const tema = rastgele.pick(TEMALAR);
  tema(c, boyut, palet, rastgele);
  return tuval;
}

// -----------------------------------------------------------
// Ortak parçalar
// -----------------------------------------------------------

function gokyuzu(c, B, p, ufuk = 1) {
  const g = c.createLinearGradient(0, 0, 0, B * ufuk);
  g.addColorStop(0, p.ust);
  g.addColorStop(0.6, p.orta);
  g.addColorStop(1, p.alt);
  c.fillStyle = g;
  c.fillRect(0, 0, B, B);
}

function yildizlar(c, B, r, adet, ustSinir = 0.6) {
  for (let i = 0; i < adet; i++) {
    c.globalAlpha = r.realInRange(0.3, 0.9);
    c.fillStyle = '#fff4e6';
    c.beginPath();
    c.arc(r.between(0, B), r.between(0, B * ustSinir), r.realInRange(1, 3), 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

function ay(c, x, y, yaricap) {
  const p = c.createRadialGradient(x, y, yaricap * 0.5, x, y, yaricap * 3);
  p.addColorStop(0, 'rgba(255,244,230,0.5)');
  p.addColorStop(1, 'rgba(255,244,230,0)');
  c.fillStyle = p;
  c.fillRect(x - yaricap * 3, y - yaricap * 3, yaricap * 6, yaricap * 6);
  c.fillStyle = '#fff4e6';
  c.beginPath();
  c.arc(x, y, yaricap, 0, Math.PI * 2);
  c.fill();
}

export function kalpYolu(c, x, y, s) {
  c.beginPath();
  c.moveTo(x, y + s * 0.35);
  c.bezierCurveTo(x - s * 0.6, y - s * 0.05, x - s * 0.35, y - s * 0.55, x, y - s * 0.2);
  c.bezierCurveTo(x + s * 0.35, y - s * 0.55, x + s * 0.6, y - s * 0.05, x, y + s * 0.35);
  c.closePath();
}

function ip(c, x1, y1, x2, y2, tepeY, B) {
  c.strokeStyle = '#e0607e';
  c.lineWidth = B * 0.008;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.bezierCurveTo(x1 + (x2 - x1) * 0.25, tepeY, x1 + (x2 - x1) * 0.75, tepeY, x2, y2);
  c.stroke();
}

function bulut(c, x, y, s, renk = 'rgba(255,244,230,0.85)') {
  c.fillStyle = renk;
  c.beginPath();
  c.arc(x, y, s * 0.35, 0, Math.PI * 2);
  c.arc(x + s * 0.35, y - s * 0.15, s * 0.42, 0, Math.PI * 2);
  c.arc(x + s * 0.75, y, s * 0.33, 0, Math.PI * 2);
  c.fillRect(x, y, s * 0.75, s * 0.33);
  c.fill();
}

// -----------------------------------------------------------
// Tema 1: iki tepede iki ev ve aralarında kırmızı ip
// -----------------------------------------------------------
function kirmiziIp(c, B, p, r) {
  gokyuzu(c, B, p);
  yildizlar(c, B, r, 90, 0.55);
  ay(c, B * r.realInRange(0.6, 0.8), B * 0.18, B * 0.07);

  c.fillStyle = p.tepe1;
  c.beginPath();
  c.moveTo(0, B * 0.72);
  c.bezierCurveTo(B * 0.25, B * 0.6, B * 0.45, B * 0.78, B * 0.65, B * 0.7);
  c.bezierCurveTo(B * 0.8, B * 0.64, B * 0.9, B * 0.66, B, B * 0.62);
  c.lineTo(B, B);
  c.lineTo(0, B);
  c.fill();

  c.fillStyle = p.tepe2;
  c.beginPath();
  c.moveTo(0, B * 0.7);
  c.bezierCurveTo(B * 0.12, B * 0.62, B * 0.3, B * 0.66, B * 0.42, B * 0.86);
  c.bezierCurveTo(B * 0.48, B * 0.94, B * 0.52, B * 0.94, B * 0.58, B * 0.86);
  c.bezierCurveTo(B * 0.7, B * 0.66, B * 0.88, B * 0.6, B, B * 0.68);
  c.lineTo(B, B);
  c.lineTo(0, B);
  c.fill();

  const ev = (x, y, s, cati) => {
    c.fillStyle = '#fff4e6';
    c.fillRect(x - s / 2, y - s * 0.7, s, s * 0.7);
    c.fillStyle = cati;
    c.beginPath();
    c.moveTo(x - s * 0.62, y - s * 0.68);
    c.lineTo(x, y - s * 1.15);
    c.lineTo(x + s * 0.62, y - s * 0.68);
    c.fill();
    c.fillStyle = '#ffe6a7';
    c.fillRect(x - s * 0.15, y - s * 0.5, s * 0.3, s * 0.25);
    return { x, y: y - s * 0.38 };
  };
  const s = B * 0.14;
  const sol = ev(B * 0.17, B * 0.68, s, '#c8b6e2');
  const sag = ev(B * 0.83, B * 0.665, s, '#bde0fe');
  ip(c, sol.x, sol.y, sag.x, sag.y, B * 0.32, B);
  c.fillStyle = '#e0607e';
  kalpYolu(c, B * 0.5, B * 0.37, B * 0.07);
  c.fill();
}

// -----------------------------------------------------------
// Tema 2: uzayda iki küçük gezegen, aralarında yıldız tozu yolu
// -----------------------------------------------------------
function ikiGezegen(c, B, p, r) {
  const g = c.createRadialGradient(B * 0.5, B * 0.5, B * 0.1, B * 0.5, B * 0.5, B * 0.8);
  g.addColorStop(0, p.orta);
  g.addColorStop(1, p.ust);
  c.fillStyle = g;
  c.fillRect(0, 0, B, B);
  yildizlar(c, B, r, 160, 1);

  // Nebula bulutları
  for (let i = 0; i < 6; i++) {
    const x = r.between(0, B);
    const y = r.between(0, B);
    const n = c.createRadialGradient(x, y, 0, x, y, B * 0.25);
    n.addColorStop(0, r.pick(['rgba(244,194,215,0.25)', 'rgba(189,224,254,0.22)', 'rgba(200,182,226,0.25)']));
    n.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = n;
    c.fillRect(0, 0, B, B);
  }

  const gezegen = (x, y, s, renk1, renk2, halka) => {
    const gr = c.createRadialGradient(x - s * 0.3, y - s * 0.3, s * 0.1, x, y, s);
    gr.addColorStop(0, renk1);
    gr.addColorStop(1, renk2);
    c.fillStyle = gr;
    c.beginPath();
    c.arc(x, y, s, 0, Math.PI * 2);
    c.fill();
    if (halka) {
      c.strokeStyle = 'rgba(255,244,230,0.7)';
      c.lineWidth = s * 0.12;
      c.beginPath();
      c.ellipse(x, y, s * 1.7, s * 0.45, -0.3, 0, Math.PI * 2);
      c.stroke();
    }
  };
  gezegen(B * 0.24, B * 0.7, B * 0.13, '#f9dde8', '#e0809e', true);
  gezegen(B * 0.77, B * 0.3, B * 0.11, '#e3f1ff', '#7fa8d6', false);

  // Aralarında noktalı yol ve ortada kalp
  c.fillStyle = '#fff4e6';
  for (let t = 0.12; t < 0.9; t += 0.04) {
    const x = B * (0.24 + (0.77 - 0.24) * t);
    const y = B * (0.7 + (0.3 - 0.7) * t) - Math.sin(t * Math.PI) * B * 0.12;
    c.globalAlpha = 0.4 + 0.6 * Math.sin(t * Math.PI);
    c.beginPath();
    c.arc(x, y, B * 0.006, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
  c.fillStyle = '#f4c2d7';
  kalpYolu(c, B * 0.5, B * 0.39, B * 0.08);
  c.fill();
}

// -----------------------------------------------------------
// Tema 3: iki kıyıda iki deniz feneri, ışıkları ortada buluşuyor
// -----------------------------------------------------------
function denizFenerleri(c, B, p, r) {
  gokyuzu(c, B, p, 0.62);
  yildizlar(c, B, r, 80, 0.45);
  ay(c, B * 0.5, B * 0.16, B * 0.06);

  // Deniz
  const deniz = c.createLinearGradient(0, B * 0.62, 0, B);
  deniz.addColorStop(0, p.tepe1);
  deniz.addColorStop(1, p.ust);
  c.fillStyle = deniz;
  c.fillRect(0, B * 0.62, B, B * 0.38);

  // Ay yansıması
  c.fillStyle = 'rgba(255,244,230,0.35)';
  for (let i = 0; i < 9; i++) {
    const w = B * r.realInRange(0.04, 0.12);
    c.fillRect(B * 0.5 - w / 2, B * (0.65 + i * 0.035), w, B * 0.008);
  }

  // Kıyılar
  c.fillStyle = p.tepe2;
  c.beginPath();
  c.moveTo(0, B * 0.58);
  c.quadraticCurveTo(B * 0.2, B * 0.56, B * 0.3, B * 0.7);
  c.lineTo(0, B * 0.75);
  c.fill();
  c.beginPath();
  c.moveTo(B, B * 0.56);
  c.quadraticCurveTo(B * 0.8, B * 0.55, B * 0.7, B * 0.68);
  c.lineTo(B, B * 0.74);
  c.fill();

  const fener = (x, y, s, serit, yon) => {
    // Işık huzmesi
    const h = c.createLinearGradient(x, y, x + yon * B * 0.4, y);
    h.addColorStop(0, 'rgba(255,230,167,0.6)');
    h.addColorStop(1, 'rgba(255,230,167,0)');
    c.fillStyle = h;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + yon * B * 0.42, y - B * 0.06);
    c.lineTo(x + yon * B * 0.42, y + B * 0.06);
    c.fill();
    // Kule
    c.fillStyle = '#fff4e6';
    c.beginPath();
    c.moveTo(x - s * 0.25, y + s * 1.6);
    c.lineTo(x - s * 0.17, y + s * 0.2);
    c.lineTo(x + s * 0.17, y + s * 0.2);
    c.lineTo(x + s * 0.25, y + s * 1.6);
    c.fill();
    c.fillStyle = serit;
    c.fillRect(x - s * 0.21, y + s * 0.7, s * 0.42, s * 0.2);
    c.fillRect(x - s * 0.23, y + s * 1.15, s * 0.46, s * 0.2);
    c.fillStyle = '#ffe6a7';
    c.fillRect(x - s * 0.14, y - s * 0.1, s * 0.28, s * 0.3);
    c.fillStyle = serit;
    c.beginPath();
    c.moveTo(x - s * 0.22, y - s * 0.1);
    c.lineTo(x, y - s * 0.4);
    c.lineTo(x + s * 0.22, y - s * 0.1);
    c.fill();
  };
  fener(B * 0.12, B * 0.36, B * 0.14, '#e0809e', 1);
  fener(B * 0.88, B * 0.35, B * 0.14, '#7fa8d6', -1);

  // İki küçük kayık
  const kayik = (x, y, s, renk) => {
    c.fillStyle = renk;
    c.beginPath();
    c.moveTo(x - s, y);
    c.lineTo(x + s, y);
    c.lineTo(x + s * 0.7, y + s * 0.35);
    c.lineTo(x - s * 0.7, y + s * 0.35);
    c.fill();
    c.fillStyle = '#fff4e6';
    c.beginPath();
    c.moveTo(x, y - s * 1.2);
    c.lineTo(x, y - s * 0.05);
    c.lineTo(x + s * 0.7, y - s * 0.05);
    c.fill();
  };
  kayik(B * 0.36, B * 0.8, B * 0.05, '#c8b6e2');
  kayik(B * 0.64, B * 0.86, B * 0.05, '#f4c2d7');
}

// -----------------------------------------------------------
// Tema 4: pastel gökyüzünde iki sıcak hava balonu
// -----------------------------------------------------------
function balonlar(c, B, p, r) {
  const g = c.createLinearGradient(0, 0, 0, B);
  g.addColorStop(0, p.alt);
  g.addColorStop(0.7, '#fff4e6');
  g.addColorStop(1, p.tepe1);
  c.fillStyle = g;
  c.fillRect(0, 0, B, B);

  for (let i = 0; i < 7; i++) {
    bulut(c, r.between(-B * 0.1, B * 0.9), r.between(B * 0.08, B * 0.75), B * r.realInRange(0.12, 0.22));
  }

  // Uzakta tepeler
  c.fillStyle = p.tepe1;
  c.beginPath();
  c.moveTo(0, B * 0.86);
  c.bezierCurveTo(B * 0.3, B * 0.78, B * 0.6, B * 0.92, B, B * 0.82);
  c.lineTo(B, B);
  c.lineTo(0, B);
  c.fill();
  c.fillStyle = p.tepe2;
  c.beginPath();
  c.moveTo(0, B * 0.93);
  c.bezierCurveTo(B * 0.4, B * 0.86, B * 0.7, B * 0.98, B, B * 0.9);
  c.lineTo(B, B);
  c.lineTo(0, B);
  c.fill();

  const balon = (x, y, s, renk1, renk2) => {
    // Gövde dilimleri
    const dilim = 5;
    for (let i = 0; i < dilim; i++) {
      c.fillStyle = i % 2 ? renk1 : renk2;
      c.beginPath();
      const a0 = -s + (2 * s * i) / dilim;
      const a1 = -s + (2 * s * (i + 1)) / dilim;
      c.moveTo(x, y - s * 1.1);
      c.bezierCurveTo(x + a0 * 1.25, y - s * 1.1, x + a0 * 1.2, y + s * 0.3, x + a0 * 0.3, y + s * 0.85);
      c.lineTo(x + a1 * 0.3, y + s * 0.85);
      c.bezierCurveTo(x + a1 * 1.2, y + s * 0.3, x + a1 * 1.25, y - s * 1.1, x, y - s * 1.1);
      c.fill();
    }
    // İpler ve sepet
    c.strokeStyle = '#8a6178';
    c.lineWidth = s * 0.03;
    c.beginPath();
    c.moveTo(x - s * 0.28, y + s * 0.85);
    c.lineTo(x - s * 0.18, y + s * 1.15);
    c.moveTo(x + s * 0.28, y + s * 0.85);
    c.lineTo(x + s * 0.18, y + s * 1.15);
    c.stroke();
    c.fillStyle = '#b08968';
    c.fillRect(x - s * 0.2, y + s * 1.12, s * 0.4, s * 0.25);
    return { x, y: y + s * 1.2 };
  };
  const a = balon(B * 0.28, B * 0.4, B * 0.14, '#f4c2d7', '#fff4e6');
  const b = balon(B * 0.72, B * 0.34, B * 0.12, '#bde0fe', '#fff4e6');
  ip(c, a.x + B * 0.03, a.y, b.x - B * 0.03, b.y, B * 0.62, B);
  c.fillStyle = '#e0607e';
  kalpYolu(c, B * 0.5, B * 0.535, B * 0.06);
  c.fill();
}
