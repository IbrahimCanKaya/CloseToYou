import Phaser from 'phaser';
import { t, dil } from '../dil.js';
import { sesCal } from '../ses.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';
import * as Y from './yolcuUret.js';

// İki Yolcu
// Her biriniz bir karakteri yönetir: Pembe pembe sudan geçer, Mavi mavi sudan. Mor bataklık ikisini de geri yollar.
// Düğmelere basıp kapıları birbirinize açın, kaldıraçları çekin, asansörü çalıştırın; ikiniz de kendi kapınıza varınca bölüm biter.
//
// Her oyuncu kendi karakterinin fiziğini hesaplar ve konumunu saniyede ~20 kez gönderir; partnerin karakteri yumuşatılarak çizilir.
// Düğme ve asansörler iki taraftaki konumlardan yerelde hesaplanır. Kaldıraç ve elmaslar mesajla bildirilir.
// Mesajlar:
//  y_hazir                          hazırım
//  y_d {x,y,vx,vy,yon,o,k,n}        karakterimin durumu (o: ölü, k: kapıda)
//  y_kol {ch, v, n}                 kaldıraç çevrildi
//  y_elmas {i}                      elmas alındı
//  y_kutu {l:[[i,x,y],...], n}      ittiğim kutuların konumu (itilirken saniyede ~20 kez)
//  y_yandi {n}                      yandım: ikimiz de kısa süre sonra bölüme baştan başlarız (n: sıfırlama sayacı)
//  y_bitti {sure,e,o}               ikimiz de kapıdayız (ev sahibi; onay gelene kadar tekrarlanır)
//  y_tamam                          y_bitti alındı
const GONDERIM_MS = 50;
const ADIM = 1 / 120;
const GECIKME_MS = 110; // partner çizimi bu kadar geriden, yumuşak olsun diye

export class Yolcu extends Phaser.Scene {
  constructor() {
    super('Yolcu');
  }

  init(a) {
    this.kanal = a.kanal;
    this.benimId = a.benimId;
    this.partnerId = a.partnerId;
    this.partnerAdi = a.partnerAdi || '?';
    this.tohum = String(a.tohum);
    // Bölüm numarası tohumun içinde (numara * 1e9 + rastgele)
    this.seviye = Y.tohumdanSeviye(this.tohum);
    this.bittiBildir = a.bitti;
  }

  create() {
    this.bolum = Y.bolumSec(this.tohum, this.seviye);
    this.d = Y.bolumKur(this.bolum);
    this.dur = Y.yeniDurum(this.d);
    this.evSahibi = this.benimId < this.partnerId;
    this.benimRenk = this.evSahibi ? 'pembe' : 'mavi';
    this.partnerRenk = this.evSahibi ? 'mavi' : 'pembe';
    this.ben = Y.yeniOyuncu(this.d, this.benimRenk);
    this.partner = { ...Y.yeniOyuncu(this.d, this.partnerRenk), kapida: false };
    this.partnerTampon = [];
    this.durum = 'hazirlik';
    this.partnerHazir = false;
    this.cevapVerildi = false;
    this.girdi = { sol: false, sag: false, zipla: false };
    this.olum = 0;
    this.bastanNo = 0; // kaç kez baştan başlandı (iki tarafta aynı)
    this.sifirlama = 0; // baştan başlamaya kalan süre
    this.kolSurum = { e: 0, f: 0 };
    this.kutuBen = {}; // ittiğim kutular: i → son itme anı
    this.kutuGelen = {}; // partnerin ittiği kutular: i → son mesaj anı
    this.kutuNo = 0;
    this.kutuGelenNo = -1;
    this.durumNo = 0;
    this.gelenNo = -1;
    this.kapidaSure = 0;

    this.dom = document.createElement('div');
    this.dom.className = 'oyun-dom yolcu-dom';
    document.getElementById('ekran').append(this.dom);

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());
    this.tusDinleyici = (e) => this.tus(e);
    window.addEventListener('keydown', this.tusDinleyici);
    window.addEventListener('keyup', this.tusDinleyici);
    this.odakKaybi = () => (this.girdi = { sol: false, sag: false, zipla: false });
    window.addEventListener('blur', this.odakKaybi);

