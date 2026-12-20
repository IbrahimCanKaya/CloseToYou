import Phaser from 'phaser';
import { t, dil } from '../dil.js';
import { KELIMELER, sadelestir } from './kelimeler.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';

const TUR_SAYISI = 6;
const TUR_SURE = 80; // saniye
const ARA_SURE = 4500; // tur sonucu ekranda kalma süresi (ms)
const HIZLI = 15; // bu kadar saniyede bilinirse bonus

// Puanlama: ne kadar erken bilinirse ikisi de o kadar çok kazanır.
//  Tahmin eden: 50 + kalan saniye x 2, 15 sn içinde bilirse +50 (Şimşek tahmin)
//  Çizen:       30 + kalan saniye,     15 sn içinde bildirirse +30 (Usta çizer)
function puanHesapla(gecen) {
  const kalan = Math.max(0, TUR_SURE - gecen);
  const hizli = gecen <= HIZLI;
  return {
    tahmin: 50 + kalan * 2 + (hizli ? 50 : 0),
    cizim: 30 + kalan + (hizli ? 30 : 0),
    hizli,
  };
}

const TUVAL_X = 100; // çizim alanının sol üst köşesi
const TUVAL_Y = 200;
const TUVAL_G = 1200;
const TUVAL_Y_ = 800;
const ZEMIN = '#fff4e6';

const RENKLER = ['#2b2d42', '#e0607e', '#4f86c6', '#5e9c76', '#e8b04b', ZEMIN]; // sonuncusu silgi
const KALINLIKLAR = [6, 18];
const PANEL_X = 1600; // sağ panelin ortası

const yaziStili = (boyut, renk = '#fff4e6', kalin = false) => ({
  fontFamily: 'Nunito, Segoe UI, sans-serif',
  fontSize: `${boyut}px`,
  fontStyle: kalin ? 'bold' : 'normal',
  color: renk,
  align: 'center',
});

// Mesajlar:
//  c_secildi {tur, k}         çizen kelimeyi seçti (k: 3 adaydan hangisi)
//  c_cizgi   {b, r, k, n}     çizgi parçası (b: yeni çizgi mi, r: renk, k: kalınlık, n: [x,y,x,y...])
//  c_temizle {}               tuval temizlendi
//  c_tahmin  {metin}          yanlış tahmin
//  c_dogru   {tur, gecen}     tahmin eden bildi (gecen: kaç saniyede)
//  c_sure    {tur}            süre doldu (çizen bildirir)
export class CizTahmin extends Phaser.Scene {
  constructor() {
    super('CizTahmin');
  }

  init(a) {
    this.kanal = a.kanal;
    this.benimId = a.benimId;
    this.partnerId = a.partnerId;
    this.partnerAdi = a.partnerAdi || '?';
    this.tohum = String(a.tohum);
    this.bittiBildir = a.bitti;
  }

