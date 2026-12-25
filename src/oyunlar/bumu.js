import Phaser from 'phaser';
import { t, dil } from '../dil.js';
import { BUMU_SORULARI } from './bumuSorulari.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';
import { sesCal } from '../ses.js';

const TUR_SAYISI = 10;
const GOSTERIM = 2200;

// Seçeneğin başındaki emojinin 3D görseli (public/bumu, Microsoft Fluent Emoji, MIT lisansı)
function gorselAdresi(emoji) {
  const kod = [...emoji]
    .map((h) => h.codePointAt(0))
    .filter((k) => k !== 0xfe0f)
    .map((k) => k.toString(16))
    .join('-');
  return `/bumu/${kod}.webp`;
} // cevaplar açıldıktan sonra sonraki tura geçmeden önceki süre (ms)

// "Bu mu şu mu?"
// Her turda iki seçenek çıkar. İkisi de birbirini görmeden seçer; ikisi de seçince
// seçimler aynı anda açılır. Aynı şeyi seçtilerse uyum puanı artar.
//
// Soru listesi ortak tohumdan iki tarafta da aynı üretilir; liste için mesaj gerekmez.
//
// Mesajlar:
//  b_secim {i, s}        i. turda seçtiğim seçenek (s: 0 ya da 1)
//  b_hazir {}            sahnem açıldı (partner kaçırdığım seçimleri yeniden göndersin)
//  b_tumu {secimler}     şimdiye kadarki bütün seçimlerim (kaybolan mesajlara karşı)
//
// Arayüz HTML ile çizilir; Phaser sahnesi sadece sondaki kalp efekti için.
export class BuMu extends Phaser.Scene {
  constructor() {
    super('BuMu');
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
    const r = new Phaser.Math.RandomDataGenerator([this.tohum]);
    // Seçeneklerin sırası da karışsın (hep aynı taraf solda olmasın)
    this.sorular = r
      .shuffle([...BUMU_SORULARI.keys()])
      .slice(0, TUR_SAYISI)
      .map((n) => ({ n, ters: r.frac() < 0.5 }));
    this.secimler = this.sorular.map(() => ({ ben: null, partner: null }));
    // Bu oyunun görsellerini baştan yükle: turlar arasında beklenmesin
    this.onYukleme = this.sorular.flatMap((_, i) =>
      this.secenekler(i).map((s) => {
        const img = new Image();
        img.src = gorselAdresi(s.split(' ')[0]);
        return img;
      }),
    );
    this.simdiki = 0;
    this.bitti = false;
    this.baslangic = Date.now();

    this.dom = document.createElement('div');
    this.dom.className = 'oyun-dom';
    document.getElementById('ekran').append(this.dom);

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());

    this.kanal.gonder('b_hazir');
    // Partnerin seçimini bekliyorsam ara ara kendi seçimlerimi yeniden gönder:
    // bir mesaj kaybolsa bile oyun takılmaz
    this.tekrarGonder = setInterval(() => {
      const c = this.secimler[this.simdiki];
      if (!this.bitti && c && c.ben !== null && c.partner === null) this.tumunuGonder();
    }, 3000);

