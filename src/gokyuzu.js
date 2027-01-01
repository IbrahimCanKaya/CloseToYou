import Phaser from 'phaser';

// Pastel gece gökyüzü paleti
export const RENK = {
  gece: 0x2b2d42,
  lavanta: 0xc8b6e2,
  pembe: 0xf4c2d7,
  mavi: 0xbde0fe,
  krem: 0xfff4e6,
};

// Sahne hazır olunca çözülen söz: main.js sahneye buradan ulaşır
let hazirCoz;
export const gokyuzuHazir = new Promise((coz) => (hazirCoz = coz));

const OYUN_RENGI = { puzzle: RENK.mavi, cizim: RENK.pembe, bahce: 0xb8f0c8 }; // bahçede açan çiçeğin yıldızı yeşilimsi

// 0-1 aralığından taşan değeri duvardan sekmiş gibi geri döndürür
function sek(d) {
  if (d < 0) d = -d;
  if (d > 1) d = 2 - d;
  return Phaser.Math.Clamp(d, 0, 1);
}

class Gokyuzu extends Phaser.Scene {
  constructor() {
    super('Gokyuzu');
  }

  // Mağazadan seçilen gökyüzü teması: arka plan geçişi ve süsleri
  temaUygula(ad = 'gok_gece') {
    if (this.temaAdi === ad) return;
    this.temaAdi = ad;
    this.temaKatmani?.destroy();
    const { width, height } = this.scale;
    const katman = this.add.container(0, 0).setDepth(-10);
    this.temaKatmani = katman;
    const TEMA = {
      gok_gunbatimi: [0x2a2340, 0x2a2340, 0xb86a7a, 0xd98f6f],
      gok_aurora: [0x0f2236, 0x0f2236, 0x173a4a, 0x1c4a50],
      gok_sakura: [0x35263f, 0x35263f, 0x6a4262, 0x8a5470],
    }[ad];
    if (!TEMA) return; // varsayılan gece
    const g = this.add.graphics();
    g.fillGradientStyle(TEMA[0], TEMA[1], TEMA[2], TEMA[3], 1);
    g.fillRect(0, 0, width, height);
    katman.add(g);
    if (ad === 'gok_aurora') {
      // Yavaşça dalgalanan kuzey ışıkları
      [[0x7fe0b8, 0.2, 0.18], [0x7fb8f0, 0.32, 0.14], [0xb89cf0, 0.44, 0.1]].forEach(([renk, y, a], i) => {
        const serit = this.add.ellipse(width / 2, height * y, width * 1.3, height * 0.16, renk, a).setAngle(-6 + i * 5);
        katman.add(serit);
        this.tweens.add({ targets: serit, scaleY: 1.6, alpha: a * 0.5, x: width / 2 + 80 * (i % 2 ? 1 : -1), duration: 5000 + i * 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      });
    } else if (ad === 'gok_sakura') {
      // Süzülen sakura yaprakları
      for (let i = 0; i < 26; i++) {
        const yaprak = this.add.ellipse(Phaser.Math.Between(0, width), Phaser.Math.Between(-height, height), 14, 9, 0xf9b8cf, 0.75);
        katman.add(yaprak);
        this.tweens.add({
          targets: yaprak,
          y: height + 40,
          x: `+=${Phaser.Math.Between(-220, 220)}`,
          angle: Phaser.Math.Between(180, 720),
          duration: Phaser.Math.Between(9000, 16000),
          delay: Phaser.Math.Between(0, 8000),
          repeat: -1,
          onRepeat: () => yaprak.setPosition(Phaser.Math.Between(0, width), -30),
        });
      }
    } else if (ad === 'gok_gunbatimi') {
      const gunes = this.add.circle(width * 0.78, height * 1.02, height * 0.22, 0xffc48a, 0.35);
      katman.add(gunes);
      this.tweens.add({ targets: gunes, scale: 1.06, alpha: 0.45, duration: 4000, yoyo: true, repeat: -1 });
    }
  }

  // Çiftin yıldızlarının şekli (mağazadan)
  yildizSekliAyarla(ad = 'yildiz_dort') {
    if (this.yildizSekli === ad) return;
    this.yildizSekli = ad;
    if (this.sonListe) this.ciftYildizlariniCiz(this.sonListe, null);
  }

  yildizGovdesi(x, y, b, renk) {
    switch (this.yildizSekli) {
      case 'yildiz_bes':
        return this.add.star(x, y, 5, 6 * b, 15 * b, renk);
      case 'yildiz_elmas':
        return this.add.polygon(x, y, [0, -17 * b, 10 * b, 0, 0, 17 * b, -10 * b, 0], renk).setOrigin(0.5);
      case 'yildiz_kalp': {
        const k = this.add.graphics({ x, y });
        const s = 1.05 * b;
        k.fillStyle(renk, 1);
        k.fillCircle(-6 * s, -4 * s, 7 * s);
        k.fillCircle(6 * s, -4 * s, 7 * s);
        k.fillTriangle(-12.6 * s, -1 * s, 12.6 * s, -1 * s, 0, 14 * s);
        return k;
      }
      default:
        return this.add.star(x, y, 4, 5 * b, 15 * b, renk);
    }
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

    // Pencere boyutu değişince çiftin yıldızlarını yeniden yerleştir
    this.scale.on('resize', () => this.ciftYildizlariniCiz(this.sonListe || [], null));
    hazirCoz(this);
  }

  // Ekranda gerçekten görünen alan (ENVELOP modunda kenarlar kırpılabilir)
  gorunenAlan() {
    const k = this.game.canvas.getBoundingClientRect();
    const { width, height } = this.scale;
    const x0 = (-k.left / k.width) * width;
    const y0 = (-k.top / k.height) * height;
    const x1 = ((window.innerWidth - k.left) / k.width) * width;
    const y1 = ((window.innerHeight - k.top) / k.height) * height;
    return { x0, y0, x1, y1 };
  }

  // Yıldızları ekranın üst kısmındaki gökyüzü bandına yerleştirir.
  // Her yıldız bir öncekinin yakınına düşer; böylece çizgiler gelişigüzel kesişmek yerine
  // kıvrılan bir takımyıldız oluşturur. Kayıtlı x ve y, yön ve uzaklık için kullanılır.
  konumlar(liste) {
    const a = this.gorunenAlan();
    const genislik = a.x1 - a.x0;
    const yukseklik = a.y1 - a.y0;
    const bandUst = a.y0 + yukseklik * 0.05;
    const bandYuk = yukseklik * 0.17;
    const solKenar = a.x0 + genislik * 0.08;
    const bandGen = genislik * 0.84;

    const noktalar = [];
    let u = 0.5;
    let v = 0.5;
    for (const [i, yildiz] of liste.entries()) {
      if (i > 0) {
        // Önceki yıldızdan bir adım uzağa; başka bir yıldızın üstüne denk gelirse yönü çevir
        let aci = yildiz.x * Math.PI * 2;
        let yeniU = u;
        let yeniV = v;
        for (let deneme = 0; deneme < 9; deneme++) {
          yeniU = sek(u + Math.cos(aci) * (0.09 + yildiz.y * 0.06));
          yeniV = sek(v + Math.sin(aci) * (0.45 + yildiz.y * 0.3));
          const x = solKenar + yeniU * bandGen;
          const y = bandUst + yeniV * bandYuk;
          if (noktalar.every((n) => Phaser.Math.Distance.Between(n.x, n.y, x, y) > 70)) break;
          aci += 0.7;
        }
        u = yeniU;
        v = yeniV;
      }
      noktalar.push({ x: solKenar + u * bandGen, y: bandUst + v * bandYuk });
    }
    return noktalar;
  }

  // Çiftin yıldızlarını çizer ve sırayla birbirine bağlar (kendi takımyıldızları).
  // yeniId verilirse o yıldız aşağıdan süzülerek gelir.
  ciftYildizlariniCiz(liste, yeniId) {
    this.sonListe = liste;
    this.ciftKatmani?.destroy();
    const katman = this.add.container(0, 0);
    this.ciftKatmani = katman;

    const cizgiler = this.add.graphics().lineStyle(2, RENK.lavanta, 0.35);
    katman.add(cizgiler);
    const noktalar = this.konumlar(liste);

    noktalar.forEach((n, i) => {
      if (i === 0) return;
      if (liste[i].id === yeniId) return; // yeninin çizgisi gelince çizilecek
      cizgiler.lineBetween(noktalar[i - 1].x, noktalar[i - 1].y, n.x, n.y);
    });

    liste.forEach((yildiz, i) => {
      const n = noktalar[i];
      const renk = OYUN_RENGI[yildiz.oyun] ?? RENK.krem;
      // Değerli yıldız (ör. zor puzzle) daha büyük ve parlak
      const b = 1 + 0.3 * ((yildiz.deger || 1) - 1);
      const hale = this.add.circle(n.x, n.y, 22 * b, renk, 0.18 + 0.05 * ((yildiz.deger || 1) - 1));
      const govde = this.yildizGovdesi(n.x, n.y, b, renk);
      katman.add([hale, govde]);
      this.tweens.add({
        targets: hale,
        scale: 1.5,
        alpha: 0.05,
        duration: 1800 + (i % 5) * 300,
        yoyo: true,
        repeat: -1,
      });

      if (yildiz.id === yeniId) this.yeniYildizGetir(hale, govde, n, noktalar[i - 1], renk);
    });
  }

  yeniYildizGetir(hale, govde, hedef, onceki, renk) {
    const { x0, x1, y1 } = this.gorunenAlan();
    const baslangic = { x: (x0 + x1) / 2, y: y1 + 40 };
    for (const nesne of [hale, govde]) {
      nesne.setPosition(baslangic.x, baslangic.y);
      this.tweens.add({
        targets: nesne,
        x: hedef.x,
        y: hedef.y,
        duration: 1600,
        delay: 400,
        ease: 'Cubic.easeOut',
      });
    }
    this.tweens.add({ targets: govde, angle: 360, scale: { from: 2, to: 1 }, duration: 1600, delay: 400 });

    setTimeout(() => {
      if (!this.ciftKatmani) return;
      // Varınca bir ışık halkası
      const halka = this.add.circle(hedef.x, hedef.y, 20).setStrokeStyle(4, renk, 0.9);
      this.ciftKatmani.add(halka);
      this.tweens.add({ targets: halka, scale: 4, alpha: 0, duration: 900, onComplete: () => halka.destroy() });

      // Önceki yıldızla arasındaki çizgi yavaşça çizilir
      if (!onceki) return;
      const cizgi = this.add.graphics();
      this.ciftKatmani.addAt(cizgi, 0);
      const ilerleme = { t: 0 };
      this.tweens.add({
        targets: ilerleme,
        t: 1,
        duration: 900,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          cizgi.clear().lineStyle(2, RENK.lavanta, 0.35);
          cizgi.lineBetween(
            onceki.x,
            onceki.y,
            onceki.x + (hedef.x - onceki.x) * ilerleme.t,
            onceki.y + (hedef.y - onceki.y) * ilerleme.t,
          );
        },
      });
    }, 2000);
  }

  ciftYildizlariniTemizle() {
    this.sonListe = [];
    this.ciftKatmani?.destroy();
    this.ciftKatmani = null;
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
