import { sesCal } from './ses.js';
import Phaser from 'phaser';
import { kalpYolu } from './oyunlar/resim.js';

// Oyun sonu efektleri. Her oyun bunları kullanabilir.

// Gerçek zamanlı bekleme. Phaser'ın kendi saati yavaş cihazlarda (düşük FPS) geride
// kalabildiği için efektlerin sırası normal saatle tutulur.
export function bekle(sahne, ms, fonksiyon) {
  setTimeout(() => {
    if (sahne.sys?.displayList) fonksiyon(); // sahne kapandıysa çalıştırma
  }, ms);
}

const KALP = 420; // büyük kalbin doku boyutu

// Gerekli dokuları bir kez oluşturur
function dokulariHazirla(sahne) {
  const tm = sahne.textures;

  if (!tm.exists('efektKalpSol')) {
    // Yumuşak degrade ve parlak kenarlı kalp, ortadan ikiye bölünmüş iki doku olarak
    for (const [ad, yarim] of [
      ['efektKalpSol', -1],
      ['efektKalpSag', 1],
      ['efektKalpTam', 0],
    ]) {
      const t = document.createElement('canvas');
      t.width = t.height = KALP;
      const c = t.getContext('2d');
      if (yarim !== 0) {
        c.beginPath();
        c.rect(yarim < 0 ? 0 : KALP / 2, 0, KALP / 2, KALP);
        c.clip();
      }
      const m = KALP / 2;
      // Soldan sağa pembeden maviye: iki partnerin renkleri ortada karışıyor
      const g = c.createLinearGradient(KALP * 0.1, 0, KALP * 0.9, 0);
      g.addColorStop(0, '#f48fb5');
      g.addColorStop(0.5, '#d9b3e6');
      g.addColorStop(1, '#8fc1f2');
      c.shadowColor = 'rgba(255,230,240,0.9)';
      c.shadowBlur = 30;
      c.fillStyle = g;
      kalpYolu(c, m, m * 1.05, KALP * 0.82);
      c.fill();
      // Hacim için üstten gelen yumuşak ışık
      c.shadowBlur = 0;
      const isik = c.createRadialGradient(m * 0.75, m * 0.6, 5, m, m * 0.9, m * 0.9);
      isik.addColorStop(0, 'rgba(255,255,255,0.55)');
      isik.addColorStop(0.5, 'rgba(255,255,255,0.08)');
      isik.addColorStop(1, 'rgba(60,40,90,0.18)');
      c.fillStyle = isik;
      kalpYolu(c, m, m * 1.05, KALP * 0.82);
      c.fill();
      // Üstte parlak bir yansıma
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.ellipse(m * 0.62, m * 0.62, KALP * 0.07, KALP * 0.04, -0.6, 0, Math.PI * 2);
      c.fill();
      tm.addCanvas(ad, t);
    }
  }

  if (!tm.exists('efektIsik')) {
    const t = document.createElement('canvas');
    t.width = t.height = 256;
    const c = t.getContext('2d');
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,244,230,1)');
    g.addColorStop(0.25, 'rgba(255,214,231,0.6)');
    g.addColorStop(1, 'rgba(255,214,231,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    tm.addCanvas('efektIsik', t);
  }

  if (!tm.exists('efektKucukKalp')) {
    const t = document.createElement('canvas');
    t.width = t.height = 48;
    const c = t.getContext('2d');
    c.fillStyle = '#ffffff'; // renk, parçacıkta tint ile verilir
    kalpYolu(c, 24, 26, 44);
    c.fill();
    tm.addCanvas('efektKucukKalp', t);
  }

  if (!tm.exists('efektNokta')) {
    const t = document.createElement('canvas');
    t.width = t.height = 24;
    const c = t.getContext('2d');
    const g = c.createRadialGradient(12, 12, 0, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 24, 24);
    tm.addCanvas('efektNokta', t);
  }
}

