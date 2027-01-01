// Ortak bahçe: bitkileri SVG olarak çizer. 6 tür, 6 aşama (tohum → çiçek), solgun hâli de var.
export const BITKI_ADLARI = {
  tr: ['Lale', 'Ayçiçeği', 'Gül', 'Lavanta', 'Papatya', 'Kiraz ağacı', 'Kalp çiçeği', 'Yıldız çiçeği'],
  en: ['Tulip', 'Sunflower', 'Rose', 'Lavender', 'Daisy', 'Cherry tree', 'Heart flower', 'Star flower'],
};

const RENK = ['#f48fb5', '#ffd166', '#f47c8f', '#b49be8', '#ffffff', '#f9b8cf', '#ff7a9c', '#ffe27a'];

// Mağazadan alınan saksılar
export const SAKSILAR = {
  saksi_terakota: { renk: '#e7a08a' },
  saksi_pembe: { renk: '#f4a9c4' },
  saksi_lavanta: { renk: '#c3aee8' },
  saksi_mavi: { renk: '#a9d3f3' },
  saksi_nane: { renk: '#9fdcc0' },
  saksi_kalpli: { renk: '#f7b9cf', desen: 'kalp' },
  saksi_yildizli: { renk: '#5a5f95', desen: 'yildiz' },
  saksi_altin: { renk: '#f2c66d', parlak: true },
};

// Büyüme gününden aşama: 0 tohum, 1 filiz, 2 fide, 3 genç, 4 tomurcuk, 5 çiçek
export function asamaBul(buyume, hedef) {
  if (buyume >= hedef) return 5;
  if (buyume <= 0) return 0;
  const o = buyume / hedef;
  if (o <= 0.15) return 1;
  if (o <= 0.4) return 2;
  if (o <= 0.7) return 3;
  return 4;
}

function yaprak(x, y, aci, boy, renk) {
  return `<ellipse cx="${x}" cy="${y}" rx="${boy}" ry="${boy * 0.42}" fill="${renk}" transform="rotate(${aci} ${x} ${y})"/>`;
}

function saksi(id) {
  const sk = SAKSILAR[id] || SAKSILAR.saksi_terakota;
  const renk = sk.renk;
  let ek = '';
  if (sk.desen === 'kalp') {
    ek = [[74, 204], [100, 214], [126, 204], [88, 224], [114, 224]]
      .map(([x, y]) => `<path d="M${x} ${y + 4} l-5 -5 a3 3 0 0 1 5 -4 a3 3 0 0 1 5 4 z" fill="#fff" opacity=".85"/>`).join('');
  } else if (sk.desen === 'yildiz') {
    ek = [[72, 202], [98, 214], [124, 201], [86, 226], [114, 226], [136, 218]]
      .map(([x, y], i) => `<path d="M${x} ${y - 5} L${x + 1.6} ${y - 1.6} L${x + 5} ${y} L${x + 1.6} ${y + 1.6} L${x} ${y + 5} L${x - 1.6} ${y + 1.6} L${x - 5} ${y} L${x - 1.6} ${y - 1.6} Z" fill="${i % 2 ? '#ffe27a' : '#fff4e6'}"/>`).join('');
  } else if (sk.parlak) {
    ek = '<path d="M70 190 L80 190 L74 230 L66 230 Z" fill="rgba(255,255,255,.45)"/><path d="M86 190 L90 190 L86 230 L82 230 Z" fill="rgba(255,255,255,.3)"/>';
  }
  return `
    <ellipse cx="100" cy="236" rx="58" ry="6" fill="rgba(0,0,0,.18)"/>
    <path d="M52 176 L148 176 L138 232 Q137 236 132 236 L68 236 Q63 236 62 232 Z" fill="${renk}"/>
    <path d="M52 176 L148 176 L146 188 L54 188 Z" fill="rgba(255,255,255,.18)"/>
    <rect x="46" y="166" width="108" height="16" rx="8" fill="${renk}"/>
    <rect x="46" y="166" width="108" height="6" rx="3" fill="rgba(255,255,255,.22)"/>
    ${ek}
    <ellipse cx="100" cy="170" rx="50" ry="6" fill="#6b4a3a"/>`;
}

