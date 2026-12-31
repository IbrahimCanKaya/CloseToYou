import Phaser from 'phaser';
import { t, dil } from '../dil.js';
import { sesCal } from '../ses.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';
import { bombaUret, mantikKur, cozumHamleleri, HATA_HAKKI } from './bombaUret.js';
import { kilavuzHtml, haritalariCiz } from './bombaKilavuz.js';

const TUR_SAYISI = 2;

// Bomba İmha
// İki tur oynanır; her turda biri İmhacı (3D bombayı görür ve kurcalar), diğeri Uzman (imha kitapçığını okur).
// Süre dolmadan bütün modüller çözülürse bomba imha olur; üçüncü hatada ya da süre bitince patlar.
//
// Bomba ortak tohumdan iki tarafta aynı üretilir. Hamleleri sadece İmhacı doğrular. Mesajlar:
//  b_hazir {tur}                       bu tura hazırım
//  b_durum {tur,n,kalan,hata,coz}      İmhacıdan bombanın durumu (saniyede iki kez ve her değişiklikte)
//  b_bitti {tur,sonuc,sure}            imha | patlama (onay gelene kadar tekrarlanır)
//  b_tamam {tur}                       b_bitti alındı
export class Bomba extends Phaser.Scene {
  constructor() {
    super('Bomba');
  }

  init(a) {
    this.kanal = a.kanal;
    this.benimId = a.benimId;
    this.partnerId = a.partnerId;
    this.partnerAdi = a.partnerAdi || '?';
    this.tohum = String(a.tohum);
    this.zorluk = ['kolay', 'orta', 'zor'].includes(a.zorluk) ? a.zorluk : 'kolay';
    this.bittiBildir = a.bitti;
  }