    this.turuCiz();
  }

  temizle() {
    clearTimeout(this.gecis);
    clearInterval(this.tekrarGonder);
    this.dinlemeyiBirak?.();
    this.dinlemeyiBirak = null;
    this.dom?.remove();
    this.dom = null;
  }

  // Ekran dönünce HTML kendiliğinden yerleşir
  duzenDegisti() {}

  // i. turun iki seçeneği, ekrandaki sırasıyla
  secenekler(i) {
    const q = this.sorular[i];
    const s = BUMU_SORULARI[q.n][dil()];
    return q.ters ? [s[1], s[0]] : s;
  }

  tumunuGonder() {
    this.kanal.gonder('b_tumu', { secimler: this.secimler.map((c) => c.ben) });
  }

  uyumSayisi() {
    return this.secimler.filter((c) => c.ben !== null && c.ben === c.partner).length;
  }

  noktaSinifi(k) {
    if (k === this.simdiki && !this.gecis) return 'simdi';
    const c = this.secimler[k];
    if (c.ben === null || c.partner === null) return '';
    return c.ben === c.partner ? 'dogru' : 'yanlis';
  }

  turuCiz() {
    if (!this.dom) return;
    const i = this.simdiki;
    const [a, b] = this.secenekler(i);
    this.dom.innerHTML = `
      <div class="kart tanima-kart bumu-kart">
        <div class="tanima-ust">
          <span class="tanima-sira">${t('soruSira', { i: i + 1, n: TUR_SAYISI })}</span>
          <span class="tanima-puan">${t('uyum', { n: this.uyumSayisi() })}</span>
        </div>
        <div class="tanima-ilerleme">${this.sorular.map((_, k) => `<i class="${this.noktaSinifi(k)}"></i>`).join('')}</div>
        <h2 class="bumu-baslik">${t('bumuSoru')}</h2>
        <div class="bumu-secenekler">
          <button class="bumu-secenek" data-s="0"><span class="bumu-metin"></span><span class="bumu-rozetler"></span></button>
          <span class="bumu-vs">${t('bumuVeya')}</span>
          <button class="bumu-secenek" data-s="1"><span class="bumu-metin"></span><span class="bumu-rozetler"></span></button>
        </div>
        <p class="tanima-durum" aria-live="polite"></p>
      </div>
    `;
    const metinler = [a, b];
    this.dom.querySelectorAll('.bumu-secenek').forEach((btn) => {
      const s = Number(btn.dataset.s);
      // Üstte 3D görsel, altında yazı. Görsel yüklenemezse emojinin kendisi görünür.
      const [emoji, ...geri] = metinler[s].split(' ');
      const m = btn.querySelector('.bumu-metin');
      const img = document.createElement('img');
      img.className = 'bumu-gorsel';
      img.alt = '';
      img.draggable = false;
      img.src = gorselAdresi(emoji);
      img.onerror = () => {
        const e = document.createElement('span');
        e.className = 'bumu-emoji';
        e.textContent = emoji;
        img.replaceWith(e);
      };
      m.append(img, document.createTextNode(geri.join(' ')));
      btn.onclick = () => this.sec(s);
    });
    this.durumuGuncelle();
    this.ikisiSectiMi();
  }

  sec(s) {
    const i = this.simdiki;
    if (this.bitti || this.secimler[i].ben !== null) return;
    this.secimler[i].ben = s;
    sesCal('tik');
    this.kanal.gonder('b_secim', { i, s });
    this.dom.querySelectorAll('.bumu-secenek').forEach((btn) => {
      btn.disabled = true;
      btn.classList.toggle('secili', Number(btn.dataset.s) === s);
    });
    this.durumuGuncelle();
    this.ikisiSectiMi();
  }

  mesajAl(tip, veri) {
    if (tip === 'b_hazir') return this.tumunuGonder();
    if (tip === 'b_secim') return this.partnerSecti(veri.i, veri.s);
    if (tip === 'b_tumu') (veri.secimler || []).forEach((s, i) => this.partnerSecti(i, s));
  }

  partnerSecti(i, s) {
    const c = this.secimler[i];
    if (this.bitti || !c || c.partner !== null || (s !== 0 && s !== 1)) return;
    c.partner = s;
    if (i === this.simdiki) {
      this.durumuGuncelle();
      this.ikisiSectiMi();
    }
  }

  durumuGuncelle() {
    const kutu = this.dom?.querySelector('.tanima-durum');
    if (!kutu || this.gecis) return;
    const c = this.secimler[this.simdiki];
    if (c.ben === null) kutu.textContent = c.partner !== null ? t('partnerSecti', { ad: this.partnerAdi }) : '';
    else if (c.partner === null) kutu.textContent = t('partnerBekleniyorKisa', { ad: this.partnerAdi });
  }

  // İkimiz de seçtiysek seçimleri aç, biraz bekleyip sonraki tura geç
  ikisiSectiMi() {
    const i = this.simdiki;
    const c = this.secimler[i];
    if (!this.dom || c.ben === null || c.partner === null || this.gecis) return;
    const ayni = c.ben === c.partner;

    this.dom.querySelectorAll('.bumu-secenek').forEach((btn) => {
      const s = Number(btn.dataset.s);
      btn.disabled = true;
      btn.classList.remove('secili');
      btn.classList.toggle('ikimiz', ayni && s === c.ben);
      btn.classList.toggle('benim', !ayni && s === c.ben);
      btn.classList.toggle('onun', !ayni && s === c.partner);
      btn.classList.toggle('soluk', s !== c.ben && s !== c.partner);
      const rozet = btn.querySelector('.bumu-rozetler');
      rozet.replaceChildren();
      const ekle = (metin, sinif) => {
        const r = document.createElement('span');
        r.className = `bumu-rozet ${sinif}`;
        r.textContent = metin;
        rozet.append(r);
      };
      if (s === c.ben) ekle(t('sen'), 'ben');
      if (s === c.partner) ekle(this.partnerAdi, 'o');
    });

    const kutu = this.dom.querySelector('.tanima-durum');
    kutu.classList.add(ayni ? 'iyi' : 'kotu');
    kutu.textContent = t(ayni ? 'bumuAyni' : 'bumuFarkli');
    sesCal(ayni ? 'dogru' : 'tur');
    this.dom.querySelector('.tanima-puan').textContent = t('uyum', { n: this.uyumSayisi() });
    this.dom.querySelectorAll('.tanima-ilerleme i')[i].className = ayni ? 'dogru' : 'yanlis';

    this.gecis = setTimeout(() => {
      this.gecis = null;
      if (!this.dom) return;
      if (i + 1 >= TUR_SAYISI) return this.sonuc();
      this.simdiki = i + 1;
      this.turuCiz();
    }, GOSTERIM);
  }

  sonuc() {
    this.bitti = true;
    clearInterval(this.tekrarGonder);
    // Partner son seçimimi kaçırdıysa takılmasın
    this.tumunuGonder();
    const toplam = this.uyumSayisi();
    const yorum =
      toplam === TUR_SAYISI
        ? t('bumuYorum10')
        : toplam >= 8
          ? t('bumuYorum8')
          : toplam >= 5
            ? t('bumuYorum5')
            : t('bumuYorum0');

    this.dom.innerHTML = `
      <div class="kart tanima-kart tanima-sonuc">
        <p class="tanima-etiket">${t('uyumunuz')}</p>
        <div class="tanima-buyuk">${toplam}<small>/${TUR_SAYISI}</small></div>
        <h2></h2>
        <p class="alt">${t('bumuSonucAlt')}</p>
      </div>
    `;
    this.dom.querySelector('h2').textContent = yorum;

    const ozet = t('tanimaOzet', { n: toplam, max: TUR_SAYISI });
    bekle(this, 3000, () => {
      this.dom?.querySelector('.tanima-kart')?.classList.add('gizle');
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () =>
        this.bittiBildir?.(Date.now() - this.baslangic, ozet, toplam),
      );
    });
  }
}