function kafa(tur, x, y, acik, solgun) {
  const r = RENK[tur];
  if (!acik) {
    // Tomurcuk
    if (tur === 3) return [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${x}" cy="${y + i * 7}" rx="3.5" ry="5" fill="${i < 2 ? '#c9b6ef' : '#9ccf8f'}"/>`).join('');
    if (tur === 5) return '';
    return `<path d="M${x} ${y - 16} Q${x + 11} ${y - 4} ${x} ${y + 6} Q${x - 11} ${y - 4} ${x} ${y - 16} Z" fill="${r}" stroke="#7fbf7a" stroke-width="2"/>
      <path d="M${x - 7} ${y + 2} Q${x} ${y + 10} ${x + 7} ${y + 2}" fill="#7fbf7a"/>`;
  }
  const d = solgun ? 0.75 : 1;
  switch (tur) {
    case 0: // lale
      return `<g transform="translate(${x} ${y}) scale(${d * 1.2})">
        <path d="M-15 -4 Q-17 -26 -8 -30 Q-4 -18 0 -30 Q4 -18 8 -30 Q17 -26 15 -4 Q12 10 0 10 Q-12 10 -15 -4 Z" fill="${r}"/>
        <path d="M-6 -20 Q0 -8 6 -20 Q4 4 0 6 Q-4 4 -6 -20 Z" fill="rgba(255,255,255,.25)"/></g>`;
    case 1: // ayçiçeği
      return `<g transform="translate(${x} ${y}) scale(${d * 1.2})">${Array.from({ length: 14 }, (_, i) => `<ellipse cx="0" cy="-19" rx="5.5" ry="11" fill="${r}" transform="rotate(${i * (360 / 14)})"/>`).join('')}
        <circle r="12" fill="#8a5a3c"/><circle r="12" fill="url(#noktali)"/></g>`;
    case 2: // gül
      return `<g transform="translate(${x} ${y}) scale(${d * 1.2})"><circle r="16" fill="${r}"/>
        <path d="M-10 -2 Q-8 -13 2 -12 Q11 -9 9 1 Q6 9 -2 8 Q-9 6 -8 -1 Q-6 -7 1 -6 Q6 -4 4 1 Q2 4 -2 2" fill="none" stroke="#d9506a" stroke-width="2.4" stroke-linecap="round"/></g>`;
    case 3: // lavanta
      return Array.from({ length: 7 }, (_, i) => `<ellipse cx="${x + (i % 2 ? 3 : -3)}" cy="${y - 6 + i * 6}" rx="${4.5 - i * 0.2}" ry="5.5" fill="${i % 3 ? r : '#9f84dc'}"/>`).join('');
    case 6: // kalp çiçeği
      return `<g transform="translate(${x} ${y}) scale(${d * 1.2})">
        <path d="M0 14 C-22 0 -20 -20 -8 -20 C-3 -20 0 -15 0 -12 C0 -15 3 -20 8 -20 C20 -20 22 0 0 14 Z" fill="${r}"/>
        <path d="M-9 -14 C-13 -13 -14 -8 -12 -5" stroke="rgba(255,255,255,.6)" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
    case 7: // yıldız çiçeği (hafif parlar)
      return `<g transform="translate(${x} ${y}) scale(${d * 1.2})">
        <circle r="22" fill="${r}" opacity=".25"/>
        <path d="M0 -19 L5.5 -6 L19 -6 L8 3 L12 17 L0 9 L-12 17 L-8 3 L-19 -6 L-5.5 -6 Z" fill="${r}" stroke="#f5c542" stroke-width="1.5" stroke-linejoin="round"/>
        <circle r="4" fill="#fff8d6"/></g>`;
    case 4: // papatya
      return `<g transform="translate(${x} ${y}) scale(${d * 1.2})">${Array.from({ length: 12 }, (_, i) => `<ellipse cx="0" cy="-15" rx="4.5" ry="10" fill="#fff" stroke="#efe6f5" transform="rotate(${i * 30})"/>`).join('')}
        <circle r="8" fill="#ffc93c"/></g>`;
    default:
      return '';
  }
}

// tur: 0-5, asama: 0-5, solgun: susuz kaldıysa
export function bitkiSvg(tur, asama, { solgun = false, saksi: saksiId } = {}) {
  const yesil = solgun ? '#b5b87a' : '#7fbf7a';
  const koyu = solgun ? '#9a9a63' : '#5fa35c';
  let govde = '';
  if (asama === 0) {
    govde = `<ellipse cx="100" cy="167" rx="9" ry="5" fill="#8a5a3c"/><ellipse cx="97" cy="165" rx="3" ry="1.6" fill="rgba(255,255,255,.35)"/>`;
  } else if (tur === 5) {
    // Kiraz ağacı: gövde ve yuvarlak taç
    const h = [0, 26, 44, 62, 74, 80][asama];
    const ty = 170 - h;
    const egim = solgun ? 10 : 0;
    govde = `<path d="M96 170 Q98 ${170 - h / 2} ${100 + egim} ${ty} L${104 + egim} ${ty} Q104 ${170 - h / 2} 106 170 Z" fill="#9b6b4f"/>`;
    if (asama === 1) govde += yaprak(94, ty, -30, 9, yesil) + yaprak(108, ty, 30, 9, yesil);
    else {
      const tr = [0, 0, 22, 32, 40, 44][asama];
      const cx = 102 + egim;
      govde += `<circle cx="${cx}" cy="${ty - tr * 0.4}" r="${tr}" fill="${yesil}"/>
        <circle cx="${cx - tr * 0.55}" cy="${ty - tr * 0.1}" r="${tr * 0.65}" fill="${koyu}"/>
        <circle cx="${cx + tr * 0.6}" cy="${ty - tr * 0.2}" r="${tr * 0.6}" fill="${yesil}"/>`;
      const n = asama === 5 ? 22 : asama === 4 ? 7 : 0;
      let r = 11;
      for (let i = 0; i < n; i++) {
        r = (r * 16807) % 2147483647;
        const a = (r % 360) * (Math.PI / 180);
        const u = ((r >> 8) % 100) / 100;
        const px = cx + Math.cos(a) * tr * 0.95 * Math.sqrt(u);
        const py = ty - tr * 0.3 + Math.sin(a) * tr * 0.8 * Math.sqrt(u);
        govde += asama === 5
          ? `<g transform="translate(${px} ${py})">${[0, 72, 144, 216, 288].map((k) => `<circle cx="0" cy="-3" r="2.6" fill="${RENK[5]}" transform="rotate(${k})"/>`).join('')}<circle r="1.4" fill="#fff3a6"/></g>`
          : `<circle cx="${px}" cy="${py}" r="2.6" fill="${RENK[5]}"/>`;
      }
    }
  } else {
    const h = [0, 26, 52, 82, 104, 112][asama];
    const ust = 170 - h;
    const egim = solgun ? Math.min(34, h * 0.35) : 0;
    const tx = 100 + egim;
    const ty = ust + egim * 0.5;
    govde = `<path d="M100 170 Q${100 + egim * 0.1} ${170 - h * 0.55} ${tx} ${ty}" stroke="${koyu}" stroke-width="${tur === 1 ? 5 : 3.5}" fill="none" stroke-linecap="round"/>`;
    const yap = asama === 1 ? [[0.95, 1]] : asama === 2 ? [[0.55, 1], [0.8, -1]] : [[0.3, 1], [0.5, -1], [0.7, 1]];
    for (const [k, yon] of yap) {
      const px = 100 + egim * k * k;
      const py = 170 - h * k + egim * 0.5 * k;
      const boy = tur === 3 ? 10 : tur === 1 ? 15 : 12;
      govde += yaprak(px + yon * boy * 0.8, py, yon * (solgun ? 55 : 30), boy, yesil);
      if (asama === 1) govde += yaprak(px - boy * 0.8, py, -(solgun ? 55 : 30), boy, yesil);
    }
    if (asama >= 4) govde += kafa(tur, tx, ty - (tur === 3 ? 20 : 4), asama === 5, solgun);
  }
  return `<svg class="bitki-svg${solgun ? ' solgun' : ''}" viewBox="0 0 200 244" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><pattern id="noktali" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="0.9" fill="rgba(0,0,0,.25)"/></pattern></defs>
    ${govde}${saksi(saksiId)}</svg>`;
}
