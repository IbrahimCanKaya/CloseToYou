// Bomba İmha: kılavuzu okuyan oyuncunun "imha kitapçığı".
// Sadece bu bombada bulunan modüllerin sayfaları gösterilir. Kurallar bombaUret.js'deki kodla birebir aynıdır.
import {
  KABLO_HEX, SALTER_TABLO, SALTER_HEX, KADRAN_TABLO, SEMBOL_SUTUN, SIFRE_KELIME, ISIK_TABLO, ISIK_HEX, MORS,
  MORS_KELIME, LAB_HARITA, LAB_N, SERIT_HEX, DUGME_HEX,
} from './bombaUret.js';

export const IKON = {
  baslangic: '📖', kablolar: '✂️', dugme: '🔴', salter: '🎚️', kadran: '🎛️', sembol: '🔣', sifre: '🔤', labirent: '🧭', isik: '💡', mors: '📡',
};

const Y = {
  tr: {
    ad: { baslangic: 'Başlarken', kablolar: 'Kablolar', dugme: 'Büyük Düğme', salter: 'Şalterler', kadran: 'Kadran', sembol: 'Semboller', sifre: 'Şifre Çarkı', labirent: 'Mini Labirent', isik: 'Işık Dizisi', mors: 'Mors Lambası' },
    renk: { kirmizi: 'kırmızı', mavi: 'mavi', sari: 'sarı', beyaz: 'beyaz', siyah: 'siyah', yesil: 'yeşil', mor: 'mor', pembe: 'pembe' },
    baslangic: (b, n, kapak) => `
      <p class="kk-giris">Bombayı sen göremezsin, partnerin göremediğin her şeyi anlatacak. Sen de bu kitapçıktaki kurallara bakıp ne yapması gerektiğini söyleyeceksin.</p>
      <div class="kk-kutu"><b>Önce sor:</b><ul><li>Bombanın üstündeki <b>seri numarası</b> ne?</li><li>Yanlarda <b>kaç pil</b> var?</li></ul></div>
      <div class="kk-kutu"><b>Bu bombada ${n} modül var.</b> Hepsi çözülünce bomba imha olur. Modül çözülünce köşesindeki ışık yeşil yanar.</div>
      <div class="kk-kutu uyari"><b>2 hata hakkınız var.</b> Üçüncü hatada bomba patlar. Süre biterse de patlar.</div>
      ${kapak ? '<div class="kk-kutu"><b>Gizli kapaklar:</b> Bombanın arkasında vidalı kapaklar var. Dört vida sökülünce altındaki modül çıkar.</div>' : ''}
      <p class="kk-ipucu">Sayfaları üstteki sekmelerden ya da sağa sola kaydırarak çevirebilirsin.</p>`,
    kablolar: `
      <p>Kabloları <b>yukarıdan aşağıya</b> say. Sadece <b>bir</b> kablo kesilir. Kurallara sırayla bak, <b>ilk uyan</b> kuralı uygula.</p>
      <h4>3 kablo</h4><ol><li>Hiç kırmızı yoksa: <b>2. kabloyu</b> kes.</li><li>İlk kablo beyazsa: <b>ilk kabloyu</b> kes.</li><li>Yoksa: <b>son kırmızıyı</b> kes.</li></ol>
      <h4>4 kablo</h4><ol><li>2 veya daha fazla pil varsa ve sarı kablo varsa: <b>ilk sarıyı</b> kes.</li><li>Tam iki mavi varsa: <b>son maviyi</b> kes.</li><li>Yoksa: <b>3. kabloyu</b> kes.</li></ol>
      <h4>5 kablo</h4><ol><li>Seri numarasının son rakamı çiftse ve siyah kablo yoksa: <b>4. kabloyu</b> kes.</li><li>2 veya daha fazla beyaz varsa: <b>son beyazı</b> kes.</li><li>Yoksa: <b>ilk kabloyu</b> kes.</li></ol>
      <h4>6 kablo</h4><ol><li>Hiç kırmızı yoksa: <b>5. kabloyu</b> kes.</li><li>Tam bir sarı varsa: <b>sarıyı</b> kes.</li><li>Seri numarasında sesli harf (A, E, I, O, U) varsa: <b>son kabloyu</b> kes.</li><li>Yoksa: <b>2. kabloyu</b> kes.</li></ol>`,
    dugme: `
      <p>Düğmenin <b>rengine</b> ve üstündeki <b>yazıya</b> bak. Kurallara sırayla bak, ilk uyanı uygula.</p>
      <ol><li>Yazı <b>STOP</b> ve 2 veya daha fazla pil varsa: <b>bas ve hemen bırak</b>.</li><li>Düğme <b>sarıysa</b>: <b>basılı tut</b>.</li><li>Yazı <b>START</b> ve 3 veya daha fazla pil varsa: <b>bas ve hemen bırak</b>.</li><li>Düğme <b>beyazsa</b>: <b>basılı tut</b>.</li><li>Yazı <b>HOLD</b> ise: <b>basılı tut</b>.</li><li>Yoksa: <b>bas ve hemen bırak</b>.</li></ol>
      <h4>Basılı tutarken</h4><p>Düğmenin yanındaki şerit yanar. Sayacın herhangi bir yerinde şu rakam görününce bırak:</p>`,
    seritSatir: (r, n) => `Şerit ${r}: <b>${n}</b>`,
    salter: `<p>Modülün sol üstündeki <b>ışığın rengine</b> bak. Şalterleri tablodaki gibi ayarla (soldan sağa), sonra <b>✓</b> tuşuna bas.</p>`,
    yukari: 'yukarı', asagi: 'aşağı',
    kadran: `<p>Kadranın yanındaki küçük ekranda bir <b>sembol</b> var. Tablodan sayısını bul.</p>
      <div class="kk-kutu">Bombada <b>3 veya daha fazla pil</b> varsa sayıya <b>2 ekle</b>. 8'i geçerse baştan say (9 → 1, 10 → 2).</div>
      <p>Kadranı o sayıya çevir: kadrana her dokunuş bir ileri, ◀ bir geri. Sonra <b>✓</b> tuşuna bas.</p>`,
    sembol: `<p>Dört tuşun <b>hepsinin bulunduğu</b> sütunu bul. Tuşlara o sütunda <b>yukarıdan aşağıya</b> sırayla bas. Yanlış tuş hata sayılır.</p>`,
    sifre: `<p>Beş harf çarkını ▲ ▼ ile çevirerek aşağıdaki kelimelerden birini yaz, sonra <b>OK</b>'ye bas. Çarklarla bu listeden <b>sadece bir</b> kelime yazılabilir.</p>`,
    labirent: `<p>Ekranda iki <b>yeşil halka</b> var. Halkaları aynı yerde olan haritayı bul. Beyaz noktayı ok tuşlarıyla <b>kırmızı üçgene</b> götür. Duvarları sadece sen görüyorsun; duvara çarpmak hata sayılır.</p>`,
    isik: `<p>Işıklar bir dizi yakar. Dizideki her renk için tabloda karşılık gelen renge <b>sırayla</b> bas. Her doğru dizide bir ışık daha eklenir. Pil sayısını sor!</p>`,
    pilCift: 'Pil sayısı çift', pilTek: 'Pil sayısı tek', yanan: 'Yanan', basilacak: 'Bas',
    mors: `<p>Lamba bir kelimeyi <b>mors koduyla</b> yakıp söndürür: kısa yanma <b>nokta (·)</b>, uzun yanma <b>çizgi (−)</b>. Harfler arasında kısa, kelime bitince uzun bir ara olur. Kelimeyi çöz, tablodaki frekansı ◀ ▶ ile ayarla ve <b>TX</b>'e bas.</p>`,
    kelime: 'Kelime', frekans: 'Frekans',
    durumModul: (c, n) => `${c}/${n} modül`,
  },
  en: {
    ad: { baslangic: 'Getting started', kablolar: 'Wires', dugme: 'Big Button', salter: 'Switches', kadran: 'Dial', sembol: 'Symbols', sifre: 'Letter Wheels', labirent: 'Mini Maze', isik: 'Light Sequence', mors: 'Morse Lamp' },
    renk: { kirmizi: 'red', mavi: 'blue', sari: 'yellow', beyaz: 'white', siyah: 'black', yesil: 'green', mor: 'purple', pembe: 'pink' },
    baslangic: (b, n, kapak) => `
      <p class="kk-giris">You can't see the bomb. Your partner will describe it, and you'll tell them what to do using this booklet.</p>
      <div class="kk-kutu"><b>Ask first:</b><ul><li>What is the <b>serial number</b> on top of the bomb?</li><li>How many <b>batteries</b> are on the sides?</li></ul></div>
      <div class="kk-kutu"><b>This bomb has ${n} modules.</b> Solve them all to defuse it. A solved module's corner light turns green.</div>
      <div class="kk-kutu uyari"><b>You have 2 mistakes.</b> The third one sets it off. So does running out of time.</div>
      ${kapak ? '<div class="kk-kutu"><b>Hidden covers:</b> the back has screwed-on covers. Remove all four screws to reveal the module underneath.</div>' : ''}
      <p class="kk-ipucu">Turn pages with the tabs above or by swiping left and right.</p>`,
    kablolar: `
      <p>Count the wires <b>from top to bottom</b>. Cut only <b>one</b>. Check the rules in order and follow the <b>first one that applies</b>.</p>
      <h4>3 wires</h4><ol><li>If there is no red wire: cut the <b>2nd wire</b>.</li><li>If the first wire is white: cut the <b>first wire</b>.</li><li>Otherwise: cut the <b>last red</b> wire.</li></ol>
      <h4>4 wires</h4><ol><li>If there are 2 or more batteries and any yellow wire: cut the <b>first yellow</b>.</li><li>If there are exactly two blue wires: cut the <b>last blue</b>.</li><li>Otherwise: cut the <b>3rd wire</b>.</li></ol>
      <h4>5 wires</h4><ol><li>If the serial number's last digit is even and there is no black wire: cut the <b>4th wire</b>.</li><li>If there are 2 or more white wires: cut the <b>last white</b>.</li><li>Otherwise: cut the <b>first wire</b>.</li></ol>
      <h4>6 wires</h4><ol><li>If there is no red wire: cut the <b>5th wire</b>.</li><li>If there is exactly one yellow wire: cut the <b>yellow</b> one.</li><li>If the serial number has a vowel (A, E, I, O, U): cut the <b>last wire</b>.</li><li>Otherwise: cut the <b>2nd wire</b>.</li></ol>`,
    dugme: `
      <p>Look at the button's <b>color</b> and <b>label</b>. Check the rules in order and follow the first one that applies.</p>
      <ol><li>Label <b>STOP</b> and 2 or more batteries: <b>press and release</b>.</li><li>Button is <b>yellow</b>: <b>hold it</b>.</li><li>Label <b>START</b> and 3 or more batteries: <b>press and release</b>.</li><li>Button is <b>white</b>: <b>hold it</b>.</li><li>Label <b>HOLD</b>: <b>hold it</b>.</li><li>Otherwise: <b>press and release</b>.</li></ol>
      <h4>While holding</h4><p>The strip next to the button lights up. Release when this digit appears anywhere on the timer:</p>`,
    seritSatir: (r, n) => `${r} strip: <b>${n}</b>`,
    salter: `<p>Check the <b>color of the light</b> in the top left of the module. Set the switches as in the table (left to right), then press <b>✓</b>.</p>`,
    yukari: 'up', asagi: 'down',
    kadran: `<p>The small screen next to the dial shows a <b>symbol</b>. Find its number in the table.</p>
      <div class="kk-kutu">If the bomb has <b>3 or more batteries</b>, <b>add 2</b>. Past 8, start over (9 → 1, 10 → 2).</div>
      <p>Turn the dial to that number: each tap on the dial moves one forward, ◀ moves one back. Then press <b>✓</b>.</p>`,
    sembol: `<p>Find the column that contains <b>all four</b> keys. Press them in that column's order, <b>top to bottom</b>. A wrong key is a mistake.</p>`,
    sifre: `<p>Turn the five letter wheels with ▲ ▼ to spell one of these words, then press <b>OK</b>. Only <b>one</b> word from this list can be spelled.</p>`,
    labirent: `<p>The screen shows two <b>green rings</b>. Find the map with rings in the same places. Guide the white dot to the <b>red triangle</b> with the arrows. Only you can see the walls; hitting one is a mistake.</p>`,
    isik: `<p>The lights flash a sequence. For each color, press the matching color from the table <b>in order</b>. Each correct round adds one more light. Ask how many batteries there are!</p>`,
    pilCift: 'Even batteries', pilTek: 'Odd batteries', yanan: 'Flashes', basilacak: 'Press',
    mors: `<p>The lamp blinks a word in <b>Morse code</b>: a short blink is a <b>dot (·)</b>, a long one a <b>dash (−)</b>. Short pause between letters, long pause after the word. Decode it, set the frequency from the table with ◀ ▶ and press <b>TX</b>.</p>`,
    kelime: 'Word', frekans: 'Frequency',
    durumModul: (c, n) => `${c}/${n} modules`,
  },
};

