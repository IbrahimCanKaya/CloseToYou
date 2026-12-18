import Phaser from 'phaser';

// Pastel gece gökyüzü paleti
export const RENK = {
  gece: 0x2b2d42,
  lavanta: 0xc8b6e2,
  pembe: 0xf4c2d7,
  mavi: 0xbde0fe,
  krem: 0xfff4e6,
};

class Gokyuzu extends Phaser.Scene {
  constructor() {
    super('Gokyuzu');
  }

  create() {
    const { width, height } = this.scale;
    const renkler = [RENK.krem, RENK.krem, RENK.lavanta, RENK.mavi, RENK.pembe];

    // Göz kırpan yıldızlar
    for (let i = 0; i < 160; i++) {
      const nokta = this.add.circle(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        Phaser.Math.FloatBetween(1.5, 3.5),
        Phaser.Utils.Array.GetRandom(renkler),
        Phaser.Math.FloatBetween(0.3, 0.8),
      );
      this.tweens.add({
        targets: nokta,
        alpha: 0.1,
        duration: Phaser.Math.Between(1500, 4000),
        delay: Phaser.Math.Between(0, 2000),
        yoyo: true,
        repeat: -1,
      });
    }

    // Arada bir kayan yıldız
    this.time.addEvent({
      delay: 4500,
      loop: true,
      callback: () => this.kayanYildiz(),
    });
  }

  kayanYildiz() {
    const { width, height } = this.scale;
    const x = Phaser.Math.Between(width * 0.2, width);
    const y = Phaser.Math.Between(0, height * 0.4);
    const iz = this.add.rectangle(x, y, 140, 3, RENK.krem, 0.9).setAngle(-25);
    this.tweens.add({
      targets: iz,
      x: x - 500,
      y: y + 230,
      alpha: 0,
      duration: 1100,
      ease: 'Sine.easeIn',
      onComplete: () => iz.destroy(),
    });
  }
}

export function baslatGokyuzu(kapsayiciId) {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: kapsayiciId,
    width: 1920,
    height: 1080,
    backgroundColor: RENK.gece,
    scale: {
      // Ekranı her zaman tamamen kaplar (kenarlar gerekirse kırpılır)
      mode: Phaser.Scale.ENVELOP,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    scene: [Gokyuzu],
  });
}
