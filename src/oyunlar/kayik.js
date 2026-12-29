import Phaser from 'phaser';
import { t } from '../dil.js';
import { sesCal } from '../ses.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';
import { nehirUret, yeniKayik, fizikAdimi, performans, GOVDE_BOY } from './kayikUret.js';

// İki Kürekçi
// İkiniz aynı kayıktasınız: biri sol küreği, diğeri sağ küreği basılı tutarak çeker.
// İkisi birlikte çekilince kayık düz gider, tek kürek o tarafa doğru değil karşı tarafa döndürür.
// Akıntı kayığı hep ileri iter; kayalar sabittir, çarpınca sekilir ya da takılı kalınır.
//
// Nehir ortak tohumdan iki tarafta aynı üretilir. Fiziği sadece ev sahibi (küçük kimlik,
// sol kürek) hesaplar; diğer taraf kendi küreğini gönderir ve gelen durumu çizer.
// Mesajlar:
//  k_hazir                      hazırım
//  k_kurek {b, n}               misafirin küreği basılı mı (n: sıra no)
//  k_durum {n,x,z,a,vx,vz,w,g0,g1,c,s,l,tk}  ev sahibinden kayığın durumu (saniyede ~15)
//  k_bitti {sure,c,l}           iskeleye varıldı (onay gelene kadar tekrarlanır)
//  k_tamam                      k_bitti alındı
const GONDERIM_MS = 66;
const SERT_CARPMA = 0.6; // bu hızın üstündeki çarpışmalar sayılır

