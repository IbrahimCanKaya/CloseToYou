import Phaser from 'phaser';
import { t, dil } from '../dil.js';
import { TANIMA_SORULARI } from './sorular.js';
import { ozelSorulariListele } from '../ozelSorular.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';
import { sesCal } from '../ses.js';

const SORU_SAYISI = 10;
const GOSTERIM = 2600; // cevaplar açıldıktan sonra sonraki soruya geçmeden önceki süre (ms)
const OZEL_KISI_BASI = 3; // bir oyunda her kişinin kendi yazdığı sorulardan en fazla kaçı gelir

// "Beni ne kadar tanıyorsun?"
// Soru kimin hakkındaysa o kendi gerçek cevabını seçer, partneri onun ne seçeceğini tahmin eder.
// İkisi de cevaplayınca cevaplar açılır; aynıysa çiftin uyum puanı artar.
// Çift sırasındaki sorular id'si küçük olanın, tek sıradakiler büyük olanın hakkındadır.
//
// Soru listesini id'si küçük olan taraf (kurucu) hazırlar: hazır sorulara çiftin kendi yazdığı
// soruları karıştırır (kendi sorusu her zaman yazanın hakkındaki sıraya gelir) ve partnere gönderir.
//
// Mesajlar:
//  t_hazir {}                 sahnem açıldı, listeyi bekliyorum
//  t_liste {liste, cevaplar}  soru listesi (+ kurucunun o ana kadarki cevapları, geç gelen kaçırmasın)
//  t_cevap {i, s}             i. soruya verdiğim cevap (s: şık sırası)
//
// Arayüz HTML ile çizilir (yazılar her ekranda net, telefonda düğmeler rahat);
// Phaser sahnesi sadece sondaki kalp efekti için.
export class Tanima extends Phaser.Scene {
  constructor() {
    super('Tanima');
  }

  init(a) {
    this.kanal = a.kanal;
    this.benimId = a.benimId;
    this.partnerId = a.partnerId;
    this.partnerAdi = a.partnerAdi || '?';
    this.tohum = String(a.tohum);
    this.ciftId = a.ciftId;
    this.premium = !!a.premium; // kendi yazılan sorular sadece premium çiftte karışır
    this.bittiBildir = a.bitti;
  }

  create() {
    this.kucukId = this.benimId < this.partnerId ? this.benimId : this.partnerId;
    this.kurucu = this.kucukId === this.benimId;
    this.sorular = null;
    this.bekleyenCevaplar = {}; // liste gelmeden gelen partner cevapları
    this.simdiki = 0;
    this.bitti = false;
    this.kapandi = false;

    this.dom = document.createElement('div');
    this.dom.className = 'oyun-dom';
    document.getElementById('ekran').append(this.dom);
    this.dom.innerHTML = `<div class="kart tanima-kart"><p class="tanima-durum">${t('sorularHazirlaniyor')}</p></div>`;

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());

