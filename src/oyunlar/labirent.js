import Phaser from 'phaser';
import { t } from '../dil.js';
import { sesCal } from '../ses.js';
import { kalpBirlesmesi, bekle } from '../efektler.js';
import { labirentUret, RENKLER, YONLER, bolgeNo, bolgeGirisi, kapiBul } from './labirentUret.js';
import { SEMBOLLER } from './labirent3d.js';

const TUR_SAYISI = 2;

// Kör labirent
// İki tur oynanır; her turda biri Yürüyen (3D, sadece önünü görür), diğeri Haritacı (2D harita).
// Bölge geçitlerindeki 3 kapıdan sadece biri açılır: fenerlerin rengini Yürüyen görür,
// doğru rengi Haritacı bilir. İkisi konuşarak çıkışa (kalbe) ulaşır.
//
// Labirent ortak tohumdan iki tarafta aynı üretilir. Mesajlar:
//  l_hazir {tur}               bu tura hazırım
//  l_konum {tur,n,x,y,yon,olay,kapi}  Yürüyenin yeni yeri (n: sıra no, eskiler yok sayılır)
//  l_bitti {tur,sure}          Yürüyen çıkışa ulaştı (onay gelene kadar tekrarlanır)
//  l_tamam {tur}               l_bitti alındı
export class Labirent extends Phaser.Scene {
  constructor() {
    super('Labirent');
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
    this.sureler = [];
    this.yuruyenler = [];
    this.dom = document.createElement('div');
    this.dom.className = 'oyun-dom lab-dom';
    document.getElementById('ekran').append(this.dom);

    this.dinlemeyiBirak = this.kanal.dinle((tip, veri) => this.mesajAl(tip, veri));
    this.events.once('shutdown', () => this.temizle());
    this.events.once('destroy', () => this.temizle());
    this.tusDinleyici = (e) => this.tus(e);
    window.addEventListener('keydown', this.tusDinleyici);

    this.turaHazirlan(0);
  }

  temizle() {
    this.zamanlayicilariDurdur();
    window.removeEventListener('keydown', this.tusDinleyici);
    this.dinlemeyiBirak?.();
    this.dinlemeyiBirak = null;
    this.uc?.yokEt();
    this.uc = null;
    cancelAnimationFrame(this.haritaDongusu);
    this.dom?.remove();
    this.dom = null;
  }

  zamanlayicilariDurdur() {
    clearInterval(this.hazirSinyali);
    clearInterval(this.saat);
    clearInterval(this.konumSinyali);
    clearInterval(this.bittiSinyali);
    clearTimeout(this.gecikme);
  }

  duzenDegisti() {}

  // ------------------------------------------------------------ tur akışı

  turaHazirlan(tur) {
    this.zamanlayicilariDurdur();
    this.uc?.yokEt();
    this.uc = null;
    cancelAnimationFrame(this.haritaDongusu);

    this.tur = tur;
    this.durum = 'hazirlik';
    this.partnerHazir = false;
    this.cevapVerildi = false;
    this.lab = labirentUret(`${this.tohum}-${tur}`, this.zorluk);
    // İlk turda kimliği küçük olan yürür, sonra roller değişir
    this.benYururum = (tur % 2 === 0) === this.benimId < this.partnerId;
    this.yuruyenler[tur] = this.benYururum ? this.benimId : this.partnerId;
    this.konum = { ...this.lab.baslangic };
    this.konumNo = 0;
    this.gelenNo = -1;
    this.gezilen = new Set([`${this.konum.x},${this.konum.y}`]);
    this.denenenYanlis = new Set();
    this.kilit = false;

    const rol = this.benYururum ? t('labSenYuruyen') : t('labSenHaritaci');
    const aciklama = t(this.benYururum ? 'labYuruyenAciklama' : 'labHaritaciAciklama', { ad: this.partnerAdi });
    this.dom.innerHTML = `
      <div class="kart lab-giris">
        <p class="tanima-etiket">${t('labTur', { i: tur + 1, n: TUR_SAYISI })}</p>
        <div class="lab-rol-ikon">${this.benYururum ? '🧭' : '🗺️'}</div>
        <h2>${rol}</h2>
        <p class="alt lab-aciklama"></p>
        <p class="bekleniyor lab-bekle">${t('labHazirlaniyor', { ad: this.partnerAdi })}</p>
      </div>
    `;
    this.dom.querySelector('.lab-aciklama').textContent = aciklama;

    const gonder = () => this.kanal.gonder('l_hazir', { tur });
    gonder();
    this.hazirSinyali = setInterval(gonder, 1500);
  }