export class Kayik extends Phaser.Scene {
  constructor() {
    super('Kayik');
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
    this.nehir = nehirUret(this.tohum, this.zorluk);
    this.benSol = this.benimId < this.partnerId; // sol kürek ve fizik ev sahibinde
    this.durum = 'hazirlik';
    this.partnerHazir = false;
    this.cevapVerildi = false;
    this.basili = false; // benim küreğim
    this.partnerBasili = false;
    this.partnerSonSinyal = 0;
    this.gelenKurekNo = -1;
    this.kurekNo = 0;
    this.gelenDurumNo = -1;
    this.durumNo = 0;
    this.k = yeniKayik(this.nehir);
    this.goster = { ...this.k }; // misafirde çizilen (yumuşatılmış) durum
    this.guc = [0, 0];
    this.carpma = 0;
    this.sonCarpmaAn = -9;
    this.alinan = new Set();
    this.takili = 0;
    this.sonGelenCarpma = 0;

    this.dom = document.createElement('div');
    this.dom.className = 'oyun-dom kayik-dom';
    document.getElementById('ekran').append(this.dom);

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());
    this.tusDinleyici = (e) => this.tus(e);
    window.addEventListener('keydown', this.tusDinleyici);
    window.addEventListener('keyup', this.tusDinleyici);
    this.odakKaybi = () => this.kurekBirak();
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
    this.uc?.yokEt();
    this.uc = null;
    this.dom?.remove();
    this.dom = null;
  }

  zamanlayicilariDurdur() {
    clearInterval(this.hazirSinyali);
    clearInterval(this.saat);
    clearInterval(this.kurekSinyali);
    clearInterval(this.bittiSinyali);
    clearTimeout(this.gecikme);
    cancelAnimationFrame(this.dongu);
  }

  duzenDegisti() {}

  // ------------------------------------------------------------ hazırlık

  hazirlikGoster() {
    const benimTaraf = this.benSol ? t('kayikSol') : t('kayikSag');
    this.dom.innerHTML = `
      <div class="kart lab-giris">
        <p class="tanima-etiket">${t('oyunKayik')} · ${t('zorluk_' + this.zorluk)}</p>
        <div class="lab-rol-ikon">🛶</div>
        <h2>${t('kayikRol', { taraf: benimTaraf })}</h2>
        <p class="alt lab-aciklama"></p>
        <ul class="kayik-kurallar">
          <li>${t('kayikKural1')}</li>
          <li>${t('kayikKural2')}</li>
          <li>${t('kayikKural3')}</li>
        </ul>
        <p class="bekleniyor lab-bekle">${t('labHazirlaniyor', { ad: this.partnerAdi })}</p>
      </div>`;
    this.dom.querySelector('.lab-aciklama').textContent = t('kayikAciklama', {
      ad: this.partnerAdi,
      taraf: this.benSol ? t('kayikSag') : t('kayikSol'),
    });
    const gonder = () => this.kanal.gonder('k_hazir', {});
    gonder();
    this.hazirSinyali = setInterval(gonder, 1500);
  }

  async baslatKontrol() {
    if (this.durum !== 'hazirlik' || !this.partnerHazir) return;
    this.durum = 'sayim';
    clearInterval(this.hazirSinyali);
    this.oyunEkrani();
    // 3D sahne sayım sırasında yüklenir
    try {
      const { sahneKur } = await import('./kayik3d.js');
      if (!this.dom) return;
      this.uc = await sahneKur(this.dom.querySelector('.kayik-3d'), this.nehir, {
        solAd: this.benSol ? t('sen') : this.partnerAdi,
        sagAd: this.benSol ? this.partnerAdi : t('sen'),
        benSol: this.benSol,
      });
      this.uc.guncelle(this.k, 0, 0);
    } catch (e) {
      console.error(e);
      this.bilgi(t('lab3dYok'), 6000);
    }
    if (!this.dom) return;
    const yazi = this.dom.querySelector('.kayik-sayim');
    const adimlar = ['3', '2', '1', t('kayikCek')];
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

  oyunEkrani() {
    const n = this.nehir.nilufer.length;
    this.dom.innerHTML = `
      <div class="kayik-oyun ${this.benSol ? 'sol' : 'sag'}">
        <div class="kayik-3d"></div>
        <div class="kayik-hud">
          <div class="lab-ust">
            <span class="lab-etiket">🌸 <b class="kayik-nilufer">0/${n}</b> · 💥 <b class="kayik-carpma">0</b></span>
            <span class="lab-sure">0:00</span>
          </div>
          <div class="kayik-ilerleme" aria-hidden="true"><span></span><i>🛶</i><em>💗</em></div>
        </div>
        <p class="lab-bilgi kayik-bilgi" aria-live="polite"></p>
        <div class="kayik-sayim" aria-live="assertive"></div>
        <div class="kayik-kontrol">
          <div class="kayik-partner"><span class="kayik-nokta"></span><span class="kayik-partner-yazi"></span></div>
          <button class="kayik-kurek" aria-pressed="false">
            <span class="kayik-kurek-ok">${this.benSol ? '⟲' : '⟳'}</span>
            <span><strong>${this.benSol ? t('kayikSolKurek') : t('kayikSagKurek')}</strong><small>${t('kayikBasiliTut')}<span class="kayik-tus"> · ${t('kayikTusIpucu')}</span></small></span>
          </button>
        </div>
      </div>`;
    this.dom.querySelector('.kayik-partner-yazi').textContent = t('kayikPartnerKurek', {
      ad: this.partnerAdi,
      taraf: this.benSol ? t('kayikSag') : t('kayikSol'),
    });

    // Basılı tutma: parmak düğmeden kayarsa da bırakılmış sayılır
    const d = this.dom.querySelector('.kayik-kurek');
    d.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      d.setPointerCapture?.(e.pointerId);
      this.kurekBas();
    });
    const birak = () => this.kurekBirak();
    d.addEventListener('pointerup', birak);
    d.addEventListener('pointercancel', birak);
    d.addEventListener('lostpointercapture', birak);
    d.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  oyunuBaslat() {
    this.durum = 'oyun';
    this.baslangic = Date.now();
    this.saat = setInterval(() => this.saatYaz(), 500);
    if (!this.benSol) {
      // Misafir: küreğini ara ara yeniden gönderir (kaybolan mesaja karşı)
      this.kurekSinyali = setInterval(() => this.kurekGonder(true), 250);
    }
    this.sonKare = performance.now();
    this.sonGonderim = 0;
    const dongu = (an) => {
      if (this.durum !== 'oyun' && this.durum !== 'bitiyor') return;
      if (this.benSol) this.evSahibiKare(an);
      else this.misafirKare(an);
      this.dongu = requestAnimationFrame(dongu);
    };
    this.dongu = requestAnimationFrame(dongu);
  }

  saatYaz() {
    const el = this.dom?.querySelector('.lab-sure');
    if (el && this.durum === 'oyun') el.textContent = sureYazi(Date.now() - this.baslangic);
  }

  // ------------------------------------------------------------ girdi

  kurekBas() {
    if (this.basili) return;
    this.basili = true;
    this.dom?.querySelector('.kayik-kurek')?.setAttribute('aria-pressed', 'true');
    this.kurekGonder();
  }

  kurekBirak() {
    if (!this.basili) return;
    this.basili = false;
    this.dom?.querySelector('.kayik-kurek')?.setAttribute('aria-pressed', 'false');
    this.kurekGonder();
  }

  kurekGonder(tekrar = false) {
    if (this.benSol || this.durum === 'hazirlik') return;
    if (!tekrar) this.kurekNo++;
    this.kanal.gonder('k_kurek', { b: this.basili ? 1 : 0, n: this.kurekNo });
  }

  tus(e) {
    if (e.target?.closest?.('input, textarea')) return; // sohbete yazarken kürek çekilmesin
    const kod = e.code;
    if (kod !== 'Space' && kod !== 'KeyA' && kod !== 'KeyL' && kod !== 'ArrowLeft' && kod !== 'ArrowRight') return;
    if (this.durum !== 'oyun' && this.durum !== 'sayim') return;
    e.preventDefault();
    if (e.repeat) return;
    if (e.type === 'keydown') this.kurekBas();
    else this.kurekBirak();
  }

  // ------------------------------------------------------------ ev sahibi: fizik burada

  evSahibiKare(an) {
    const dt = Math.min(0.05, (an - this.sonKare) / 1000);
    this.sonKare = an;
    const oyunda = this.durum === 'oyun';
    // Partnerden uzun süre haber gelmezse küreği bırakmış say
    if (an - this.partnerSonSinyal > 1500) this.partnerBasili = false;
    const hedef = [oyunda && this.basili ? 1 : 0, oyunda && this.partnerBasili ? 1 : 0];
    for (let i = 0; i < 2; i++) this.guc[i] += (hedef[i] - this.guc[i]) * Math.min(1, dt * 4);

    const olay = fizikAdimi(this.k, this.nehir, this.guc[0], this.guc[1], dt);
    const saniye = an / 1000;
    let carptiGuc = 0;
    if (olay.sert > SERT_CARPMA && saniye - this.sonCarpmaAn > 0.5) {
      this.sonCarpmaAn = saniye;
      this.carpma++;
      carptiGuc = Math.min(2, olay.sert);
      this.carpti(carptiGuc);
    }
    // Takılma: kayaya değiyor ve neredeyse duruyor
    const hiz = Math.hypot(this.k.vx, this.k.vz);
    this.takili = olay.temas && hiz < 0.35 ? this.takili + dt : 0;

    // Nilüfer toplama: burun ya da orta
    const fx = -Math.sin(this.k.a);
    const fz = -Math.cos(this.k.a);
    this.nehir.nilufer.forEach((n, i) => {
      if (this.alinan.has(i)) return;
      const d1 = Math.hypot(n.x - this.k.x, n.z - this.k.z);
      const d2 = Math.hypot(n.x - (this.k.x + fx * GOVDE_BOY), n.z - (this.k.z + fz * GOVDE_BOY));
      if (Math.min(d1, d2) < 0.95) this.niluferAlindi(i);
    });

    this.ekranGuncelle(this.k, this.guc[0], this.guc[1]);

    if (an - this.sonGonderim > GONDERIM_MS || carptiGuc) {
      this.sonGonderim = an;
      this.durumGonder(carptiGuc);
    }

    if (oyunda && this.k.z < this.nehir.bitis) this.vardik(Date.now() - this.baslangic);
  }

  durumGonder(carptiGuc = 0) {
    const y = (v) => Math.round(v * 1000) / 1000;
    this.kanal.gonder('k_durum', {
      n: ++this.durumNo,
      x: y(this.k.x),
      z: y(this.k.z),
      a: y(this.k.a),
      vx: y(this.k.vx),
      vz: y(this.k.vz),
      w: y(this.k.w),
      g0: Math.round(this.guc[0] * 100) / 100,
      g1: Math.round(this.guc[1] * 100) / 100,
      c: this.carpma,
      s: carptiGuc ? Math.round(carptiGuc * 100) / 100 : 0,
      l: [...this.alinan],
      tk: this.takili > 1.2 ? 1 : 0,
    });
  }

  // ------------------------------------------------------------ misafir: gelen durumu yumuşak çiz

  misafirKare(an) {
    const dt = Math.min(0.05, (an - this.sonKare) / 1000);
    this.sonKare = an;
    const s = this.sonDurum;
    if (s) {
      // Son durumdan bu yana geçen süre kadar ileri tahmin et, sonra yumuşakça yaklaş
      const gecen = Math.min(0.25, (an - this.sonDurumAn) / 1000);
      const hx = s.x + s.vx * gecen;
      const hz = s.z + s.vz * gecen;
      const ha = s.a + s.w * gecen;
      const g = this.goster;
      const f = Math.min(1, dt * 12);
      // Çok uzaksa (takılma, kopukluk) direkt atla
      if (Math.hypot(hx - g.x, hz - g.z) > 3) Object.assign(g, { x: hx, z: hz, a: ha });
      g.x += (hx - g.x) * f;
      g.z += (hz - g.z) * f;
      let d = ha - g.a;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      g.a += d * f;
      g.vx = s.vx;
      g.vz = s.vz;
      // Kendi küreğim anında tepki versin (görüntü olarak); partnerinki gelen veriden
      this.guc[1] += ((this.basili && this.durum === 'oyun' ? 1 : 0) - this.guc[1]) * Math.min(1, dt * 4);
      this.ekranGuncelle(g, s.g0, Math.max(this.guc[1] * 0.7, s.g1));
    }
  }

  // ------------------------------------------------------------ ortak

  ekranGuncelle(durum, g0, g1) {
    this.uc?.guncelle(durum, g0, g1);
    if (!this.dom) return;
    const oran = Math.min(1, Math.max(0, -durum.z / -this.nehir.bitis));
    const il = this.dom.querySelector('.kayik-ilerleme');
    if (il) il.style.setProperty('--oran', oran.toFixed(3));
    // Partnerin küreği çekiliyor mu
    const partnerG = this.benSol ? g1 : g0;
    const p = this.dom.querySelector('.kayik-partner');
    if (p) p.classList.toggle('aktif', partnerG > 0.5);
    const takili = this.benSol ? this.takili > 1.2 : this.sonDurum?.tk;
    if (takili && !this.takiliGosterildi) {
      this.takiliGosterildi = true;
      this.bilgi(t('kayikTakildi'), 3200);
    } else if (!takili) this.takiliGosterildi = false;
  }

  carpti(guc) {
    this.uc?.carp(guc);
    sesCal('carp');
    navigator.vibrate?.(Math.round(20 + guc * 25));
    const el = this.dom?.querySelector('.kayik-carpma');
    if (el) el.textContent = String(this.carpma);
    this.dom?.querySelector('.kayik-3d')?.classList.remove('sars');
    void this.dom?.querySelector('.kayik-3d')?.offsetWidth;
    this.dom?.querySelector('.kayik-3d')?.classList.add('sars');
  }

  niluferAlindi(i) {
    if (this.alinan.has(i)) return;
    this.alinan.add(i);
    this.uc?.niluferAl(i);
    sesCal('nilufer');
    const el = this.dom?.querySelector('.kayik-nilufer');
    if (el) el.textContent = `${this.alinan.size}/${this.nehir.nilufer.length}`;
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

  vardik(sure) {
    if (this.durum !== 'oyun') return;
    this.durum = 'bitiyor';
    this.sonuc = { sure, c: this.carpma, l: this.alinan.size };
    this.basili = false;
    clearInterval(this.saat);
    clearInterval(this.kurekSinyali);
    if (this.benSol) {
      this.bittiOnay = false;
      const gonder = () => this.kanal.gonder('k_bitti', this.sonuc);
      gonder();
      let kalan = 12;
      this.bittiSinyali = setInterval(() => (--kalan > 0 && !this.bittiOnay ? gonder() : clearInterval(this.bittiSinyali)), 1200);
    }
    this.uc?.bitis();
    sesCal('yildiz');
    const el = this.dom?.querySelector('.lab-sure');
    if (el) el.textContent = sureYazi(sure);
    this.bilgi(t('kayikVardiniz'), 2600);
    // Kayık biraz daha süzülsün, sonra sonuç
    this.gecikme = setTimeout(() => this.sonucGoster(), 3000);
  }

  sonucGoster() {
    this.durum = 'son';
    cancelAnimationFrame(this.dongu);
    const { sure, c, l } = this.sonuc;
    const toplamN = this.nehir.nilufer.length;
    const net = Math.max(0, sure - l * 1000);
    const perf = performans(this.nehir, sure, c, l);
    this.uc?.yokEt();
    this.uc = null;
    this.dom.innerHTML = `
      <div class="kart tanima-kart tanima-sonuc lab-sonuc">
        <p class="tanima-etiket">${t('kayikSonucBaslik')}</p>
        <div class="tanima-buyuk lab-toplam">${sureYazi(net)}</div>
        <p class="alt">${t('kayikNetSure')} · ${t('zorluk_' + this.zorluk)}</p>
        <ul class="lab-turlar">
          <li><span>${t('kayikSure')}</span><strong>${sureYazi(sure)}</strong></li>
          <li><span>${t('kayikNiluferSatir', { n: l, t: toplamN })}</span><strong>−${l} sn</strong></li>
          <li><span>${t('kayikCarpmaSatir')}</span><strong>${c}</strong></li>
        </ul>
        <p class="kayik-performans" aria-label="${t('kayikPerformans', { n: perf })}">${'★'.repeat(perf)}<span>${'★'.repeat(3 - perf)}</span></p>
        <p class="alt">${t('kayikYorum' + perf)}</p>
      </div>`;
    const ozet = t('kayikOzet', { zorluk: t('zorluk_' + this.zorluk), sure: sureYazi(net), c });
    bekle(this, 3600, () => {
      this.dom?.querySelector('.lab-sonuc')?.classList.add('gizle');
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () => this.bittiBildir?.(net, ozet, perf));
    });
  }

  // ------------------------------------------------------------ mesajlar

  mesajAl(tip, veri) {
    if (!tip.startsWith('k_')) return;
    if (tip === 'k_hazir') {
      this.partnerHazir = true;
      if (!this.cevapVerildi) {
        this.cevapVerildi = true;
        this.kanal.gonder('k_hazir', {});
      }
      this.baslatKontrol();
    } else if (tip === 'k_kurek') {
      if (!this.benSol) return;
      this.partnerSonSinyal = performance.now();
      if (veri.n < this.gelenKurekNo) return;
      this.gelenKurekNo = veri.n;
      this.partnerBasili = veri.b === 1;
    } else if (tip === 'k_durum') {
      if (this.benSol || veri.n <= this.gelenDurumNo) return;
      this.gelenDurumNo = veri.n;
      this.sonDurum = veri;
      this.sonDurumAn = performance.now();
      if (veri.c > this.carpma) {
        this.carpma = veri.c;
        this.carpti(veri.s || 1);
      }
      for (const i of veri.l || []) this.niluferAlindi(i);
    } else if (tip === 'k_bitti') {
      this.kanal.gonder('k_tamam', {});
      if (this.benSol) return;
      if (this.durum === 'oyun') {
        this.carpma = veri.c;
        this.vardik(veri.sure);
        this.sonuc = { sure: veri.sure, c: veri.c, l: veri.l };
      }
    } else if (tip === 'k_tamam') {
      this.bittiOnay = true;
      clearInterval(this.bittiSinyali);
    }
  }
}

function sureYazi(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
