import Phaser from 'phaser';
import { RENK } from '../gokyuzu.js';
import { t } from '../dil.js';
import { puzzleResmiCiz } from './resim.js';
import { fotografYukle } from './fotograf.js';
import { sesCal } from '../ses.js';
import { kenarHaritasi, parcaTuvali } from './parca.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';

// Zorluk: kenar başına parça sayısı (kolay 4x4=16, orta 6x6=36, zor 8x8=64)
// Yıldız değeri sunucuda belirlenir: kolay 1, orta 2, zor 3 (09_zorluk_yildiz.sql)
export const ZORLUKLAR = { kolay: 4, orta: 6, zor: 8 };
const TAHTA = 800; // tahtanın kenar uzunluğu (piksel)
const MIKNATIS = 45; // doğru yere bu kadar yaklaşınca parça yerine oturur

// İki düzen var: yatay (1920x1080, parçalar tahtanın sağında) ve
// dikey (1080x1920, parçalar tahtanın altında).
// Partnere giden konumlar her zaman YATAY düzenin koordinatlarıyla gönderilir;
// dikey ekrandaki oyuncu bunları kendi düzenine çevirir. Böylece biri telefonda dik,
// diğeri bilgisayarda oynasa da parçalar iki tarafta aynı yerde durur.
const YATAY = { tahtaX: 140, tahtaY: 220, tepsi: { x0: 1000, y0: 200, x1: 1900, y1: 1060 } };
const DIKEY = { tahtaX: 140, tahtaY: 230, tepsi: { x0: 40, y0: 1070, x1: 1040, y1: 1900 } };

// Mesajlar:
//  p_tut     {i}       partner parçayı tuttu
//  p_tasi    {i,x,y}   partner parçayı taşıyor
//  p_birak   {i,x,y}   partner parçayı bıraktı
//  p_yerlesti {i}      parça doğru yerine oturdu
//  p_resim   {ok,cevap} fotoğraf bende yüklendi mi? (iki tarafta da yüklendiyse fotoğraf kullanılır)
export class Puzzle extends Phaser.Scene {
  constructor() {
    super('Puzzle');
  }

  init(ayarlar) {
    this.kanal = ayarlar.kanal;
    this.benimId = ayarlar.benimId;
    this.partnerId = ayarlar.partnerId;
    this.tohum = String(ayarlar.tohum);
    this.fotoUrl = ayarlar.fotoUrl || null; // albümden seçilen fotoğraf
    this.zorluk = ZORLUKLAR[ayarlar.zorluk] ? ayarlar.zorluk : 'kolay';
    this.izgara = ZORLUKLAR[this.zorluk];
    this.parca = TAHTA / this.izgara; // bir parçanın kenarı (piksel)
    this.bittiBildir = ayarlar.bitti;
    this.dikey = !!ayarlar.dikey;
    this.L = this.dikey ? DIKEY : YATAY;

    // Fotoğraf yüklenirken de partnerin mesajlarını kaçırmamak için hemen dinlemeye başla
    this.benimResim = null; // null: henüz bilinmiyor, true/false: fotoğraf yüklendi mi
    this.partnerResim = null;
    this.kuruldu = false;
    this.kapandi = false;
    const birak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.dinlemeyiBirak = () => {
      this.kapandi = true;
      clearTimeout(this.resimBekleme);
      birak();
    };
  }

  // Yatay (ortak) koordinattan bu ekranın düzenine
  yerel({ x, y }) {
    if (!this.dikey) return { x, y };
    const a = YATAY.tepsi;
    if (x >= a.x0) {
      const b = DIKEY.tepsi;
      return {
        x: b.x0 + ((x - a.x0) / (a.x1 - a.x0)) * (b.x1 - b.x0),
        y: b.y0 + ((y - a.y0) / (a.y1 - a.y0)) * (b.y1 - b.y0),
      };
    }
    return { x: x - YATAY.tahtaX + DIKEY.tahtaX, y: y - YATAY.tahtaY + DIKEY.tahtaY };
  }