  baslatKontrol() {
    if (this.durum !== 'hazirlik' || !this.partnerHazir) return;
    this.durum = 'sayim';
    clearInterval(this.hazirSinyali);
    const bekleYazi = this.dom?.querySelector('.lab-bekle');
    if (bekleYazi) bekleYazi.textContent = t('labBasliyor');
    sesCal('tur');
    this.gecikme = setTimeout(() => this.turuBaslat(), 2600);
  }

  async turuBaslat() {
    if (!this.dom) return;
    this.durum = 'oyun';
    this.baslangic = Date.now();
    if (this.benYururum) await this.yuruyenKur();
    else this.haritaciKur();
    this.saat = setInterval(() => this.saatYaz(), 500);
    this.saatYaz();
  }

  saatYaz() {
    const el = this.dom?.querySelector('.lab-sure');
    if (el) el.textContent = sureYazi(Date.now() - this.baslangic);
  }

  turBitti(sure) {
    if (this.durum === 'ara' || this.durum === 'son') return;
    this.durum = 'ara';
    this.sureler[this.tur] = sure;
    this.zamanlayicilariDurdur();
    this.bittiOnay = false;
    if (this.benYururum) {
      // Partner bitişi kaçırırsa takılmasın: onay gelene kadar tekrarla
      const gonder = () => this.kanal.gonder('l_bitti', { tur: this.tur, sure });
      gonder();
      let kalan = 12;
      this.bittiSinyali = setInterval(() => (--kalan > 0 && !this.bittiOnay ? gonder() : clearInterval(this.bittiSinyali)), 1500);
    }
    sesCal('yildiz');

    const son = this.tur + 1 >= TUR_SAYISI;
    const kart = document.createElement('div');
    kart.className = 'lab-ortu';
    kart.innerHTML = `
      <div class="kart lab-giris">
        <div class="lab-rol-ikon">💗</div>
        <h2>${t('labCikis')}</h2>
        <p class="alt">${t('labTurSuresi', { sure: sureYazi(sure) })}</p>
        <p class="bekleniyor">${son ? '' : t('labSiradaki')}</p>
      </div>`;
    this.dom.append(kart);

    this.gecikme = setTimeout(() => {
      this.uc?.yokEt();
      this.uc = null;
      if (son) this.sonuc();
      else this.turaHazirlan(this.tur + 1);
    }, 3200);
  }

  sonuc() {
    this.durum = 'son';
    cancelAnimationFrame(this.haritaDongusu);
    const toplam = this.sureler.reduce((a, b) => a + (b || 0), 0);
    const turlar = this.sureler.map((s, i) => ({
      sure: s || 0,
      ben: this.yuruyenler[i] === this.benimId,
    }));
    this.dom.innerHTML = `
      <div class="kart tanima-kart tanima-sonuc lab-sonuc">
        <p class="tanima-etiket">${t('labSonucBaslik')}</p>
        <div class="tanima-buyuk lab-toplam">${sureYazi(toplam)}</div>
        <p class="alt">${t('labToplam')} · ${t('zorluk_' + this.zorluk)}</p>
        <ul class="lab-turlar">${turlar.map((x, i) => `<li><span data-ad="${i}"></span><strong>${sureYazi(x.sure)}</strong></li>`).join('')}</ul>
      </div>`;
    // İsimler kullanıcıdan gelir: textContent ile eklenir
    turlar.forEach((x, i) => {
      const el = this.dom.querySelector(`[data-ad="${i}"]`);
      if (el) el.textContent = x.ben ? t('labSonucTurSen', { i: i + 1 }) : t('labSonucTur', { i: i + 1, ad: this.partnerAdi });
    });

    const ozet = t('labOzet', { zorluk: t('zorluk_' + this.zorluk), sure: sureYazi(toplam) });
    bekle(this, 3200, () => {
      this.dom?.querySelector('.lab-sonuc')?.classList.add('gizle');
      kalpBirlesmesi(this, this.scale.width / 2, this.scale.height / 2 - 60, () => this.bittiBildir?.(toplam, ozet));
    });
  }