    if (this.kurucu) {
      this.listeHazirla();
    } else {
      // Liste gelene kadar ara ara iste (kurucu bizden önce gönderdiyse kaçırmayalım)
      this.kanal.gonder('t_hazir');
      this.istek = setInterval(() => this.kanal.gonder('t_hazir'), 2500);
    }
  }

  async listeHazirla() {
    let ozel = [];
    try {
      if (this.premium) ozel = await ozelSorulariListele(this.ciftId);
    } catch {
      /* özel sorular yüklenemezse sadece hazır sorularla oynanır */
    }
    if (this.kapandi) return;

    const r = new Phaser.Math.RandomDataGenerator([this.tohum]);
    const hazirlar = r.shuffle([...TANIMA_SORULARI.keys()]);
    const liste = new Array(SORU_SAYISI).fill(null);
    for (const kisi of [this.benimId, this.partnerId]) {
      const havuz = r.shuffle(ozel.filter((q) => q.yazan === kisi)).slice(0, OZEL_KISI_BASI);
      const yuvalar = r.shuffle([...Array(SORU_SAYISI).keys()].filter((i) => this.hakkinda(i) === kisi));
      havuz.forEach((q, k) => {
        if (yuvalar[k] !== undefined) liste[yuvalar[k]] = { tip: 'ozel', soru: q.soru, siklar: q.siklar };
      });
    }
    let h = 0;
    for (let i = 0; i < SORU_SAYISI; i++) if (!liste[i]) liste[i] = { tip: 'hazir', n: hazirlar[h++] };

    this.liste = liste;
    this.kanal.gonder('t_liste', { liste });
    this.basla(liste);
  }

  basla(liste) {
    if (this.sorular || !this.dom) return;
    clearInterval(this.istek);
    this.sorular = liste.map((q) =>
      q.tip === 'ozel'
        ? { ozel: true, metin: { sen: q.soru, o: q.soru, s: q.siklar } }
        : { ozel: false, hazir: TANIMA_SORULARI[q.n] },
    );
    this.cevaplar = this.sorular.map((_, i) => ({ ben: null, partner: this.bekleyenCevaplar[i] ?? null }));
    this.baslangic = Date.now();
    this.soruyuCiz();
    this.ikisiHazirMi();
  }

  temizle() {
    this.kapandi = true;
    clearTimeout(this.gecis);
    clearInterval(this.istek);
    this.dom?.remove();
    this.dom = null;
  }

  // Ekran dönünce HTML kendiliğinden yerleşir, yapacak bir şey yok
  duzenDegisti() {}

  // i. soru kimin hakkında?
  hakkinda(i) {
    return i % 2 === 0 ? this.kucukId : this.kucukId === this.benimId ? this.partnerId : this.benimId;
  }

  metin(i) {
    const q = this.sorular[i];
    return q.ozel ? q.metin : q.hazir[dil()];
  }

  soruyuCiz() {
    if (!this.dom) return;
    const i = this.simdiki;
    const benim = this.hakkinda(i) === this.benimId;
    const m = this.metin(i);
    const soru = benim ? m.sen : m.o.replaceAll('{ad}', this.partnerAdi);

    this.dom.innerHTML = `
      <div class="kart tanima-kart">
        <div class="tanima-ust">
          <span class="tanima-sira">${t('soruSira', { i: i + 1, n: SORU_SAYISI })}</span>
          <span class="tanima-puan">${t('uyum', { n: this.uyumSayisi() })}</span>
        </div>
        <div class="tanima-ilerleme">${this.sorular.map((_, k) => `<i class="${this.noktaSinifi(k)}"></i>`).join('')}</div>
        <p class="tanima-etiket ${benim ? 'sen' : 'o'}"></p>
        <h2 class="tanima-soru"></h2>
        <div class="tanima-siklar">
          ${m.s.map((_, k) => `<button class="tanima-sik" data-s="${k}"></button>`).join('')}
        </div>
        <p class="tanima-durum" aria-live="polite"></p>
      </div>
    `;
    // Metinler textContent ile (isimler kullanıcıdan geliyor)
    const ozel = this.sorular[i].ozel;
    this.dom.querySelector('.tanima-etiket').textContent = benim
      ? t(ozel ? 'senSorun' : 'senHakkinda')
      : t(ozel ? 'onunSorusu' : 'onunHakkinda', { ad: this.partnerAdi });
    this.dom.querySelector('.tanima-soru').textContent = soru;
    this.dom.querySelectorAll('.tanima-sik').forEach((btn) => {
      btn.textContent = m.s[btn.dataset.s];
      btn.onclick = () => this.cevapla(Number(btn.dataset.s));
    });
    this.durumuGuncelle();
  }

  noktaSinifi(k) {
    if (k === this.simdiki) return 'simdi';
    const c = this.cevaplar[k];
    if (k > this.simdiki || c.ben === null || c.partner === null) return '';
    return c.ben === c.partner ? 'dogru' : 'yanlis';
  }

  uyumSayisi() {
    return this.cevaplar.filter((c) => c.ben !== null && c.ben === c.partner).length;
  }

  cevapla(s) {
    const i = this.simdiki;
    if (this.bitti || this.cevaplar[i].ben !== null) return;
    this.cevaplar[i].ben = s;
    this.kanal.gonder('t_cevap', { i, s });
    this.dom.querySelectorAll('.tanima-sik').forEach((btn) => {
      btn.disabled = true;
      btn.classList.toggle('secili', Number(btn.dataset.s) === s);
    });
    this.durumuGuncelle();
    this.ikisiHazirMi();
  }

  mesajAl(tip, veri) {
    if (tip === 't_hazir') {
      // Partner listeyi istiyor: listeyi ve şimdiye kadarki cevaplarımı gönder
      if (this.kurucu && this.liste) {
        const cevaplar = this.cevaplar ? this.cevaplar.map((c) => c.ben) : [];
        this.kanal.gonder('t_liste', { liste: this.liste, cevaplar });
      }
      return;
    }
    if (tip === 't_liste') {
      if (this.kurucu) return;
      (veri.cevaplar || []).forEach((s, i) => {
        if (s !== null && s !== undefined && this.bekleyenCevaplar[i] === undefined) this.bekleyenCevaplar[i] = s;
      });
      if (!this.sorular) return this.basla(veri.liste);
      // Liste zaten vardı: sadece kaçırdığımız cevapları ekle
      Object.entries(this.bekleyenCevaplar).forEach(([i, s]) => {
        if (this.cevaplar[i] && this.cevaplar[i].partner === null) this.cevaplar[i].partner = s;
      });
      this.durumuGuncelle();
      this.ikisiHazirMi();
      return;
    }
    if (tip !== 't_cevap' || this.bitti) return;
    if (!this.sorular) {
      this.bekleyenCevaplar[veri.i] = veri.s;
      return;
    }
    const c = this.cevaplar[veri.i];
    if (!c || c.partner !== null) return;
    c.partner = veri.s;
    if (veri.i === this.simdiki) {
      this.durumuGuncelle();
      this.ikisiHazirMi();
    }
  }

  durumuGuncelle() {
    const kutu = this.dom?.querySelector('.tanima-durum');
    if (!kutu) return;
    const c = this.cevaplar[this.simdiki];
    if (c.ben === null) kutu.textContent = c.partner !== null ? t('partnerCevapladi', { ad: this.partnerAdi }) : '';
    else if (c.partner === null) kutu.textContent = t('partnerBekleniyorKisa', { ad: this.partnerAdi });
  }

  // İkimiz de cevapladıysak cevapları aç, biraz bekleyip sonraki soruya geç
  ikisiHazirMi() {
    if (!this.sorular) return;
    const i = this.simdiki;
    const c = this.cevaplar[i];
    if (c.ben === null || c.partner === null || this.gecis) return;

    const benim = this.hakkinda(i) === this.benimId;
    const gercek = benim ? c.ben : c.partner; // soru kimin hakkındaysa onun cevabı doğrudur
    const tahmin = benim ? c.partner : c.ben;
    const bildi = gercek === tahmin;

    this.dom.querySelectorAll('.tanima-sik').forEach((btn) => {
      const s = Number(btn.dataset.s);
      btn.classList.toggle('gercek', s === gercek);
      btn.classList.toggle('yanlis-tahmin', s === tahmin && !bildi);
    });
    const kutu = this.dom.querySelector('.tanima-durum');
    sesCal(bildi ? 'dogru' : 'yanlis');
    kutu.classList.add(bildi ? 'iyi' : 'kotu');
    if (bildi) kutu.textContent = benim ? t('seniBildi', { ad: this.partnerAdi }) : t('bildin');
    else kutu.textContent = benim ? t('seniBilemedi', { ad: this.partnerAdi }) : t('bilemedin');
    this.dom.querySelector('.tanima-puan').textContent = t('uyum', { n: this.uyumSayisi() });
    this.dom.querySelectorAll('.tanima-ilerleme i')[i].className = bildi ? 'dogru' : 'yanlis';

    this.gecis = setTimeout(() => {
      this.gecis = null;
      if (!this.dom) return;
      if (i + 1 >= SORU_SAYISI) return this.sonuc();
      this.simdiki = i + 1;
      sesCal('tur');
      this.soruyuCiz();
      // Partner bu soruyu bizden önce cevapladıysa durumu göster
      this.ikisiHazirMi();
    }, GOSTERIM);
  }

  sonuc() {
    this.bitti = true;
    const toplam = this.uyumSayisi();
    // Kim kimi ne kadar bildi: soru partnerim hakkındaysa tahmin eden bendim
    let benBildim = 0;
    let oBildi = 0;
    this.cevaplar.forEach((c, i) => {
      if (c.ben !== c.partner) return;
      if (this.hakkinda(i) === this.benimId) oBildi++;
      else benBildim++;
    });
    const yari = SORU_SAYISI / 2;
    const yorum =
      toplam === SORU_SAYISI ? t('yorum10') : toplam >= 7 ? t('yorum7') : toplam >= 4 ? t('yorum4') : t('yorum0');

    this.dom.innerHTML = `
      <div class="kart tanima-kart tanima-sonuc">
        <p class="tanima-etiket">${t('uyumunuz')}</p>
        <div class="tanima-buyuk">${toplam}<small>/${SORU_SAYISI}</small></div>
        <h2></h2>
        <p class="alt" id="tanimaDetay"></p>
      </div>
    `;
    this.dom.querySelector('h2').textContent = yorum;
    this.dom.querySelector('#tanimaDetay').textContent = t('tanimaDetay', {
      ad: this.partnerAdi,
      a: benBildim,
      b: oBildi,
      n: yari,
    });

    const ozet = t('tanimaOzet', { n: toplam, max: SORU_SAYISI });
    // Sonuç biraz okunsun, sonra kart kalkar ve kalpler birleşir
    bekle(this, 3200, () => {
      this.dom?.querySelector('.tanima-kart')?.classList.add('gizle');
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () =>
        this.bittiBildir?.(Date.now() - this.baslangic, ozet, toplam),
      );
    });
  }
}
