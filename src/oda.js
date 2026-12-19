import Phaser from 'phaser';
import { RENK } from './gokyuzu.js';

// Bağlantı testi odası: iki taraf aynı yıldızı sürükler ve birbirinin imlecini görür.
// Ortak Puzzle da aynı yapıyla çalışacak.
class TestOda extends Phaser.Scene {
  constructor() {
    super('TestOda');
  }

  init(veri) {
    this.kanal = veri.kanal;
    this.baslik = veri.baslik;
  }

  create() {
    const { width, height } = this.scale;
    this.sonGonderim = {};

    this.add
      .text(width / 2, 120, this.baslik, {
        fontFamily: 'Nunito, Segoe UI, sans-serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#fff4e6',
      })
      .setOrigin(0.5);

    this.yildiz = this.add.star(width / 2, height / 2, 5, 50, 110, RENK.pembe);
    this.yildiz.setInteractive({ draggable: true, useHandCursor: true });

    // Partnerin imleci: mavi daire
    this.partnerImlec = this.add.circle(-100, -100, 16, RENK.mavi).setStrokeStyle(4, RENK.krem);
    this.partnerImlec.setAlpha(0);

    // Benim hareketlerimi gönder
    this.input.on('pointermove', (p) => {
      this.sinirliGonder('imlec', { x: Math.round(p.worldX), y: Math.round(p.worldY) });
    });

    this.yildiz.on('drag', (_p, x, y) => {
      this.yildiz.setPosition(x, y);
      this.sinirliGonder('yildiz', { x: Math.round(x), y: Math.round(y) });
    });

    // Bırakınca son konumu her zaman gönder (araya giren mesaj kaybolmasın)
    this.yildiz.on('dragend', () => {
      this.kanal.gonder('yildiz', { x: Math.round(this.yildiz.x), y: Math.round(this.yildiz.y) });
    });

    // Partnerin hareketlerini al
    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => {
      if (tip === 'imlec') {
        this.partnerImlec.setAlpha(1);
        this.yumusakTasi(this.partnerImlec, veri);
      } else if (tip === 'yildiz') {
        this.yumusakTasi(this.yildiz, veri);
      }
    });
  }

  // Aynı türden mesajı saniyede en fazla 10 kez gönder (ücretsiz plan limiti için)
  sinirliGonder(tip, veri) {
    const simdi = this.time.now;
    if (simdi - (this.sonGonderim[tip] || 0) < 100) return;
    this.sonGonderim[tip] = simdi;
    this.kanal.gonder(tip, veri);
  }

  // Mesajlar 100 ms arayla geldiği için nesneyi zıplatmak yerine kaydırarak taşı
  yumusakTasi(nesne, { x, y }) {
    this.tweens.killTweensOf(nesne);
    this.tweens.add({ targets: nesne, x, y, duration: 100 });
  }
}

export function odaBaslat(kapsayiciId, kanal, baslik) {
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
  oyun.scene.add('TestOda', TestOda, true, { kanal, baslik });

  return {
    kapat() {
      oyun.scene.getScene('TestOda')?.dinlemeyiBirak?.();
      oyun.destroy(true);
    },
  };
}