// İki yarım kalp iki yandan süzülerek gelir, ortada birleşir,
// ışık patlaması ve kalp yağmuruyla atmaya başlar.
export function kalpBirlesmesi(sahne, x, y, bitince) {
  dokulariHazirla(sahne);
  bekle(sahne, 650, () => sesCal('kalp')); // iki yarım kalp buluşurken
  const D = 3000; // efektin derinliği (her şeyin üstünde)
  const pembe = 0xf4a6c4;
  const mavi = 0xbde0fe;
  const krem = 0xfff4e6;

  // Hafif karartma
  const perde = sahne.add
    .rectangle(sahne.scale.width / 2, sahne.scale.height / 2, sahne.scale.width, sahne.scale.height, 0x2b2d42, 0.65)
    .setDepth(D)
    .setAlpha(0);
  sahne.tweens.add({ targets: perde, alpha: 1, duration: 500 });

  // Yarım kalpler ve arkalarında ışık izi
  const yarim = (doku, yon, renk) => {
    const k = sahne.add
      .image(x + yon * 760, y + 140, doku)
      .setDepth(D + 2)
      .setScale(0.55)
      .setAngle(yon * 35)
      .setAlpha(0);
    const iz = sahne.add
      .particles(0, 0, 'efektNokta', {
        speed: { min: 5, max: 30 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 0.8, end: 0 },
        tint: [renk, krem],
        lifespan: 900,
        frequency: 8,
        blendMode: 'ADD',
      })
      .setDepth(D + 1);
    iz.startFollow(k, yon * 50, 0);
    return { k, iz };
  };
  const sol = yarim('efektKalpSol', -1, pembe);
  const sag = yarim('efektKalpSag', 1, 0x8fc1f2);

  // Kavisli bir yolla ortaya süzülme
  for (const { k } of [sol, sag]) {
    sahne.tweens.add({ targets: k, alpha: 1, duration: 300, delay: 300 });
    sahne.tweens.add({
      targets: k,
      x,
      duration: 1400,
      delay: 300,
      ease: 'Sine.easeInOut',
    });
    sahne.tweens.add({
      targets: k,
      y: { from: y + 140, to: y },
      angle: 0,
      scale: 1,
      duration: 1400,
      delay: 300,
      ease: 'Cubic.easeInOut',
    });
  }

  bekle(sahne, 1700, () => {
    sol.iz.stop();
    sag.iz.stop();
    sol.k.destroy();
    sag.k.destroy();

    // Birleşmiş tam kalp
    const kalp = sahne.add.image(x, y, 'efektKalpTam').setDepth(D + 3);

    // Arkada yumuşak parıltı
    const parilti = sahne.add
      .image(x, y, 'efektIsik')
      .setDepth(D + 2)
      .setScale(1)
      .setAlpha(0.9)
      .setBlendMode('ADD');
    sahne.tweens.add({ targets: parilti, scale: 3.2, alpha: 0.35, duration: 900, ease: 'Cubic.easeOut' });

    // Genişleyen ışık halkaları
    for (let i = 0; i < 3; i++) {
      const halka = sahne.add.circle(x, y, 120).setStrokeStyle(6, krem, 0.8).setDepth(D + 1);
      sahne.tweens.add({
        targets: halka,
        scale: 4 + i,
        alpha: 0,
        duration: 1300,
        delay: i * 180,
        ease: 'Cubic.easeOut',
        onComplete: () => halka.destroy(),
      });
    }

    // Kalp ve ışık patlaması
    const patlama = sahne.add
      .particles(x, y, 'efektKucukKalp', {
        speed: { min: 250, max: 650 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0.2 },
        alpha: { start: 1, end: 0 },
        rotate: { min: -40, max: 40 },
        tint: [pembe, mavi, krem, 0xc8b6e2],
        lifespan: 1600,
        gravityY: 250,
        emitting: false,
      })
      .setDepth(D + 4);
    patlama.explode(40);

    const kivilcim = sahne.add
      .particles(x, y, 'efektNokta', {
        speed: { min: 150, max: 500 },
        scale: { start: 1.2, end: 0 },
        lifespan: 1000,
        tint: [krem, pembe],
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(D + 4);
    kivilcim.explode(60);

    // Kalp atışı: iki kısa vuruş, sonra sakin nefes
    sahne.tweens.chain({
      targets: kalp,
      tweens: [
        { scale: 1.18, duration: 140, ease: 'Quad.easeOut' },
        { scale: 1.0, duration: 160, ease: 'Quad.easeIn' },
        { scale: 1.12, duration: 130, ease: 'Quad.easeOut' },
        { scale: 1.0, duration: 400, ease: 'Sine.easeInOut' },
        { scale: 1.05, duration: 900, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 },
      ],
    });

    // Yukarı süzülen küçük kalpler
    sahne.add
      .particles(0, 0, 'efektKucukKalp', {
        x: { min: x - 500, max: x + 500 },
        y: sahne.scale.height + 40,
        speedY: { min: -120, max: -220 },
        speedX: { min: -20, max: 20 },
        scale: { min: 0.3, max: 0.7 },
        alpha: { start: 0.8, end: 0 },
        tint: [pembe, mavi, 0xc8b6e2],
        lifespan: 6000,
        frequency: 160,
      })
      .setDepth(D + 1);

    // Sonuç kartı, kalp bir süre izlendikten sonra gelir
    bekle(sahne, 2200, () => bitince?.());
  });
}