const ok = (y) => `<span class="kk-salter ${y ? 'y' : 'a'}">${y ? '▲' : '▼'}</span>`;
const nokta = (hex) => `<i class="kk-renk" style="background:${hex}"></i>`;

function sayfaIcerik(tip, b, L) {
  if (tip === 'kablolar') return L.kablolar + `<p class="kk-renkler">${Object.entries(KABLO_HEX).map(([k, h]) => `${nokta(h)}${L.renk[k]}`).join(' ')}</p>`;
  if (tip === 'dugme')
    return L.dugme + `<ul class="kk-serit">${[['mavi', 4], ['sari', 5], ['beyaz', 1], ['pembe', 1]].map(([r, n]) => `<li>${nokta(SERIT_HEX[r])}${L.seritSatir(L.renk[r], n)}</li>`).join('')}</ul>
      <p class="kk-renkler">${Object.entries(DUGME_HEX).map(([k, h]) => `${nokta(h)}${L.renk[k]}`).join(' ')}</p>`;
  if (tip === 'salter')
    return L.salter + `<table class="kk-tablo"><tbody>${Object.entries(SALTER_TABLO).map(([r, d]) => `<tr><th>${nokta(SALTER_HEX[r])}${L.renk[r]}</th><td>${d.map(ok).join('')}</td></tr>`).join('')}</tbody></table>`;
  if (tip === 'kadran')
    return L.kadran + `<div class="kk-kadran">${Object.entries(KADRAN_TABLO).map(([s, n]) => `<div><span>${s}</span><b>${n}</b></div>`).join('')}</div>`;
  if (tip === 'sembol')
    return L.sembol + `<div class="kk-sutunlar">${SEMBOL_SUTUN.map((c, i) => `<div><em>${i + 1}</em>${c.map((s) => `<span>${s}</span>`).join('')}</div>`).join('')}</div>`;
  if (tip === 'sifre') return L.sifre + `<div class="kk-kelimeler">${SIFRE_KELIME.map((k) => `<span>${k}</span>`).join('')}</div>`;
  if (tip === 'labirent') return L.labirent + `<div class="kk-haritalar">${LAB_HARITA.map((_, i) => `<canvas class="kk-harita" data-h="${i}" width="220" height="220"></canvas>`).join('')}</div>`;
  if (tip === 'isik')
    return L.isik + ['cift', 'tek'].map((k) => `<table class="kk-tablo kk-isik"><caption>${k === 'cift' ? L.pilCift : L.pilTek}</caption><thead><tr><th>${L.yanan}</th><th>${L.basilacak}</th></tr></thead><tbody>${Object.entries(ISIK_TABLO[k]).map(([a, c]) => `<tr><td>${nokta(ISIK_HEX[a])}${L.renk[a]}</td><td>${nokta(ISIK_HEX[c])}${L.renk[c]}</td></tr>`).join('')}</tbody></table>`).join('');
  if (tip === 'mors')
    return L.mors + `<div class="kk-mors">${Object.entries(MORS).map(([h, k]) => `<div><b>${h}</b><span>${k.replace(/\./g, '·').replace(/-/g, '−')}</span></div>`).join('')}</div>
      <table class="kk-tablo"><thead><tr><th>${L.kelime}</th><th>${L.frekans}</th></tr></thead><tbody>${MORS_KELIME.map((m) => `<tr><td>${m.k}</td><td>${m.f} MHz</td></tr>`).join('')}</tbody></table>`;
  return '';
}