  // ------------------------------------------------------------ mesajlar

  mesajAl(tip, veri) {
    if (!tip.startsWith('l_')) return;
    if (tip === 'l_hazir') {
      if (veri.tur !== this.tur) return;
      this.partnerHazir = true;
      // Partner bizim sinyalimizi kaçırmış olabilir: bir kez cevap ver
      if (!this.cevapVerildi) {
        this.cevapVerildi = true;
        this.kanal.gonder('l_hazir', { tur: this.tur });
      }
      this.baslatKontrol();
    } else if (tip === 'l_konum') {
      if (veri.tur !== this.tur || this.benYururum || veri.n <= this.gelenNo) return;
      this.gelenNo = veri.n;
      this.partnerKonumu(veri);
    } else if (tip === 'l_bitti') {
      this.kanal.gonder('l_tamam', { tur: veri.tur });
      if (veri.tur === this.tur && !this.benYururum && (this.durum === 'oyun' || this.durum === 'sayim')) this.turBitti(veri.sure);
    } else if (tip === 'l_tamam') {
      if (veri.tur === this.tur) {
        this.bittiOnay = true;
        clearInterval(this.bittiSinyali);
      }
    }
  }

  // ------------------------------------------------------------ Yürüyen

  async yuruyenKur() {
    this.dom.innerHTML = `
      <div class="lab-yuruyen">
        <div class="lab-ust">
          <span class="lab-etiket">${t('labTur', { i: this.tur + 1, n: TUR_SAYISI })} · ${t('labYuruyen')}</span>
          <span class="lab-sure">0:00</span>
        </div>
        <div class="lab-3d"><div class="lab-flas"></div><p class="lab-bilgi" aria-live="polite"></p>${this.zorluk === 'kolay' ? '<canvas class="lab-mini" width="120" height="120" aria-hidden="true"></canvas>' : ''}</div>
        <p class="lab-ipucu">${t('labYuruyenIpucu', { ad: this.partnerAdi })}</p>
        <div class="lab-tuslar">
          <button data-k="sol" aria-label="${t('labSola')}">⟲</button>
          <button data-k="ileri" aria-label="${t('labIleri')}">▲</button>
          <button data-k="sag" aria-label="${t('labSaga')}">⟳</button>
          <button data-k="geri" aria-label="${t('labGeri')}" class="lab-geri">▼</button>
        </div>
      </div>`;
    this.dom.querySelectorAll('.lab-tuslar button').forEach((b) => {
      b.onclick = () => this.hareket(b.dataset.k);
    });

    // Kaydırarak da yürünebilir
    const alan = this.dom.querySelector('.lab-3d');
    let bas = null;
    alan.addEventListener('pointerdown', (e) => (bas = { x: e.clientX, y: e.clientY }));
    alan.addEventListener('pointerup', (e) => {
      if (!bas) return;
      const dx = e.clientX - bas.x;
      const dy = e.clientY - bas.y;
      bas = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
      if (Math.abs(dx) > Math.abs(dy)) this.hareket(dx > 0 ? 'sag' : 'sol');
      else this.hareket(dy < 0 ? 'ileri' : 'geri');
    });

    try {
      const { sahne3dKur } = await import('./labirent3d.js');
      if (!this.dom || this.durum !== 'oyun') return;
      this.uc = await sahne3dKur(alan, this.lab);
      this.uc.konumla(this.konum.x, this.konum.y, this.konum.yon, true);
    } catch (e) {
      console.error(e);
      this.bilgi(t('lab3dYok'), 6000);
    }
    this.miniCiz();
    this.konumGonder();
    // Haritacı kaçırırsa diye konumu ara ara yeniden gönder
    this.konumSinyali = setInterval(() => this.konumGonder(null, null, true), 2000);
  }

  tus(e) {
    if (this.durum !== 'oyun' || !this.benYururum) return;
    if (e.target?.closest?.('input, textarea')) return; // sohbete yazarken yürümesin
    const k = { ArrowUp: 'ileri', KeyW: 'ileri', ArrowDown: 'geri', KeyS: 'geri', ArrowLeft: 'sol', KeyA: 'sol', ArrowRight: 'sag', KeyD: 'sag' }[
      e.code
    ];
    if (k) {
      e.preventDefault();
      this.hareket(k);
    }
  }

