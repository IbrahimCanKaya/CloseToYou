import Phaser from 'phaser';
import { sesCal } from '../ses.js';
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

// Tuvalin iç çözünürlüğü. Çizgiler bu koordinatlarla gönderilir, ekran düzeninden bağımsızdır.
const TUVAL_G = 1200;
const TUVAL_Y_ = 800;
const ZEMIN = '#fff4e6';

const RENKLER = ['#2b2d42', '#e0607e', '#4f86c6', '#5e9c76', '#e8b04b', ZEMIN]; // sonuncusu silgi
const KALINLIKLAR = [6, 18];

// Yatay ekran (1920x1080): tuval solda, araçlar tuvalin altında tek sıra,
// sağda bilgiler ve ekranın altına kadar uzanan tahmin kanalı
const YATAY = {
  tuvalX: 70, tuvalY: 190, olcek: 0.9, baslik: true, yazi: 1,
  tur: [1520, 215], rol: [1520, 272], kelime: [1520, 350], kelimeGenislik: 620,
  sure: [1520, 445], puan: [1520, 520], puanTekSatir: false, liste: [1520, 585, 640, 455],
  renkler: [130, 985, 74], kalin: [600, 985, 82], temizle: [1060, 985], sonuc: 175,
};
// Dikey ekran (1080x1920): bilgiler üstte, tuval ortada, araçlar altında,
// kanal puanın altından ekranın en altına kadar
const DIKEY = {
  tuvalX: 30, tuvalY: 400, olcek: 1020 / 1200, baslik: false, yazi: 1.4,
  tur: [540, 200], rol: [540, 265], kelime: [540, 345], kelimeGenislik: 1000,
  sure: [950, 105], puan: [540, 1360], puanTekSatir: true, liste: [540, 1405, 1000, 0],
  renkler: [265, 1160, 110], kalin: [265, 1275, 115], temizle: [790, 1275], sonuc: 200,
};