  create() {
    const { width } = this.scale;
    this.baslangic = Date.now();
    this.puanlar = { [this.benimId]: 0, [this.partnerId]: 0 };
    this.tur = 0;
    this.durum = '';
    this.renk = 0;
    this.kalin = 0;
    this.tampon = [];
    this.bekleyenSecim = {};
    this.tahminListesi = [];

    // Her turun 3 aday kelimesi: iki tarafta da aynı karışık listeden sırayla alınır
    const r = new Phaser.Math.RandomDataGenerator([this.tohum]);
    this.karisik = r.shuffle([...KELIMELER]);

    this.add.text(width / 2, 110, t('oyunCizim'), yaziStili(52, '#fff4e6', true)).setOrigin(0.5);

    // Çizim tuvali (HTML canvas dokusu)
    const g = this.add.graphics();
    g.fillStyle(0xfff4e6, 1).fillRoundedRect(TUVAL_X - 8, TUVAL_Y - 8, TUVAL_G + 16, TUVAL_Y_ + 16, 24);
    if (this.textures.exists('cizimTuvali')) this.textures.remove('cizimTuvali');
    this.doku = this.textures.createCanvas('cizimTuvali', TUVAL_G, TUVAL_Y_);
    this.ctx = this.doku.context;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.tuvalTemizle(false);
    this.tuval = this.add.image(TUVAL_X + TUVAL_G / 2, TUVAL_Y + TUVAL_Y_ / 2, 'cizimTuvali').setInteractive();

    // Sağ panel
    this.turYazi = this.add.text(PANEL_X, 230, '', yaziStili(34, '#c8b6e2')).setOrigin(0.5);
    this.rolYazi = this.add.text(PANEL_X, 290, '', yaziStili(36, '#fff4e6', true)).setOrigin(0.5);
    this.kelimeYazi = this.add
      .text(PANEL_X, 380, '', { ...yaziStili(54, '#f4c2d7', true), wordWrap: { width: 460 } })
      .setOrigin(0.5);
    this.sureYazi = this.add.text(PANEL_X, 480, '', yaziStili(64, '#bde0fe', true)).setOrigin(0.5);
    this.puanYazi = this.add
      .text(PANEL_X, 580, '', { ...yaziStili(32, '#c8b6e2'), lineSpacing: 6 })
      .setOrigin(0.5);
    this.tahminYazi = this.add
      .text(PANEL_X, 730, '', { ...yaziStili(28, '#fff4e6'), lineSpacing: 8 })
      .setOrigin(0.5, 0);

    this.araclariOlustur();
    this.cizimGirdisi();

    // Kelime seçimi ve tahmin kutusu normal HTML ile (telefonda klavye sorunsuz açılsın)
    this.dom = document.createElement('div');
    this.dom.className = 'cizim-dom';
    document.getElementById('ekran').append(this.dom);

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.yeniBoyut = () => this.formuYerlestir();
    window.addEventListener('resize', this.yeniBoyut);
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());