  hareket(k) {
    if (this.durum !== 'oyun' || !this.benYururum || this.kilit) return;
    const p = this.konum;
    if (k === 'sol' || k === 'sag') {
      p.yon = (p.yon + (k === 'sag' ? 1 : 3)) % 4;
      this.uc?.konumla(p.x, p.y, p.yon);
      this.konumGonder();
      return;
    }
    const adim = k === 'ileri' ? 1 : -1;
    const [dx, dy] = YONLER[p.yon];
    const nx = p.x + dx * adim;
    const ny = p.y + dy * adim;
    const hucre = this.lab.izgara[ny]?.[nx];

    if (hucre === 1 || hucre === undefined) {
      this.uc?.carp(adim > 0 ? p.yon : (p.yon + 2) % 4);
      sesCal('tik');
      navigator.vibrate?.(25);
      this.bilgi(t('labDuvar'), 900);
      return;
    }

    if (hucre === 2) {
      const kapi = kapiBul(this.lab, nx, ny);
      const i = this.lab.kapilar.indexOf(kapi);
      if (!kapi.dogru) return this.yanlisKapi(i);
      if (!kapi.acik) {
        kapi.acik = true;
        this.uc?.kapiAc(i);
        sesCal('dogru');
        this.bilgi(t('labKapiAcildi'), 1400);
        p.x = nx;
        p.y = ny;
        this.adimAt('kapi_acik', i);
        return;
      }
    }

    p.x = nx;
    p.y = ny;
    this.adimAt();
  }

  adimAt(olay = null, kapi = null) {
    const p = this.konum;
    this.gezilen.add(`${p.x},${p.y}`);
    this.uc?.konumla(p.x, p.y, p.yon);
    sesCal('al');
    this.miniCiz();
    this.konumGonder(olay, kapi);
    if (p.x === this.lab.cikis.x && p.y === this.lab.cikis.y) this.turBitti(Date.now() - this.baslangic);
  }

  yanlisKapi(i) {
    this.kilit = true;
    this.uc?.kapiReddet(i);
    sesCal('yanlis');
    navigator.vibrate?.([40, 60, 40]);
    this.bilgi(t('labYanlisKapi'), 2200);
    const flas = this.dom.querySelector('.lab-flas');
    flas?.classList.add('kirmizi');
    this.konumGonder('kapi_yanlis', i);
    // Kısa kararma, sonra bölgenin başına dön
    setTimeout(() => flas?.classList.replace('kirmizi', 'karanlik'), 450);
    setTimeout(() => {
      if (!this.dom || this.durum !== 'oyun') return;
      const g = bolgeGirisi(this.lab, bolgeNo(this.lab, this.konum.y));
      Object.assign(this.konum, { x: g.x, y: g.y, yon: 2 });
      this.uc?.konumla(g.x, g.y, 2, true);
      this.gezilen.add(`${g.x},${g.y}`);
      this.miniCiz();
      this.konumGonder('geri_don');
      flas?.classList.remove('karanlik');
      this.kilit = false;
    }, 1100);
  }

  konumGonder(olay = null, kapi = null, tekrar = false) {
    const p = this.konum;
    if (!tekrar) this.konumNo++;
    this.kanal.gonder('l_konum', { tur: this.tur, n: this.konumNo, x: p.x, y: p.y, yon: p.yon, olay: tekrar ? null : olay, kapi });
  }

  bilgi(metin, sure = 1500) {
    const el = this.dom?.querySelector('.lab-bilgi');
    if (!el) return;
    el.textContent = metin;
    el.classList.add('gorunur');
    clearTimeout(this.bilgiZamani);
    this.bilgiZamani = setTimeout(() => el.classList.remove('gorunur'), sure);
  }

  // Kolay seviyede köşede gezilen yerlerin küçük haritası
  miniCiz() {
    const c = this.dom?.querySelector('.lab-mini');
    if (!c) return;
    const g = c.getContext('2d');
    const h = Math.min(c.width / this.lab.G, c.height / this.lab.Y);
    const ox = (c.width - h * this.lab.G) / 2;
    const oy = (c.height - h * this.lab.Y) / 2;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = 'rgba(255, 244, 230, 0.85)';
    for (const s of this.gezilen) {
      const [x, y] = s.split(',').map(Number);
      g.fillRect(ox + x * h, oy + y * h, h + 0.4, h + 0.4);
    }
    const p = this.konum;
    g.fillStyle = '#d4537e';
    g.beginPath();
    g.arc(ox + (p.x + 0.5) * h, oy + (p.y + 0.5) * h, h * 0.75, 0, Math.PI * 2);
    g.fill();
  }

