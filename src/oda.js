import Phaser from 'phaser';
import { telefonMu } from './yon.js';

// Her oyunun sahnesi sadece o oyun açıldığında yüklenir
const SAHNELER = {
  test: () => import('./oyunlar/test.js').then((m) => m.TestOda),
  puzzle: () => import('./oyunlar/puzzle.js').then((m) => m.Puzzle),
  cizim: () => import('./oyunlar/cizim.js').then((m) => m.CizTahmin),
  tanima: () => import('./oyunlar/tanima.js').then((m) => m.Tanima),
  bumu: () => import('./oyunlar/bumu.js').then((m) => m.BuMu),
  labirent: () => import('./oyunlar/labirent.js').then((m) => m.Labirent),
  kayik: () => import('./oyunlar/kayik.js').then((m) => m.Kayik),
  bomba: () => import('./oyunlar/bomba.js').then((m) => m.Bomba),
  yolcu: () => import('./oyunlar/yolcu.js').then((m) => m.Yolcu),
};

// ayarlar: { kanal, benimId, partnerId, partnerAdi, tohum, bitti(sureMs, ozet) }
export async function odaBaslat(kapsayiciId, oyunId, ayarlar) {
  const Sahne = await SAHNELER[oyunId]();

  // Ekran dik tutuluyorsa oyun dikey düzende (1080x1920) kurulur
  // Telefonda hep dikey: yan çevrilirse düzen değişmez, üstte "dik tut" uyarısı çıkar
  const dikeyMi = () => telefonMu() || window.innerHeight > window.innerWidth;
  let dikey = dikeyMi();
  ayarlar = { ...ayarlar, dikey };

  const oyun = new Phaser.Game({
    type: Phaser.AUTO,
    parent: kapsayiciId,
    width: dikey ? 1080 : 1920,
    height: dikey ? 1920 : 1080,
    transparent: true, // arkadaki gökyüzü görünsün
    scale: {
      mode: Phaser.Scale.FIT, // oyun alanının tamamı her ekranda görünür
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  });
  // Sahne, Phaser hazır olduktan sonra eklenir; yoksa ayarlar sahneye ulaşmıyor
  oyun.events.once('ready', () => oyun.scene.add('oyun', Sahne, true, ayarlar));

  // Ekran döndürülünce (dik <-> yatay) oyun boyutu ve düzeni değişir, oyun kaldığı yerden sürer
  let zamanlayici;
  const boyutDegisti = () => {
    clearTimeout(zamanlayici);
    zamanlayici = setTimeout(() => {
      const yeniDikey = dikeyMi();
      if (yeniDikey === dikey) return;
      dikey = yeniDikey;
      oyun.scale.setGameSize(dikey ? 1080 : 1920, dikey ? 1920 : 1080);
      oyun.scene.scenes[0]?.duzenDegisti?.(dikey);
    }, 250);
  };
  window.addEventListener('resize', boyutDegisti);

  return {
    kapat() {
      window.removeEventListener('resize', boyutDegisti);
      clearTimeout(zamanlayici);
      const sahne = oyun.scene.scenes[0];
      sahne?.dinlemeyiBirak?.();
      sahne?.temizle?.(); // oyunun eklediği HTML parçalarını kaldır
      oyun.destroy(true);
    },
  };
}
