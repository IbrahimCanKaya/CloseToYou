import Phaser from 'phaser';
import { RENK } from '../gokyuzu.js';
import { t } from '../dil.js';
import { puzzleResmiCiz } from './resim.js';
import { kenarHaritasi, parcaTuvali } from './parca.js';
import { kalpBirlesmesi } from '../efektler.js';

const IZGARA = 4; // 4x4 = 16 parça
const TAHTA = 800; // tahtanın kenar uzunluğu (piksel)
const PARCA = TAHTA / IZGARA;
const TAHTA_X = 140; // tahtanın sol üst köşesi
const TAHTA_Y = 220;
const MIKNATIS = 45; // doğru yere bu kadar yaklaşınca parça yerine oturur

// Mesajlar:
//  p_tut     {i}       partner parçayı tuttu
//  p_tasi    {i,x,y}   partner parçayı taşıyor
//  p_birak   {i,x,y}   partner parçayı bıraktı
//  p_yerlesti {i}      parça doğru yerine oturdu
export class Puzzle extends Phaser.Scene {
  constructor() {
    super('Puzzle');
  }

  init(ayarlar) {
    this.kanal = ayarlar.kanal;
    this.benimId = ayarlar.benimId;
    this.partnerId = ayarlar.partnerId;
    this.tohum = String(ayarlar.tohum);
    this.bittiBildir = ayarlar.bitti;
  }

  create() {
    const { width } = this.scale;
    this.sonGonderim = {};
    this.yerlesen = 0;
    this.bitti = false;
    this.baslangic = Date.now();

    // İki tarafta da aynı tohum kullanıldığı için resim ve dağılım birebir aynı olur
    const rastgele = new Phaser.Math.RandomDataGenerator([this.tohum]);
    const resim = puzzleResmiCiz(TAHTA, rastgele);
    const harita = kenarHaritasi(IZGARA, rastgele);

    this.add
      .text(width / 2, 110, t('puzzleBaslik'), {
        fontFamily: 'Nunito, Segoe UI, sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#fff4e6',
      })
      .setOrigin(0.5);

    // Sağ üstte resmin küçük önizlemesi (yapboz kutusunun üstündeki resim gibi)
    if (this.textures.exists('puzzleOnizleme')) this.textures.remove('puzzleOnizleme');
    this.textures.addCanvas('puzzleOnizleme', resim);
    this.add.image(width - 110, 115, 'puzzleOnizleme').setDisplaySize(150, 150);
    this.add
      .graphics()
      .lineStyle(3, RENK.krem, 0.6)
      .strokeRoundedRect(width - 185, 40, 150, 150, 6);

    this.sureYazisi = this.add
      .text(width - 220, 115, '00:00', {
        fontFamily: 'Nunito, Segoe UI, sans-serif',
        fontSize: '40px',
        color: '#c8b6e2',
      })
      .setOrigin(1, 0.5);

    // Tahta: hafif bir zemin ve çerçeve
    const g = this.add.graphics();
    g.fillStyle(RENK.krem, 0.06).fillRoundedRect(TAHTA_X - 12, TAHTA_Y - 12, TAHTA + 24, TAHTA + 24, 20);
    g.lineStyle(3, RENK.lavanta, 0.4).strokeRoundedRect(TAHTA_X - 12, TAHTA_Y - 12, TAHTA + 24, TAHTA + 24, 20);

    // Parçaları oluştur ve sağ tarafa karışık diz
    const yuvalar = [];
    for (let s = 0; s < IZGARA; s++) {
      for (let k = 0; k < IZGARA; k++) {
        yuvalar.push({ x: 1080 + k * 205 + PARCA / 2, y: TAHTA_Y + s * 205 + PARCA / 2 });
      }
    }
    rastgele.shuffle(yuvalar);

    this.parcalar = [];
    for (let i = 0; i < IZGARA * IZGARA; i++) {
      const sutun = i % IZGARA;
      const satir = Math.floor(i / IZGARA);
      const ad = `parca${i}`;
      if (this.textures.exists(ad)) this.textures.remove(ad);
      this.textures.addCanvas(ad, parcaTuvali(resim, satir, sutun, PARCA, IZGARA, harita));

      const yuva = yuvalar[i];
      const p = this.add.image(yuva.x + rastgele.between(-12, 12), yuva.y + rastgele.between(-12, 12), ad);
      p.no = i;
      p.hedefX = TAHTA_X + sutun * PARCA + PARCA / 2;
      p.hedefY = TAHTA_Y + satir * PARCA + PARCA / 2;
      p.sahip = null; // null | 'ben' | 'partner'
      p.yerinde = false;
      // pixelPerfect: sadece parçanın görünen kısmına tıklanınca tutulur (çıkıntılar dahil)
      p.setInteractive({ draggable: true, useHandCursor: true, pixelPerfect: true, alphaTolerance: 10 });
      this.parcalar.push(p);
    }

    // Partnerin imleci
    this.partnerImlec = this.add.circle(-100, -100, 16, RENK.mavi).setStrokeStyle(4, RENK.krem);
    this.partnerImlec.setAlpha(0).setDepth(1000);

    this.surukleme();
    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
  }

