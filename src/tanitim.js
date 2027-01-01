// İlk açılış rehberi: uygulamayı 3 adımda tanıtır (cihaz başına bir kez).
import { t } from './dil.js';
import { bitkiSvg } from './bitki.js';

const ANAHTAR = 'ctyTanitim1';

function goruldu() {
  try {
    return localStorage.getItem(ANAHTAR) === '1';
  } catch {
    return true; // depolama yoksa her açılışta göstermeyelim
  }
}

export function tanitimGoster(zorla = false) {
  if ((!zorla && goruldu()) || document.querySelector('.tanitim-ortu')) return;
  const adimlar = [
    { gorsel: '<div class="tanitim-gokyuzu"><i></i><i></i><i></i><i></i><i></i><b>💗</b></div>', baslik: t('tanitim1Baslik'), metin: t('tanitim1Metin') },
    { gorsel: `<div class="tanitim-bitki">${bitkiSvg(0, 4)}</div>`, baslik: t('tanitim2Baslik'), metin: t('tanitim2Metin') },
    { gorsel: '<div class="tanitim-emoji">🎮</div>', baslik: t('tanitim3Baslik'), metin: t('tanitim3Metin') },
  ];
  let i = 0;
  const ort = document.createElement('div');
  ort.className = 'tanitim-ortu';
  ort.innerHTML = `
    <div class="tanitim-kutu" role="dialog" aria-modal="true">
      <button class="tanitim-atla metin-btn">${t('tanitimAtla')}</button>
      <div class="tanitim-gorsel"></div>
      <h2 class="tanitim-baslik"></h2>
      <p class="tanitim-metin"></p>
      <div class="tanitim-noktalar">${adimlar.map(() => '<i></i>').join('')}</div>
      <button class="tanitim-ileri"></button>
    </div>`;
  document.body.append(ort);
  const bitir = () => {
    try {
      localStorage.setItem(ANAHTAR, '1');
    } catch {
      /* sorun değil */
    }
    ort.classList.add('kapaniyor');
    setTimeout(() => ort.remove(), 250);
  };
  const ciz = () => {
    const a = adimlar[i];
    const kutu = ort.querySelector('.tanitim-kutu');
    kutu.classList.remove('gecis');
    void kutu.offsetWidth; // animasyonu yeniden başlat
    kutu.classList.add('gecis');
    ort.querySelector('.tanitim-gorsel').innerHTML = a.gorsel;
    ort.querySelector('.tanitim-baslik').textContent = a.baslik;
    ort.querySelector('.tanitim-metin').textContent = a.metin;
    ort.querySelectorAll('.tanitim-noktalar i').forEach((n, k) => n.classList.toggle('aktif', k === i));
    ort.querySelector('.tanitim-ileri').textContent = i === adimlar.length - 1 ? t('tanitimBasla') : t('tanitimIleri');
  };
  ort.querySelector('.tanitim-ileri').onclick = () => (i < adimlar.length - 1 ? (i++, ciz()) : bitir());
  ort.querySelector('.tanitim-atla').onclick = bitir;
  // Parmakla kaydırarak da geçilebilir
  let x0 = null;
  ort.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  ort.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (dx < -50 && i < adimlar.length - 1) (i++, ciz());
    if (dx > 50 && i > 0) (i--, ciz());
  });
  ciz();
}
