import Phaser from 'phaser';

// Her oyunun sahnesi sadece o oyun açıldığında yüklenir
const SAHNELER = {
  test: () => import('./oyunlar/test.js').then((m) => m.TestOda),
  puzzle: () => import('./oyunlar/puzzle.js').then((m) => m.Puzzle),
  cizim: () => import('./oyunlar/cizim.js').then((m) => m.CizTahmin),
};

// ayarlar: { kanal, benimId, partnerId, partnerAdi, tohum, bitti(sureMs) }
export async function odaBaslat(kapsayiciId, oyunId, ayarlar) {
  const Sahne = await SAHNELER[oyunId]();

  const oyun = new Phaser.Game({
    type: Phaser.AUTO,
    parent: kapsayiciId,
    width: 1920,
    height: 1080,
    transparent: true, // arkadaki gökyüzü görünsün
    scale: {
      mode: Phaser.Scale.FIT, // oyun alanının tamamı her ekranda görünür
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  });
  // Sahne, Phaser hazır olduktan sonra eklenir; yoksa ayarlar sahneye ulaşmıyor
  oyun.events.once('ready', () => oyun.scene.add('oyun', Sahne, true, ayarlar));

  return {
    kapat() {
      const sahne = oyun.scene.scenes[0];
      sahne?.dinlemeyiBirak?.();
      sahne?.temizle?.(); // oyunun eklediği HTML parçalarını kaldır
      oyun.destroy(true);
    },
  };
}