// Kitapçık: sekmeler ve sayfalar. tipler: bu bombadaki modüllerin listesi (tekrarsız, sırayla)
export function kilavuzHtml(b, dil = 'tr') {
  const L = Y[dil] || Y.tr;
  const tipler = ['baslangic', ...new Set(b.moduller.map((m) => m.tip))];
  const kapak = b.moduller.some((m) => m.kapak);
  const sekmeler = tipler.map((tp, i) => `<button class="kk-sekme${i === 0 ? ' aktif' : ''}" data-s="${i}" data-tip="${tp}"><span>${IKON[tp]}</span>${L.ad[tp]}<i class="kk-tik">✓</i></button>`).join('');
  const sayfalar = tipler
    .map((tp, i) => `<section class="kk-sayfa${i === 0 ? ' aktif' : ''}" data-s="${i}"><h3>${IKON[tp]} ${L.ad[tp]}</h3>${tp === 'baslangic' ? L.baslangic(b, b.moduller.length, kapak) : sayfaIcerik(tp, b, L)}</section>`)
    .join('');
  return { html: `<nav class="kk-sekmeler">${sekmeler}</nav><div class="kk-kitap">${sayfalar}</div>`, tipler, L };
}

// Labirent haritalarını çiz (kılavuzda duvarlar görünür)
export function haritalariCiz(kok) {
  kok.querySelectorAll('.kk-harita').forEach((c) => {
    const h = LAB_HARITA[+c.dataset.h];
    const g = c.getContext('2d');
    const w = c.width;
    const p = 14;
    const hc = (w - p * 2) / LAB_N;
    g.fillStyle = '#fffaf2';
    g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(59,47,63,0.18)';
    for (let y = 0; y < LAB_N; y++) for (let x = 0; x < LAB_N; x++) g.fillRect(p + x * hc + hc / 2 - 2, p + y * hc + hc / 2 - 2, 4, 4);
    g.strokeStyle = '#3b2f3f';
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.strokeRect(p, p, hc * LAB_N, hc * LAB_N);
    g.beginPath();
    for (let y = 0; y < LAB_N; y++)
      for (let x = 0; x < LAB_N; x++) {
        if (x < LAB_N - 1 && h.sag[y][x]) {
          g.moveTo(p + (x + 1) * hc, p + y * hc);
          g.lineTo(p + (x + 1) * hc, p + (y + 1) * hc);
        }
        if (y < LAB_N - 1 && h.alt[y][x]) {
          g.moveTo(p + x * hc, p + (y + 1) * hc);
          g.lineTo(p + (x + 1) * hc, p + (y + 1) * hc);
        }
      }
    g.stroke();
    g.strokeStyle = '#3fae63';
    g.lineWidth = 3.5;
    for (const m of h.isaret) {
      g.beginPath();
      g.arc(p + m.x * hc + hc / 2, p + m.y * hc + hc / 2, hc * 0.3, 0, Math.PI * 2);
      g.stroke();
    }
  });
}