  // Bu ekranın düzeninden yatay (ortak) koordinata
  ortak({ x, y }) {
    if (!this.dikey) return { x: Math.round(x), y: Math.round(y) };
    const b = DIKEY.tepsi;
    let sonuc;
    if (y >= b.y0 - 20) {
      const a = YATAY.tepsi;
      sonuc = {
        x: a.x0 + ((x - b.x0) / (b.x1 - b.x0)) * (a.x1 - a.x0),
        y: a.y0 + ((y - b.y0) / (b.y1 - b.y0)) * (a.y1 - a.y0),
      };
    } else {
      sonuc = { x: x - DIKEY.tahtaX + YATAY.tahtaX, y: y - DIKEY.tahtaY + YATAY.tahtaY };
    }
    return { x: Math.round(sonuc.x), y: Math.round(sonuc.y) };
  }

  create() {
    this.sonGonderim = {};
    this.yerlesen = 0;
    this.bitti = false;

    this.yukleniyor = this.add
      .text(this.scale.width / 2, this.scale.height / 2, t('resimHazirlaniyor'), {
        fontFamily: 'Nunito, Segoe UI, sans-serif',
        fontSize: '48px',
        color: '#c8b6e2',
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: this.yukleniyor, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });

    fotografYukle(this.tohum, TAHTA, this.fotoUrl).then((foto) => {
      if (this.kapandi) return;
      this.foto = foto;
      this.benimResim = !!foto;
      this.kanal.gonder('p_resim', { ok: this.benimResim });
      this.kararVer();
    });

    // Partnerden hiç cevap gelmezse kodla çizilen resimle başla
    this.resimBekleme = setTimeout(() => {
      if (this.kuruldu || this.kapandi) return;
      if (this.benimResim === null) this.benimResim = false;
      if (this.partnerResim === null) this.partnerResim = false;
      this.kararVer();
    }, 15000);
  }

  // İki tarafın fotoğraf durumu belli olunca oyunu kur
  kararVer() {
    if (this.kuruldu || this.kapandi || this.benimResim === null || this.partnerResim === null) return;
    this.kuruldu = true;
    clearTimeout(this.resimBekleme);
    this.yukleniyor.destroy();
    this.kur(this.benimResim && this.partnerResim ? this.foto : null);
  }