    this.turBaslat(1);
  }

  temizle() {
    window.removeEventListener('resize', this.yeniBoyut);
    this.dom?.remove();
    this.dom = null;
  }

  // -------------------------------------------------------
  // Tur akışı
  // -------------------------------------------------------

  // Tek turlarda id'si küçük olan, çift turlarda büyük olan çizer
  cizici(tur) {
    const [a, b] = [this.benimId, this.partnerId].sort();
    return tur % 2 === 1 ? a : b;
  }

  adaylar(tur) {
    const bas = ((tur - 1) * 3) % this.karisik.length;
    return this.karisik.slice(bas, bas + 3);
  }

  turBaslat(tur) {
    this.tur = tur;
    this.durum = 'secim';
    this.kelime = null;
    this.tahminListesi = [];
    this.sonucYazi?.destroy();
    this.tuvalTemizle(false);
    this.benCizerim = this.cizici(tur) === this.benimId;

    this.turYazi.setText(t('cizTur', { n: tur, toplam: TUR_SAYISI }));
    this.rolYazi.setText(this.benCizerim ? t('senCiz') : t('oCiziyor', { ad: this.partnerAdi }));
    this.kelimeYazi.setText('');
    this.sureYazi.setText('');
    this.puanlariGoster();
    this.tahminYazi.setText('');
    this.araclar.setVisible(false);

    if (this.benCizerim) {
      this.secimGoster();
    } else {
      this.dom.innerHTML = '';
      this.kelimeYazi.setText(t('kelimeSeciyor', { ad: this.partnerAdi }));
      this.kelimeYazi.setFontSize(36);
      // Partner seçimini bizden önce yaptıysa bekletilen mesajı kullan
      if (this.bekleyenSecim[tur] !== undefined) this.cizimBaslat(this.bekleyenSecim[tur]);
    }
  }

  secimGoster() {
    this.dom.innerHTML = `
      <div class="kart cizim-secim">
        <h2>${t('kelimeSec')}</h2>
        ${this.adaylar(this.tur)
          .map((k, i) => `<button data-k="${i}">${k[dil()]}</button>`)
          .join('')}
      </div>
    `;
    this.dom.querySelectorAll('button[data-k]').forEach((btn) => {
      btn.onclick = () => {
        const k = Number(btn.dataset.k);
        this.kanal.gonder('c_secildi', { tur: this.tur, k });
        this.cizimBaslat(k);
      };
    });
  }

  cizimBaslat(k) {
    if (this.durum !== 'secim') return;
    this.durum = 'cizim';
    this.kelime = this.adaylar(this.tur)[k];
    this.bitisZamani = Date.now() + TUR_SURE * 1000;
    const kelime = this.kelime[dil()];

    if (this.benCizerim) {
      this.dom.innerHTML = '';
      this.kelimeYazi.setFontSize(54).setText(kelime);
      this.araclar.setVisible(true);
    } else {
      // Tahmin eden harf sayısını görür: "_ _ _ _"
      this.kelimeYazi.setFontSize(54).setText(kelime.replace(/\S/g, '_').split('').join(' '));
      this.tahminKutusu();
    }
  }

  tahminKutusu() {
    this.dom.innerHTML = `
      <form class="tahmin-form">
        <input maxlength="30" placeholder="${t('tahminYaz')}" autocomplete="off" />
        <button type="submit">${t('tahminEt')}</button>
      </form>
    `;
    const form = this.dom.querySelector('form');
    const girdi = form.querySelector('input');
    this.formuYerlestir();
    girdi.focus();
    form.onsubmit = (e) => {
      e.preventDefault();
      const metin = girdi.value.trim();
      girdi.value = '';
      if (metin && this.durum === 'cizim') this.tahminEt(metin);
    };
  }

  // Geniş ekranda tahmin kutusu sağ panele, puanın altına oturur.
  // Dar ekranda (telefon) CSS ile ekranın altında kalır.
  formuYerlestir() {
    const form = this.dom?.querySelector('.tahmin-form');
    if (!form) return;
    if (window.innerWidth < 700) {
      form.removeAttribute('style');
      return;
    }
    const k = this.game.canvas.getBoundingClientRect();
    const olcek = k.width / this.scale.width;
    form.style.left = `${k.left + (PANEL_X - 250) * olcek}px`;
    form.style.top = `${k.top + 600 * olcek}px`;
    form.style.width = `${500 * olcek}px`;
    form.style.bottom = 'auto';
    form.style.transform = 'none';
  }

  tahminEt(metin) {
    const s = sadelestir(metin);
    if (s === sadelestir(this.kelime.tr) || s === sadelestir(this.kelime.en)) {
      const gecen = TUR_SURE - this.kalanSaniye();
      this.kanal.gonder('c_dogru', { tur: this.tur, gecen });
      this.turBitti(true, gecen, this.benimId);
    } else {
      this.kanal.gonder('c_tahmin', { metin });
      this.tahminEkle(metin);
    }
  }

  tahminEkle(metin) {
    this.tahminListesi.push(metin.slice(0, 30));
    this.tahminYazi.setText(this.tahminListesi.slice(-6).join('\n'));
  }

  kalanSaniye() {
    return Math.max(0, Math.ceil((this.bitisZamani - Date.now()) / 1000));
  }

  ad(id) {
    return id === this.benimId ? t('sen') : this.partnerAdi;
  }

  // "Sen: 320 ★" ve "Ayşe: 210" satırları, önde olan yıldızlı
  puanlariGoster() {
    const ben = this.puanlar[this.benimId];
    const o = this.puanlar[this.partnerId];
    this.puanYazi.setText(
      `${t('sen')}: ${ben}${ben > o ? ' ★' : ''}\n${this.partnerAdi}: ${o}${o > ben ? ' ★' : ''}`,
    );
  }

  turBitti(bulundu, gecen = 0, tahminEden = null) {
    if (this.durum !== 'cizim') return;
    this.durum = 'ara';
    this.cizgiBitir();
    this.araclar.setVisible(false);
    this.dom.innerHTML = '';
    this.kelimeYazi.setText(this.kelime[dil()]);

    const satirlar = [];
    if (!bulundu) {
      satirlar.push(t('sureDoldu', { kelime: this.kelime[dil()] }));
    } else {
      const cizen = this.cizici(this.tur);
      const p = puanHesapla(gecen);
      this.puanlar[tahminEden] += p.tahmin;
      this.puanlar[cizen] += p.cizim;

      satirlar.push(
        tahminEden === this.benimId
          ? t('sinSaniye', { sn: gecen })
          : t('bildiSaniye', { ad: this.partnerAdi, sn: gecen }),
      );
      satirlar.push(`${this.ad(tahminEden)} +${p.tahmin}${p.hizli ? `   ${t('simsek')}` : ''}`);
      satirlar.push(`${this.ad(cizen)} +${p.cizim}${p.hizli ? `   ${t('ustaCizer')}` : ''}`);
    }
    this.puanlariGoster();

    this.sonucYazi = this.add
      .text(TUVAL_X + TUVAL_G / 2, TUVAL_Y + TUVAL_Y_ / 2, satirlar.join('\n'), {
        ...yaziStili(46, '#2b2d42', true),
        backgroundColor: bulundu ? '#cdeccf' : '#f4c2d7',
        padding: { x: 44, y: 28 },
        lineSpacing: 14,
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setScale(0.6);
    this.tweens.add({ targets: this.sonucYazi, scale: 1, duration: 300, ease: 'Back.easeOut' });

    bekle(this, ARA_SURE, () => {
      if (this.tur < TUR_SAYISI) this.turBaslat(this.tur + 1);
      else this.tamamlandi();
    });
  }

  tamamlandi() {
    this.durum = 'bitti';
    this.sonucYazi?.destroy();
    this.dom.innerHTML = '';
    const ben = this.puanlar[this.benimId];
    const o = this.puanlar[this.partnerId];
    const sonuc = ben === o ? t('berabere') : ben > o ? t('kazandin') : t('kazanan', { ad: this.partnerAdi });
    this.add
      .text(this.scale.width / 2, 175, sonuc, yaziStili(50, '#f4c2d7', true))
      .setOrigin(0.5)
      .setDepth(4000);
    const ozet = `${t('sen')}: ${ben} · ${this.partnerAdi}: ${o}`;
    kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () =>
      this.bittiBildir?.(Date.now() - this.baslangic, ozet),
    );
  }

  update() {
    if (this.tuvalKirli) {
      this.doku.refresh();
      this.tuvalKirli = false;
    }
    if (this.durum !== 'cizim') return;

    const kalan = this.kalanSaniye();
    this.sureYazi.setText(String(kalan));
    this.sureYazi.setColor(kalan <= 10 ? '#f4a6c4' : '#bde0fe');

    // Gönderilmeyi bekleyen çizgi parçalarını saniyede 10 kez gönder
    if (this.benCizerim && this.tampon.length && Date.now() - (this.sonGonderim || 0) >= 100) {
      this.cizgiGonder();
    }

    if (kalan <= 0) {
      if (this.benCizerim) {
        this.kanal.gonder('c_sure', { tur: this.tur });
        this.turBitti(false);
      } else if (Date.now() > this.bitisZamani + 3000) {
        // Çizenden haber gelmezse (bağlantı koptuysa) turu kendimiz bitiririz
        this.turBitti(false);
      }
    }
  }

  // -------------------------------------------------------
  // Partnerden gelenler
  // -------------------------------------------------------
  mesajAl(tip, v) {
    if (tip === 'c_secildi') {
      if (v.tur === this.tur && this.durum === 'secim' && !this.benCizerim) this.cizimBaslat(v.k);
      else this.bekleyenSecim[v.tur] = v.k;
    } else if (tip === 'c_cizgi' && !this.benCizerim && this.durum === 'cizim') {
      this.karsiCiz(v);
    } else if (tip === 'c_temizle') {
      this.tuvalTemizle(false);
    } else if (tip === 'c_tahmin' && this.benCizerim) {
      this.tahminEkle(`${this.partnerAdi}: ${v.metin}`);
    } else if (tip === 'c_dogru' && v.tur === this.tur) {
      this.turBitti(true, v.gecen, this.partnerId);
    } else if (tip === 'c_sure' && v.tur === this.tur) {
      this.turBitti(false);
    }
  }

  // -------------------------------------------------------
  // Çizim
  // -------------------------------------------------------
  cizimGirdisi() {
    const tuvalKonumu = (p) => ({
      x: Math.round(Phaser.Math.Clamp(p.worldX - TUVAL_X, 0, TUVAL_G)),
      y: Math.round(Phaser.Math.Clamp(p.worldY - TUVAL_Y, 0, TUVAL_Y_)),
    });

    this.tuval.on('pointerdown', (p) => {
      if (!this.benCizerim || this.durum !== 'cizim') return;
      const { x, y } = tuvalKonumu(p);
      this.ciziyor = true;
      this.yeniCizgi = true;
      this.son = { x, y };
      this.tampon = [x, y];
      this.segment(x, y, x, y, this.renk, this.kalin);
    });

    this.input.on('pointermove', (p) => {
      if (!this.ciziyor) return;
      const { x, y } = tuvalKonumu(p);
      if (Math.abs(x - this.son.x) + Math.abs(y - this.son.y) < 2) return;
      this.segment(this.son.x, this.son.y, x, y, this.renk, this.kalin);
      this.son = { x, y };
      this.tampon.push(x, y);
    });

    this.input.on('pointerup', () => this.cizgiBitir());
    this.input.on('pointerupoutside', () => this.cizgiBitir());
  }

  cizgiBitir() {
    if (!this.ciziyor) return;
    this.ciziyor = false;
    this.cizgiGonder();
  }

  cizgiGonder() {
    if (!this.tampon.length) return;
    this.kanal.gonder('c_cizgi', { b: this.yeniCizgi, r: this.renk, k: this.kalin, n: this.tampon });
    this.yeniCizgi = false;
    this.tampon = [];
    this.sonGonderim = Date.now();
  }

  karsiCiz({ b, r, k, n }) {
    let i = 0;
    if (b || !this.karsiSon) {
      this.karsiSon = { x: n[0], y: n[1] };
      this.segment(n[0], n[1], n[0], n[1], r, k);
      i = 2;
    }
    for (; i < n.length; i += 2) {
      this.segment(this.karsiSon.x, this.karsiSon.y, n[i], n[i + 1], r, k);
      this.karsiSon = { x: n[i], y: n[i + 1] };
    }
  }

  segment(x1, y1, x2, y2, renk, kalin) {
    const c = this.ctx;
    c.strokeStyle = RENKLER[renk] ?? RENKLER[0];
    c.lineWidth = KALINLIKLAR[kalin] ?? KALINLIKLAR[0];
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2 + (x1 === x2 && y1 === y2 ? 0.01 : 0), y2); // tek nokta da görünsün
    c.stroke();
    this.tuvalKirli = true;
  }

  tuvalTemizle(gonder) {
    this.ctx.fillStyle = ZEMIN;
    this.ctx.fillRect(0, 0, TUVAL_G, TUVAL_Y_);
    this.tuvalKirli = true;
    this.karsiSon = null;
    if (gonder) this.kanal.gonder('c_temizle');
  }

  // Renkler, kalınlık ve temizle düğmesi (sadece çizen görür)
  araclariOlustur() {
    this.araclar = this.add.container(0, 0);
    const halkalar = [];

    RENKLER.forEach((renk, i) => {
      const x = PANEL_X - 190 + i * 76;
      const y = 870;
      const renkSayi = Phaser.Display.Color.HexStringToColor(renk).color;
      const halka = this.add.circle(x, y, 32).setStrokeStyle(5, 0xf4c2d7).setVisible(i === 0);
      const daire = this.add.circle(x, y, 24, renkSayi).setStrokeStyle(2, 0xc8b6e2, 0.6);
      daire.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.renk = i;
        halkalar.forEach((h, j) => h.setVisible(j === i));
      });
      halkalar.push(halka);
      this.araclar.add([halka, daire]);
      if (i === RENKLER.length - 1) {
        // Silgi işareti
        this.araclar.add(this.add.text(x, y, '⌫', yaziStili(26, '#2b2d42')).setOrigin(0.5));
      }
    });

    const kalinHalkalar = [];
    KALINLIKLAR.forEach((k, i) => {
      const x = PANEL_X - 190 + i * 90;
      const y = 960;
      const halka = this.add.circle(x, y, 34).setStrokeStyle(5, 0xf4c2d7).setVisible(i === 0);
      const daire = this.add.circle(x, y, 30, 0xfff4e6, 0.15).setStrokeStyle(2, 0xc8b6e2, 0.6);
      const nokta = this.add.circle(x, y, k / 1.5, 0xfff4e6);
      daire.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.kalin = i;
        kalinHalkalar.forEach((h, j) => h.setVisible(j === i));
      });
      kalinHalkalar.push(halka);
      this.araclar.add([halka, daire, nokta]);
    });

    const temizle = this.add
      .text(PANEL_X + 130, 960, t('temizle'), {
        ...yaziStili(30, '#2b2d42', true),
        backgroundColor: '#f4c2d7',
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.tuvalTemizle(true));
    this.araclar.add(temizle);
    this.araclar.setVisible(false);
  }
}

