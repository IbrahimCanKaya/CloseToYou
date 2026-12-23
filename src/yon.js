import { t } from './dil.js';

// Telefon: dokunmatik ve kısa kenarı 600 pikselden küçük ekran (tabletler ve bilgisayar hariç)
export function telefonMu() {
  return window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
}

// Telefonda oyun hep dikey düzende kalır. Tarayıcıda dönmeyi engellemek mümkün değil,
// bu yüzden yan çevrilince "telefonunu dik tut" uyarısı gösterilir.
const uyari = document.createElement('div');
uyari.id = 'donUyari';
uyari.setAttribute('role', 'alert');
document.body.append(uyari);

function denetle() {
  const yatay = telefonMu() && window.innerWidth > window.innerHeight;
  if (yatay) {
    uyari.innerHTML = `<div class="don-ikon">📱</div><p></p>`;
    uyari.querySelector('p').textContent = t('dikTut');
    // Klavye açıksa kapansın (yatayda yazı yazılamaz)
    document.activeElement?.blur?.();
  }
  document.body.classList.toggle('telefon-yatay', yatay);
}

window.addEventListener('resize', denetle);
window.addEventListener('orientationchange', () => setTimeout(denetle, 150));
denetle();