  kur(foto) {
    const L = this.L;
    this.baslangic = Date.now();

    // İki tarafta da aynı tohum kullanıldığı için resim ve dağılım birebir aynı olur.
    // Fotoğraf iki tarafta da yüklenemediyse ikisi de aynı çizim resme geçer.
    const rastgele = new Phaser.Math.RandomDataGenerator([this.tohum]);
    const resim = foto || puzzleResmiCiz(TAHTA, rastgele);
    const IZGARA = this.izgara;
    const PARCA = this.parca;
    const harita = kenarHaritasi(IZGARA, rastgele);

    // Önizleme dokusu (sabit nesneler ve düzen değişince yeniden çizilir)
    if (this.textures.exists('puzzleOnizleme')) this.textures.remove('puzzleOnizleme');
    this.textures.addCanvas('puzzleOnizleme', resim);
    this.sabitleriCiz();

    // Parçaların karışık başlangıç yerleri: tepsiye eşit aralıklı ızgara (ortak = yatay düzen koordinatı)
    const yuvalar = [];
    const T = YATAY.tepsi;
    const adimX = (T.x1 - T.x0 - 120) / IZGARA;
    const adimY = (T.y1 - T.y0 - 80) / IZGARA;
    for (let s = 0; s < IZGARA; s++) {
      for (let k = 0; k < IZGARA; k++) {
        yuvalar.push({ x: T.x0 + 60 + (k + 0.5) * adimX, y: T.y0 + 40 + (s + 0.5) * adimY });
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
      // Dağınık dursun: her parça yuvasından rastgele kayar (iki tarafta aynı tohum = aynı dağılım)
      const kayX = Math.round(adimX * 0.3);
      const kayY = Math.round(adimY * 0.3);
      const bas = this.yerel({
        x: Phaser.Math.Clamp(yuva.x + rastgele.between(-kayX, kayX), T.x0 + 40, T.x1 - 40),
        y: Phaser.Math.Clamp(yuva.y + rastgele.between(-kayY, kayY), T.y0 + 40, T.y1 - 40),
      });
      const p = this.add.image(bas.x, bas.y, ad);
      p.no = i;
      p.satir = satir;
      p.sutun = sutun;
      p.hedefX = L.tahtaX + sutun * PARCA + PARCA / 2;
      p.hedefY = L.tahtaY + satir * PARCA + PARCA / 2;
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
  }

  // Düzene bağlı sabit nesneler: başlık, önizleme, süre ve tahta çerçevesi
  sabitleriCiz() {
    const { width } = this.scale;
    const L = this.L;
    (this.sabitler || []).forEach((n) => n.destroy());
    this.sabitler = [];
    const ekle = (n) => {
      this.sabitler.push(n);
      return n;
    };

    // Dikey ekranda sol üst köşe "Odadan çık" ve sohbet düğmelerine ayrılmış; başlık gösterilmez
    if (!this.dikey) {
      ekle(
        this.add.text(width / 2, 110, t('puzzleBaslik'), {
          fontFamily: 'Nunito, Segoe UI, sans-serif',
          fontSize: '52px',
          fontStyle: 'bold',
          color: '#fff4e6',
        }),
      ).setOrigin(0.5);
    }

    // Sağ üstte resmin küçük önizlemesi (yapboz kutusunun üstündeki resim gibi)
    const onizY = this.dikey ? 110 : 115;
    ekle(this.add.image(width - 110, onizY, 'puzzleOnizleme')).setDisplaySize(150, 150);
    ekle(this.add.graphics())
      .lineStyle(3, RENK.krem, 0.6)
      .strokeRoundedRect(width - 185, onizY - 75, 150, 150, 6);

    this.sureYazisi = ekle(
      this.add.text(width - 220, onizY, '00:00', {
        fontFamily: 'Nunito, Segoe UI, sans-serif',
        fontSize: this.dikey ? '48px' : '40px',
        color: '#c8b6e2',
      }),
    ).setOrigin(1, 0.5);

    // Tahta: hafif bir zemin ve çerçeve
    const g = ekle(this.add.graphics()).setDepth(-1);
    g.fillStyle(RENK.krem, 0.06).fillRoundedRect(L.tahtaX - 12, L.tahtaY - 12, TAHTA + 24, TAHTA + 24, 20);
    g.lineStyle(3, RENK.lavanta, 0.4).strokeRoundedRect(L.tahtaX - 12, L.tahtaY - 12, TAHTA + 24, TAHTA + 24, 20);
  }

  // Ekran döndürülünce oyun yeni düzene geçer; parçalar ortak konumları korunarak taşınır
  duzenDegisti(dikey) {
    if (!this.kuruldu) {
      // Resim yüklenirken döndürüldüyse: sadece düzeni değiştir, yazıyı ortala
      this.dikey = dikey;
      this.L = dikey ? DIKEY : YATAY;
      this.yukleniyor?.setPosition(this.scale.width / 2, this.scale.height / 2);
      return;
    }
    const konumlar = this.parcalar.map((p) => (p.yerinde || p.sahip === 'partner' ? null : this.ortak(p)));
    this.dikey = dikey;
    this.L = dikey ? DIKEY : YATAY;
    this.sabitleriCiz();
    this.parcalar.forEach((p, i) => {
      p.hedefX = this.L.tahtaX + p.sutun * this.parca + this.parca / 2;
      p.hedefY = this.L.tahtaY + p.satir * this.parca + this.parca / 2;
      this.tweens.killTweensOf(p);
      if (p.yerinde) p.setPosition(p.hedefX, p.hedefY).setScale(1);
      else if (konumlar[i]) {
        const y = this.yerel(konumlar[i]);
        p.setPosition(y.x, y.y);
      }
    });
    this.partnerImlec.setAlpha(0);
  }

  // -------------------------------------------------------
  // Benim hareketlerim
  // -------------------------------------------------------
  surukleme() {
    this.input.on('pointermove', (ptr) => {
      // Parça taşırken imleç ayrıca gönderilmez (mesaj sınırını korumak için)
      if (this.parcalar.some((p) => p.sahip === 'ben')) return;
      this.sinirliGonder('imlec', 'imlec', this.ortak({ x: ptr.worldX, y: ptr.worldY }));
    });

    this.input.on('dragstart', (_ptr, p) => {
      if (p.sahip === 'partner' || p.yerinde) return;
      p.sahip = 'ben';
      p.setDepth(500).setScale(1.04);
      sesCal('al');
      this.kanal.gonder('p_tut', { i: p.no });
    });

    this.input.on('drag', (_ptr, p, x, y) => {
      if (p.sahip !== 'ben') return;
      // Parça ekranın dışına kaçmasın
      x = Phaser.Math.Clamp(x, 60, this.scale.width - 60);
      y = Phaser.Math.Clamp(y, 60, this.scale.height - 60);
      p.setPosition(x, y);
      this.sinirliGonder(`p${p.no}`, 'p_tasi', { i: p.no, ...this.ortak({ x, y }) });
    });

    this.input.on('dragend', (_ptr, p) => {
      if (p.sahip !== 'ben') return;
      p.sahip = null;
      p.setScale(1).setDepth(this.siradakiDerinlik());

      if (Phaser.Math.Distance.Between(p.x, p.y, p.hedefX, p.hedefY) < MIKNATIS) {
        this.yerlestir(p);
        sesCal('yerlesti');
        this.kanal.gonder('p_yerlesti', { i: p.no });
      } else {
        this.kanal.gonder('p_birak', { i: p.no, ...this.ortak(p) });
      }
    });
  }

  // -------------------------------------------------------
  // Partnerin hareketleri
  // -------------------------------------------------------
  mesajAl(tip, veri) {
    if (tip === 'p_resim') {
      this.partnerResim = !!veri.ok;
      // Partner bizim durumumuzu kaçırmış olabilir: cevap olarak bir kez daha gönder
      if (this.benimResim !== null && !veri.cevap) {
        this.kanal.gonder('p_resim', { ok: this.benimResim, cevap: true });
      }
      this.kararVer();
      return;
    }
    if (!this.kuruldu) return;

    if (tip === 'imlec') {
      this.partnerImlec.setAlpha(1);
      this.yumusakTasi(this.partnerImlec, this.yerel(veri));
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
      this.yumusakTasi(p, this.yerel(veri));
      this.partnerImlec.setAlpha(0);
    } else if (tip === 'p_birak' && p.sahip === 'partner') {
      p.sahip = null;
      p.clearTint().setAlpha(1).setDepth(this.siradakiDerinlik());
      this.yumusakTasi(p, this.yerel(veri));
    } else if (tip === 'p_yerlesti') {
      p.sahip = null;
      p.clearTint().setAlpha(1);
      this.yerlestir(p);
      sesCal('yerlestiPartner');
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
    const simdi = Date.now();
    if (simdi - (this.sonGonderim[anahtar] || 0) < 100) return;
    this.sonGonderim[anahtar] = simdi;
    this.kanal.gonder(tip, veri);
  }

  yumusakTasi(nesne, { x, y }) {
    this.tweens.killTweensOf(nesne);
    this.tweens.add({ targets: nesne, x, y, duration: 100 });
  }

  update() {
    if (this.bitti || !this.kuruldu) return;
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
    bekle(this, 500, () =>
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 80, () =>
        this.bittiBildir?.(sure, t('puzzleOzet', { zorluk: t('zorluk_' + this.zorluk), n: this.izgara ** 2 })),
      ),
    );
  }
}