  // ------------------------------------------------------------ Haritacı

  haritaciKur() {
    const kartlar = this.lab.gecitler
      .map((gc, i) => {
        const rk = RENKLER.find((r) => r.id === gc.dogru);
        return `<li class="lab-gecit" data-i="${i}">
          <span class="lab-gecit-no">${t('labGecit', { n: i + 1 })}</span>
          <span class="lab-renk" style="--renk:${rk.hex};--koyu:${rk.koyu}">${sembolSvg(rk.sembol)}<b>${t('renk_' + rk.id)}</b></span>
          <span class="lab-gecildi">✓</span>
        </li>`;
      })
      .join('');
    this.dom.innerHTML = `
      <div class="lab-haritaci">
        <div class="lab-ust">
          <span class="lab-etiket">${t('labTur', { i: this.tur + 1, n: TUR_SAYISI })} · ${t('labHaritaci')}</span>
          <span class="lab-sure">0:00</span>
        </div>
        <div class="lab-govde">
          <div class="lab-harita-kutu"><canvas class="lab-harita" role="img" aria-label="${t('labHaritaEtiket')}"></canvas></div>
          <div class="lab-kart">
            <p class="lab-kart-baslik">${t('labDogruKapilar')}</p>
            <ul>${kartlar}</ul>
            <p class="lab-ipucu">${t('labHaritaciIpucu', { ad: this.partnerAdi })}</p>
            <p class="lab-bilgi" aria-live="polite"></p>
          </div>
        </div>
      </div>`;
    this.yuruyenCiz = { x: this.konum.x, y: this.konum.y, aci: this.konum.yon };
    this.gecitDurumu();
    const dongu = () => {
      this.haritaCiz();
      this.haritaDongusu = requestAnimationFrame(dongu);
    };
    dongu();
  }

  partnerKonumu(v) {
    Object.assign(this.konum, { x: v.x, y: v.y, yon: v.yon });
    this.gezilen.add(`${v.x},${v.y}`);
    if (v.olay === 'kapi_acik') {
      const k = this.lab.kapilar[v.kapi];
      if (k) k.acik = true;
      sesCal('dogru');
      this.bilgi(t('labKapiAcildi'), 1800);
    } else if (v.olay === 'kapi_yanlis') {
      this.denenenYanlis.add(v.kapi);
      this.yanlisAni = { i: v.kapi, an: performance.now() };
      sesCal('yanlis');
      this.bilgi(t('labYanlisKapiHaritaci', { ad: this.partnerAdi }), 2400);
    }
    this.gecitDurumu();
  }

  gecitDurumu() {
    const simdiki = bolgeNo(this.lab, this.konum.y);
    this.dom?.querySelectorAll('.lab-gecit').forEach((li) => {
      const i = Number(li.dataset.i);
      li.classList.toggle('simdi', i === simdiki);
      li.classList.toggle('gecildi', i < simdiki);
    });
  }

