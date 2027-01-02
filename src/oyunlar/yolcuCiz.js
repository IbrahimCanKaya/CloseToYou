// İki Yolcu: canlı tapınak grafikleri (kendi tuvali, tam ekran, yüksek çözünürlük)
// Sabit katman (duvar, taşlar, yosun) bölüm başında bir kez çizilir; sular, kapılar, ışıklar ve karakterler her karede.
import { EN, BOY, HAVUZ_DIBI, hucre, kapiAcik as kapiAcikMi, tetikAcik, govdeler, COKME_GECIKME, COKUK_SURE } from './yolcuUret.js';

const TEMALAR = [
  {
    ad: 'orman',
    gok: ['#0f2a2e', '#1d4a43'],
    duvar: ['#2c4a3f', '#25403a', '#30514a'],
    harc: '#1b3029',
    tas: ['#8a7a5c', '#7d6f52', '#95856a', '#86775a'],
    tasIsik: '#c9b98f',
    tasGolge: '#4a4030',
    ust: ['#5fc46a', '#7fdc6f', '#49a857'],
    cicek: ['#ff7eb6', '#ffe066', '#ffffff'],
    isik: 'rgba(255,240,170,',
    toz: '#fff3b0',
  },
  {
    ad: 'kum',
    gok: ['#3a1c10', '#7a3d1a'],
    duvar: ['#6a3f22', '#5c361d', '#734628'],
    harc: '#3e2312',
    tas: ['#e0a95a', '#d69b4c', '#eab66a', '#d9a152'],
    tasIsik: '#ffe0a0',
    tasGolge: '#8a5a24',
    ust: ['#f7d070', '#ffe08a', '#e8b84c'],
    cicek: ['#ff5d73', '#ffffff', '#7ad0ff'],
    isik: 'rgba(255,210,120,',
    toz: '#ffd98a',
  },
  {
    ad: 'kristal',
    gok: ['#140f33', '#2b1d5c'],
    duvar: ['#2a2457', '#241f4b', '#30296a'],
    harc: '#17133a',
    tas: ['#6f6bb8', '#6460aa', '#7a76c4', '#6965b0'],
    tasIsik: '#b9b4ff',
    tasGolge: '#3a357a',
    ust: ['#7fe6ff', '#a9f0ff', '#5cc8f0'],
    cicek: ['#ff8ae0', '#7fffd4', '#fff3a0'],
    isik: 'rgba(190,170,255,',
    toz: '#d8ccff',
  },
];

const SIVI = {
  '~': { ust: '#ff8fc4', alt: '#ff1f7a', kenar: '#a8004a', parilti: 'rgba(255,60,150,' },
  '=': { ust: '#8fe3ff', alt: '#0a84ff', kenar: '#004c9e', parilti: 'rgba(40,150,255,' },
  x: { ust: '#c6ff6e', alt: '#3dbb1c', kenar: '#1e6b0a', parilti: 'rgba(120,255,60,' },
};
const DUGME_RENK = { a: '#ffb238', b: '#2fe0a0', c: '#c28bff', d: '#ffe14d', e: '#ff6a5c', f: '#35d6ff', g: '#ff8f3d', h: '#5cf0ff' };
const OYUNCU = {
  pembe: { govde: '#ff5fa2', acik: '#ffa6cc', koyu: '#d43d80', isik: 'rgba(255,95,162,', sac: '#ff3d8b' },
  mavi: { govde: '#3fb0ff', acik: '#a6dcff', koyu: '#1f7fd0', isik: 'rgba(63,176,255,', sac: '#1f8fff' },
};

