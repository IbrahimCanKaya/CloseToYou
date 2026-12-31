// Bomba İmha: 3D bomba (Three.js). Sürükleyerek çevrilir; kablolar kesilir, vidalar sökülür,
// düğmeler basılır, şalterler çevrilir. Her dokunuş ayar.eylem(i, ad, veri) ile oyuna gider,
// dönen sonuca göre (hata / ilerle / çözüldü) burada canlandırılır.
import {
  KABLO_HEX, DUGME_HEX, SERIT_HEX, SALTER_HEX, ISIK_HEX, ISIK_RENK, MORS, MORS_FREKANS, LAB_HARITA, LAB_N,
} from './bombaUret.js';

const GEN = 4.4; // gövde genişliği
const YUK = 3.0;
const DER = 2.2;
const YUVA_W = 1.95;
const YUVA_H = 1.25;
const EMOJI = "'Noto Color Emoji','Apple Color Emoji','Segoe UI Emoji',sans-serif";

function tuval(w, h, ciz) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  if (ciz) ciz(c.getContext('2d'), w, h);
  return c;
}

export async function sahneKur(kap, bomba, ayar) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js');
  const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');
  const telefon = Math.min(window.innerWidth, window.innerHeight) < 600;
  const atilacak = [];
  const at = (o) => (atilacak.push(o), o);

  const ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, telefon ? 1.75 : 2));
  ren.toneMapping = THREE.ACESFilmicToneMapping;
  ren.toneMappingExposure = 1.0;
  ren.outputColorSpace = THREE.SRGBColorSpace;
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.setClearColor('#efe2f1', 1);
  ren.domElement.className = 'bomba-tuval';
  kap.style.background = '#efe2f1';
  kap.append(ren.domElement);

  const sahne = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(ren);
  const ortam = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  sahne.environment = ortam;
  pmrem.dispose();
  // Arka plan: yumuşak pastel geçiş
  const arka = at(
    new THREE.CanvasTexture(
      tuval(8, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, '#d9c9f0');
        gr.addColorStop(0.55, '#f6dbe8');
        gr.addColorStop(1, '#f9e9df');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }),
    ),
  );
  arka.colorSpace = THREE.SRGBColorSpace;
  sahne.background = arka;

  const kamera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const gunes = new THREE.DirectionalLight('#fff4ea', 1.6);
  gunes.position.set(3, 7, 6);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(telefon ? 1024 : 2048, telefon ? 1024 : 2048);
  Object.assign(gunes.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  gunes.shadow.bias = -0.0004;
  gunes.shadow.normalBias = 0.02;
  sahne.add(gunes, new THREE.HemisphereLight('#fff6fb', '#c9b8e6', 0.6));

  // Zemindeki yumuşak gölge
  const golgeDoku = at(
    new THREE.CanvasTexture(
      tuval(128, 128, (g, w) => {
        const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        gr.addColorStop(0, 'rgba(70,40,90,0.35)');
        gr.addColorStop(1, 'rgba(70,40,90,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, w);
      }),
    ),
  );
  const golge = new THREE.Mesh(at(new THREE.PlaneGeometry(7, 4.2)), at(new THREE.MeshBasicMaterial({ map: golgeDoku, transparent: true, depthWrite: false })));
  golge.rotation.x = -Math.PI / 2;
  golge.position.y = -2.15;
  sahne.add(golge);

  // ------------------------------------------------------------ malzemeler ve yardımcılar
  const mat = (renk, o = {}) => at(new THREE.MeshStandardMaterial({ color: renk, roughness: 0.55, metalness: 0, ...o }));
  const M = {
    govde: mat('#f3a9c4', { roughness: 0.42, metalness: 0.15 }),
    kose: mat('#d987a8', { roughness: 0.7 }),
    plaka: mat('#fbf3e8', { roughness: 0.6 }),
    plakaKenar: mat('#e9dccb', { roughness: 0.7 }),
    metal: mat('#c9c6cf', { roughness: 0.28, metalness: 0.9 }),
    koyuMetal: mat('#8d8896', { roughness: 0.35, metalness: 0.85 }),
    bakir: mat('#d98b52', { roughness: 0.3, metalness: 0.9 }),
    siyahPlastik: mat('#2f3040', { roughness: 0.45 }),
    led: mat('#bdb3a8', { roughness: 0.2 }),
    kapak: mat('#c8b4e8', { roughness: 0.35, metalness: 0.35 }),
  };
  const kutu = (w, h, d, r = 0.04) => at(new RoundedBoxGeometry(w, h, d, 3, r));
  const silindir = (r1, r2, h, s = 24) => at(new THREE.CylinderGeometry(r1, r2, h, s));
  const kure = (r) => at(new THREE.SphereGeometry(r, 20, 14));

  function yaziDoku(w, h, ciz) {
    const c = tuval(w, h);
    const d = at(new THREE.CanvasTexture(c));
    d.colorSpace = THREE.SRGBColorSpace;
    d.anisotropy = 4;
    const yenile = (...a) => {
      ciz(c.getContext('2d'), w, h, ...a);
      d.needsUpdate = true;
    };
    yenile();
    return { d, yenile };
  }

  // ------------------------------------------------------------ gövde
  const bombaGrup = new THREE.Group();
  sahne.add(bombaGrup);
  const govde = new THREE.Mesh(kutu(GEN, YUK, DER, 0.2), M.govde);
  govde.castShadow = govde.receiveShadow = true;
  bombaGrup.add(govde);
  // Köşe tamponları
  for (const sx of [-1, 1])
    for (const sy of [-1, 1]) {
      const k = new THREE.Mesh(kutu(0.42, 0.42, DER + 0.12, 0.1), M.kose);
      k.position.set(sx * (GEN / 2 - 0.12), sy * (YUK / 2 - 0.12), 0);
      k.castShadow = true;
      bombaGrup.add(k);
    }
  // Üst: seri numarası etiketi ve iki cıvata
  const seri = yaziDoku(512, 160, (g, w, h) => {
    g.fillStyle = '#fffaf2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e3d3c0';
    g.lineWidth = 8;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#9a8aa0';
    g.font = '700 34px Nunito, sans-serif';
    g.textAlign = 'center';
    g.fillText('SERİ / SERIAL', w / 2, 52);
    g.fillStyle = '#3b2f3f';
    g.font = '900 72px ui-monospace, monospace';
    g.fillText(bomba.seri, w / 2, 128);
  });
  const etiket = new THREE.Mesh(at(new THREE.PlaneGeometry(1.7, 0.53)), at(new THREE.MeshStandardMaterial({ map: seri.d, roughness: 0.8 })));
  etiket.rotation.x = -Math.PI / 2;
  etiket.position.set(0.3, YUK / 2 + 0.005, 0);
  bombaGrup.add(etiket);
  for (const sx of [-1.35, 1.6]) {
    const c = new THREE.Mesh(silindir(0.09, 0.09, 0.06, 6), M.metal);
    c.position.set(sx, YUK / 2 + 0.03, 0.55);
    bombaGrup.add(c);
  }
  // Yanlar: piller (sayısı kılavuzdaki kurallar için önemli)
  const pilMat = mat('#8fc1ea', { roughness: 0.35, metalness: 0.3 });
  const pilUc = mat('#e8e4ec', { roughness: 0.25, metalness: 0.9 });
  for (let i = 0; i < bomba.pil; i++) {
    const yan = i % 2 === 0 ? 1 : -1;
    const sira = Math.floor(i / 2);
    const g = new THREE.Group();
    const p = new THREE.Mesh(silindir(0.2, 0.2, 1.1), pilMat);
    p.rotation.x = Math.PI / 2;
    p.castShadow = true;
    const u = new THREE.Mesh(silindir(0.08, 0.08, 0.08, 12), pilUc);
    u.rotation.x = Math.PI / 2;
    u.position.z = 0.59;
    const kemer = new THREE.Mesh(silindir(0.205, 0.205, 0.12), mat('#f7f3ec'));
    kemer.rotation.x = Math.PI / 2;
    kemer.position.z = -0.25;
    g.add(p, u, kemer);
    g.position.set(yan * (GEN / 2 + 0.12), 0.45 - sira * 0.6, 0);
    bombaGrup.add(g);
  }
  // Yan havalandırma ızgarası (süs)
  for (const yan of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const iz = new THREE.Mesh(kutu(0.04, 0.08, 1.2, 0.02), M.kose);
      iz.position.set(yan * (GEN / 2 + 0.005), -0.55 - i * 0.16, 0);
      bombaGrup.add(iz);
    }

  // ------------------------------------------------------------ etkileşim kayıtları
  const etkilesimli = []; // raycast'te tıklanabilen her şey
  const kayit = (mesh, etk) => {
    mesh.userData.etk = etk;
    etkilesimli.push(mesh);
    return mesh;
  };
  const gorunmez = at(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  const animasyonlar = []; // her karede çağrılır: (dt, t) => bitti mi
  const animasyon = (f) => animasyonlar.push(f);

  // Basılabilir küçük tuş (yuvarlak ya da kare)
  function tus(grup, x, y, metin, renk = '#efe6da', { w = 0.26, h = 0.2, yuvarlak = false, yaziRenk = '#3b2f3f', boy = 72 } = {}) {
    const t = new THREE.Group();
    t.position.set(x, y, 0.06);
    const taban = new THREE.Mesh(yuvarlak ? silindir(w / 2 + 0.03, w / 2 + 0.03, 0.03) : kutu(w + 0.05, h + 0.05, 0.03, 0.015), M.plakaKenar);
    if (yuvarlak) taban.rotation.x = Math.PI / 2;
    const dok = yaziDoku(128, 128 * (h / w), (g, cw, ch) => {
      g.fillStyle = renk;
      g.fillRect(0, 0, cw, ch);
      g.fillStyle = yaziRenk;
      // Ok işaretleri emoji fontuna düşmesin: üçgen olarak çiz
      const ok = { '▲': 0, '▶': 1, '▼': 2, '◀': 3 }[metin];
      if (ok !== undefined) {
        const r = Math.min(cw, ch) * 0.26;
        g.save();
        g.translate(cw / 2, ch / 2);
        g.rotate((ok * Math.PI) / 2);
        g.beginPath();
        g.moveTo(0, -r);
        g.lineTo(r * 0.95, r * 0.7);
        g.lineTo(-r * 0.95, r * 0.7);
        g.closePath();
        g.fill();
        g.restore();
        return;
      }
      g.font = `900 ${boy}px Nunito, ${EMOJI}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(metin, cw / 2, ch / 2 + 4);
    });
    const ust = new THREE.Mesh(yuvarlak ? silindir(w / 2, w / 2, 0.08) : kutu(w, h, 0.08, 0.03), [
      mat(renk), mat(renk), mat(renk), mat(renk), at(new THREE.MeshStandardMaterial({ map: dok.d, roughness: 0.45 })), mat(renk),
    ].slice(0, yuvarlak ? 3 : 6));
    if (yuvarlak) {
      ust.material = [mat(renk), at(new THREE.MeshStandardMaterial({ map: dok.d, roughness: 0.45 })), mat(renk)];
      ust.rotation.x = Math.PI / 2;
    }
    ust.position.z = 0.04;
    ust.castShadow = true;
    t.add(taban, ust);
    grup.add(t);
    t.userData.bas = () => {
      ust.position.z = 0.015;
      setTimeout(() => (ust.position.z = 0.04), 140);
    };
    return { grup: t, ust };
  }

  // ------------------------------------------------------------ yuvalar
  const yuvaGruplari = [];
  function yuvaKur(yuz, x, y) {
    const g = new THREE.Group();
    g.userData.yuva = { yuz };
    yuvaGruplari.push(g);
    const px = (x === 0 ? -1 : 1) * 1.05;
    const py = (y === 0 ? 1 : -1) * 0.7;
    if (yuz === 0) g.position.set(px, py, DER / 2);
    else {
      g.position.set(-px, py, -DER / 2);
      g.rotation.y = Math.PI;
    }
    const plaka = new THREE.Mesh(kutu(YUVA_W, YUVA_H, 0.08, 0.05), M.plaka);
    plaka.receiveShadow = true;
    g.add(plaka);
    // Köşe vidaları (süs)
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const v = new THREE.Mesh(silindir(0.035, 0.035, 0.03, 8), M.metal);
        v.rotation.x = Math.PI / 2;
        v.position.set(sx * (YUVA_W / 2 - 0.07), sy * (YUVA_H / 2 - 0.07), 0.05);
        g.add(v);
      }
    bombaGrup.add(g);
    return g;
  }

  // Sayaç (ön sol üst)
  const sayacYuva = yuvaKur(0, 0, 0);
  let sayacYazi = '';
  let hataSayisi = 0;
  let sayacRenk = '#ff6f85';
  const sayac = yaziDoku(512, 220, (g, w, h) => {
    g.fillStyle = '#1d1b2b';
    g.fillRect(0, 0, w, h);
    g.font = '900 150px ui-monospace, Menlo, Consolas, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,111,133,0.12)';
    g.fillText('8:88', w / 2, h / 2 + 6);
    g.fillStyle = sayacRenk;
    g.shadowColor = sayacRenk;
    g.shadowBlur = 24;
    g.fillText(sayacYazi || '0:00', w / 2, h / 2 + 6);
  });
  const ekranCerceve = new THREE.Mesh(kutu(1.45, 0.7, 0.1, 0.05), M.siyahPlastik);
  ekranCerceve.position.set(-0.12, 0.08, 0.07);
  const ekran = new THREE.Mesh(at(new THREE.PlaneGeometry(1.3, 0.56)), at(new THREE.MeshBasicMaterial({ map: sayac.d, toneMapped: false })));
  ekran.position.set(-0.12, 0.08, 0.125);
  sayacYuva.add(ekranCerceve, ekran);
  // Hata lambaları
  const hataLamba = [0, 1].map((i) => {
    const l = new THREE.Mesh(kure(0.075), mat('#5a4f5c', { roughness: 0.2 }));
    l.position.set(0.78, 0.2 - i * 0.26, 0.08);
    sayacYuva.add(l);
    return l;
  });
  const hataYazi = yaziDoku(128, 64, (g, w, h) => {
    g.fillStyle = '#fbf3e8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#9a8aa0';
    g.font = '800 34px Nunito, sans-serif';
    g.textAlign = 'center';
    g.fillText('✕ ✕', w / 2, 44);
  });
  const hyz = new THREE.Mesh(at(new THREE.PlaneGeometry(0.34, 0.17)), at(new THREE.MeshBasicMaterial({ map: hataYazi.d })));
  hyz.position.set(0.78, 0.42, 0.045);
  sayacYuva.add(hyz);

  function ledYak(mod, renk, sure = 0) {
    mod.led.material = mat(renk, { emissive: renk, emissiveIntensity: 1.4, roughness: 0.2 });
    if (sure) setTimeout(() => !mod.cozuldu && (mod.led.material = mat('#bdb3a8', { roughness: 0.15 })), sure);
  }

  let moduller = [];
  // ------------------------------------------------------------ modül kurucuları
  const KURUCU = {
    kablolar(mod) {
      const { m, g, i } = mod;
      const n = m.renkler.length;
      mod.teller = m.renkler.map((renk, k) => {
        const y = 0.3 - (k * 0.74) / Math.max(1, n - 1);
        for (const sx of [-1, 1]) {
          const t = new THREE.Mesh(silindir(0.05, 0.06, 0.1, 12), M.metal);
          t.rotation.x = Math.PI / 2;
          t.position.set(sx * 0.72, y, 0.08);
          g.add(t);
        }
        const malz = mat(KABLO_HEX[renk], { roughness: 0.35 });
        const yarilar = [-1, 1].map((sx) => {
          const pivot = new THREE.Group();
          pivot.position.set(sx * 0.72, y, 0.12);
          const egri = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(-sx * 0.36, -0.02, 0.1),
            new THREE.Vector3(-sx * 0.72, 0, 0.06),
          );
          const tel = new THREE.Mesh(at(new THREE.TubeGeometry(egri, 16, 0.042, 10, false)), malz);
          tel.castShadow = true;
          const uc = new THREE.Mesh(silindir(0.025, 0.025, 0.07, 8), M.bakir);
          uc.rotation.z = Math.PI / 2;
          uc.position.set(-sx * 0.7, 0, 0.06);
          uc.visible = false;
          const hedef = new THREE.Mesh(silindir(0.09, 0.09, 0.72, 8), gorunmez);
          hedef.rotation.z = Math.PI / 2;
          hedef.position.set(-sx * 0.36, 0, 0.08);
          kayit(hedef, { i, tip: 'tik', ad: 'kes', veri: { i: k } });
          kayit(tel, { i, tip: 'tik', ad: 'kes', veri: { i: k } });
          pivot.add(tel, uc, hedef);
          g.add(pivot);
          return { pivot, uc, sx };
        });
        return { yarilar, kesik: false };
      });
      mod.sonuc = (ad, v, r) => {
        if (ad !== 'kes' || r.sonuc === 'yok') return;
        const tel = mod.teller[v.i];
        tel.kesik = true;
        tel.yarilar.forEach((y) => {
          y.uc.visible = true;
          y.uc.position.x = -y.sx * 0.62;
          let t = 0;
          animasyon((dt) => {
            t = Math.min(1, t + dt * 5);
            const e = 1 - Math.pow(1 - t, 3);
            y.pivot.scale.x = 1 - 0.16 * e;
            y.pivot.rotation.z = y.sx * 0.35 * e;
            y.pivot.rotation.y = -y.sx * 0.25 * e;
            return t >= 1;
          });
        });
        const p = new THREE.Vector3(0, tel.yarilar[0].pivot.position.y, 0.2);
        kivilcim(mod.g.localToWorld(p), 18);
      };
    },

    dugme(mod) {
      const { m, g, i } = mod;
      const halka = new THREE.Mesh(silindir(0.42, 0.46, 0.08, 40), M.koyuMetal);
      halka.rotation.x = Math.PI / 2;
      halka.position.set(-0.15, -0.02, 0.06);
      const yazi = yaziDoku(256, 256, (gg, w, h) => {
        gg.fillStyle = DUGME_HEX[m.renk];
        gg.fillRect(0, 0, w, h);
        gg.fillStyle = m.renk === 'beyaz' || m.renk === 'sari' ? '#3b2f3f' : '#ffffff';
        gg.font = '900 70px Nunito, sans-serif';
        gg.textAlign = 'center';
        gg.textBaseline = 'middle';
        gg.fillText(m.etiket, w / 2, h / 2 + 4);
      });
      const renk = mat(DUGME_HEX[m.renk], { roughness: 0.3 });
      const ust = at(new THREE.MeshStandardMaterial({ map: yazi.d, roughness: 0.3 }));
      ust.map.rotation = Math.PI / 2;
      ust.map.center.set(0.5, 0.5);
      const d = new THREE.Mesh(silindir(0.36, 0.37, 0.22, 40), [renk, ust, renk]);
      d.rotation.x = Math.PI / 2;
      d.position.set(-0.15, -0.02, 0.17);
      d.castShadow = true;
      kayit(d, { i, tip: 'bas', ad: 'dugme' });
      // Şerit lambası
      const seritCerceve = new THREE.Mesh(kutu(0.16, 0.86, 0.06, 0.03), M.siyahPlastik);
      seritCerceve.position.set(0.62, -0.02, 0.07);
      const serit = new THREE.Mesh(kutu(0.1, 0.78, 0.04, 0.02), mat('#4b4656'));
      serit.position.set(0.62, -0.02, 0.1);
      g.add(halka, d, seritCerceve, serit);
      mod.basla = () => {
        d.position.z = 0.1;
        mod.basildi = performance.now();
        mod.seritZaman = setTimeout(() => {
          const r = SERIT_HEX[m.serit];
          serit.material = mat(r, { emissive: r, emissiveIntensity: 1.3 });
        }, 380);
      };
      mod.birak = () => {
        clearTimeout(mod.seritZaman);
        d.position.z = 0.17;
        serit.material = mat('#4b4656');
      };
    },

    salter(mod) {
      const { m, g, i } = mod;
      const lamba = new THREE.Mesh(kure(0.09), mat(SALTER_HEX[m.led], { emissive: SALTER_HEX[m.led], emissiveIntensity: 1.2, roughness: 0.2 }));
      lamba.position.set(-0.74, 0.38, 0.09);
      g.add(lamba);
      mod.kollar = m.baslangic.map((yukari, k) => {
        const x = -0.5 + k * 0.3;
        const taban = new THREE.Mesh(kutu(0.2, 0.42, 0.06, 0.03), M.siyahPlastik);
        taban.position.set(x, -0.02, 0.07);
        const pivot = new THREE.Group();
        pivot.position.set(x, -0.02, 0.1);
        const kol = new THREE.Mesh(silindir(0.035, 0.045, 0.28, 12), M.metal);
        kol.position.y = 0.13;
        const top = new THREE.Mesh(kure(0.055), mat('#fbf3e8', { roughness: 0.3 }));
        top.position.y = 0.27;
        pivot.add(kol, top);
        pivot.rotation.x = yukari ? -0.55 : 0.55;
        const hedef = new THREE.Mesh(kutu(0.24, 0.5, 0.25), gorunmez);
        hedef.position.set(x, -0.02, 0.2);
        kayit(hedef, { i, tip: 'tik', ad: 'cevir', veri: { i: k } });
        g.add(taban, pivot, hedef);
        return { pivot, yukari };
      });
      const ok = tus(g, 0.62, -0.32, '✓', '#9fe0b0', { w: 0.32, h: 0.26 });
      kayit(ok.ust, { i, tip: 'tik', ad: 'onay', basGorsel: ok.grup });
      mod.sonuc = (ad, v, r) => {
        if (ad === 'cevir' && r.s) r.s.forEach((y, k) => (mod.kollar[k].yukari = y));
      };
      mod.kare = (dt) =>
        mod.kollar.forEach((k) => {
          const h = k.yukari ? -0.55 : 0.55;
          k.pivot.rotation.x += (h - k.pivot.rotation.x) * Math.min(1, dt * 16);
        });
    },

    kadran(mod) {
      const { m, g, i } = mod;
      const yuz = yaziDoku(256, 256, (gg, w) => {
        gg.fillStyle = '#fbf3e8';
        gg.fillRect(0, 0, w, w);
        gg.fillStyle = '#3b2f3f';
        gg.font = '800 30px Nunito, sans-serif';
        gg.textAlign = 'center';
        gg.textBaseline = 'middle';
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          gg.fillText(String(k + 1), w / 2 + Math.sin(a) * 104, w / 2 - Math.cos(a) * 104);
        }
      });
      const kadranYuz = new THREE.Mesh(at(new THREE.CircleGeometry(0.5, 40)), at(new THREE.MeshStandardMaterial({ map: yuz.d, roughness: 0.7 })));
      kadranYuz.position.set(-0.3, -0.02, 0.045);
      const topuz = new THREE.Group();
      topuz.position.set(-0.3, -0.02, 0.06);
      const t = new THREE.Mesh(silindir(0.3, 0.32, 0.16, 40), mat('#8fc1ea', { roughness: 0.3, metalness: 0.2 }));
      t.rotation.x = Math.PI / 2;
      t.position.z = 0.08;
      t.castShadow = true;
      const isaret = new THREE.Mesh(kutu(0.05, 0.22, 0.04, 0.01), M.siyahPlastik);
      isaret.position.set(0, 0.16, 0.17);
      topuz.add(t, isaret);
      kayit(t, { i, tip: 'tik', ad: 'cevir', veri: { y: 1 } });
      // Sembol ekranı
      const sem = yaziDoku(128, 128, (gg, w) => {
        gg.fillStyle = '#1d1b2b';
        gg.fillRect(0, 0, w, w);
        gg.fillStyle = '#ffd3e2';
        gg.font = '900 84px "DejaVu Sans", "Segoe UI Symbol", sans-serif';
        gg.textAlign = 'center';
        gg.textBaseline = 'middle';
        gg.fillText(m.sembol, w / 2, w / 2 + 6);
      });
      const ekr = new THREE.Mesh(at(new THREE.PlaneGeometry(0.42, 0.42)), at(new THREE.MeshBasicMaterial({ map: sem.d, toneMapped: false })));
      ekr.position.set(0.55, 0.22, 0.06);
      const cer = new THREE.Mesh(kutu(0.5, 0.5, 0.05, 0.03), M.siyahPlastik);
      cer.position.set(0.55, 0.22, 0.035);
      g.add(kadranYuz, topuz, cer, ekr);
      const geri = tus(g, 0.4, -0.36, '◀', '#efe6da', { w: 0.24, h: 0.2, boy: 56 });
      kayit(geri.ust, { i, tip: 'tik', ad: 'cevir', veri: { y: -1 }, basGorsel: geri.grup });
      const ok = tus(g, 0.72, -0.36, '✓', '#9fe0b0', { w: 0.24, h: 0.2 });
      kayit(ok.ust, { i, tip: 'tik', ad: 'onay', basGorsel: ok.grup });
      mod.k = m.baslangic;
      let aci = -((mod.k - 1) / 8) * Math.PI * 2;
      topuz.rotation.z = aci;
      mod.sonuc = (ad, v, r) => {
        if (ad === 'cevir' && r.k) mod.k = r.k;
      };
      mod.kare = (dt) => {
        const hedef = -((mod.k - 1) / 8) * Math.PI * 2;
        let f = hedef - aci;
        while (f > Math.PI) f -= Math.PI * 2;
        while (f < -Math.PI) f += Math.PI * 2;
        aci += f * Math.min(1, dt * 12);
        topuz.rotation.z = aci;
      };
    },

    sembol(mod) {
      const { m, g, i } = mod;
      mod.tuslar = m.semboller.map((s, k) => {
        const x = -0.55 + (k % 2) * 0.55 + (k >= 2 ? 0 : 0);
        const y = k < 2 ? 0.22 : -0.28;
        const t = tus(g, x + 0.12, y, s, '#fffaf2', { w: 0.42, h: 0.4, boy: 84 });
        kayit(t.ust, { i, tip: 'tik', ad: 'bas', veri: { i: k } });
        return t;
      });
      mod.sonuc = (ad, v, r) => {
        if (ad !== 'bas') return;
        const t = mod.tuslar[v.i];
        if (r.sonuc === 'hata') {
          t.ust.material = t.ust.material.map((mm, j) => (j === 4 ? mm : mat('#f5a3a8')));
          setTimeout(() => (t.ust.material = t.ust.material.map((mm, j) => (j === 4 ? mm : mat('#fffaf2')))), 500);
        } else {
          t.ust.position.z = 0.01;
          t.ust.material = t.ust.material.map((mm, j) => (j === 4 ? mm : mat('#a8e6b8', { emissive: '#5fc77f', emissiveIntensity: 0.3 })));
        }
      };
    },

    sifre(mod) {
      const { m, g, i } = mod;
      mod.k = m.baslangic.slice();
      mod.davullar = m.halkalar.map((harfler, k) => {
        const x = -0.66 + k * 0.29;
        const n = harfler.length;
        const doku = yaziDoku(64 * n, 128, (gg, w, h) => {
          gg.fillStyle = '#fbf3e8';
          gg.fillRect(0, 0, w, h);
          gg.fillStyle = '#d9cbb8';
          for (let j = 0; j < n; j++) gg.fillRect(j * (w / n), 0, 3, h);
          gg.fillStyle = '#3b2f3f';
          gg.font = '900 54px ui-monospace, Menlo, monospace';
          gg.textAlign = 'center';
          gg.textBaseline = 'middle';
          harfler.forEach((hr, j) => {
            gg.save();
            gg.translate((j + 0.5) * (w / n), h / 2);
            gg.rotate(Math.PI / 2);
            gg.fillText(hr, 0, 3);
            gg.restore();
          });
        });
        const davul = new THREE.Mesh(silindir(0.2, 0.2, 0.24, 30), [
          at(new THREE.MeshStandardMaterial({ map: doku.d, roughness: 0.5 })), M.plakaKenar, M.plakaKenar,
        ]);
        davul.rotation.z = Math.PI / 2;
        const pivot = new THREE.Group();
        pivot.position.set(x, 0.02, 0.1);
        pivot.add(davul);
        g.add(pivot);
        const yuk = tus(g, x, 0.38, '▲', '#efe6da', { w: 0.22, h: 0.14, boy: 50 });
        const asg = tus(g, x, -0.34, '▼', '#efe6da', { w: 0.22, h: 0.14, boy: 50 });
        kayit(yuk.ust, { i, tip: 'tik', ad: 'cevir', veri: { i: k, y: -1 }, basGorsel: yuk.grup });
        kayit(asg.ust, { i, tip: 'tik', ad: 'cevir', veri: { i: k, y: 1 }, basGorsel: asg.grup });
        kayit(davul, { i, tip: 'tik', ad: 'cevir', veri: { i: k, y: 1 } });
        return { pivot, n, aci: 0 };
      });
      const ok = tus(g, 0.78, -0.34, 'OK', '#9fe0b0', { w: 0.26, h: 0.18, boy: 54 });
      kayit(ok.ust, { i, tip: 'tik', ad: 'onay', basGorsel: ok.grup });
      // Çerçeve: okunan sıra
      const pencere = new THREE.Mesh(kutu(1.5, 0.22, 0.02, 0.02), at(new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.18 })));
      pencere.position.set(-0.08, 0.02, 0.28);
      g.add(pencere);
      const davulAci = (k) => (mod.k[k] + 0.5) * ((Math.PI * 2) / mod.davullar[k].n) + Math.PI;
      mod.davullar.forEach((d, k) => (d.aci = davulAci(k)));
      mod.sonuc = (ad, v, r) => {
        if (ad === 'cevir' && r.k) mod.k = r.k;
      };
      mod.kare = (dt) =>
        mod.davullar.forEach((d, k) => {
          const h = davulAci(k);
          let f = h - d.aci;
          while (f > Math.PI) f -= Math.PI * 2;
          while (f < -Math.PI) f += Math.PI * 2;
          d.aci += f * Math.min(1, dt * 14);
          d.pivot.rotation.x = -d.aci;
        });
    },

    labirent(mod) {
      const { m, g, i } = mod;
      const h = LAB_HARITA[m.harita];
      mod.x = m.baslangic.x;
      mod.y = m.baslangic.y;
      const ekran = yaziDoku(256, 256, (gg, w) => {
        gg.fillStyle = '#1d1b2b';
        gg.fillRect(0, 0, w, w);
        const c = w / (LAB_N + 0.6);
        const o = c * 0.3;
        gg.fillStyle = 'rgba(255,255,255,0.12)';
        for (let yy = 0; yy < LAB_N; yy++) for (let xx = 0; xx < LAB_N; xx++) gg.fillRect(o + xx * c + c / 2 - 3, o + yy * c + c / 2 - 3, 6, 6);
        gg.strokeStyle = '#5fc77f';
        gg.lineWidth = 5;
        for (const p of h.isaret) {
          gg.beginPath();
          gg.arc(o + p.x * c + c / 2, o + p.y * c + c / 2, c * 0.3, 0, Math.PI * 2);
          gg.stroke();
        }
        gg.fillStyle = '#ff6f85';
        const tx = o + m.hedef.x * c + c / 2, ty = o + m.hedef.y * c + c / 2;
        gg.beginPath();
        gg.moveTo(tx, ty - c * 0.3);
        gg.lineTo(tx + c * 0.28, ty + c * 0.22);
        gg.lineTo(tx - c * 0.28, ty + c * 0.22);
        gg.fill();
        gg.fillStyle = '#ffffff';
        gg.shadowColor = '#ffffff';
        gg.shadowBlur = 12;
        gg.beginPath();
        gg.arc(o + mod.x * c + c / 2, o + mod.y * c + c / 2, c * 0.22, 0, Math.PI * 2);
        gg.fill();
      });
      mod.ekranYenile = ekran.yenile;
      const cer = new THREE.Mesh(kutu(0.86, 0.86, 0.05, 0.04), M.siyahPlastik);
      cer.position.set(-0.4, -0.02, 0.06);
      const ekr = new THREE.Mesh(at(new THREE.PlaneGeometry(0.78, 0.78)), at(new THREE.MeshBasicMaterial({ map: ekran.d, toneMapped: false })));
      ekr.position.set(-0.4, -0.02, 0.09);
      g.add(cer, ekr);
      const YON = [['▲', 0.48, 0.2, 0, -1], ['▼', 0.48, -0.28, 0, 1], ['◀', 0.22, -0.04, -1, 0], ['▶', 0.74, -0.04, 1, 0]];
      for (const [s, x, y, dx, dy] of YON) {
        const t = tus(g, x, y, s, '#efe6da', { w: 0.22, h: 0.2, boy: 54 });
        kayit(t.ust, { i, tip: 'tik', ad: 'yon', veri: { dx, dy }, basGorsel: t.grup });
      }
      mod.sonuc = (ad, v, r) => {
        if (r.x !== undefined) {
          mod.x = r.x;
          mod.y = r.y;
          mod.ekranYenile();
        }
      };
    },

    isik(mod) {
      const { m, g, i } = mod;
      mod.lambalar = ISIK_RENK.map((renk, k) => {
        const x = -0.45 + (k % 2) * 0.55;
        const y = k < 2 ? 0.2 : -0.3;
        const taban = new THREE.Mesh(silindir(0.22, 0.24, 0.06, 32), M.koyuMetal);
        taban.rotation.x = Math.PI / 2;
        taban.position.set(x, y, 0.07);
        const kubbe = new THREE.Mesh(at(new THREE.SphereGeometry(0.19, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2)), mat(ISIK_HEX[renk], { roughness: 0.15, transparent: true, opacity: 0.9 }));
        kubbe.rotation.x = Math.PI / 2;
        kubbe.position.set(x, y, 0.09);
        kubbe.castShadow = true;
        kayit(kubbe, { i, tip: 'tik', ad: 'bas', veri: { renk } });
        g.add(taban, kubbe);
        return { kubbe, renk, yanik: 0 };
      });
      mod.asama = 1;
      mod.bekle = 1.2;
      mod.oynat = 0;
      mod.sonuc = (ad, v, r) => {
        if (ad !== 'bas') return;
        const l = mod.lambalar.find((x) => x.renk === v.renk);
        if (l) l.yanik = 0.25;
        if (r.asama) mod.asama = r.asama;
        mod.bekle = r.yeniAsama ? 1.0 : r.sonuc === 'hata' ? 1.4 : 3.5; // giriş sürerken tekrar oynatma
        mod.oynat = 0;
      };
      mod.kare = (dt) => {
        mod.lambalar.forEach((l) => {
          const yan = l.yanik > 0 || l.dizide;
          l.yanik = Math.max(0, l.yanik - dt);
          l.kubbe.material.emissive.set(yan ? ISIK_HEX[l.renk] : '#000000');
          l.kubbe.material.emissiveIntensity = yan ? 1.6 : 0;
        });
        if (mod.cozuldu) return mod.lambalar.forEach((l) => (l.dizide = false));
        if (mod.bekle > 0) {
          mod.bekle -= dt;
          mod.lambalar.forEach((l) => (l.dizide = false));
          return;
        }
        // Dizi: her ışık 0.45 sn yanar, 0.25 sn söner; sonunda 2 sn ara
        mod.oynat += dt;
        const adim = 0.7;
        const n = mod.asama;
        const k = Math.floor(mod.oynat / adim);
        const ici = mod.oynat % adim;
        mod.lambalar.forEach((l) => (l.dizide = k < n && ici < 0.45 && m.dizi[k] === l.renk));
        if (mod.oynat > n * adim + 2) mod.oynat = 0;
      };
    },

    mors(mod) {
      const { m, g, i } = mod;
      mod.k = m.baslangic;
      const ampulTaban = new THREE.Mesh(silindir(0.14, 0.16, 0.12, 24), M.koyuMetal);
      ampulTaban.rotation.x = Math.PI / 2;
      ampulTaban.position.set(-0.62, 0.22, 0.08);
      const ampul = new THREE.Mesh(kure(0.17), mat('#fff1c6', { roughness: 0.1, transparent: true, opacity: 0.85 }));
      ampul.position.set(-0.62, 0.22, 0.24);
      g.add(ampulTaban, ampul);
      const ekran = yaziDoku(512, 160, (gg, w, h) => {
        gg.fillStyle = '#1d1b2b';
        gg.fillRect(0, 0, w, h);
        gg.fillStyle = '#ffb547';
        gg.shadowColor = '#ffb547';
        gg.shadowBlur = 14;
        gg.font = '900 92px ui-monospace, monospace';
        gg.textAlign = 'center';
        gg.textBaseline = 'middle';
        gg.fillText(`${MORS_FREKANS[mod.k]} MHz`, w / 2, h / 2 + 6);
      });
      mod.ekranYenile = ekran.yenile;
      const cer = new THREE.Mesh(kutu(1.06, 0.36, 0.05, 0.03), M.siyahPlastik);
      cer.position.set(0.2, 0.22, 0.06);
      const ekr = new THREE.Mesh(at(new THREE.PlaneGeometry(0.98, 0.3)), at(new THREE.MeshBasicMaterial({ map: ekran.d, toneMapped: false })));
      ekr.position.set(0.2, 0.22, 0.09);
      g.add(cer, ekr);
      const sol = tus(g, -0.2, -0.3, '◀', '#efe6da', { w: 0.26, h: 0.22, boy: 56 });
      const sag = tus(g, 0.14, -0.3, '▶', '#efe6da', { w: 0.26, h: 0.22, boy: 56 });
      const tx = tus(g, 0.58, -0.3, 'TX', '#9fe0b0', { w: 0.34, h: 0.22, boy: 56 });
      kayit(sol.ust, { i, tip: 'tik', ad: 'cevir', veri: { y: -1 }, basGorsel: sol.grup });
      kayit(sag.ust, { i, tip: 'tik', ad: 'cevir', veri: { y: 1 }, basGorsel: sag.grup });
      kayit(tx.ust, { i, tip: 'tik', ad: 'gonder', basGorsel: tx.grup });
      // Mors zaman çizelgesi: nokta 1 birim, çizgi 3, harf içi ara 1, harf arası 3, sonda 7
      const BIRIM = 0.26;
      const plan = [];
      for (const harf of m.kelime) {
        for (const s of MORS[harf]) plan.push([1, s === '.' ? 1 : 3], [0, 1]);
        plan.push([0, 2]);
      }
      plan.push([0, 5]);
      const toplam = plan.reduce((a, p) => a + p[1], 0);
      mod.t = 0;
      mod.sonuc = (ad, v, r) => {
        if (ad === 'cevir' && r.k !== undefined) {
          mod.k = r.k;
          mod.ekranYenile();
        }
      };
      mod.kare = (dt) => {
        mod.t = (mod.t + dt / BIRIM) % toplam;
        let s = 0;
        let acik = false;
        for (const [a, n] of plan) {
          if (mod.t < s + n) {
            acik = a === 1;
            break;
          }
          s += n;
        }
        if (mod.cozuldu) acik = false;
        ampul.material.emissive.set(acik ? '#ffcf6a' : '#000000');
        ampul.material.emissiveIntensity = acik ? 2.2 : 0;
      };
    },
  };

  // Vidalı kapak: dört vida sökülünce düşer
  function kapakKur(mod) {
    const g = mod.g;
    const kapak = new THREE.Group();
    kapak.position.z = 0.36;
    const p = new THREE.Mesh(kutu(YUVA_W - 0.05, YUVA_H - 0.05, 0.06, 0.05), M.kapak);
    p.castShadow = true;
    kapak.add(p);
    const yazi = yaziDoku(256, 96, (gg, w, h) => {
      gg.fillStyle = '#c8b4e8';
      gg.fillRect(0, 0, w, h);
      gg.fillStyle = '#6b5a8a';
      gg.font = '900 44px Nunito, sans-serif';
      gg.textAlign = 'center';
      gg.textBaseline = 'middle';
      gg.fillText('🔩 🔩 🔩 🔩', w / 2, h / 2 + 4);
    });
    const yz = new THREE.Mesh(at(new THREE.PlaneGeometry(0.9, 0.34)), at(new THREE.MeshStandardMaterial({ map: yazi.d, roughness: 0.5 })));
    yz.position.z = 0.035;
    kapak.add(yz);
    mod.vidalar = [];
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        const v = new THREE.Group();
        v.position.set(sx * (YUVA_W / 2 - 0.16), sy * (YUVA_H / 2 - 0.16), 0.04);
        const bas = new THREE.Mesh(silindir(0.08, 0.08, 0.05, 20), M.metal);
        bas.rotation.x = Math.PI / 2;
        const yiv = new THREE.Mesh(at(new THREE.BoxGeometry(0.11, 0.022, 0.02)), M.koyuMetal);
        yiv.position.z = 0.03;
        v.add(bas, yiv);
        const hedef = new THREE.Mesh(silindir(0.14, 0.14, 0.1, 12), gorunmez);
        hedef.rotation.x = Math.PI / 2;
        v.add(hedef);
        kayit(hedef, { i: mod.i, tip: 'tik', ad: 'vida', vida: v });
        kayit(bas, { i: mod.i, tip: 'tik', ad: 'vida', vida: v });
        kapak.add(v);
        mod.vidalar.push(v);
      }
    g.add(kapak);
    mod.kapak = kapak;
  }

  // Modüller
  moduller = bomba.moduller.map((m, i) => {
    const g = yuvaKur(m.yuva.yuz, m.yuva.x, m.yuva.y);
    g.userData.modulI = i;
    const led = new THREE.Mesh(kure(0.065), mat('#bdb3a8', { roughness: 0.15 }));
    led.position.set(YUVA_W / 2 - 0.17, YUVA_H / 2 - 0.17, 0.07);
    g.add(led);
    const mod = { m, i, g, led, durum: {} };
    KURUCU[m.tip](mod);
    if (m.kapak) kapakKur(mod);
    return mod;
  });


  // ------------------------------------------------------------ efektler
  const PARCA = 260;
  const parcaGeo = at(new THREE.PlaneGeometry(0.09, 0.06));
  const parcaMat = at(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }));
  const parcalar = new THREE.InstancedMesh(parcaGeo, parcaMat, PARCA);
  parcalar.frustumCulled = false;
  sahne.add(parcalar);
  const parca = Array.from({ length: PARCA }, () => ({ omur: 0 }));
  let parcaSira = 0;
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eu = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const renk = new THREE.Color();
  function sac(p, adet, guc, renkler, yercekim = 5, boy = 1) {
    for (let k = 0; k < adet; k++) {
      const o = parca[parcaSira];
      const idx = parcaSira;
      parcaSira = (parcaSira + 1) % PARCA;
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI / 2;
      const h = guc * (0.4 + Math.random() * 0.8);
      Object.assign(o, {
        x: p.x, y: p.y, z: p.z,
        vx: Math.cos(a) * Math.cos(b) * h, vy: Math.sin(b) * h + guc * 0.5, vz: Math.sin(a) * Math.cos(b) * h,
        rx: Math.random() * 6, ry: Math.random() * 6, dr: (Math.random() - 0.5) * 14,
        omur: 1.2 + Math.random() * 0.8, g: yercekim, boy: boy * (0.7 + Math.random() * 0.8),
      });
      o.tam = o.omur;
      parcalar.setColorAt(idx, renk.set(renkler[k % renkler.length]));
    }
    parcalar.instanceColor.needsUpdate = true;
  }
  const kivilcim = (p, n) => sac(p, n, 1.6, ['#fff2b0', '#ffd16a', '#ffffff'], 6, 0.6);
  parcalar.setColorAt(0, renk.set('#fff'));

  let sarsinti = 0;
  let durumBitis = null; // 'imha' | 'patlama'
  let bitisT = 0;

  // ------------------------------------------------------------ çevirme ve dokunma
  let yaw = -0.35;
  let pitch = 0.18;
  let hYaw = yaw;
  let hPitch = pitch;
  const ray = new THREE.Raycaster();
  const fare = new THREE.Vector2();
  let suruk = null;
  let basili = null; // basılı tutulan düğme

  function vur(e) {
    const r = ren.domElement.getBoundingClientRect();
    fare.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(fare, kamera);
    const hits = ray.intersectObject(bombaGrup, true);
    for (const h of hits) {
      if (!h.object.visible) continue;
      let o = h.object;
      while (o && !o.userData.etk) o = o.parent === bombaGrup ? null : o.parent;
      if (o?.userData.etk) {
        const etk = o.userData.etk;
        const mod = moduller[etk.i];
        // Kapak takılıyken alttaki parçalar dokunulmaz
        if (mod?.kapak && mod.kapak.parent && etk.ad !== 'vida') return null;
        return { etk, nokta: h.point };
      }
      // İlk vurulan şey etkileşimsizse (gövde, plaka) altındakine geçme
      if (h.object.material !== gorunmez) return null;
    }
    return null;
  }

  // Telefonda (dar ekran) bir modüle dokununca kamera ona yaklaşır
  let odak = null;
  const odakAcik = () => kamera.aspect < 0.95;
  function modulBul(e) {
    const r = ren.domElement.getBoundingClientRect();
    fare.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(fare, kamera);
    const h = ray.intersectObject(bombaGrup, true).find((x) => x.object.visible);
    let o = h?.object;
    while (o && o !== bombaGrup) {
      if (o.userData.modulI !== undefined) return o.userData.modulI;
      o = o.parent;
    }
    return h ? -1 : null; // -1: gövde, null: boşluk
  }
  function odakla(i) {
    odak = i;
    if (i === null || i < 0) {
      odak = null;
      hPitch = 0.18;
    } else {
      const g = moduller[i].g;
      const arka = g.userData.yuva.yuz !== 0;
      // Modülün yüzü kameraya dönsün (en kısa yoldan)
      const hedef = arka ? Math.PI : 0;
      const tur = Math.round((hYaw - hedef) / (2 * Math.PI));
      hYaw = hedef + tur * 2 * Math.PI;
      hPitch = 0.08;
    }
    ayar.odak?.(odak);
  }

  const el = ren.domElement;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => {
    if (durumBitis || ayar.kilitli?.()) return;
    const v = vur(e);
    el.setPointerCapture?.(e.pointerId);
    if (v?.etk.tip === 'bas' && (!odakAcik() || odak === v.etk.i)) {
      basili = { etk: v.etk, id: e.pointerId };
      const mod = moduller[v.etk.i];
      mod.basla?.();
      ayar.ses?.('tik');
      return;
    }
    suruk = { x: e.clientX, y: e.clientY, ilkX: e.clientX, ilkY: e.clientY, aday: v, dondu: false, modul: odakAcik() ? modulBul(e) : null };
  });
  el.addEventListener('pointermove', (e) => {
    if (!suruk) {
      if (e.pointerType === 'mouse' && !basili) el.style.cursor = vur(e) ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - suruk.x;
    const dy = e.clientY - suruk.y;
    if (Math.hypot(e.clientX - suruk.ilkX, e.clientY - suruk.ilkY) > 8) suruk.dondu = true;
    if (suruk.dondu) {
      if (odak !== null) odakla(null);
      hYaw += dx * 0.009;
      hPitch = Math.max(-1.1, Math.min(1.25, hPitch + dy * 0.007));
      el.style.cursor = 'grabbing';
    }
    suruk.x = e.clientX;
    suruk.y = e.clientY;
  });
  const birak = () => {
    if (basili) {
      const b = basili;
      basili = null;
      const mod = moduller[b.etk.i];
      const sure = performance.now() - (mod.basildi || performance.now());
      mod.birak?.();
      eylemYap(b.etk.i, 'birak', { sure, saat: sayacYazi });
      return;
    }
    if (suruk && !suruk.dondu) {
      const mi = suruk.modul;
      if (odakAcik() && mi !== null && mi >= 0 && mi !== odak) odakla(mi);
      else if (odakAcik() && (mi === null || mi < 0) && odak !== null) odakla(null);
      else if (suruk.aday) dokun(suruk.aday);
    }
    suruk = null;
    el.style.cursor = '';
  };
  el.addEventListener('pointerup', birak);
  el.addEventListener('pointercancel', () => {
    if (basili) birak();
    suruk = null;
  });

  function dokun({ etk, nokta }) {
    const mod = moduller[etk.i];
    if (!mod || mod.cozuldu) return;
    etk.basGorsel?.userData.bas?.();
    if (etk.ad === 'vida') return vidaSok(etk.i, etk.vida);
    eylemYap(etk.i, etk.ad, etk.veri || {}, nokta);
  }

  // Vida sökülür; dördüncüsünde kapak düşer
  function vidaSok(i, vida) {
    const mod = moduller[i];
    if (!mod?.kapak) return { sonuc: 'yok' };
    const v = vida && !vida.userData.gitti ? vida : mod.vidalar.find((x) => !x.userData.gitti);
    if (!v) return { sonuc: 'yok' };
    const r = ayar.eylem(i, 'vida', {});
    if (r.sonuc !== 'ilerle') return r;
    v.userData.gitti = true;
    ayar.ses?.('tik');
    let t = 0;
    animasyon((dt) => {
      t += dt;
      v.rotation.z += dt * 22;
      v.position.z += dt * (t < 0.45 ? 0.25 : 0);
      if (t > 0.45) {
        v.position.y -= dt * 4 * (t - 0.4);
        v.position.z += dt * 1.2;
      }
      if (t > 1.1) {
        v.visible = false;
        return true;
      }
      return false;
    });
    if (r.kalanVida === 0) {
      const k = mod.kapak;
      let tt = 0;
      setTimeout(() => {
        ayar.ses?.('carp');
        animasyon((dt) => {
          tt += dt;
          k.position.z += dt * 1.2;
          k.position.y -= dt * 6.4 * tt;
          k.rotation.x += dt * 2.5;
          k.rotation.z += dt * 0.8;
          if (tt > 1.2) {
            k.parent?.remove(k);
            return true;
          }
          return false;
        });
      }, 350);
    }
    return r;
  }

  function eylemYap(i, ad, veri, nokta) {
    if (ad === 'vida') return vidaSok(i);
    const mod = moduller[i];
    const r = ayar.eylem(i, ad, veri);
    mod.sonuc?.(ad, veri, r);
    if (r.sonuc === 'hata') {
      ledYak(mod, '#ff4d5e', 700);
      sarsinti = 0.5;
    } else if (r.sonuc === 'cozuldu') {
      mod.cozuldu = true;
      ledYak(mod, '#5fe08a');
      sac(mod.g.localToWorld(v3.set(YUVA_W / 2 - 0.17, YUVA_H / 2 - 0.17, 0.1)), 14, 1.2, ['#5fe08a', '#ffffff', '#f7a8c4']);
    }
    return r;
  }

  // ------------------------------------------------------------ boyut ve döngü
  let tabanUz = 8;
  let odakUz = 4;
  const kamPos = new THREE.Vector3(0, 0.6, 8);
  const kamBak = new THREE.Vector3(0, -0.05, 0);
  const hPos = new THREE.Vector3();
  const hBak = new THREE.Vector3();
  function ekranNokta(o, yerel) {
    const p = o.localToWorld(yerel.clone()).project(kamera);
    const r = ren.domElement.getBoundingClientRect();
    return [r.left + ((p.x + 1) / 2) * r.width, r.top + ((1 - p.y) / 2) * r.height];
  }
  function kameraGuncelle(dt) {
    if (odak !== null && moduller[odak]) {
      moduller[odak].g.getWorldPosition(hBak);
      hBak.z = Math.max(hBak.z, 0);
      hPos.set(hBak.x, hBak.y + 0.25, odakUz + 0.4);
    } else {
      hBak.set(0, -0.05, 0);
      hPos.set(0, 0.6, tabanUz);
    }
    const k = dt === null ? 1 : Math.min(1, dt * 6);
    kamPos.lerp(hPos, k);
    kamBak.lerp(hBak, k);
    kamera.position.copy(kamPos);
    kamera.lookAt(kamBak);
  }
  function boyutla() {
    const w = kap.clientWidth || 1;
    const h = kap.clientHeight || 1;
    ren.setSize(w, h, false);
    kamera.aspect = w / h;
    const tanY = Math.tan(((kamera.fov / 2) * Math.PI) / 180);
    // Bomba her ekranda tam görünsün: genişlik 5.6, yükseklik 4.4 birim
    const dar = kamera.aspect < 0.95;
    tabanUz = Math.max((dar ? 5.0 : 5.6) / 2 / (tanY * kamera.aspect), 4.6 / 2 / tanY) + (dar ? 0.9 : 1.3);
    odakUz = Math.max((YUVA_W * 1.1) / 2 / (tanY * kamera.aspect), (YUVA_H * 1.5) / 2 / tanY) + DER / 2;
    if (!dar && odak !== null) odakla(null);
    kamera.updateProjectionMatrix();
  }
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);
  boyutla();
  kameraGuncelle(null);

  let son = performance.now();
  let dongu = 0;
  function ciz(an) {
    const dt = Math.min(0.05, (an - son) / 1000);
    son = an;
    yaw += (hYaw - yaw) * Math.min(1, dt * 9);
    pitch += (hPitch - pitch) * Math.min(1, dt * 9);
    sarsinti = Math.max(0, sarsinti - dt);
    bombaGrup.rotation.set(pitch, yaw, Math.sin(an / 28) * sarsinti * 0.06);
    bombaGrup.position.set(Math.sin(an / 23) * sarsinti * 0.12, 0, 0);
    kameraGuncelle(dt);
    for (let k = animasyonlar.length - 1; k >= 0; k--) if (animasyonlar[k](dt, an)) animasyonlar.splice(k, 1);
    for (const mod of moduller) mod.kare?.(dt, an);
    hataLamba.forEach((l, k) => {
      const yan = k < hataSayisi;
      l.material.emissive?.set(yan ? '#ff3b55' : '#000000');
      l.material.emissiveIntensity = yan ? 1.5 + Math.sin(an / 120) * 0.4 : 0;
      l.material.color.set(yan ? '#ff6f85' : '#5a4f5c');
    });
    // Bitiş canlandırmaları
    if (durumBitis === 'patlama') {
      bitisT += dt;
      const s = bitisT < 0.25 ? 1 + bitisT * 1.6 : 0;
      bombaGrup.scale.setScalar(Math.max(0.001, s));
    } else if (durumBitis === 'imha') {
      bitisT += dt;
      bombaGrup.position.y = Math.sin(bitisT * 3) * 0.06;
      if (Math.random() < 0.25) sac(v3.set((Math.random() - 0.5) * 5, 2.6, (Math.random() - 0.5) * 2), 2, 0.6, ['#f7a8c4', '#cdb8f3', '#9fd0f2', '#fcd77f'], 1.5);
    }
    for (let k = 0; k < PARCA; k++) {
      const p = parca[k];
      if (p.omur > 0) {
        p.omur -= dt;
        p.vy -= p.g * dt;
        p.vx *= 0.99;
        p.vz *= 0.99;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.dr * dt;
        const s = Math.max(0, Math.min(1, p.omur / 0.4)) * p.boy;
        mt.compose(v3.set(p.x, p.y, p.z), q.setFromEuler(eu.set(p.rx, p.ry + p.rx * 0.5, 0)), s3.set(s, s, s));
      } else mt.makeScale(0, 0, 0);
      parcalar.setMatrixAt(k, mt);
    }
    parcalar.instanceMatrix.needsUpdate = true;
    ren.render(sahne, kamera);
    dongu = requestAnimationFrame(ciz);
  }
  ren.compile(sahne, kamera);
  ciz(performance.now());

  return {
    saat(metin, kritik) {
      const yeniRenk = durumBitis === 'imha' ? '#5fe08a' : kritik ? '#ff3b55' : '#ff6f85';
      if (metin === sayacYazi && sayacRenk === yeniRenk) return;
      sayacYazi = metin;
      sayacRenk = yeniRenk;
      sayac.yenile();
    },
    hata(n) {
      hataSayisi = n;
      sarsinti = 0.6;
    },
    // Uzaktan (testte ya da yeniden bağlanınca) bir modülün çözüldüğünü göster
    cozuldu(i) {
      const mod = moduller[i];
      if (!mod || mod.cozuldu) return;
      mod.cozuldu = true;
      ledYak(mod, '#5fe08a');
    },
    eylemYap,
    cevir(yon = 1) {
      if (odak !== null) odakla(null);
      hYaw += yon * Math.PI;
    },
    odakla,
    odak: () => odak,
    // Test yardımcıları: bir nesnenin ekran koordinatı
    _ekran(i) {
      return ekranNokta(moduller[i].g, new THREE.Vector3(0, 0, 0.1));
    },
    _vida(i) {
      const v = moduller[i].vidalar?.find((x) => !x.userData.gitti);
      return v ? ekranNokta(v, new THREE.Vector3()) : null;
    },
    _kapakVar(i) {
      return !!moduller[i].kapak?.parent;
    },
    patla() {
      if (durumBitis) return;
      odakla(null);
      durumBitis = 'patlama';
      bitisT = 0;
      setTimeout(() => {
        sac(v3.set(0, 0, 0), 120, 7, ['#f7a8c4', '#ec8fb0', '#cdb8f3', '#9fd0f2', '#fcd77f', '#ffffff'], 3, 1.6);
        sac(v3.set(0, 0, 0), 60, 4, ['#ffd16a', '#fff2b0'], 2, 1);
      }, 220);
    },
    imha() {
      if (durumBitis) return;
      odakla(null);
      durumBitis = 'imha';
      bitisT = 0;
      sayacRenk = '#5fe08a';
      sayac.yenile();
      sac(v3.set(0, 1.2, 1.2), 80, 4, ['#5fe08a', '#f7a8c4', '#cdb8f3', '#fcd77f', '#ffffff'], 2.5, 1.3);
    },
    yokEt() {
      cancelAnimationFrame(dongu);
      gozcu.disconnect();
      atilacak.forEach((o) => o.dispose?.());
      ortam.dispose();
      ren.dispose();
      ren.forceContextLoss?.();
      ren.domElement.remove();
    },
  };
}