  create() {
    this.sonuclar = [];
    this.imhacilar = [];
    this.dom = document.createElement('div');
    this.dom.className = 'oyun-dom bomba-dom';
    document.getElementById('ekran').append(this.dom);
    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());
    this.turaHazirlan(0);
  }

  temizle() {
    this.zamanlayicilariDurdur();
    this.dinlemeyiBirak?.();
    this.dinlemeyiBirak = null;
    this.uc?.yokEt();
    this.uc = null;
    this.dom?.remove();
    this.dom = null;
  }

  zamanlayicilariDurdur() {
    clearInterval(this.hazirSinyali);
    clearInterval(this.saat);
    clearInterval(this.durumSinyali);
    clearInterval(this.bittiSinyali);
    clearTimeout(this.gecikme);
  }

  duzenDegisti() {}

  // ------------------------------------------------------------ tur akışı

  turaHazirlan(tur) {
    this.zamanlayicilariDurdur();
    this.uc?.yokEt();
    this.uc = null;
    this.tur = tur;
    this.durum = 'hazirlik';
    this.partnerHazir = false;
    this.cevapVerildi = false;
    this.bomba = bombaUret(`${this.tohum}-${tur}`, this.zorluk);
    // İlk turda kimliği küçük olan bombayı görür, sonra roller değişir
    this.benImhaci = (tur % 2 === 0) === this.benimId < this.partnerId;
    this.imhacilar[tur] = this.benImhaci ? this.benimId : this.partnerId;
    this.mantik = this.benImhaci ? mantikKur(this.bomba) : null;
    this.durumNo = 0;
    this.gelenNo = -1;
    this.kalan = this.bomba.sure * 1000;
    this.hata = 0;
    this.coz = this.bomba.moduller.map(() => 0);

    this.dom.innerHTML = `
      <div class="kart lab-giris">
        <p class="tanima-etiket">${t('labTur', { i: tur + 1, n: TUR_SAYISI })} · ${t('zorluk_' + this.zorluk)}</p>
        <div class="lab-rol-ikon">${this.benImhaci ? '💣' : '📖'}</div>
        <h2>${t(this.benImhaci ? 'bombaSenImhaci' : 'bombaSenUzman')}</h2>
        <p class="alt lab-aciklama"></p>
        <p class="alt bomba-bilgi-satir">${t('bombaOzet', { n: this.bomba.moduller.length, sure: sureYazi(this.bomba.sure * 1000) })}</p>
        <p class="bekleniyor lab-bekle">${t('labHazirlaniyor', { ad: this.partnerAdi })}</p>
      </div>`;
    this.dom.querySelector('.lab-aciklama').textContent = t(this.benImhaci ? 'bombaImhaciAciklama' : 'bombaUzmanAciklama', { ad: this.partnerAdi });
    const gonder = () => this.kanal.gonder('b_hazir', { tur });
    gonder();
    this.hazirSinyali = setInterval(gonder, 1500);
  }

  baslatKontrol() {
    if (this.durum !== 'hazirlik' || !this.partnerHazir) return;
    this.durum = 'sayim';
    clearInterval(this.hazirSinyali);
    const y = this.dom?.querySelector('.lab-bekle');
    if (y) y.textContent = t('labBasliyor');
    sesCal('tur');
    this.gecikme = setTimeout(() => this.turuBaslat(), 2600);
  }

  async turuBaslat() {
    if (!this.dom) return;
    this.durum = 'oyun';
    if (this.benImhaci) await this.imhaciKur();
    else this.uzmanKur();
  }

  // ------------------------------------------------------------ İmhacı

  async imhaciKur() {
    const n = this.bomba.moduller.length;
    this.dom.innerHTML = `
      <div class="bomba-imhaci">
        <div class="bomba-3d"></div>
        <div class="bomba-hud">
          <span class="bomba-rol">💣 ${t('labTur', { i: this.tur + 1, n: TUR_SAYISI })}</span>
          <span class="bomba-coz">✅ <b>0</b>/${n}</span>
          <span class="bomba-hata">${'<i></i>'.repeat(HATA_HAKKI)}</span>
        </div>
        <p class="lab-bilgi bomba-bilgi" aria-live="polite"></p>
        <div class="bomba-alt">
          <p class="bomba-ipucu"><span class="b-ip-gen">${t('bombaIpucu')}</span><span class="b-ip-tel">${t('bombaIpucuTel')}</span></p>
          <button class="bomba-geri" hidden aria-label="${t('bombaTumu')}">🔍 <span>${t('bombaTumu')}</span></button>
          <button class="bomba-cevir" aria-label="${t('bombaCevir')}">🔄 <span>${t('bombaCevir')}</span></button>
        </div>
      </div>`;
    this.dom.querySelector('.bomba-cevir').onclick = () => this.uc?.cevir(1);
    this.dom.querySelector('.bomba-geri').onclick = () => this.uc?.odakla(null);
    try {
      const { sahneKur } = await import('./bomba3d.js');
      if (!this.dom || this.durum !== 'oyun') return;
      this.uc = await sahneKur(this.dom.querySelector('.bomba-3d'), this.bomba, {
        eylem: (i, ad, veri) => this.eylem(i, ad, veri),
        ses: (s) => sesCal(s),
        kilitli: () => this.durum !== 'oyun',
        odak: (i) => {
          const g = this.dom?.querySelector('.bomba-geri');
          if (g) g.hidden = i === null;
          this.dom?.querySelector('.bomba-imhaci')?.classList.toggle('odakta', i !== null);
        },
      });
    } catch (e) {
      console.error(e);
      this.bilgi(t('lab3dYok'), 6000);
    }
    if (!this.dom || this.durum !== 'oyun') return;
    this.baslangic = Date.now();
    this.sonBip = -1;
    this.saat = setInterval(() => this.saatIlerle(), 100);
    this.durumSinyali = setInterval(() => this.durumGonder(), 500);
    this.saatIlerle();
    this.durumGonder();
  }

  saatIlerle() {
    if (this.durum !== 'oyun') return;
    this.kalan = Math.max(0, this.bomba.sure * 1000 - (Date.now() - this.baslangic));
    const yazi = sureYazi(this.kalan, true);
    const kritik = this.kalan < 30000;
    this.uc?.saat(yazi, kritik);
    const sn = Math.ceil(this.kalan / 1000);
    if (kritik && sn !== this.sonBip) {
      this.sonBip = sn;
      sesCal('sayac');
    }
    if (this.kalan <= 0) this.bitir('patlama');
  }

  // 3D sahneden (ya da testten) gelen hamle: kuralı burada kontrol ederiz
  eylem(i, ad, veri) {
    if (this.durum !== 'oyun' || !this.mantik) return { sonuc: 'yok' };
    const r = this.mantik.eylem(i, ad, veri);
    if (r.sonuc === 'hata') {
      this.hata = this.mantik.hata;
      this.uc?.hata(Math.min(this.hata, HATA_HAKKI));
      sesCal('yanlis');
      navigator.vibrate?.([60, 40, 60]);
      this.hataCiz();
      if (this.hata > HATA_HAKKI) {
        this.bitir('patlama');
      } else this.bilgi(t(this.hata === HATA_HAKKI ? 'bombaSonHata' : 'bombaHata'), 1800);
    } else if (r.sonuc === 'cozuldu') {
      this.coz[i] = 1;
      sesCal('dogru');
      navigator.vibrate?.(30);
      const el = this.dom?.querySelector('.bomba-coz b');
      if (el) el.textContent = String(this.coz.filter(Boolean).length);
      if (this.mantik.bitti()) this.bitir('imha');
      else this.bilgi(t('bombaModulCozuldu'), 1400);
    } else if (r.sonuc === 'ilerle') {
      sesCal(ad === 'kes' ? 'kes' : 'tik');
    }
    if (ad === 'kes' && r.sonuc !== 'yok') sesCal('kes');
    this.durumGonder();
    return r;
  }

  // Test ve erişilebilirlik için: hamleyi 3D sahne üzerinden yap
  eylemYap(i, ad, veri) {
    if (this.uc) return this.uc.eylemYap(i, ad, veri);
    return this.eylem(i, ad, veri);
  }

  // Otomatik testler için: bir modülün doğru hamleleri
  cozumListesi(i) {
    return cozumHamleleri(this.bomba, i, this.uc ? undefined : '0:41');
  }

  hataCiz() {
    this.dom?.querySelectorAll('.bomba-hata i').forEach((el, k) => el.classList.toggle('dolu', k < this.hata));
  }

  durumGonder() {
    if (!this.benImhaci) return;
    this.kanal.gonder('b_durum', {
      tur: this.tur,
      n: ++this.durumNo,
      kalan: Math.round(this.kalan),
      hata: this.hata,
      coz: this.coz,
    });
  }

  // ------------------------------------------------------------ Uzman

  uzmanKur() {
    const { html } = kilavuzHtml(this.bomba, dil());
    this.dom.innerHTML = `
      <div class="bomba-uzman">
        <div class="bomba-uzman-ust">
          <span class="bomba-rol">📖 ${t('labTur', { i: this.tur + 1, n: TUR_SAYISI })}</span>
          <span class="bomba-saat">${sureYazi(this.kalan, true)}</span>
          <span class="bomba-hata">${'<i></i>'.repeat(HATA_HAKKI)}</span>
        </div>
        ${html}
        <p class="lab-bilgi bomba-bilgi" aria-live="polite"></p>
      </div>`;
    haritalariCiz(this.dom);
    const sekmeler = [...this.dom.querySelectorAll('.kk-sekme')];
    const sayfalar = [...this.dom.querySelectorAll('.kk-sayfa')];
    const ac = (s) => {
      this.sayfa = Math.max(0, Math.min(sayfalar.length - 1, s));
      sekmeler.forEach((el, k) => el.classList.toggle('aktif', k === this.sayfa));
      sayfalar.forEach((el, k) => el.classList.toggle('aktif', k === this.sayfa));
      sekmeler[this.sayfa]?.scrollIntoView?.({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      this.dom.querySelector('.kk-kitap')?.scrollTo?.({ top: 0 });
      sesCal('tik');
    };
    this.sayfaAc = ac;
    this.sayfa = 0;
    sekmeler.forEach((el, k) => (el.onclick = () => ac(k)));
    // Parmakla sağa sola kaydırarak sayfa çevir
    const kitap = this.dom.querySelector('.kk-kitap');
    let bas = null;
    kitap.addEventListener('pointerdown', (e) => (bas = { x: e.clientX, y: e.clientY }));
    kitap.addEventListener('pointerup', (e) => {
      if (!bas) return;
      const dx = e.clientX - bas.x;
      const dy = e.clientY - bas.y;
      bas = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) ac(this.sayfa + (dx < 0 ? 1 : -1));
    });
    this.durumZamani = Date.now();
    this.saat = setInterval(() => this.uzmanSaat(), 200);
  }

  uzmanSaat() {
    if (this.durum !== 'oyun') return;
    const kalan = Math.max(0, this.kalan - (Date.now() - this.durumZamani));
    const el = this.dom?.querySelector('.bomba-saat');
    if (el) {
      el.textContent = sureYazi(kalan, true);
      el.classList.toggle('kritik', kalan < 30000);
    }
  }

  uzmanDurum(v) {
    const eskiHata = this.hata;
    const eskiCoz = this.coz.filter(Boolean).length;
    this.kalan = v.kalan;
    this.durumZamani = Date.now();
    this.hata = v.hata;
    this.coz = v.coz;
    this.hataCiz();
    // Çözülen modüllerin sekmesine tik
    const tipCozuldu = {};
    this.bomba.moduller.forEach((m, i) => {
      tipCozuldu[m.tip] = (tipCozuldu[m.tip] ?? true) && !!v.coz[i];
    });
    this.dom?.querySelectorAll('.kk-sekme').forEach((el) => el.classList.toggle('cozuldu', !!tipCozuldu[el.dataset.tip]));
    if (v.hata > eskiHata && v.hata <= HATA_HAKKI) {
      sesCal('yanlis');
      navigator.vibrate?.([60, 40, 60]);
      this.bilgi(t(v.hata === HATA_HAKKI ? 'bombaSonHata' : 'bombaHata'), 1800);
    }
    if (v.coz.filter(Boolean).length > eskiCoz) {
      sesCal('dogru');
      this.bilgi(t('bombaModulCozuldu'), 1400);
    }
    this.uzmanSaat();
  }

  // ------------------------------------------------------------ bitiş

  bitir(sonuc) {
    if (this.durum !== 'oyun') return;
    const sure = this.bomba.sure * 1000 - this.kalan;
    if (sonuc === 'imha') this.uc?.imha();
    else this.uc?.patla();
    this.turBitti(sonuc, sure);
  }

  turBitti(sonuc, sure) {
    if (this.durum === 'ara' || this.durum === 'son') return;
    this.durum = 'ara';
    this.sonuclar[this.tur] = { sonuc, sure };
    clearInterval(this.saat);
    clearInterval(this.durumSinyali);
    clearInterval(this.hazirSinyali);
    this.bittiOnay = false;
    if (this.benImhaci) {
      const gonder = () => this.kanal.gonder('b_bitti', { tur: this.tur, sonuc, sure });
      gonder();
      let kalan = 12;
      this.bittiSinyali = setInterval(() => (--kalan > 0 && !this.bittiOnay ? gonder() : clearInterval(this.bittiSinyali)), 1500);
    }
    sesCal(sonuc === 'imha' ? 'imha' : 'patlama');
    navigator.vibrate?.(sonuc === 'imha' ? [40, 60, 40] : 400);
    if (sonuc === 'patlama') this.dom?.querySelector('.bomba-imhaci, .bomba-uzman')?.classList.add('patladi');

    const son = this.tur + 1 >= TUR_SAYISI;
    const kart = document.createElement('div');
    kart.className = 'lab-ortu bomba-ortu';
    kart.innerHTML = `
      <div class="kart lab-giris">
        <div class="lab-rol-ikon">${sonuc === 'imha' ? '💚' : '💥'}</div>
        <h2>${t(sonuc === 'imha' ? 'bombaImhaEdildi' : 'bombaPatladi')}</h2>
        <p class="alt">${t(sonuc === 'imha' ? 'bombaImhaAlt' : 'bombaPatladiAlt', { sure: sureYazi(sure) })}</p>
        <p class="bekleniyor">${son ? '' : t('labSiradaki')}</p>
      </div>`;
    // 3D'deki imha/patlama efekti görünsün, kart biraz sonra gelsin
    this.gecikme = setTimeout(() => {
      this.dom?.append(kart);
      this.gecikme = setTimeout(() => {
        this.uc?.yokEt();
        this.uc = null;
        if (son) this.sonuc();
        else this.turaHazirlan(this.tur + 1);
      }, 3200);
    }, 1300);
  }

  sonuc() {
    this.durum = 'son';
    const imhaSayisi = this.sonuclar.filter((s) => s?.sonuc === 'imha').length;
    const toplam = this.sonuclar.reduce((a, s) => a + (s?.sure || 0), 0);
    this.dom.innerHTML = `
      <div class="kart tanima-kart tanima-sonuc lab-sonuc">
        <p class="tanima-etiket">${t('bombaSonucBaslik')}</p>
        <div class="tanima-buyuk lab-toplam">${imhaSayisi}<small>/${TUR_SAYISI}</small></div>
        <p class="alt">${t('bombaSonucAlt')} · ${t('zorluk_' + this.zorluk)}</p>
        <ul class="lab-turlar">${this.sonuclar.map((s, i) => `<li><span data-ad="${i}"></span><strong>${s.sonuc === 'imha' ? '💚 ' + sureYazi(s.sure) : '💥'}</strong></li>`).join('')}</ul>
        <p class="alt">${t('bombaYorum' + imhaSayisi)}</p>
      </div>`;
    this.sonuclar.forEach((s, i) => {
      const el = this.dom.querySelector(`[data-ad="${i}"]`);
      const ben = this.imhacilar[i] === this.benimId;
      if (el) el.textContent = ben ? t('bombaTurSen', { i: i + 1 }) : t('bombaTurO', { i: i + 1, ad: this.partnerAdi });
    });
    const ozet = t('bombaOzetSatir', { zorluk: t('zorluk_' + this.zorluk), n: imhaSayisi });
    bekle(this, 3400, () => {
      this.dom?.querySelector('.lab-sonuc')?.classList.add('gizle');
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () => this.bittiBildir?.(toplam, ozet, imhaSayisi));
    });
  }

  bilgi(metin, sure = 1500) {
    const el = this.dom?.querySelector('.bomba-bilgi');
    if (!el) return;
    el.textContent = metin;
    el.classList.add('gorunur');
    clearTimeout(this.bilgiZamani);
    this.bilgiZamani = setTimeout(() => el.classList.remove('gorunur'), sure);
  }

  // ------------------------------------------------------------ mesajlar

  mesajAl(tip, veri) {
    if (!tip.startsWith('b_')) return;
    if (tip === 'b_hazir') {
      if (veri.tur !== this.tur) return;
      this.partnerHazir = true;
      if (!this.cevapVerildi) {
        this.cevapVerildi = true;
        this.kanal.gonder('b_hazir', { tur: this.tur });
      }
      this.baslatKontrol();
    } else if (tip === 'b_durum') {
      if (this.benImhaci || veri.tur !== this.tur || veri.n <= this.gelenNo) return;
      this.gelenNo = veri.n;
      if (this.durum === 'oyun') this.uzmanDurum(veri);
    } else if (tip === 'b_bitti') {
      this.kanal.gonder('b_tamam', { tur: veri.tur });
      if (veri.tur === this.tur && !this.benImhaci && (this.durum === 'oyun' || this.durum === 'sayim')) this.turBitti(veri.sonuc, veri.sure);
    } else if (tip === 'b_tamam') {
      if (veri.tur === this.tur) {
        this.bittiOnay = true;
        clearInterval(this.bittiSinyali);
      }
    }
  }
}

function sureYazi(ms, yukari = false) {
  const s = Math.max(0, yukari ? Math.ceil(ms / 1000) : Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