// Dikey ekranda oyun telefona göre daha çok küçüldüğü için yazılar büyütülür
let yaziCarpani = 1;
const yaziStili = (boyut, renk = '#fff4e6', kalin = false) => ({
  fontFamily: 'Nunito, Segoe UI, sans-serif',
  fontSize: `${Math.round(boyut * yaziCarpani)}px`,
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
    this.dikey = !!a.dikey;
    this.D = this.dikey ? DIKEY : YATAY;
  }

  create() {
    const { width } = this.scale;
    this.baslangic = Date.now();
    this.puanlar = { [this.benimId]: 0, [this.partnerId]: 0 };
    this.bilinenTur = 0; // yıldız değeri için: kaç çizim bilindi
    this.tur = 0;
    this.durum = '';
    this.renk = 0;
    this.kalin = 0;
    this.tampon = [];
    this.bekleyenSecim = {};

    // Her turun 3 aday kelimesi: iki tarafta da aynı karışık listeden sırayla alınır
    const r = new Phaser.Math.RandomDataGenerator([this.tohum]);
    this.karisik = r.shuffle([...KELIMELER]);

    const D = this.D;
    yaziCarpani = D.yazi;
    this.baslikYazi = this.add
      .text(width / 2, 110, t('oyunCizim'), yaziStili(52, '#fff4e6', true))
      .setOrigin(0.5)
      .setVisible(D.baslik);
    const tg = TUVAL_G * D.olcek; // tuvalin ekrandaki boyu
    const ty = TUVAL_Y_ * D.olcek;

    // Çizim tuvali (HTML canvas dokusu)
    this.zemin = this.add.graphics();
    this.zemin.fillStyle(0xfff4e6, 1).fillRoundedRect(D.tuvalX - 8, D.tuvalY - 8, tg + 16, ty + 16, 24);
    if (this.textures.exists('cizimTuvali')) this.textures.remove('cizimTuvali');
    this.doku = this.textures.createCanvas('cizimTuvali', TUVAL_G, TUVAL_Y_);
    this.ctx = this.doku.context;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.tuvalTemizle(false);
    this.tuval = this.add
      .image(D.tuvalX + tg / 2, D.tuvalY + ty / 2, 'cizimTuvali')
      .setDisplaySize(tg, ty)
      .setInteractive();

    // Sağ panel
    this.turYazi = this.add.text(...D.tur, '', yaziStili(34, '#c8b6e2')).setOrigin(0.5);
    this.rolYazi = this.add.text(...D.rol, '', yaziStili(36, '#fff4e6', true)).setOrigin(0.5);
    this.kelimeYazi = this.add
      .text(...D.kelime, '', { ...yaziStili(54, '#f4c2d7', true), wordWrap: { width: D.kelimeGenislik } })
      .setOrigin(0.5);
    this.sureYazi = this.add.text(...D.sure, '', yaziStili(64, '#bde0fe', true)).setOrigin(0.5);
    this.puanYazi = this.add
      .text(...D.puan, '', { ...yaziStili(32, '#c8b6e2'), lineSpacing: 6 })
      .setOrigin(0.5);

    this.araclariOlustur();
    this.cizimGirdisi();

    // Kelime seçimi ve tahmin kutusu normal HTML ile (telefonda klavye sorunsuz açılsın)
    this.dom = document.createElement('div');
    this.dom.className = 'cizim-dom';
    document.getElementById('ekran').append(this.dom);
    // Tahmin listesi ayrı bir katmanda: tur sonucu ve kelime seçimi onu silmez
    this.listeKutu = document.createElement('div');
    this.listeKutu.className = 'tahmin-kanal';
    const kanalBaslik = document.createElement('div');
    kanalBaslik.className = 'tahmin-kanal-baslik';
    kanalBaslik.textContent = t('tahminler');
    this.kanalGovde = document.createElement('div');
    this.kanalGovde.className = 'tahmin-kanal-govde';
    this.kanalAlt = document.createElement('div');
    this.kanalAlt.className = 'tahmin-kanal-alt';
    this.listeKutu.append(kanalBaslik, this.kanalGovde, this.kanalAlt);
    document.getElementById('ekran').append(this.listeKutu);

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    // Ekran dönünce oyun alanı yeni boyuta biraz gecikmeyle geçer. Kanalı her seferinde
    // oyun alanının gerçek yerine göre yeniden yerleştir (döndürme, klavye, pencere boyutu).
    this.yeniBoyut = () => {
      this.formuYerlestir();
      requestAnimationFrame(() => this.listeyiYerlestir());
      clearTimeout(this.gecikmeli);
      this.gecikmeli = setTimeout(() => this.listeyiYerlestir(), 700);
    };
    window.addEventListener('resize', this.yeniBoyut);
    this.scale.on('resize', this.yeniBoyut);
    if (window.ResizeObserver) {
      this.boyutGozcusu = new ResizeObserver(() => this.listeyiYerlestir());
      this.boyutGozcusu.observe(this.game.canvas);
    }
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());

    this.turBaslat(1);
    this.listeyiYerlestir();
    this.time.delayedCall(60, () => this.listeyiYerlestir());
  }

  temizle() {
    window.removeEventListener('resize', this.yeniBoyut);
    this.scale.off('resize', this.yeniBoyut);
    this.boyutGozcusu?.disconnect();
    clearTimeout(this.gecikmeli);
    this.dom?.remove();
    this.dom = null;
    this.listeKutu?.remove();
    this.listeKutu = null;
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
    sesCal('tur');
    this.durum = 'secim';
    this.kelime = null;
    this.sonucYazi?.destroy();
    this.tuvalTemizle(false);
    this.benCizerim = this.cizici(tur) === this.benimId;
    this.listeyiYerlestir();

    this.turYazi.setText(t('cizTur', { n: tur, toplam: TUR_SAYISI }));
    this.rolYazi.setText(this.benCizerim ? t('senCiz') : t('oCiziyor', { ad: this.partnerAdi }));
    this.kelimeYazi.setText('');
    this.sureYazi.setText('');
    this.puanlariGoster();
    this.bilgiSatiri(t('cizTur', { n: tur, toplam: TUR_SAYISI }), 'ayrac');
    this.araclar.setVisible(false);

    if (this.benCizerim) {
      this.secimGoster();
    } else {
      this.dom.innerHTML = '';
      this.kanalAlt?.replaceChildren();
      this.kelimeYazi.setText(t('kelimeSeciyor', { ad: this.partnerAdi }));
      this.kelimeBoyutu(36);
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
      this.kanalAlt?.replaceChildren();
      this.kelimeBoyutu(54).setText(kelime);
      this.araclar.setVisible(true);
    } else {
      // Tahmin eden harf sayısını görür: "_ _ _ _"
      this.kelimeBoyutu(54).setText(kelime.replace(/\S/g, '_').split('').join(' '));
      this.tahminKutusu();
    }
  }

  // Tahmin kutusu kanalın içinde, en altta (sohbet uygulamaları gibi)
  tahminKutusu() {
    this.kanalAlt.innerHTML = `
      <form class="tahmin-form">
        <input maxlength="30" placeholder="${t('tahminYaz')}" autocomplete="off" />
        <button type="submit">${t('tahminEt')}</button>
      </form>
    `;
    const form = this.kanalAlt.querySelector('form');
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

  kelimeBoyutu(boyut) {
    this.kelimeBoyut = boyut;
    return this.kelimeYazi.setFontSize(Math.round(boyut * yaziCarpani));
  }

  // Ekran döndürülünce her şey yeni düzene taşınır. Çizim kaybolmaz, çünkü tuvalin
  // kendisi değişmiyor; sadece ekrandaki yeri ve boyu değişiyor.
  duzenDegisti(dikey) {
    this.dikey = dikey;
    this.D = dikey ? DIKEY : YATAY;
    const D = this.D;
    yaziCarpani = D.yazi;
    const tg = TUVAL_G * D.olcek;
    const ty = TUVAL_Y_ * D.olcek;

    this.baslikYazi.setPosition(this.scale.width / 2, 110).setVisible(D.baslik);
    this.zemin.clear().fillStyle(0xfff4e6, 1).fillRoundedRect(D.tuvalX - 8, D.tuvalY - 8, tg + 16, ty + 16, 24);
    this.tuval.setPosition(D.tuvalX + tg / 2, D.tuvalY + ty / 2).setDisplaySize(tg, ty);

    const yerlestir = (yazi, konum, boyut) => yazi.setPosition(...konum).setFontSize(Math.round(boyut * yaziCarpani));
    yerlestir(this.turYazi, D.tur, 34);
    yerlestir(this.rolYazi, D.rol, 36);
    yerlestir(this.sureYazi, D.sure, 64);
    yerlestir(this.puanYazi, D.puan, 32);
    this.puanlariGoster();
    this.kelimeYazi.setPosition(...D.kelime).setWordWrapWidth(D.kelimeGenislik);
    this.kelimeBoyutu(this.kelimeBoyut || 54);

    const araclarGorunur = this.araclar.visible;
    this.araclar.destroy();
    this.araclariOlustur();
    this.araclar.setVisible(araclarGorunur);

    this.sonucYazi?.setPosition(this.tuval.x, this.tuval.y).setFontSize(Math.round(46 * yaziCarpani));
    this.formuYerlestir();
  }

  formuYerlestir() {
    this.listeyiYerlestir();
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

  tahminEkle(metin, benMi = true) {
    this.satirEkle(benMi ? t('sen') : this.partnerAdi, metin.slice(0, 30), benMi ? 'ben' : 'o');
  }

  // Sohbet kanalı gibi: "Ad: tahmin" satırları alt alta birikir, oyun boyunca silinmez.
  satirEkle(ad, metin, tur) {
    const govde = this.kanalGovde;
    if (!govde) return;
    const altta = govde.scrollHeight - govde.scrollTop - govde.clientHeight < 30;
    const s = document.createElement('div');
    s.className = `kanal-satir ${tur}`;
    if (ad) {
      const b = document.createElement('b');
      b.textContent = `${ad}:`;
      s.append(b, document.createTextNode(' '));
    }
    s.append(document.createTextNode(metin));
    govde.append(s);
    // Kullanıcı eski yazılara bakmak için yukarı kaydırmadıysa en alta in
    if (altta) govde.scrollTop = govde.scrollHeight;
  }

  bilgiSatiri(metin, tur = 'bilgi') {
    this.satirEkle(null, metin, tur);
  }

  // Listeyi oyun alanındaki kendi bölgesine oturt (tuvalin ve araçların üstüne binmez)
  listeyiYerlestir() {
    const kutu = this.listeKutu;
    if (!kutu || !this.game?.canvas) return;
    const k = this.game.canvas.getBoundingClientRect();
    const olcek = k.width / this.scale.width;
    const [x, y0, g, h] = this.D.liste;
    // Telefonda tahmin ederken araç çubuğu yok: kanal o boşluğu da kullanır
    const y = this.dikey && !this.benCizerim ? y0 - 225 : y0;
    if (this.dikey) this.puanYazi?.setY(this.D.puan[1] - (this.benCizerim ? 0 : 225));
    const ust = k.top + y * olcek;
    // Telefonda kanal ekranın en altına kadar uzanır (klavye açılınca da onun üstünde kalır)
    // Alt sınır: oyun odasının alt kenarı (telefonun alt çizgisinin üstünde kalır)
    const odaAlt = document.getElementById('oda')?.getBoundingClientRect().bottom || window.innerHeight;
    const alt = this.dikey || !h ? odaAlt - 10 : k.top + (y + h) * olcek;
    kutu.style.left = `${k.left + (x - g / 2) * olcek}px`;
    kutu.style.top = `${ust}px`;
    kutu.style.width = `${g * olcek}px`;
    kutu.style.height = `${Math.max(130, alt - ust)}px`;
    // Kutu boyu değişince en yeni yazılar görünür kalsın
    if (this.kanalGovde) this.kanalGovde.scrollTop = this.kanalGovde.scrollHeight;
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
      `${t('sen')}: ${ben}${ben > o ? ' ★' : ''}${this.D.puanTekSatir ? '   ·   ' : '\n'}${this.partnerAdi}: ${o}${o > ben ? ' ★' : ''}`,
    );
  }

  turBitti(bulundu, gecen = 0, tahminEden = null) {
    if (this.durum !== 'cizim') return;
    this.durum = 'ara';
    this.cizgiBitir();
    this.araclar.setVisible(false);
    this.dom.innerHTML = '';
      this.kanalAlt?.replaceChildren();
    this.kelimeYazi.setText(this.kelime[dil()]);

    sesCal(bulundu ? 'dogru' : 'yanlis');
    if (bulundu) this.bilinenTur++;
    this.bilgiSatiri(
      bulundu
        ? tahminEden === this.benimId
          ? t('kanalBildin', { kelime: this.kelime[dil()] })
          : t('kanalBildi', { ad: this.partnerAdi, kelime: this.kelime[dil()] })
        : t('sureDoldu', { kelime: this.kelime[dil()] }),
      bulundu ? 'dogru' : 'bilgi',
    );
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
      .text(this.tuval.x, this.tuval.y, satirlar.join('\n'), {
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
    this.listeKutu?.classList.add('gizle');
    this.sonucYazi?.destroy();
    this.dom.innerHTML = '';
      this.kanalAlt?.replaceChildren();
    const ben = this.puanlar[this.benimId];
    const o = this.puanlar[this.partnerId];
    const sonuc = ben === o ? t('berabere') : ben > o ? t('kazandin') : t('kazanan', { ad: this.partnerAdi });
    this.add
      .text(this.scale.width / 2, this.D.sonuc, sonuc, yaziStili(50, '#f4c2d7', true))
      .setOrigin(0.5)
      .setDepth(4000);
    const ozet = `${t('sen')}: ${ben} · ${this.partnerAdi}: ${o} · ${t('cizimBilinen', { n: this.bilinenTur, max: TUR_SAYISI })}`;
    kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () =>
      this.bittiBildir?.(Date.now() - this.baslangic, ozet, this.bilinenTur),
    );
  }

  update() {
    if (this.tuvalKirli) {
      this.doku.refresh();
      this.tuvalKirli = false;
    }
    if (this.durum !== 'cizim') return;

    const kalan = this.kalanSaniye();
    // Son 10 saniyede her saniye tik tak
    if (kalan <= 10 && kalan > 0 && kalan !== this.sonTik) {
      this.sonTik = kalan;
      sesCal('sayac');
    }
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
      this.tahminEkle(v.metin, false);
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
      x: Math.round(Phaser.Math.Clamp((p.worldX - this.D.tuvalX) / this.D.olcek, 0, TUVAL_G)),
      y: Math.round(Phaser.Math.Clamp((p.worldY - this.D.tuvalY) / this.D.olcek, 0, TUVAL_Y_)),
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
      const [x0, y, adim] = this.D.renkler;
      const x = x0 + i * adim;
      const renkSayi = Phaser.Display.Color.HexStringToColor(renk).color;
      const r = yaziCarpani; // dikey ekranda düğmeler de büyür
      const halka = this.add.circle(x, y, 32 * r).setStrokeStyle(5, 0xf4c2d7).setVisible(i === this.renk);
      const daire = this.add.circle(x, y, 24 * r, renkSayi).setStrokeStyle(2, 0xc8b6e2, 0.6);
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
      const [x0, y, adim] = this.D.kalin;
      const x = x0 + i * adim;
      const r = yaziCarpani;
      const halka = this.add.circle(x, y, 34 * r).setStrokeStyle(5, 0xf4c2d7).setVisible(i === this.kalin);
      const daire = this.add.circle(x, y, 30 * r, 0xfff4e6, 0.15).setStrokeStyle(2, 0xc8b6e2, 0.6);
      const nokta = this.add.circle(x, y, (k / 1.5) * r, 0xfff4e6);
      daire.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.kalin = i;
        kalinHalkalar.forEach((h, j) => h.setVisible(j === i));
      });
      kalinHalkalar.push(halka);
      this.araclar.add([halka, daire, nokta]);
    });

    const temizle = this.add
      .text(...this.D.temizle, t('temizle'), {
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

