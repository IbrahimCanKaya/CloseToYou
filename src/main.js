import Phaser from 'phaser';
import './style.css';

// Pastel gece gökyüzü paleti
const RENK = {
  gece: 0x2b2d42,
  lavanta: 0xc8b6e2,
  pembe: 0xf4c2d7,
  mavi: 0xbde0fe,
  krem: 0xfff4e6,
};

class Baslangic extends Phaser.Scene {
  constructor() {
    super('Baslangic');
  }

  create() {
    const { width, height } = this.scale;

    // Arka plandaki küçük yıldızlar
    for (let i = 0; i < 60; i++) {
      const x = Phaser.Math.Between(0, width);
      const y = Phaser.Math.Between(0, height);
      const nokta = this.add.circle(x, y, Phaser.Math.Between(1, 2), RENK.krem, 0.6);
      this.tweens.add({
        targets: nokta,
        alpha: 0.15,
        duration: Phaser.Math.Between(1200, 3000),
        yoyo: true,
        repeat: -1,
      });
    }

    this.add
      .text(width / 2, height * 0.25, 'CloseToYou', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '48px',
        color: '#fff4e6',
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.25 + 50, 'Yıldızı sürükle', {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '18px',
        color: '#c8b6e2',
      })
      .setOrigin(0.5);

    // Sürüklenebilir test yıldızı
    const yildiz = this.add.star(width / 2, height * 0.6, 5, 18, 40, RENK.pembe);
    yildiz.setInteractive({ draggable: true, useHandCursor: true });
    yildiz.on('drag', (_pointer, x, y) => yildiz.setPosition(x, y));
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 800,
  height: 600,
  backgroundColor: RENK.gece,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [Baslangic],
});
