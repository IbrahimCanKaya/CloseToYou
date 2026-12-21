import Phaser from 'phaser';
import { RENK } from '../gokyuzu.js';
import { t } from '../dil.js';

// Bağlantı testi odası: iki taraf aynı yıldızı sürükler ve birbirinin imlecini görür.
// Ortak Puzzle da aynı yapıyla çalışacak.
export class TestOda extends Phaser.Scene {
  constructor() {
    super('TestOda');
  }

  init(ayarlar) {
    this.ayarlar = ayarlar;
    this.kanal = ayarlar.kanal;
    this.baslik = t('testBaslik');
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

    // Oyun alanının sınırı: yıldız bu çerçevenin dışına çıkamaz
    this.alan = new Phaser.Geom.Rectangle(40, 200, width - 80, height - 240);
    this.add
      .graphics()
      .lineStyle(3, RENK.lavanta, 0.35)
      .strokeRoundedRect(this.alan.x, this.alan.y, this.alan.width, this.alan.height, 32);

    this.yildiz = this.add.star(width / 2, height / 2 + 80, 5, 50, 110, RENK.pembe);
    this.yildiz.setInteractive({ draggable: true, useHandCursor: true });

    // Partnerin imleci: mavi daire
    this.partnerImlec = this.add.circle(-100, -100, 16, RENK.mavi).setStrokeStyle(4, RENK.krem);
    this.partnerImlec.setAlpha(0);

    // Benim hareketlerimi gönder
    this.input.on('pointermove', (p) => {
      this.sinirliGonder('imlec', { x: Math.round(p.worldX), y: Math.round(p.worldY) });
    });

    this.yildiz.on('drag', (_p, x, y) => {
      // Yıldızı çerçevenin içinde tut (110 = yıldızın yarıçapı)
      x = Phaser.Math.Clamp(x, this.alan.left + 110, this.alan.right - 110);
      y = Phaser.Math.Clamp(y, this.alan.top + 110, this.alan.bottom - 110);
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

  // Ekran döndürülünce test odası yeni boyutla baştan kurulur
  duzenDegisti() {
    this.dinlemeyiBirak?.();
    this.scene.restart(this.ayarlar);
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