    this.hazirlikGoster();
  }

  temizle() {
    this.zamanlayicilariDurdur();
    window.removeEventListener('keydown', this.tusDinleyici);
    window.removeEventListener('keyup', this.tusDinleyici);
    window.removeEventListener('blur', this.odakKaybi);
    this.dinlemeyiBirak?.();
    this.dinlemeyiBirak = null;
    this.cizer?.yokEt();
    this.cizer = null;
    this.dom?.remove();
    this.dom = null;
  }

  zamanlayicilariDurdur() {
    clearInterval(this.hazirSinyali);
    clearInterval(this.saat);
    clearInterval(this.bittiSinyali);
    clearTimeout(this.gecikme);
    clearTimeout(this.bilgiZamani);
    cancelAnimationFrame(this.dongu);
  }

  duzenDegisti() {}

  // ------------------------------------------------------------ hazırlık

  hazirlikGoster() {
    const ad = this.bolum.ad[dil() === 'en' ? 1 : 0] || this.bolum.ad[0];
    this.dom.innerHTML = `
      <div class="kart lab-giris">
        <p class="tanima-etiket">${t('oyunYolcu')} · ${t('yolcuBolumNo', { n: this.seviye })}</p>
        <div class="yolcu-rol ${this.benimRenk}"><i></i></div>
        <h2>${t(this.benimRenk === 'pembe' ? 'yolcuSenPembe' : 'yolcuSenMavi')}</h2>
        <p class="alt yolcu-bolum"></p>
        ${this.yeniHtml()}
        <p class="alt kucuk yolcu-hedef">${this.hedefYazi()}</p>
        <ul class="kayik-kurallar">
          <li>${t(this.benimRenk === 'pembe' ? 'yolcuKuralPembe' : 'yolcuKuralMavi')}</li>
          <li>${t('yolcuKural2')}</li>
          <li>${t('yolcuKural3')}</li>
        </ul>
        <p class="alt kucuk yolcu-tuslar">${matchMedia('(pointer: coarse)').matches ? t('yolcuTusTel') : t('yolcuTusPc')}</p>
        <p class="bekleniyor lab-bekle">${t('labHazirlaniyor', { ad: this.partnerAdi })}</p>
      </div>`;
    this.dom.querySelector('.yolcu-bolum').textContent = `“${ad}” · ${t('yolcuPartnerRenk', { ad: this.partnerAdi, renk: t(this.partnerRenk === 'pembe' ? 'yolcuPembe' : 'yolcuMavi') })}`;
    const gonder = () => this.kanal.gonder('y_hazir', {});
    gonder();
    this.hazirSinyali = setInterval(gonder, 1500);
  }

  // Yıldız şartları: ⭐⭐ hedef sürenin 1,6 katı + elmasların yarısı, ⭐⭐⭐ hedef süre + tüm elmaslar + en fazla 2 yanma
  yildizTavani() {
    return this.seviye <= 4 ? 1 : this.seviye <= 10 ? 2 : 3;
  }

  hedefYazi() {
    const tavan = this.yildizTavani();
    const s3 = sureYazi(this.bolum.par * 1000);
    const s2 = sureYazi(this.bolum.par * 1600);
    if (tavan === 1) return t('yolcuHedefTek');
    if (tavan === 2) return t('yolcuHedef2', { s: s2 });
    return t('yolcuHedef3', { s: s3 });
  }

  yildizSartlariHtml() {
    const tavan = this.yildizTavani();
    const s3 = sureYazi(this.bolum.par * 1000);
    const s2 = sureYazi(this.bolum.par * 1600);
    const satir = [];
    if (tavan >= 2) satir.push(`<li><span>★★</span><strong>${t('yolcuSart2', { s: s2 })}</strong></li>`);
    if (tavan >= 3) satir.push(`<li><span>★★★</span><strong>${t('yolcuSart3', { s: s3 })}</strong></li>`);
    const not = tavan < 3 ? `<p class="alt kucuk">${t('yolcuTavan', { n: tavan, b: tavan === 1 ? 5 : 11 })}</p>` : '';
    return `<ul class="lab-turlar yolcu-sartlar">${satir.join('')}</ul>${not}`;
  }

  // Bu bölümde ilk kez gelen düzenekler
  yeniHtml() {
    const l = this.bolum.yeni || [];
    if (!l.length) return '';
    return `<div class="yolcu-yeni"><strong>${t('yolcuYeniBaslik')}</strong>${l.map((a) => `<span>${t('yolcuYeni_' + a)}</span>`).join('')}</div>`;
  }

  baslatKontrol() {
    if (this.durum !== 'hazirlik' || !this.partnerHazir) return;
    this.durum = 'sayim';
    clearInterval(this.hazirSinyali);
    this.oyunEkrani();
    const yazi = this.dom.querySelector('.yolcu-sayim');
    const adimlar = ['3', '2', '1', t('yolcuBasla')];
    let i = 0;
    const say = () => {
      if (!this.dom) return;
      yazi.textContent = adimlar[i];
      yazi.classList.remove('vur');
      void yazi.offsetWidth;
      yazi.classList.add('vur');
      sesCal(i < 3 ? 'sayac' : 'tur');
      i++;
      if (i < adimlar.length) this.gecikme = setTimeout(say, 800);
      else {
        this.gecikme = setTimeout(() => yazi.classList.add('gizle'), 700);
        this.oyunuBaslat();
      }
    };
    this.gecikme = setTimeout(say, 400);
  }

  async oyunEkrani() {
    const n = this.d.elmas.filter((e) => e.renk === this.benimRenk).length;
    const toplam = this.d.elmas.length;
    const dokunmatik = matchMedia('(pointer: coarse)').matches;
    this.dom.innerHTML = `
      <div class="yolcu-oyun ${dokunmatik ? 'dokunmatik' : ''}">
        <div class="yolcu-sahne"></div>
        <div class="yolcu-hud">
          <div class="lab-ust">
            <span class="lab-etiket"><b class="yolcu-nokta ${this.benimRenk}"></b> ${t('yolcuBolumNo', { n: this.seviye })} · 💎 <b class="yolcu-elmas">0/${toplam}</b></span>
            <span class="lab-sure">0:00</span>
          </div>
        </div>
        <p class="lab-bilgi yolcu-bilgi" aria-live="polite"></p>
        <div class="yolcu-sayim kayik-sayim" aria-live="assertive"></div>
        <div class="yolcu-tuslar-alan">
          <div class="yolcu-yon">
            <button class="yolcu-tus" data-t="sol" aria-label="${t('yolcuSol')}">◀</button>
            <button class="yolcu-tus" data-t="sag" aria-label="${t('yolcuSag')}">▶</button>
          </div>
          <div class="yolcu-sag-tuslar">
            <button class="yolcu-tus yolcu-eylem" data-t="eylem" hidden>✋</button>
            <button class="yolcu-tus yolcu-zipla" data-t="zipla" aria-label="${t('yolcuZipla')}">⤒</button>
          </div>
        </div>
      </div>`;
    this.elmasToplam = toplam;
    this.benimElmasSayisi = n;
    const { cizerKur } = await import('./yolcuCiz.js');
    if (!this.dom) return;
    this.cizer = cizerKur(this.dom.querySelector('.yolcu-sahne'), this.d);
    this.cizimDongusu();
    // Dokunmatik tuşlar: çoklu dokunuş, parmak kayınca bırakılır
    this.dom.querySelectorAll('.yolcu-tus').forEach((b) => {
      const ad = b.dataset.t;
      const bas = (e) => {
        e.preventDefault();
        b.setPointerCapture?.(e.pointerId);
        b.classList.add('basili');
        if (ad === 'eylem') this.kaldiracCek();
        else this.girdi[ad] = true;
      };
      const birak = () => {
        b.classList.remove('basili');
        if (ad !== 'eylem') this.girdi[ad] = false;
      };
      b.addEventListener('pointerdown', bas);
      b.addEventListener('pointerup', birak);
      b.addEventListener('pointercancel', birak);
      b.addEventListener('lostpointercapture', birak);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  // Sayım sırasında da sahne çizilsin
  cizimDongusu() {
    let son = performance.now();
    let birikim = 0;
    const kare = (an) => {
      if (!this.dom || !this.cizer) return;
      const dt = Math.min(0.05, (an - son) / 1000);
      son = an;
      if (this.durum === 'oyun') {
        birikim += dt;
        while (birikim >= ADIM) {
          this.fizikAdimi(ADIM);
          birikim -= ADIM;
        }
        const simdi = Date.now();
        if (simdi - (this.sonGonderim || 0) >= GONDERIM_MS) {
          this.sonGonderim = simdi;
          this.durumGonder();
        }
      }
      this.partnerGuncelle();
      if (this.ben.ezil) this.ben.ezil = Math.max(0, this.ben.ezil - dt * 4);
      const yakinKol = this.durum === 'oyun' && this.ben.olum <= 0 ? Y.kaldiracYakin(this.d, this.ben) : null;
      const eylem = this.dom.querySelector('.yolcu-eylem');
      if (eylem) eylem.hidden = !yakinKol;
      this.cizer.ciz({
        dur: this.dur,
        ben: { ...this.ben, kapida: Y.kapida(this.d, this.ben) },
        partner: this.partnerGorunum,
        benAd: t('sen'),
        partnerAd: this.partnerAdi,
        an,
        dt,
        yakinKol,
      });
      this.dongu = requestAnimationFrame(kare);
    };
    this.dongu = requestAnimationFrame(kare);
  }

  oyunuBaslat() {
    this.durum = 'oyun';
    this.baslangic = Date.now();
    this.saat = setInterval(() => this.saatYaz(), 500);
  }

  saatYaz() {
    const el = this.dom?.querySelector('.lab-sure');
    if (el && this.durum === 'oyun') el.textContent = sureYazi(Date.now() - this.baslangic);
  }

  // ------------------------------------------------------------ fizik

  fizikAdimi(dt) {
    const p = this.partnerGorunum;
    const ikimiz = [this.ben, p && !p.olu ? p : null];
    Y.dugmeleriHesapla(this.d, this.dur, ikimiz);
    const hareket = Y.govdeAdimi(this.d, this.dur, dt, ikimiz, [this.ben]);
    Y.kutuAdimi(this.d, this.dur, dt);
    Y.cokenAdimi(this.d, this.dur, dt, ikimiz);
    // Biri yandı: kısa bir bekleyişten sonra ikimiz de bölüme baştan başlarız
    if (this.sifirlama > 0) {
      if (this.ben.olum > 0) this.ben.olum -= dt;
      this.sifirlama -= dt;
      if (this.sifirlama <= 0) this.bastanBasla();
      return;
    }
    const r = Y.oyuncuAdimi(this.d, this.dur, this.ben, this.girdi, dt, hareket);
    if (!r) return;
    if (r.zipladi) sesCal('tik');
    if (r.itilen >= 0) this.kutuBen[r.itilen] = performance.now();
    if (r.indi) this.ben.ezil = 1;
    if (r.olum) {
      this.olum++;
      sesCal('carp');
      navigator.vibrate?.(60);
      this.cizer?.olumEfekti(this.ben);
      this.bilgi(t('yolcuOldun'), 1800);
      this.durumGonder();
      this.kanal.gonder('y_yandi', { n: ++this.bastanNo });
      this.sifirlama = 1.2;
      return;
    }
    for (const i of Y.elmasAl(this.d, this.dur, this.ben)) this.elmasAlindi(i, true);
    // İkimiz de kapıdaysak (ev sahibi karar verir)
    if (this.evSahibi && Y.kapida(this.d, this.ben) && this.partnerGorunum?.kapida) {
      this.kapidaSure += dt;
      if (this.kapidaSure > 0.35) this.bitti();
    } else this.kapidaSure = 0;
    if (Y.kapida(this.d, this.ben) && !this.kapidaBildirildi) {
      this.kapidaBildirildi = true;
      sesCal('yildiz');
      if (!this.partnerGorunum?.kapida) this.bilgi(t('yolcuKapida', { ad: this.partnerAdi }), 2400);
    } else if (!Y.kapida(this.d, this.ben)) this.kapidaBildirildi = false;
  }

  durumGonder() {
    const b = this.ben;
    this.kanal.gonder('y_d', {
      n: ++this.durumNo,
      x: +b.x.toFixed(3),
      y: +b.y.toFixed(3),
      vx: +b.vx.toFixed(2),
      vy: +b.vy.toFixed(2),
      yon: b.yon,
      yer: b.yerde ? 1 : 0,
      o: b.olum > 0 ? 1 : 0,
      k: Y.kapida(this.d, b) ? 1 : 0,
    });
    // İttiğim kutular (itmeyi bıraktıktan sonra bir süre daha: düşüşü de bitsin)
    const simdi = performance.now();
    const l = [];
    for (const i in this.kutuBen) {
      if (simdi - this.kutuBen[i] > 900) continue;
      const k = this.dur.kutu[i];
      l.push([+i, +k.x.toFixed(3), +k.y.toFixed(3)]);
    }
    if (l.length) this.kanal.gonder('y_kutu', { l, n: ++this.kutuNo });
  }

  // Gelen durumları biraz geriden oynatarak partneri yumuşak çiz
  partnerGuncelle() {
    const l = this.partnerTampon;
    if (!l.length) {
      this.partnerGorunum = this.partner;
      return;
    }
    const hedef = performance.now() - GECIKME_MS;
    while (l.length > 2 && l[1].an <= hedef) l.shift();
    const a = l[0];
    const b = l[1] || l[0];
    let k = b.an === a.an ? 1 : (hedef - a.an) / (b.an - a.an);
    k = Math.max(0, Math.min(1, k));
    // Işınlanma (yeniden doğma) ise ara değer alma
    const uzak = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 3;
    const s = uzak ? b : null;
    this.partnerGorunum = {
      renk: this.partnerRenk,
      x: s ? s.x : a.x + (b.x - a.x) * k,
      y: s ? s.y : a.y + (b.y - a.y) * k,
      vx: b.vx,
      vy: b.vy,
      yon: b.yon,
      yerde: !!b.yer,
      olum: b.o ? 0.6 : 0,
      olu: !!b.o,
      kapida: !!b.k,
      ezil: 0,
    };
  }

  // ------------------------------------------------------------ girdi

  tus(e) {
    if (e.target?.closest?.('input, textarea')) return;
    const bas = e.type === 'keydown';
    const k = e.code;
    let ad = null;
    if (k === 'ArrowLeft' || k === 'KeyA') ad = 'sol';
    else if (k === 'ArrowRight' || k === 'KeyD') ad = 'sag';
    else if (k === 'ArrowUp' || k === 'KeyW' || k === 'Space') ad = 'zipla';
    else if ((k === 'KeyE' || k === 'ArrowDown' || k === 'KeyS' || k === 'Enter') && bas && !e.repeat) {
      if (this.durum === 'oyun') {
        e.preventDefault();
        this.kaldiracCek();
      }
      return;
    }
    if (!ad) return;
    if (this.durum !== 'oyun' && this.durum !== 'sayim') return;
    e.preventDefault();
    this.girdi[ad] = bas;
  }

  kaldiracCek() {
    if (this.durum !== 'oyun' || this.ben.olum > 0) return;
    const ch = Y.kaldiracYakin(this.d, this.ben);
    if (!ch) return;
    this.dur.kaldirac[ch] = !this.dur.kaldirac[ch];
    // Sürüm: iki taraf aynı anda çekerse büyük sürüm kazanır (ev sahibi tek sayılar)
    this.kolSurum[ch] = (Math.floor(this.kolSurum[ch] / 2) + 1) * 2 + (this.evSahibi ? 1 : 0);
    const n = this.kolSurum[ch];
    sesCal('tik');
    const gonder = () => this.kanal.gonder('y_kol', { ch, v: this.dur.kaldirac[ch] ? 1 : 0, n });
    gonder();
    setTimeout(gonder, 300);
    setTimeout(gonder, 900);
  }

  // Bölümü baştan kur: karakterler, düğmeler, kutular, elmaslar (süre işlemeye devam eder)
  bastanBasla() {
    this.sifirlama = 0;
    this.dur = Y.yeniDurum(this.d);
    this.ben = Y.yeniOyuncu(this.d, this.benimRenk);
    this.girdi = { sol: false, sag: false, zipla: false };
    this.kutuBen = {};
    this.kapidaSure = 0;
    this.kapidaBildirildi = false;
    this.partnerTampon = [];
    this.partner = { ...Y.yeniOyuncu(this.d, this.partnerRenk), kapida: false };
    this.partnerGorunum = this.partner;
    const el = this.dom?.querySelector('.yolcu-elmas');
    if (el) el.textContent = `0/${this.elmasToplam}`;
    this.durumGonder();
  }

  elmasAlindi(i, benden) {
    if (this.dur.alinan.has(i)) return;
    this.dur.alinan.add(i);
    sesCal('nilufer');
    const el = this.dom?.querySelector('.yolcu-elmas');
    if (el) el.textContent = `${this.dur.alinan.size}/${this.elmasToplam}`;
    if (benden) {
      this.kanal.gonder('y_elmas', { i });
      setTimeout(() => this.kanal.gonder('y_elmas', { i }), 500);
    }
  }

  bilgi(metin, sure = 1500) {
    const el = this.dom?.querySelector('.lab-bilgi');
    if (!el) return;
    el.textContent = metin;
    el.classList.add('gorunur');
    clearTimeout(this.bilgiZamani);
    this.bilgiZamani = setTimeout(() => el.classList.remove('gorunur'), sure);
  }

  // ------------------------------------------------------------ bitiş

  bitti(gelen) {
    if (this.durum !== 'oyun') return;
    this.durum = 'bitiyor';
    this.girdi = { sol: false, sag: false, zipla: false };
    clearInterval(this.saat);
    if (gelen) this.sonuc = gelen;
    else {
      this.sonuc = { sure: Date.now() - this.baslangic, e: this.dur.alinan.size, o: this.olum, po: this.partnerOlum || 0 };
      this.bittiOnay = false;
      const gonder = () => this.kanal.gonder('y_bitti', this.sonuc);
      gonder();
      let kalan = 12;
      this.bittiSinyali = setInterval(() => (--kalan > 0 && !this.bittiOnay ? gonder() : clearInterval(this.bittiSinyali)), 1200);
    }
    sesCal('imha');
    const el = this.dom?.querySelector('.lab-sure');
    if (el) el.textContent = sureYazi(this.sonuc.sure);
    this.bilgi(t('yolcuVardiniz'), 2600);
    this.gecikme = setTimeout(() => this.sonucGoster(), 2600);
  }

  sonucGoster() {
    this.durum = 'son';
    cancelAnimationFrame(this.dongu);
    const { sure, e } = this.sonuc;
    const olum = (this.sonuc.o || 0) + (this.sonuc.po || 0);
    // Sunucu yıldızı bölüm numarasına göre sınırlar; ekranda da aynısı görünsün
    const hamPerf = Y.performans(this.bolum, sure, e, this.elmasToplam, olum);
    const perf = Math.min(this.yildizTavani(), hamPerf);
    this.cizer?.yokEt();
    this.cizer = null;
    this.dom.innerHTML = `
      <div class="kart tanima-kart tanima-sonuc lab-sonuc">
        <p class="tanima-etiket">${t('yolcuSonucBaslik')}</p>
        <div class="tanima-buyuk lab-toplam">${sureYazi(sure)}</div>
        <p class="alt yolcu-bolum"></p>
        <ul class="lab-turlar">
          <li><span>${t('yolcuElmasSatir')}</span><strong>${e}/${this.elmasToplam}</strong></li>
          <li><span>${t('yolcuOlumSatir')}</span><strong>${olum}</strong></li>
        </ul>
        <p class="kayik-performans" aria-label="${t('kayikPerformans', { n: perf })}">${'★'.repeat(perf)}<span>${'★'.repeat(3 - perf)}</span></p>
        <p class="alt">${hamPerf > perf ? t('yolcuYorumTavan') : t('yolcuYorum' + perf)}</p>
        ${this.yildizSartlariHtml()}
      </div>`;
    this.dom.querySelector('.yolcu-bolum').textContent = `“${this.bolum.ad[dil() === 'en' ? 1 : 0] || this.bolum.ad[0]}” · ${t('yolcuBolumNo', { n: this.seviye })}`;
    const ozet = t('yolcuOzetB', { b: this.seviye, sure: sureYazi(sure), e, n: this.elmasToplam });
    bekle(this, 3600, () => {
      this.dom?.querySelector('.lab-sonuc')?.classList.add('gizle');
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () => this.bittiBildir?.(sure, ozet, perf));
    });
  }

  // ------------------------------------------------------------ mesajlar

  mesajAl(tip, veri) {
    if (!tip.startsWith('y_')) return;
    if (tip === 'y_hazir') {
      this.partnerHazir = true;
      if (!this.cevapVerildi) {
        this.cevapVerildi = true;
        this.kanal.gonder('y_hazir', {});
      }
      this.baslatKontrol();
    } else if (tip === 'y_d') {
      if (veri.n <= this.gelenNo) return;
      // Partner yeniden doğduysa ölüm sayısını tut
      if (veri.o && !this.partnerOluyordu) {
        this.partnerOlum = (this.partnerOlum || 0) + 1;
        this.cizer?.olumEfekti({ ...this.partnerGorunum, renk: this.partnerRenk });
      }
      this.partnerOluyordu = !!veri.o;
      this.gelenNo = veri.n;
      this.partnerTampon.push({ ...veri, an: performance.now() });
      if (this.partnerTampon.length > 30) this.partnerTampon.shift();
    } else if (tip === 'y_kol') {
      if (!(veri.ch in this.kolSurum) || veri.n <= this.kolSurum[veri.ch]) return;
      this.kolSurum[veri.ch] = veri.n;
      if (this.dur.kaldirac[veri.ch] !== !!veri.v) {
        this.dur.kaldirac[veri.ch] = !!veri.v;
        sesCal('tik');
      }
    } else if (tip === 'y_yandi') {
      // Partner yandı: ben de baştan başlarım (ikimiz aynı anda yandıysak bir kez)
      if (veri.n <= this.bastanNo || this.durum !== 'oyun') return;
      this.bastanNo = veri.n;
      if (this.sifirlama <= 0) this.sifirlama = 1.0;
      this.girdi = { sol: false, sag: false, zipla: false };
      this.bilgi(t('yolcuPartnerYandi', { ad: this.partnerAdi }), 1800);
    } else if (tip === 'y_kutu') {
      if (veri.n <= this.kutuGelenNo || this.sifirlama > 0) return;
      this.kutuGelenNo = veri.n;
      const simdi = performance.now();
      for (const [i, x, y] of veri.l || []) {
        const k = this.dur.kutu[i];
        // Aynı kutuyu ben de az önce ittiysem benimki geçerli
        if (!k || simdi - (this.kutuBen[i] || -1e9) < 300) continue;
        k.x = x;
        k.y = y;
        k.vy = 0;
      }
    } else if (tip === 'y_elmas') {
      if (this.sifirlama <= 0) this.elmasAlindi(veri.i, false);
    } else if (tip === 'y_bitti') {
      this.kanal.gonder('y_tamam', {});
      if (this.durum === 'oyun') this.bitti(veri);
    } else if (tip === 'y_tamam') {
      this.bittiOnay = true;
    }
  }
}

function sureYazi(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