  // -------------------------------------------------------
  // Benim hareketlerim
  // -------------------------------------------------------
  surukleme() {
    this.input.on('pointermove', (ptr) => {
      // Parça taşırken imleç ayrıca gönderilmez (mesaj sınırını korumak için)
      if (this.parcalar.some((p) => p.sahip === 'ben')) return;
      this.sinirliGonder('imlec', 'imlec', { x: Math.round(ptr.worldX), y: Math.round(ptr.worldY) });
    });

    this.input.on('dragstart', (_ptr, p) => {
      if (p.sahip === 'partner' || p.yerinde) return;
      p.sahip = 'ben';
      p.setDepth(500).setScale(1.04);
      this.kanal.gonder('p_tut', { i: p.no });
    });

    this.input.on('drag', (_ptr, p, x, y) => {
      if (p.sahip !== 'ben') return;
      p.setPosition(x, y);
      this.sinirliGonder(`p${p.no}`, 'p_tasi', { i: p.no, x: Math.round(x), y: Math.round(y) });
    });

    this.input.on('dragend', (_ptr, p) => {
      if (p.sahip !== 'ben') return;
      p.sahip = null;
      p.setScale(1).setDepth(this.siradakiDerinlik());

      if (Phaser.Math.Distance.Between(p.x, p.y, p.hedefX, p.hedefY) < MIKNATIS) {
        this.yerlestir(p);
        this.kanal.gonder('p_yerlesti', { i: p.no });
      } else {
        this.kanal.gonder('p_birak', { i: p.no, x: Math.round(p.x), y: Math.round(p.y) });
      }
    });
  }

  // -------------------------------------------------------
  // Partnerin hareketleri
  // -------------------------------------------------------
  mesajAl(tip, veri) {
    if (tip === 'imlec') {
      this.partnerImlec.setAlpha(1);
      this.yumusakTasi(this.partnerImlec, veri);
      return;
    }

    const p = this.parcalar[veri.i];
    if (!p || p.yerinde) return;

    if (tip === 'p_tut') {
      // İkimiz aynı anda aynı parçayı tuttuysak, id'si küçük olan kazanır
      if (p.sahip === 'ben' && this.benimId < this.partnerId) return;
      p.sahip = 'partner';
      p.setScale(1).setDepth(400).setTint(RENK.mavi).setAlpha(0.85);
    } else if (tip === 'p_tasi' && p.sahip === 'partner') {
      this.yumusakTasi(p, veri);
      this.partnerImlec.setAlpha(0);
    } else if (tip === 'p_birak' && p.sahip === 'partner') {
      p.sahip = null;
      p.clearTint().setAlpha(1).setDepth(this.siradakiDerinlik());
      this.yumusakTasi(p, veri);
    } else if (tip === 'p_yerlesti') {
      p.sahip = null;
      p.clearTint().setAlpha(1);
      this.yerlestir(p);
    }
  }

  // -------------------------------------------------------
  // Yardımcılar
  // -------------------------------------------------------
  yerlestir(p) {
    p.yerinde = true;
    p.disableInteractive();
    this.tweens.killTweensOf(p);
    this.tweens.add({ targets: p, x: p.hedefX, y: p.hedefY, scale: 1, duration: 120 });
    p.setDepth(0);

    // Yerine oturunca kısa bir "tık" hissi
    this.tweens.add({ targets: p, scale: { from: 1.06, to: 1 }, duration: 220, delay: 120, ease: 'Back.easeOut' });

    this.yerlesen++;
    if (this.yerlesen === this.parcalar.length) this.tamamlandi();
  }

  siradakiDerinlik() {
    this.derinlik = (this.derinlik || 10) + 1;
    return this.derinlik;
  }

  // Aynı türden mesajı saniyede en fazla 10 kez gönder
  sinirliGonder(anahtar, tip, veri) {
    const simdi = this.time.now;
    if (simdi - (this.sonGonderim[anahtar] || 0) < 100) return;
    this.sonGonderim[anahtar] = simdi;
    this.kanal.gonder(tip, veri);
  }

  yumusakTasi(nesne, { x, y }) {
    this.tweens.killTweensOf(nesne);
    this.tweens.add({ targets: nesne, x, y, duration: 100 });
  }

  update() {
    if (this.bitti) return;
    const sn = Math.floor((Date.now() - this.baslangic) / 1000);
    this.sureYazisi.setText(`${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`);
  }

  // -------------------------------------------------------
  // Oyun sonu: iki yarım kalp birleşir
  // -------------------------------------------------------
  tamamlandi() {
    if (this.bitti) return;
    this.bitti = true;
    const sure = Date.now() - this.baslangic;
    this.time.delayedCall(500, () =>
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 80, () => this.bittiBildir?.(sure)),
    );
  }
}