  haritaCiz() {
    const c = this.dom?.querySelector('.lab-harita');
    if (!c) return;
    const kutu = c.parentElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const L = this.lab;
    const h = Math.max(4, Math.floor(Math.min(kutu.clientWidth / L.G, kutu.clientHeight / L.Y)));
    const W = h * L.G;
    const H = h * L.Y;
    if (c.width !== W * dpr || c.height !== H * dpr) {
      c.width = W * dpr;
      c.height = H * dpr;
      c.style.width = `${W}px`;
      c.style.height = `${H}px`;
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);

    // Zemin ve çalılar
    g.fillStyle = '#f6e6c8';
    g.beginPath();
    g.roundRect(0, 0, W, H, h * 0.6);
    g.fill();
    for (let y = 0; y < L.Y; y++)
      for (let x = 0; x < L.G; x++) {
        if (L.izgara[y][x] !== 1) continue;
        g.fillStyle = (x + y) % 3 === 0 ? '#5f9a45' : '#6aa84f';
        g.beginPath();
        g.roundRect(x * h + 0.5, y * h + 0.5, h - 1, h - 1, h * 0.3);
        g.fill();
      }

    // Yürüyenin bulunduğu bölge dışını hafif soluklaştır
    const bolge = bolgeNo(L, this.konum.y);
    const yuk = (L.Y - 1) / (L.gecitler.length + 1);
    g.fillStyle = 'rgba(43, 45, 66, 0.18)';
    if (bolge > 0) g.fillRect(0, 0, W, bolge * yuk * h);
    g.fillRect(0, ((bolge + 1) * yuk + 1) * h, W, H);

    // Kapılar: renkleri Haritacı görmez (gri); açılan yeşil, denenen yanlış kırmızı çarpı
    const an = performance.now();
    L.kapilar.forEach((k, i) => {
      const cx = (k.x + 0.5) * h;
      const cy = (k.y + 0.5) * h;
      g.fillStyle = k.acik ? '#97c459' : this.denenenYanlis.has(i) ? '#e8a0a0' : '#b9b4c9';
      g.beginPath();
      g.roundRect(k.x * h + h * 0.08, k.y * h + h * 0.2, h * 0.84, h * 0.6, h * 0.25);
      g.fill();
      g.strokeStyle = '#2b2d42';
      g.lineWidth = Math.max(1.2, h * 0.1);
      g.lineCap = 'round';
      if (k.acik) {
        g.beginPath();
        g.moveTo(cx - h * 0.2, cy);
        g.lineTo(cx - h * 0.05, cy + h * 0.15);
        g.lineTo(cx + h * 0.22, cy - h * 0.15);
        g.stroke();
      } else if (this.denenenYanlis.has(i)) {
        g.beginPath();
        g.moveTo(cx - h * 0.15, cy - h * 0.15);
        g.lineTo(cx + h * 0.15, cy + h * 0.15);
        g.moveTo(cx + h * 0.15, cy - h * 0.15);
        g.lineTo(cx - h * 0.15, cy + h * 0.15);
        g.stroke();
      } else {
        g.fillStyle = '#2b2d42';
        g.font = `700 ${Math.max(8, h * 0.5)}px Nunito, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', cx, cy + 0.5);
      }
      // Yanlış denendiği an kısa kırmızı halka
      if (this.yanlisAni?.i === i) {
        const s = (an - this.yanlisAni.an) / 900;
        if (s < 1) {
          g.strokeStyle = `rgba(226, 66, 74, ${1 - s})`;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(cx, cy, h * (0.5 + s), 0, Math.PI * 2);
          g.stroke();
        }
      }
    });

    // Çıkış kalbi
    const kx = (L.cikis.x + 0.5) * h;
    const ky = (L.cikis.y + 0.5) * h;
    const ks = h * (0.042 + Math.sin(an / 300) * 0.004);
    g.save();
    g.translate(kx - 12 * ks, ky - 12 * ks);
    g.scale(ks, ks);
    g.fillStyle = '#d4537e';
    g.fill(new Path2D(SEMBOLLER.kalp));
    g.restore();

    // Yürüyen: yumuşak kayan pembe nokta ve baktığı yönü gösteren ok
    const y = this.yuruyenCiz;
    y.x += (this.konum.x - y.x) * 0.25;
    y.y += (this.konum.y - y.y) * 0.25;
    let d = this.konum.yon - y.aci;
    while (d > 2) d -= 4;
    while (d < -2) d += 4;
    y.aci += d * 0.25;
    const px = (y.x + 0.5) * h;
    const py = (y.y + 0.5) * h;
    const a = (y.aci * Math.PI) / 2 - Math.PI / 2;
    g.fillStyle = 'rgba(212, 83, 126, 0.25)';
    g.beginPath();
    g.arc(px, py, h * (0.7 + Math.sin(an / 250) * 0.08), 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d4537e';
    g.beginPath();
    g.arc(px, py, h * 0.36, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(px + Math.cos(a) * h * 0.3, py + Math.sin(a) * h * 0.3);
    g.lineTo(px + Math.cos(a + 2.4) * h * 0.2, py + Math.sin(a + 2.4) * h * 0.2);
    g.lineTo(px + Math.cos(a - 2.4) * h * 0.2, py + Math.sin(a - 2.4) * h * 0.2);
    g.closePath();
    g.fill();
  }
}

function sureYazi(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function sembolSvg(sembol) {
  return `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${SEMBOLLER[sembol]}" fill="currentColor"/></svg>`;
}