function yuvarlak(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// Tohumlu küçük rastgele (çizim ayrıntıları her seferinde aynı kalsın)
function rnd(x, y, k = 0) {
  let h = (x * 374761393 + y * 668265263 + k * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function parilti(renk, boyut = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = boyut;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(boyut / 2, boyut / 2, 0, boyut / 2, boyut / 2, boyut / 2);
  gr.addColorStop(0, `${renk}0.9)`);
  gr.addColorStop(0.35, `${renk}0.35)`);
  gr.addColorStop(1, `${renk}0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, boyut, boyut);
  return c;
}

export function cizerKur(kap, d) {
  const tema = TEMALAR[(d.b?.tema ?? 0) % TEMALAR.length];
  const tuval = document.createElement('canvas');
  tuval.className = 'yolcu-tuval';
  kap.append(tuval);
  const g = tuval.getContext('2d');
  let W = 0;
  let H = 0;
  let T = 40;
  let dpr = 1;
  const kam = { x: 0, y: 0, ust: 108, alt: 24 };
  const kapiAcik = {};
  const parcacik = [];
  const alinanAn = new Map();
  const sacIz = { pembe: { a: 0, v: 0 }, mavi: { a: 0, v: 0 } };
  const adimAn = { pembe: 0, mavi: 0 };
  const yereDegdi = { pembe: true, mavi: true };
  const isiklar = {
    pembe: parilti(OYUNCU.pembe.isik),
    mavi: parilti(OYUNCU.mavi.isik),
    '~': parilti(SIVI['~'].parilti),
    '=': parilti(SIVI['='].parilti),
    x: parilti(SIVI.x.parilti),
    altin: parilti('rgba(255,220,120,'),
    beyaz: parilti('rgba(255,255,255,'),
  };
  for (const k in DUGME_RENK) {
    const h = DUGME_RENK[k];
    const r = parseInt(h.slice(1, 3), 16);
    const gg = parseInt(h.slice(3, 5), 16);
    const b = parseInt(h.slice(5, 7), 16);
    isiklar[k] = parilti(`rgba(${r},${gg},${b},`);
  }
  const tozlar = Array.from({ length: 70 }, (_, i) => ({ x: rnd(i, 1), y: rnd(i, 2), h: 0.2 + rnd(i, 3) * 0.6, f: rnd(i, 4) * 6 }));

  // ---------------------------------------------------------- sabit katman
  const sabit = document.createElement('canvas');
  const kati = (x, y) => { const c = hucre(d, x, y); return c === '#' || c === 'w' || c === '~' || c === '=' || c === 'x'; };

  function sabitCiz() {
    const olcek = Math.min(dpr, 1.5);
    sabit.width = Math.ceil(d.gen * T * olcek);
    sabit.height = Math.ceil(d.yuk * T * olcek);
    const s = sabit.getContext('2d');
    s.setTransform(olcek, 0, 0, olcek, 0, 0);
    const gw = d.gen * T;
    const gh = d.yuk * T;

    // Arka duvar: büyük, koyu tuğlalar
    s.fillStyle = tema.duvar[0];
    s.fillRect(0, 0, gw, gh);
    const bw = T * 2;
    const bh = T;
    for (let sy = 0; sy * bh < gh; sy++) {
      for (let sx = -1; sx * bw < gw; sx++) {
        const x = sx * bw + (sy % 2 ? bw / 2 : 0);
        const y = sy * bh;
        s.fillStyle = tema.duvar[Math.floor(rnd(sx, sy, 7) * 3)];
        s.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        s.fillStyle = 'rgba(255,255,255,.04)';
        s.fillRect(x + 2, y + 2, bw - 4, 3);
        s.fillStyle = 'rgba(0,0,0,.12)';
        s.fillRect(x + 2, y + bh - 5, bw - 4, 3);
      }
    }
    // Arkadaki süs sütunları
    for (let x = 6; x < d.gen - 2; x += 11 + Math.floor(rnd(x, 0, 9) * 6)) {
      const px = x * T;
      const gr = s.createLinearGradient(px, 0, px + T * 1.4, 0);
      gr.addColorStop(0, 'rgba(0,0,0,.18)');
      gr.addColorStop(0.5, 'rgba(255,255,255,.06)');
      gr.addColorStop(1, 'rgba(0,0,0,.22)');
      s.fillStyle = gr;
      s.fillRect(px, T, T * 1.4, gh - 2 * T);
      s.fillStyle = 'rgba(255,255,255,.05)';
      s.fillRect(px - T * 0.2, T, T * 1.8, T * 0.35);
      s.fillRect(px - T * 0.2, gh - T * 2.35, T * 1.8, T * 0.35);
    }
    // Kenar karartması
    const v = s.createLinearGradient(0, 0, 0, gh);
    v.addColorStop(0, 'rgba(0,0,0,.35)');
    v.addColorStop(0.5, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,.3)');
    s.fillStyle = v;
    s.fillRect(0, 0, gw, gh);

    // Taşların duvara düşen gölgesi
    s.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < d.yuk; y++) for (let x = 0; x < d.gen; x++) if (kati(x, y) && !kati(x + 1, y + 1)) s.fillRect(x * T + T * 0.22, y * T + T * 0.22, T, T);

    // Taş tuğlalar
    for (let y = 0; y < d.yuk; y++) {
      for (let x = 0; x < d.gen; x++) {
        if (!kati(x, y)) continue;
        const px = x * T;
        const py = y * T;
        s.fillStyle = tema.harc;
        s.fillRect(px, py, T, T);
        // Her karede 2 sıra tuğla, sıralar kaydırmalı
        for (let sira = 0; sira < 2; sira++) {
          const yy = py + sira * (T / 2);
          const kay = (y * 2 + sira) % 2 ? T / 2 : 0;
          for (let i = -1; i < 2; i++) {
            const xx = px + i * T + kay;
            const x0 = Math.max(px, xx + 1);
            const x1 = Math.min(px + T, xx + T - 1);
            if (x1 <= x0) continue;
            const r = rnd(Math.floor((xx + 10000) / T), y * 2 + sira, 3);
            s.fillStyle = tema.tas[Math.floor(r * tema.tas.length)];
            s.fillRect(x0, yy + 1, x1 - x0, T / 2 - 2);
            s.fillStyle = 'rgba(255,255,255,.18)';
            s.fillRect(x0, yy + 1, x1 - x0, 2);
            s.fillStyle = 'rgba(0,0,0,.18)';
            s.fillRect(x0, yy + T / 2 - 3, x1 - x0, 2);
            // Küçük çatlak / doku noktaları
            if (r > 0.7) {
              s.fillStyle = 'rgba(0,0,0,.15)';
              s.fillRect(x0 + (x1 - x0) * 0.3, yy + T * 0.15, T * 0.08, T * 0.06);
            }
          }
        }
        // Açık kenarlarda kabartma
        if (!kati(x, y - 1)) {
          s.fillStyle = tema.tasIsik;
          s.fillRect(px, py, T, T * 0.08);
        }
        if (!kati(x, y + 1)) {
          s.fillStyle = tema.tasGolge;
          s.fillRect(px, py + T * 0.9, T, T * 0.1);
        }
        if (!kati(x - 1, y)) {
          s.fillStyle = 'rgba(255,255,255,.12)';
          s.fillRect(px, py, T * 0.07, T);
        }
        if (!kati(x + 1, y)) {
          s.fillStyle = 'rgba(0,0,0,.2)';
          s.fillRect(px + T * 0.93, py, T * 0.07, T);
        }
      }
    }
    // Derindeki taşlar karararak geride kalsın (yüzeye yakın olanlar parlak)
    for (let x = 0; x < d.gen; x++) {
      let derin = 0;
      for (let y = 0; y < d.yuk; y++) {
        if (!kati(x, y)) {
          derin = 0;
          continue;
        }
        derin++;
        const yan = Math.min(derin, ...[-1, 1].map((k) => {
          let n = 0;
          while (n < 4 && kati(x + k * (n + 1), y)) n++;
          return n + 1;
        }));
        if (yan > 2) {
          s.fillStyle = `rgba(0,0,0,${Math.min(0.55, (yan - 2) * 0.16)})`;
          s.fillRect(x * T, y * T, T, T);
        }
      }
    }
    // Üst yüzeylerde yosun, çimen ve çiçekler (kristal temada kristaller)
    for (let y = 1; y < d.yuk; y++) {
      for (let x = 0; x < d.gen; x++) {
        if (!kati(x, y) || kati(x, y - 1)) continue;
        const c = hucre(d, x, y - 1);
        const bu = hucre(d, x, y);
        if (bu === '~' || bu === '=' || bu === 'x' || c === '/' || c === '\\') continue;
        const px = x * T;
        const py = y * T;
        s.fillStyle = tema.ust[2];
        yuvarlak(s, px - 1, py - T * 0.04, T + 2, T * 0.22, T * 0.1);
        s.fill();
        s.fillStyle = tema.ust[0];
        yuvarlak(s, px - 1, py - T * 0.06, T + 2, T * 0.15, T * 0.08);
        s.fill();
        // Aşağı sarkan yosun damlaları
        for (let i = 0; i < 3; i++) {
          if (rnd(x, y, 20 + i) < 0.5) continue;
          s.fillStyle = tema.ust[2];
          const dx = px + T * (0.15 + i * 0.32);
          yuvarlak(s, dx, py + T * 0.08, T * 0.1, T * (0.1 + rnd(x, y, 30 + i) * 0.14), T * 0.05);
          s.fill();
        }
        if (tema.ad === 'kristal') {
          if (rnd(x, y, 5) < 0.35) {
            const kx = px + T * (0.2 + rnd(x, y, 6) * 0.6);
            const renk = tema.cicek[Math.floor(rnd(x, y, 8) * 3)];
            s.fillStyle = renk;
            s.globalAlpha = 0.9;
            for (const [ox, h, w] of [[0, 0.42, 0.1], [T * 0.1, 0.28, 0.08], [-T * 0.09, 0.22, 0.07]]) {
              s.beginPath();
              s.moveTo(kx + ox - T * w, py);
              s.lineTo(kx + ox, py - T * h);
              s.lineTo(kx + ox + T * w, py);
              s.closePath();
              s.fill();
            }
            s.globalAlpha = 1;
          }
        } else {
          // Çimen yaprakları
          s.strokeStyle = tema.ust[1];
          s.lineWidth = Math.max(1, T * 0.035);
          for (let i = 0; i < 5; i++) {
            if (rnd(x, y, 40 + i) < 0.4) continue;
            const gx = px + T * (0.1 + i * 0.2);
            const h = T * (0.1 + rnd(x, y, 50 + i) * 0.14);
            s.beginPath();
            s.moveTo(gx, py - T * 0.02);
            s.quadraticCurveTo(gx + T * 0.04, py - h * 0.6, gx + T * 0.02 * (i % 2 ? 1 : -1), py - h);
            s.stroke();
          }
          if (rnd(x, y, 9) < 0.22) {
            const cx = px + T * (0.25 + rnd(x, y, 10) * 0.5);
            const cy = py - T * 0.16;
            s.fillStyle = tema.cicek[Math.floor(rnd(x, y, 11) * 3)];
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              s.beginPath();
              s.arc(cx + Math.cos(a) * T * 0.06, cy + Math.sin(a) * T * 0.06, T * 0.05, 0, Math.PI * 2);
              s.fill();
            }
            s.fillStyle = '#ffe066';
            s.beginPath();
            s.arc(cx, cy, T * 0.035, 0, Math.PI * 2);
            s.fill();
          }
        }
      }
    }
    // Tavandan sarkan sarmaşıklar (orman ve kum)
    if (tema.ad !== 'kristal') {
      for (let x = 1; x < d.gen - 1; x++) {
        for (let y = 0; y < d.yuk - 1; y++) {
          if (!kati(x, y) || kati(x, y + 1) || rnd(x, y, 60) > 0.16) continue;
          const uz = 1 + Math.floor(rnd(x, y, 61) * 3);
          let ok = true;
          for (let k = 1; k <= uz; k++) if (hucre(d, x, y + k) !== '.') ok = false;
          if (!ok) continue;
          const px = x * T + T * (0.3 + rnd(x, y, 62) * 0.4);
          s.strokeStyle = tema.ust[2];
          s.lineWidth = Math.max(1.5, T * 0.05);
          s.beginPath();
          s.moveTo(px, (y + 1) * T);
          for (let k = 0; k <= uz * 4; k++) s.lineTo(px + Math.sin(k * 0.9) * T * 0.06, (y + 1) * T + k * T * 0.25);
          s.stroke();
          s.fillStyle = tema.ust[0];
          for (let k = 1; k <= uz * 2; k++) {
            s.beginPath();
            s.ellipse(px + (k % 2 ? T * 0.08 : -T * 0.08), (y + 1) * T + k * T * 0.5, T * 0.09, T * 0.05, k % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
            s.fill();
          }
        }
      }
    }
    // Rampalar: taş üçgen, eğik yüzeyde çimen şeridi
    for (let y = 0; y < d.yuk; y++) {
      for (let x = 0; x < d.gen; x++) {
        const c = hucre(d, x, y);
        if (c !== '/' && c !== '\\') continue;
        const px = x * T;
        const py = y * T;
        const sag = c === '/'; // sağa doğru yükselir
        const ax = sag ? px : px + T; // alçak uç
        const ux = sag ? px + T : px; // yüksek uç
        // Altı dolu değilse havada duran bir merdiven kirişi gibi ince bir taş şerit çiz
        const alt = hucre(d, x, y + 1);
        const havada = alt !== '#' && alt !== 'w';
        const kal = T * 0.55;
        s.save();
        s.beginPath();
        s.moveTo(ax, py + T);
        s.lineTo(ux, py);
        if (havada) {
          s.lineTo(ux, py + kal);
          s.lineTo(ax, py + T + kal);
        } else s.lineTo(ux, py + T);
        s.closePath();
        s.clip();
        if (havada) {
          s.fillStyle = tema.harc;
          s.fillRect(px, py, T, T + kal);
          for (let sira = 0; sira < 3; sira++) {
            const yy = py + sira * (T / 2);
            for (let i = -1; i < 2; i++) {
              const xx = px + i * T + ((y * 2 + sira) % 2 ? T / 2 : 0);
              s.fillStyle = tema.tas[Math.floor(rnd(Math.floor((xx + 10000) / T), y * 3 + sira, 4) * tema.tas.length)];
              s.fillRect(xx + 1, yy + 1, T - 2, T / 2 - 2);
            }
          }
          // Alt kenarda gölge
          s.strokeStyle = 'rgba(0,0,0,.35)';
          s.lineWidth = T * 0.12;
          s.beginPath();
          s.moveTo(ax, py + T + kal);
          s.lineTo(ux, py + kal);
          s.stroke();
        }
        s.fillStyle = tema.harc;
        s.fillRect(px, py, T, T);
        for (let sira = 0; sira < 2; sira++) {
          const yy = py + sira * (T / 2);
          const kay = (y * 2 + sira) % 2 ? T / 2 : 0;
          for (let i = -1; i < 2; i++) {
            const xx = px + i * T + kay;
            const r = rnd(Math.floor((xx + 10000) / T), y * 2 + sira, 3);
            s.fillStyle = tema.tas[Math.floor(r * tema.tas.length)];
            s.fillRect(xx + 1, yy + 1, T - 2, T / 2 - 2);
            s.fillStyle = 'rgba(0,0,0,.18)';
            s.fillRect(xx + 1, yy + T / 2 - 3, T - 2, 2);
          }
        }
        s.restore();
        // Eğik yüzeyde parlak kenar ve çimen
        s.lineCap = 'round';
        s.strokeStyle = tema.ad === 'kristal' ? tema.tasIsik : tema.ust[2];
        s.lineWidth = T * 0.2;
        s.beginPath();
        s.moveTo(ax, py + T + T * 0.04);
        s.lineTo(ux, py + T * 0.04);
        s.stroke();
        s.strokeStyle = tema.ad === 'kristal' ? 'rgba(255,255,255,.35)' : tema.ust[0];
        s.lineWidth = T * 0.11;
        s.beginPath();
        s.moveTo(ax, py + T - T * 0.02);
        s.lineTo(ux, py - T * 0.02);
        s.stroke();
        if (tema.ad !== 'kristal') {
          s.strokeStyle = tema.ust[1];
          s.lineWidth = Math.max(1, T * 0.035);
          for (let i = 0; i < 4; i++) {
            if (rnd(x, y, 70 + i) < 0.35) continue;
            const f = 0.15 + i * 0.23;
            const gx = ax + (ux - ax) * f;
            const gy = py + T - T * f - T * 0.05;
            const h = T * (0.1 + rnd(x, y, 80 + i) * 0.12);
            s.beginPath();
            s.moveTo(gx, gy);
            s.quadraticCurveTo(gx + T * 0.03, gy - h * 0.6, gx + T * 0.02 * (i % 2 ? 1 : -1), gy - h);
            s.stroke();
          }
        }
      }
    }
  }

  function boyutla() {
    const r = kap.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    tuval.width = Math.round(W * dpr);
    tuval.height = Math.round(H * dpr);
    tuval.style.width = `${W}px`;
    tuval.style.height = `${H}px`;
    const dokunmatik = matchMedia('(pointer: coarse)').matches;
    kam.ust = 108;
    kam.alt = dokunmatik ? 150 : 16;
    kam.tum = !dokunmatik;
    if (kam.tum) {
      // Bilgisayarda bölümün tamamı tek ekranda
      kam.alt = 12;
      T = Math.floor(Math.max(10, Math.min(64, (H - kam.ust - kam.alt) / d.yuk, (W - 16) / d.gen)));
    } else {
      // Telefonda yaklaşık 13 satır görünsün; kamera yatay ve dikey takip eder
      const yukT = (H - kam.ust - kam.alt) / Math.min(d.yuk, 13);
      T = Math.floor(Math.max(22, Math.min(48, Math.min(yukT, W / 13))));
    }
    sabitCiz();
  }
  boyutla();
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);

  function kamera(ben, dt) {
    const gw = d.gen * T;
    const gh = d.yuk * T;
    const bakis = (ben.vx || 0) * T * 0.35;
    const hx = ben.x * T - W / 2 + bakis;
    const gorUst = kam.ust;
    const gorAlt = H - kam.alt;
    const hy = (ben.y - 1.2) * T - (gorUst + gorAlt) / 2;
    const sinX = (v) => (gw <= W ? -(W - gw) / 2 : Math.max(0, Math.min(gw - W, v)));
    const sinY = (v) => (gh <= gorAlt - gorUst ? -(gorUst + (gorAlt - gorUst - gh) / 2) : Math.max(-gorUst, Math.min(gh - gorAlt, v)));
    const k = dt == null ? 1 : Math.min(1, dt * 5);
    kam.x += (sinX(hx) - kam.x) * k;
    kam.y += (sinY(hy) - kam.y) * k;
  }

  // ---------------------------------------------------------- karakter
  function karakter(o, ad, benMi, an, dt) {
    if (!o) return;
    const P = OYUNCU[o.renk];
    const olu = o.olum > 0;
    const saydam = olu ? Math.max(0, 1 - (1.1 - o.olum) * 3) : 1;
    if (saydam <= 0) return;
    const cx = o.x * T;
    const taban = o.y * T;
    const vx = o.vx || 0;
    const vy = o.vy || 0;
    const yurur = o.yerde && Math.abs(vx) > 0.6;
    if (yurur) adimAn[o.renk] += dt * Math.abs(vx) * 2.2;
    const faz = adimAn[o.renk];
    // Saç tutamı yay gibi geriden gelir
    const iz = sacIz[o.renk];
    const hedefA = Math.max(-0.9, Math.min(0.9, -vx * 0.1 + vy * 0.02 * -o.yon));
    iz.v += (hedefA - iz.a) * 60 * dt;
    iz.v *= Math.pow(0.02, dt);
    iz.a += iz.v * dt;
    // İnişte toz
    if (o.yerde && !yereDegdi[o.renk]) for (let k = 0; k < 6; k++) parcacik.push({ x: cx + (k - 2.5) * T * 0.1, y: taban, vx: (k - 2.5) * 30, vy: -20 - Math.random() * 30, t: 0.45, renk: 'rgba(255,255,255,.55)', r: T * 0.06 });
    yereDegdi[o.renk] = o.yerde;
    if (yurur && Math.random() < dt * 14) parcacik.push({ x: cx - o.yon * T * 0.2, y: taban - T * 0.05, vx: -o.yon * 20, vy: -15, t: 0.35, renk: 'rgba(255,255,255,.35)', r: T * 0.04 });
    if (Math.abs(vx) > 3 && Math.random() < dt * 10) parcacik.push({ x: cx, y: taban - T * 0.5, vx: -vx * 8, vy: -10, t: 0.5, renk: P.acik, r: T * 0.035, parla: true });

    const uz = Math.max(-0.16, Math.min(0.2, -vy * 0.011));
    const ez = o.ezil || 0;
    const w = EN * T * (1 - uz * 0.5 + ez * 0.22);
    const h = BOY * T * (1 + uz - ez * 0.22);
    const zipla = yurur ? Math.abs(Math.sin(faz)) * T * 0.05 : 0;
    const y0 = taban - h - zipla;

    g.save();
    g.globalAlpha = saydam;
    // Işıltı
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = saydam * 0.55;
    g.drawImage(isiklar[o.renk], cx - T * 1.3, taban - h / 2 - T * 1.3, T * 2.6, T * 2.6);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = saydam;
    // Gölge
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx, taban + 1, w * 0.48, T * 0.07, 0, 0, Math.PI * 2);
    g.fill();
    // Ayaklar
    g.fillStyle = P.koyu;
    for (const k of [-1, 1]) {
      const sal = yurur ? Math.sin(faz + (k > 0 ? Math.PI : 0)) * T * 0.1 : 0;
      const kalk = yurur ? Math.max(0, Math.cos(faz + (k > 0 ? Math.PI : 0))) * T * 0.06 : 0;
      g.beginPath();
      g.ellipse(cx + k * w * 0.22 + sal, taban - T * 0.05 - kalk, T * 0.11, T * 0.07, 0, 0, Math.PI * 2);
      g.fill();
    }
    // Saç / tutam (gövdenin arkasında)
    g.save();
    g.translate(cx, y0 + h * 0.12);
    g.rotate(iz.a);
    g.fillStyle = P.sac;
    if (o.renk === 'pembe') {
      // Üç yaprak gibi savrulan tutam
      for (const [ax, boy, ac] of [[-0.18, 0.55, -0.5], [0, 0.7, -0.15], [0.18, 0.5, 0.25]]) {
        g.save();
        g.rotate(ac + Math.sin(an / 300 + ax * 10) * 0.08);
        g.beginPath();
        g.ellipse(ax * T, -T * boy * 0.45, T * 0.13, T * boy * 0.45, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    } else {
      // Dalga gibi kıvrılan tutam
      g.beginPath();
      g.moveTo(-T * 0.22, 0);
      g.quadraticCurveTo(-T * 0.3, -T * 0.55, T * 0.05, -T * 0.75);
      g.quadraticCurveTo(-T * 0.05, -T * 0.45, T * 0.25, -T * 0.42);
      g.quadraticCurveTo(T * 0.15, -T * 0.15, T * 0.22, 0);
      g.closePath();
      g.fill();
    }
    g.restore();
    // Gövde (yumuşak geçişli)
    const gr = g.createLinearGradient(cx - w / 2, y0, cx + w / 2, y0 + h);
    gr.addColorStop(0, P.acik);
    gr.addColorStop(0.45, P.govde);
    gr.addColorStop(1, P.koyu);
    g.fillStyle = gr;
    yuvarlak(g, cx - w / 2, y0, w, h, Math.min(w, h) * 0.46);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.ellipse(cx - w * 0.2, y0 + h * 0.2, w * 0.14, h * 0.1, -0.5, 0, Math.PI * 2);
    g.fill();
    // Gözler: hareket yönüne bakar
    const bakX = o.yon * T * 0.04 + Math.max(-1, Math.min(1, vx / 6)) * T * 0.02;
    const bakY = Math.max(-1, Math.min(1, vy / 14)) * T * 0.03;
    const gy = y0 + h * 0.42;
    const gx = cx + o.yon * w * 0.08;
    const kirp = olu || Math.sin(an / 1100 + (o.renk === 'pembe' ? 0 : 2.3)) > 0.985;
    for (const k of [-1, 1]) {
      const ex = gx + k * w * 0.2;
      if (kirp) {
        g.strokeStyle = '#2b1d2e';
        g.lineWidth = Math.max(1.5, T * 0.04);
        g.beginPath();
        g.moveTo(ex - T * 0.07, gy);
        g.quadraticCurveTo(ex, gy + T * 0.04, ex + T * 0.07, gy);
        g.stroke();
        continue;
      }
      g.fillStyle = '#fff';
      g.beginPath();
      g.ellipse(ex, gy, T * 0.1, T * 0.12, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2b1d2e';
      g.beginPath();
      g.ellipse(ex + bakX, gy + bakY, T * 0.055, T * 0.07, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(ex + bakX + T * 0.022, gy + bakY - T * 0.03, T * 0.02, 0, Math.PI * 2);
      g.fill();
    }
    // Yanaklar ve gülüş
    g.fillStyle = o.renk === 'pembe' ? 'rgba(255,60,120,.45)' : 'rgba(255,120,170,.35)';
    for (const k of [-1, 1]) {
      g.beginPath();
      g.ellipse(gx + k * w * 0.34, gy + T * 0.13, T * 0.06, T * 0.035, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = '#2b1d2e';
    g.lineWidth = Math.max(1.2, T * 0.03);
    g.beginPath();
    if (!o.yerde && vy < 0) g.ellipse(gx, gy + T * 0.16, T * 0.035, T * 0.045, 0, 0, Math.PI * 2);
    else g.arc(gx, gy + T * 0.1, T * 0.06, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
    g.restore();
    // İsim etiketi
    const fs = Math.max(11, T * 0.32);
    g.font = `800 ${fs}px Nunito, system-ui, sans-serif`;
    g.textAlign = 'center';
    const yazi = ad;
    const en = g.measureText(yazi).width + fs * 0.9;
    g.globalAlpha = saydam * (benMi ? 0.7 : 0.95);
    g.fillStyle = 'rgba(20,16,30,.55)';
    yuvarlak(g, cx - en / 2, y0 - T * 0.9 - fs, en, fs * 1.35, fs * 0.6);
    g.fill();
    g.fillStyle = P.acik;
    g.fillText(yazi, cx, y0 - T * 0.9 + fs * 0.05);
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------- her kare
  // ---------------------------------------------------------- düzenekler
  function tasBlok(px, py, w, h, renk0) {
    g.fillStyle = tema.harc;
    g.fillRect(px, py, w, h);
    const bw = T / 2;
    for (let yy = 0; yy < h - 1; yy += T / 2) {
      for (let xx = (yy / (T / 2)) % 2 ? -T / 4 : 0; xx < w; xx += bw) {
        const x0 = Math.max(px, px + xx + 1);
        const x1 = Math.min(px + w, px + xx + bw - 1);
        if (x1 <= x0) continue;
        g.fillStyle = renk0 || tema.tas[Math.floor(rnd(xx, yy, 3) * tema.tas.length)];
        g.fillRect(x0, py + yy + 1, x1 - x0, T / 2 - 2);
      }
    }
    g.fillStyle = tema.tasIsik;
    g.fillRect(px, py, w, T * 0.08);
  }

  // Çöken taş: çatlaklı, basılınca titrer, düşünce silik bir hayalet kalır
  function cokenTas(x, y, px, py, an) {
    const s = durumRef.dur?.coken[`${x},${y}`];
    if (!s) return;
    if (s.hal === 2) {
      const geri = 1 - Math.max(0, s.t) / COKUK_SURE;
      g.save();
      g.globalAlpha = 0.12 + 0.25 * geri;
      g.setLineDash([T * 0.12, T * 0.1]);
      g.strokeStyle = tema.tasIsik;
      g.lineWidth = Math.max(1, T * 0.05);
      g.strokeRect(px + T * 0.08, py + T * 0.08, T * 0.84, T * 0.84);
      g.restore();
      return;
    }
    let ox = 0;
    if (s.hal === 1) ox = Math.sin(an / 18) * T * 0.06 * (1 - s.t / COKME_GECIKME + 0.3);
    tasBlok(px + ox, py, T, T, tema.tas[3]);
    g.strokeStyle = 'rgba(0,0,0,.45)';
    g.lineWidth = Math.max(1, T * 0.05);
    g.beginPath();
    g.moveTo(px + ox + T * 0.2, py + T * 0.1);
    g.lineTo(px + ox + T * 0.45, py + T * 0.45);
    g.lineTo(px + ox + T * 0.35, py + T * 0.9);
    g.moveTo(px + ox + T * 0.45, py + T * 0.45);
    g.lineTo(px + ox + T * 0.8, py + T * 0.6);
    g.stroke();
    if (s.hal === 1) {
      g.fillStyle = 'rgba(255,255,255,.5)';
      for (let k = 0; k < 3; k++) g.fillRect(px + T * (0.2 + k * 0.3) + ox, py + T + ((an / 4 + k * 40) % (T * 0.6)), T * 0.05, T * 0.05);
    }
  }

  // Rüzgâr taşı: dönen pervane ızgarası
  function ruzgarTasi(x, y, px, py, an) {
    tasBlok(px, py, T, T, tema.tas[1]);
    g.fillStyle = 'rgba(0,0,0,.55)';
    yuvarlak(g, px + T * 0.1, py + T * 0.05, T * 0.8, T * 0.5, T * 0.12);
    g.fill();
    g.save();
    g.translate(px + T / 2, py + T * 0.3);
    g.scale(1, 0.35);
    g.rotate(an / 90);
    g.fillStyle = '#d9e8f0';
    for (let k = 0; k < 4; k++) {
      g.rotate(Math.PI / 2);
      g.beginPath();
      g.ellipse(T * 0.18, 0, T * 0.17, T * 0.07, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.fillStyle = '#8fa7b3';
    for (let k = 0; k < 4; k++) g.fillRect(px + T * (0.14 + k * 0.2), py + T * 0.05, T * 0.05, T * 0.5);
  }

  function kutuCiz(b) {
    const px = b.x * T;
    const py = b.y * T;
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(px + T * 0.08, py + T * 0.12, T, T);
    g.fillStyle = '#b5773a';
    yuvarlak(g, px, py, T, T, T * 0.08);
    g.fill();
    g.fillStyle = '#d99a52';
    g.fillRect(px + T * 0.08, py + T * 0.08, T * 0.84, T * 0.84);
    g.strokeStyle = '#8a5424';
    g.lineWidth = T * 0.09;
    g.strokeRect(px + T * 0.1, py + T * 0.1, T * 0.8, T * 0.8);
    g.beginPath();
    g.moveTo(px + T * 0.14, py + T * 0.14);
    g.lineTo(px + T * 0.86, py + T * 0.86);
    g.moveTo(px + T * 0.86, py + T * 0.14);
    g.lineTo(px + T * 0.14, py + T * 0.86);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.25)';
    g.fillRect(px + T * 0.05, py + T * 0.04, T * 0.9, T * 0.06);
  }

  function platform(x0, y0, w, renk, an) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    yuvarlak(g, x0 * T + T * 0.06, y0 * T + T * 0.1, w * T, T * 0.4, T * 0.1);
    g.fill();
    g.fillStyle = tema.tas[2];
    yuvarlak(g, x0 * T, y0 * T, w * T, T * 0.4, T * 0.1);
    g.fill();
    g.fillStyle = '#f2c65a';
    g.fillRect(x0 * T, y0 * T, w * T, T * 0.07);
    if (renk) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.35 + 0.1 * Math.sin(an / 300);
      g.fillStyle = renk;
      g.fillRect(x0 * T + T * 0.1, y0 * T + T * 0.16, w * T - T * 0.2, T * 0.1);
      g.restore();
    }
  }

  function hareketlileriCiz(dur, an) {
    const l = govdeler(d, dur);
    let j = d.asansor.length;
    // Gezen platformlar: altta iki küçük dişli
    d.gezen.forEach(() => {
      const k = l[j++];
      platform(k[0], k[1], k[2] - k[0], '#7fffd4', an);
      for (const f of [0.25, 0.75]) {
        const cx = (k[0] + (k[2] - k[0]) * f) * T;
        const cy = (k[1] + 0.42) * T;
        g.save();
        g.translate(cx, cy);
        g.rotate(k[0] * 3);
        g.fillStyle = '#c9962e';
        for (let q = 0; q < 6; q++) {
          g.rotate(Math.PI / 3);
          g.fillRect(-T * 0.03, -T * 0.13, T * 0.06, T * 0.26);
        }
        g.beginPath();
        g.arc(0, 0, T * 0.09, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    });
    // Teraziler: tavandaki makaralardan inen halatlar ve kefeler
    d.terazi.forEach((t) => {
      const ka = l[j++];
      const kb = l[j++];
      const tavan = Math.min(t.a.y, t.b.y - (t.rb ?? 1)) - 2.6;
      const mx = (k) => ((k[0] + k[2]) / 2) * T;
      const ust = Math.max(0.2, Math.floor(tavan)) * T + T * 0.3;
      g.strokeStyle = '#c9962e';
      g.lineWidth = Math.max(2, T * 0.06);
      g.beginPath();
      g.moveTo(mx(ka), ust);
      g.lineTo(mx(kb), ust);
      g.stroke();
      for (const k of [ka, kb]) {
        g.strokeStyle = '#b08a3e';
        g.lineWidth = Math.max(1.5, T * 0.045);
        g.beginPath();
        g.moveTo(mx(k), ust);
        g.lineTo(k[0] * T + T * 0.15, k[1] * T);
        g.moveTo(mx(k), ust);
        g.lineTo(k[2] * T - T * 0.15, k[1] * T);
        g.stroke();
        g.fillStyle = '#f2c65a';
        g.beginPath();
        g.arc(mx(k), ust, T * 0.14, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#8a6420';
        g.beginPath();
        g.arc(mx(k), ust, T * 0.05, 0, Math.PI * 2);
        g.fill();
        platform(k[0], k[1], k[2] - k[0], '#ffe066', an);
      }
    });
    // Köprüler: açıkken ahşap, kapalıyken silik taslak
    d.kopru.forEach((k) => {
      const acik = tetikAcik(k.tetik, dur);
      const renk = DUGME_RENK[k.tetik] || '#fff';
      j++;
      if (acik) {
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(k.x * T, (k.y + 0.12) * T, k.w * T, T * 0.35);
        for (let q = 0; q < k.w * 2; q++) {
          g.fillStyle = q % 2 ? '#c08a4a' : '#a9743a';
          g.fillRect(k.x * T + q * T * 0.5 + 1, k.y * T, T * 0.5 - 2, T * 0.3);
        }
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 0.5;
        g.fillStyle = renk;
        g.fillRect(k.x * T, k.y * T - T * 0.04, k.w * T, T * 0.06);
        g.restore();
      } else {
        g.save();
        g.globalAlpha = 0.35 + 0.15 * Math.sin(an / 400);
        g.setLineDash([T * 0.15, T * 0.12]);
        g.strokeStyle = renk;
        g.lineWidth = Math.max(1.5, T * 0.05);
        g.strokeRect(k.x * T, k.y * T, k.w * T, T * 0.3);
        g.restore();
      }
    });
    // Rüzgâr akımı: yukarı süzülen hava çizgileri
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const r of d.ruzgar) {
      const boy = r.alt - r.ust;
      for (let q = 0; q < 5; q++) {
        const f = ((an / 900 + rnd(r.x, q, 7)) % 1);
        const yy = (r.alt - f * boy) * T;
        const xx = (r.x + 0.2 + rnd(r.x, q, 8) * 0.6) * T + Math.sin(an / 200 + q) * T * 0.08;
        g.globalAlpha = 0.5 * Math.sin(f * Math.PI);
        g.fillStyle = '#e8fbff';
        g.fillRect(xx, yy, Math.max(1.5, T * 0.05), T * 0.5);
      }
      const gr = g.createLinearGradient(0, r.ust * T, 0, r.alt * T);
      gr.addColorStop(0, 'rgba(200,245,255,0)');
      gr.addColorStop(1, 'rgba(200,245,255,.12)');
      g.globalAlpha = 1;
      g.fillStyle = gr;
      g.fillRect(r.x * T, r.ust * T, T, (r.alt - r.ust) * T);
    }
    g.restore();
    // Kutular
    for (const b of dur.kutu) kutuCiz(b);
  }

  const durumRef = { dur: null };

  function ciz(durum) {
    const { dur, ben, partner, benAd, partnerAd, an, dt: dt0, yakinKol } = durum;
    durumRef.dur = dur;
    const dt = dt0 || 0.016;
    kamera(ben, dt0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Gökyüzü (seviyenin dışında kalan alan)
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, tema.gok[0]);
    gr.addColorStop(1, tema.gok[1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    g.translate(-kam.x, -kam.y);
    const x0 = Math.max(0, Math.floor(kam.x / T) - 1);
    const x1 = Math.min(d.gen - 1, Math.ceil((kam.x + W) / T) + 1);
    // Sabit katman (yalnızca görünen kısım)
    const olcek = sabit.width / (d.gen * T);
    const kx = Math.max(0, kam.x);
    const kw = Math.min(d.gen * T - kx, W + 2);
    if (kw > 0) g.drawImage(sabit, kx * olcek, 0, kw * olcek, sabit.height, kx, 0, kw, d.yuk * T);

    // Işık huzmeleri
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const bx = (Math.floor(kam.x / (T * 9)) + i) * T * 9 + T * 3 + Math.sin(an / 4000 + i) * T;
      const hg = g.createLinearGradient(bx, 0, bx + T * 3, d.yuk * T);
      hg.addColorStop(0, `${tema.isik}0.13)`);
      hg.addColorStop(1, `${tema.isik}0)`);
      g.fillStyle = hg;
      g.beginPath();
      g.moveTo(bx, T);
      g.lineTo(bx + T * 1.4, T);
      g.lineTo(bx + T * 5, d.yuk * T);
      g.lineTo(bx + T * 2.2, d.yuk * T);
      g.closePath();
      g.fill();
    }
    g.restore();

    // Hücreye bağlı hareketli öğeler
    for (let y = 0; y < d.yuk; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = hucre(d, x, y);
        const px = x * T;
        const py = y * T;
        if (c === '~' || c === '=' || c === 'x') {
          const S = SIVI[c];
          // Sığ, kenarları eğik oyuk: yüzey zeminle aynı hizada
          const sivi = (xx) => '~=x'.includes(hucre(d, xx, y)) && hucre(d, xx, y) !== '';
          const solUc = !sivi(x - 1);
          const sagUc = !sivi(x + 1);
          const yuzey = py + T * 0.03;
          const dip = py + HAVUZ_DIBI * T + T * 0.04;
          const x0 = px + (solUc ? T * 0.02 : 0);
          const x1 = px + T - (sagUc ? T * 0.02 : 0);
          const d0 = px + (solUc ? T * 0.32 : 0);
          const d1 = px + T - (sagUc ? T * 0.32 : 0);
          // Oyuk (koyu kenar)
          g.fillStyle = 'rgba(0,0,0,.55)';
          g.beginPath();
          g.moveTo(x0 - T * 0.03, py);
          g.lineTo(d0 - T * 0.02, dip + T * 0.06);
          g.lineTo(d1 + T * 0.02, dip + T * 0.06);
          g.lineTo(x1 + T * 0.03, py);
          g.closePath();
          g.fill();
          // Hafif parıltı
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = 0.3 + 0.1 * Math.sin(an / 500 + x);
          g.drawImage(isiklar[c], px - T * 0.5, yuzey - T * 0.8, T * 2, T * 1.1);
          g.restore();
          const dalga = (i) => yuzey + Math.sin(an / 220 + (x * 8 + i) * 0.55) * T * 0.025;
          const sg = g.createLinearGradient(0, yuzey, 0, dip);
          sg.addColorStop(0, S.ust);
          sg.addColorStop(1, S.alt);
          g.fillStyle = sg;
          g.beginPath();
          g.moveTo(d0, dip);
          for (let i = 0; i <= 8; i++) g.lineTo(x0 + ((x1 - x0) * i) / 8, dalga(i));
          g.lineTo(d1, dip);
          g.closePath();
          g.fill();
          g.strokeStyle = S.kenar;
          g.lineWidth = Math.max(1, T * 0.04);
          g.beginPath();
          g.moveTo(x0, dalga(0));
          g.lineTo(d0, dip);
          g.lineTo(d1, dip);
          g.lineTo(x1, dalga(8));
          g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.8)';
          g.lineWidth = Math.max(1.2, T * 0.035);
          g.beginPath();
          for (let i = 0; i <= 8; i++) {
            const xx = x0 + ((x1 - x0) * i) / 8;
            if (i === 0) g.moveTo(xx, dalga(i));
            else g.lineTo(xx, dalga(i));
          }
          g.stroke();
          // Kabarcıklar
          for (let k = 0; k < 2; k++) {
            const f = (an / 1400 + rnd(x, y, k) * 7) % 1;
            g.fillStyle = 'rgba(255,255,255,.6)';
            g.beginPath();
            g.arc(px + T * (0.3 + 0.4 * rnd(x, y, k + 5)), dip - f * (dip - yuzey) * 0.8, T * 0.03 * (1 - f * 0.5), 0, Math.PI * 2);
            g.fill();
          }
        } else if ('abcdgh'.includes(c) && c) {
          const bas = dur.basili[c];
          const renk = DUGME_RENK[c];
          // Altın taban
          g.fillStyle = '#c9962e';
          yuvarlak(g, px + T * 0.06, py + T * 0.82, T * 0.88, T * 0.18, T * 0.06);
          g.fill();
          g.fillStyle = '#f2c65a';
          g.fillRect(px + T * 0.08, py + T * 0.82, T * 0.84, T * 0.04);
          // Renkli taş
          g.fillStyle = renk;
          yuvarlak(g, px + T * 0.18, py + T * (bas ? 0.78 : 0.68), T * 0.64, T * (bas ? 0.08 : 0.16), T * 0.05);
          g.fill();
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = bas ? 0.9 : 0.35 + 0.15 * Math.sin(an / 400);
          g.drawImage(isiklar[c], px - T * 0.4, py + T * 0.2, T * 1.8, T * 1.2);
          g.restore();
          if (c === 'g' || c === 'h') {
            // Zamanlı düğme: üstünde kalan süreyi gösteren halka
            const kalan = Math.max(0, dur.acikKadar[c] - dur.zaman);
            const oran = bas ? 1 : Math.min(1, kalan / d.sure[c]);
            const mx = px + T / 2;
            const my = py + T * 0.1;
            g.strokeStyle = 'rgba(0,0,0,.35)';
            g.lineWidth = T * 0.09;
            g.beginPath();
            g.arc(mx, my, T * 0.26, 0, Math.PI * 2);
            g.stroke();
            g.strokeStyle = renk;
            g.beginPath();
            g.arc(mx, my, T * 0.26, -Math.PI / 2, -Math.PI / 2 + oran * Math.PI * 2);
            g.stroke();
            g.fillStyle = '#fff';
            g.fillRect(mx - T * 0.02, my - T * 0.17, T * 0.04, T * 0.17);
          }
        } else if ('ABCDEFGH'.includes(c) && c) {
          const anahtar = `${x},${y}`;
          const acik = kapiAcikMi(c, dur);
          const hedef = acik ? 1 : 0;
          const once = kapiAcik[anahtar] ?? hedef;
          kapiAcik[anahtar] = once + (hedef - once) * Math.min(1, dt * 7);
          const a = kapiAcik[anahtar];
          const renk = DUGME_RENK[c.toLowerCase()];
          const ustteKapi = 'ABCDEFGH'.includes(hucre(d, x, y - 1));
          const boy = T * (1 - a);
          // Kapı çerçevesi (taş oyuk)
          g.fillStyle = 'rgba(0,0,0,.25)';
          g.fillRect(px + T * 0.08, py, T * 0.84, T);
          // Metal parmaklıklar
          if (boy > 0.5) {
            for (let i = 0; i < 3; i++) {
              const bxx = px + T * (0.16 + i * 0.27);
              const gg = g.createLinearGradient(bxx, 0, bxx + T * 0.16, 0);
              gg.addColorStop(0, renk);
              gg.addColorStop(0.5, '#ffffff');
              gg.addColorStop(1, renk);
              g.fillStyle = gg;
              g.fillRect(bxx, py, T * 0.16, boy);
            }
            g.fillStyle = renk;
            if (!ustteKapi || a > 0.02) yuvarlak(g, px + T * 0.06, py + boy - T * 0.12, T * 0.88, T * 0.14, T * 0.05);
            g.fill();
            g.save();
            g.globalCompositeOperation = 'lighter';
            g.globalAlpha = 0.35;
            g.drawImage(isiklar[c.toLowerCase()], px - T * 0.3, py - T * 0.1, T * 1.6, T * 1.2);
            g.restore();
          }
        } else if (c === 'o') {
          cokenTas(x, y, px, py, an);
        } else if (c === 'w') {
          ruzgarTasi(x, y, px, py, an);
        } else if (c === 'e' || c === 'f') {
          const v = dur.kaldirac[c];
          const renk = DUGME_RENK[c];
          g.fillStyle = tema.tasGolge;
          yuvarlak(g, px + T * 0.12, py + T * 0.7, T * 0.76, T * 0.3, T * 0.1);
          g.fill();
          g.fillStyle = '#c9962e';
          g.fillRect(px + T * 0.18, py + T * 0.7, T * 0.64, T * 0.06);
          g.save();
          g.translate(px + T / 2, py + T * 0.78);
          g.rotate(v ? 0.65 : -0.65);
          g.fillStyle = '#f2c65a';
          g.fillRect(-T * 0.05, -T * 0.62, T * 0.1, T * 0.62);
          g.fillStyle = renk;
          g.beginPath();
          g.arc(0, -T * 0.66, T * 0.15, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,.6)';
          g.beginPath();
          g.arc(-T * 0.05, -T * 0.71, T * 0.05, 0, Math.PI * 2);
          g.fill();
          g.restore();
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = 0.4;
          g.drawImage(isiklar[c], px - T * 0.4, py - T * 0.3, T * 1.8, T * 1.6);
          g.restore();
          if (yakinKol === c) {
            g.font = `${T * 0.55}px system-ui`;
            g.textAlign = 'center';
            g.fillText('👆', px + T / 2, py - T * 0.25 + Math.sin(an / 200) * 3);
          }
        } else if (c === 'p' || c === 'm') {
          const kimin = c === 'p' ? 'pembe' : 'mavi';
          const P = OYUNCU[kimin];
          const icinde = [ben, partner].some((o) => o && o.renk === kimin && o.kapida);
          const ikisi = [ben, partner].every((o) => o && o.kapida);
          const cx = px + T / 2;
          const alt = py + T;
          const kw = T * 1.25;
          const kh = T * 1.9;
          // Taş kemer
          g.fillStyle = tema.tas[0];
          yuvarlak(g, cx - kw / 2 - T * 0.15, alt - kh - T * 0.15, kw + T * 0.3, kh + T * 0.15, kw * 0.55);
          g.fill();
          g.fillStyle = tema.tasIsik;
          g.fillRect(cx - kw / 2 - T * 0.15, alt - kh * 0.35, kw + T * 0.3, T * 0.06);
          // İçi: karanlık ya da (içindeyse) parlayan
          const ig = g.createLinearGradient(0, alt - kh, 0, alt);
          ig.addColorStop(0, icinde ? P.acik : '#1a1424');
          ig.addColorStop(1, icinde ? P.govde : '#2d2340');
          g.fillStyle = ig;
          yuvarlak(g, cx - kw / 2, alt - kh, kw, kh, kw * 0.48);
          g.fill();
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = icinde ? (ikisi ? 1 : 0.8) : 0.35 + 0.15 * Math.sin(an / 500);
          g.drawImage(isiklar[kimin], cx - T * 1.5, alt - kh - T * 0.6, T * 3, T * 3);
          g.restore();
          g.fillStyle = icinde ? '#fff' : P.govde;
          g.font = `900 ${T * 0.6}px system-ui`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(c === 'p' ? '♥' : '★', cx, alt - kh * 0.6);
          g.textBaseline = 'alphabetic';
        }
      }
    }
    // Asansörler
    d.asansor.forEach((a, i) => {
      const y = dur.asansor[i] * T;
      const renk = DUGME_RENK[a.tetik];
      g.strokeStyle = '#b08a3e';
      g.lineWidth = Math.max(2, T * 0.06);
      g.setLineDash([T * 0.12, T * 0.08]);
      const zincirUst = Math.max(1, a.y2 - 5) * T;
      for (const k of [0.3, a.w - 0.3]) {
        g.beginPath();
        g.moveTo((a.x + k) * T, zincirUst);
        g.lineTo((a.x + k) * T, y);
        g.stroke();
      }
      g.setLineDash([]);
      g.fillStyle = tema.tas[2];
      yuvarlak(g, a.x * T, y, a.w * T, T * 0.4, T * 0.1);
      g.fill();
      g.fillStyle = '#f2c65a';
      g.fillRect(a.x * T, y, a.w * T, T * 0.07);
      g.fillStyle = renk;
      g.beginPath();
      g.arc((a.x + a.w / 2) * T, y + T * 0.22, T * 0.1, 0, Math.PI * 2);
      g.fill();
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = dur.basili[a.tetik] ? 0.8 : 0.3;
      g.drawImage(isiklar[a.tetik], (a.x + a.w / 2) * T - T * 0.8, y - T * 0.6, T * 1.6, T * 1.6);
      g.restore();
    });
    hareketlileriCiz(dur, an);
    // Elmaslar
    for (const e of d.elmas) {
      if (e.x < x0 - 1 || e.x > x1 + 1) continue;
      if (dur.alinan.has(e.i)) {
        if (!alinanAn.has(e.i)) {
          alinanAn.set(e.i, an);
          for (let k = 0; k < 14; k++) parcacik.push({ x: (e.x + 0.5) * T, y: (e.y + 0.5) * T, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 220, t: 0.8, renk: OYUNCU[e.renk].acik, r: T * 0.06, parla: true });
        }
        continue;
      }
      const P = OYUNCU[e.renk];
      const cx = (e.x + 0.5) * T;
      const cy = (e.y + 0.5) * T + Math.sin(an / 320 + e.i) * T * 0.1;
      const s = T * 0.32;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.8;
      g.drawImage(isiklar[e.renk], cx - T, cy - T, T * 2, T * 2);
      g.restore();
      const dg = g.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
      dg.addColorStop(0, '#ffffff');
      dg.addColorStop(0.4, P.acik);
      dg.addColorStop(1, P.koyu);
      g.fillStyle = dg;
      g.beginPath();
      g.moveTo(cx, cy - s);
      g.lineTo(cx + s * 0.8, cy - s * 0.25);
      g.lineTo(cx, cy + s);
      g.lineTo(cx - s * 0.8, cy - s * 0.25);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(cx - s * 0.8, cy - s * 0.25);
      g.lineTo(cx + s * 0.8, cy - s * 0.25);
      g.moveTo(cx, cy - s);
      g.lineTo(cx, cy + s);
      g.stroke();
      // Dönen parıltı
      const pa = (an / 900 + e.i) % 1;
      if (pa < 0.25) {
        g.fillStyle = `rgba(255,255,255,${1 - pa * 4})`;
        g.beginPath();
        g.arc(cx - s * 0.4 + pa * s * 3, cy - s * 0.5, T * 0.05, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Karakterler
    karakter(partner, partnerAd, false, an, dt);
    karakter(ben, benAd, true, an, dt);
    // Parçacıklar
    for (let i = parcacik.length - 1; i >= 0; i--) {
      const k = parcacik[i];
      k.t -= dt;
      k.vy += (k.parla ? 120 : 300) * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      if (k.t <= 0) {
        parcacik.splice(i, 1);
        continue;
      }
      g.globalAlpha = Math.min(1, k.t * 2);
      if (k.parla) g.globalCompositeOperation = 'lighter';
      g.fillStyle = k.renk;
      g.beginPath();
      g.arc(k.x, k.y, k.r, 0, Math.PI * 2);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
    // Havada süzülen tozlar
    g.globalCompositeOperation = 'lighter';
    for (const t of tozlar) {
      const tx = kam.x + ((t.x * W + an * 0.006 * t.h * T) % W);
      const ty = kam.y + ((t.y * H - an * 0.01 * t.h * T) % H + H) % H;
      g.globalAlpha = 0.25 + 0.25 * Math.sin(an / 800 + t.f);
      g.fillStyle = tema.toz;
      g.beginPath();
      g.arc(tx, ty, 1 + t.h * 1.8, 0, Math.PI * 2);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;

    // Ekran kenarı karartması ve partner oku
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = vg;
    g.fillRect(0, 0, W, H);
    if (partner) {
      const px = partner.x * T - kam.x;
      const py = (partner.y - 0.5) * T - kam.y;
      if (px < 0 || px > W || py < kam.ust || py > H - kam.alt) {
        const ox = Math.max(26, Math.min(W - 26, px));
        const oy = Math.max(kam.ust + 26, Math.min(H - kam.alt - 26, py));
        const a = Math.atan2(py - oy, px - ox);
        g.save();
        g.translate(ox, oy);
        g.globalCompositeOperation = 'lighter';
        g.drawImage(isiklar[partner.renk], -30, -30, 60, 60);
        g.globalCompositeOperation = 'source-over';
        g.rotate(a);
        g.fillStyle = OYUNCU[partner.renk].govde;
        g.beginPath();
        g.moveTo(16, 0);
        g.lineTo(-9, -11);
        g.lineTo(-9, 11);
        g.closePath();
        g.fill();
        g.restore();
      }
    }
  }

  function olumEfekti(o) {
    if (!o) return;
    for (let k = 0; k < 22; k++) {
      parcacik.push({ x: o.x * T, y: (o.y - 0.4) * T, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 260, t: 0.9, renk: OYUNCU[o.renk].acik, r: T * 0.07, parla: true });
    }
  }

  return {
    ciz,
    olumEfekti,
    yokEt() {
      gozcu.disconnect();
      tuval.remove();
    },
  };
}
