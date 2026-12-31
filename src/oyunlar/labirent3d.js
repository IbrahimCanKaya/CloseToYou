// Kör labirent: Yürüyenin birinci şahıs 3D görünümü (Three.js).
// Sadece bu oyun açılınca yüklenir; diğer oyunları ve sitenin açılışını etkilemez.
import { RENKLER } from './labirentUret.js';

// Renk sembolleri (24x24 SVG yolları): fenerde ve Haritacının kartında aynı çizim
export const SEMBOLLER = {
  kalp: 'M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.5 5c2.1 0 3.6 1.2 5.5 3.2C13.9 6.2 15.4 5 17.5 5 21 5 23.1 8.6 21.6 11.9 19.5 16.4 12 21 12 21z',
  ay: 'M15.5 3a9 9 0 1 0 6 15.4A7.6 7.6 0 0 1 15.5 3z',
  yildiz: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9z',
  yaprak: 'M20.5 3.5C10.5 3.5 4 8.5 4 15c0 2 .6 3.6 1.6 5 1-4 4-7.6 8.8-9.8-3.8 3-6.2 6-7.2 10 1 .3 2 .5 3.1.5 6.2 0 10.2-6 10.2-17.2z',
};

// Zorluğa göre hava: sis, gökyüzü, ışıklar
const HAVA = {
  kolay: { sis: [3, 17], gokUst: '#f7c9dc', gokAlt: '#fff0e2', hemi: 1.15, gunes: 1.7, fener: 0, yerlik: '#9fc48a' },
  // Orta: gece, sisli; fenerle birkaç adım ilerisi görünür
  orta: { sis: [0.35, 3.4], gokUst: '#11121f', gokAlt: '#2c2a47', hemi: 0.22, gunes: 0.12, fener: 1.3, fenerMesafe: 6, yerlik: '#2a3a28' },
  // Zor: zifiri karanlık; sadece bir adım ötesi, uzaktaki fenerler bile seçilmez
  zor: { sis: [0.05, 1.45], gokUst: '#050509', gokAlt: '#07070d', hemi: 0.03, gunes: 0, fener: 0.75, fenerMesafe: 1.9, yerlik: '#050805', bocek: 0.25 },
};

function tuval(boyut, ciz) {
  const c = document.createElement('canvas');
  c.width = c.height = boyut;
  ciz(c.getContext('2d'), boyut);
  return c;
}

// Basit tohumlu rastgele (dokular iki tarafta aynı görünsün diye değil, sadece süs için)
function sus(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function sahne3dKur(kap, lab) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js');
  const hava = HAVA[lab.zorluk] || HAVA.kolay;
  const telefon = Math.min(window.innerWidth, window.innerHeight) < 600;
  const r = sus(lab.G * 131 + lab.Y);
  const atilacak = []; // kapanışta temizlenecek geometri/malzeme/doku

  const ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, telefon ? 1.75 : 2));
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping;
  ren.toneMappingExposure = 1.05;
  ren.outputColorSpace = THREE.SRGBColorSpace;
  ren.domElement.className = 'lab-tuval';
  kap.append(ren.domElement);

  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(74, 1, 0.05, 80);

  // Gökyüzü: yumuşak dikey renk geçişi
  const gokDoku = new THREE.CanvasTexture(
    tuval(256, (g, b) => {
      const gr = g.createLinearGradient(0, 0, 0, b);
      gr.addColorStop(0, hava.gokUst);
      gr.addColorStop(0.62, hava.gokAlt);
      gr.addColorStop(1, hava.gokAlt);
      g.fillStyle = gr;
      g.fillRect(0, 0, b, b);
    }),
  );
  gokDoku.colorSpace = THREE.SRGBColorSpace;
  sahne.background = gokDoku;
  sahne.fog = new THREE.Fog(hava.gokAlt, hava.sis[0], hava.sis[1]);
  atilacak.push(gokDoku);

  // Işıklar
  const hemi = new THREE.HemisphereLight(hava.gokUst, hava.yerlik, hava.hemi);
  sahne.add(hemi);
  const gunes = new THREE.DirectionalLight('#fff1dc', hava.gunes);
  const orta = new THREE.Vector3(lab.G / 2, 0, lab.Y / 2);
  gunes.position.set(orta.x - 6, 12, orta.z - 4);
  gunes.target.position.copy(orta);
  sahne.add(gunes, gunes.target);
  if (hava.gunes > 0.3) {
    gunes.castShadow = true;
    const yari = Math.max(lab.G, lab.Y) / 2 + 2;
    Object.assign(gunes.shadow.camera, { left: -yari, right: yari, top: yari, bottom: -yari, near: 1, far: 40 });
    gunes.shadow.mapSize.set(telefon ? 1024 : 2048, telefon ? 1024 : 2048);
    gunes.shadow.bias = -0.0004;
    gunes.shadow.normalBias = 0.03;
    gunes.shadow.radius = 4;
  }
  const fener = new THREE.PointLight('#ffe3bf', hava.fener, hava.fenerMesafe || 6, 1.4);
  sahne.add(fener);

  // Zemin: krem rengi yol, üstünde hafif çimen ve taş benekleri
  const zeminDoku = new THREE.CanvasTexture(
    tuval(256, (g, b) => {
      g.fillStyle = '#f2dfbd';
      g.fillRect(0, 0, b, b);
      for (let i = 0; i < 900; i++) {
        const t = r();
        g.fillStyle = t < 0.5 ? 'rgba(170,140,95,0.10)' : t < 0.8 ? 'rgba(255,255,255,0.18)' : 'rgba(110,160,80,0.16)';
        g.beginPath();
        g.arc(r() * b, r() * b, 0.6 + r() * 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }),
  );
  zeminDoku.wrapS = zeminDoku.wrapT = THREE.RepeatWrapping;
  zeminDoku.repeat.set(lab.G / 2, lab.Y / 2);
  zeminDoku.colorSpace = THREE.SRGBColorSpace;
  const zeminGeo = new THREE.PlaneGeometry(lab.G + 6, lab.Y + 6);
  const zeminMat = new THREE.MeshStandardMaterial({ map: zeminDoku, roughness: 1 });
  const zemin = new THREE.Mesh(zeminGeo, zeminMat);
  zemin.rotation.x = -Math.PI / 2;
  zemin.position.set(lab.G / 2 - 0.5, 0, lab.Y / 2 - 0.5);
  zemin.receiveShadow = true;
  sahne.add(zemin);
  atilacak.push(zeminDoku, zeminGeo, zeminMat);

  // Çalılar: yuvarlak köşeli, yapraklı dokulu kutular (tek çizimle hepsi)
  const yaprakDoku = new THREE.CanvasTexture(
    tuval(256, (g, b) => {
      g.fillStyle = '#6fa354';
      g.fillRect(0, 0, b, b);
      const tonlar = ['#5d9247', '#7cb35f', '#8fc46f', '#4f823d', '#a3d283'];
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = tonlar[Math.floor(r() * tonlar.length)];
        g.globalAlpha = 0.55 + r() * 0.45;
        g.beginPath();
        g.ellipse(r() * b, r() * b, 2 + r() * 5, 1.5 + r() * 3.5, r() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }),
  );
  yaprakDoku.colorSpace = THREE.SRGBColorSpace;
  const duvarlar = [];
  for (let y = 0; y < lab.Y; y++) for (let x = 0; x < lab.G; x++) if (lab.izgara[y][x] === 1) duvarlar.push([x, y]);
  const caliGeo = new RoundedBoxGeometry(1, 1.5, 1, telefon ? 2 : 3, 0.2);
  const caliMat = new THREE.MeshStandardMaterial({ map: yaprakDoku, roughness: 0.9 });
  const cali = new THREE.InstancedMesh(caliGeo, caliMat, duvarlar.length);
  const m4 = new THREE.Matrix4();
  const renk = new THREE.Color();
  duvarlar.forEach(([x, y], i) => {
    const s = 0.98 + r() * 0.06;
    m4.makeScale(s, 0.96 + r() * 0.1, s).setPosition(x, 0.75, y);
    cali.setMatrixAt(i, m4);
    cali.setColorAt(i, renk.setHSL(0.27 + r() * 0.05, 0.35 + r() * 0.15, 0.82 + r() * 0.14));
  });
  cali.castShadow = true;
  cali.receiveShadow = true;
  sahne.add(cali);
  atilacak.push(yaprakDoku, caliGeo, caliMat);

  // Yol kenarında küçük çiçekler (süs)
  const cicekGeo = new THREE.IcosahedronGeometry(0.045, 0);
  const cicekMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const cicekYerleri = [];
  for (let y = 1; y < lab.Y - 1; y++)
    for (let x = 1; x < lab.G - 1; x++)
      if (lab.izgara[y][x] === 0 && r() < 0.35) cicekYerleri.push([x + (r() - 0.5) * 0.7, y + (r() - 0.5) * 0.7]);
  const cicek = new THREE.InstancedMesh(cicekGeo, cicekMat, cicekYerleri.length);
  const cicekRenk = ['#f4c0d1', '#ffffff', '#fac775', '#cecbf6'];
  cicekYerleri.forEach(([x, z], i) => {
    m4.makeTranslation(x, 0.04, z);
    cicek.setMatrixAt(i, m4);
    cicek.setColorAt(i, renk.set(cicekRenk[i % cicekRenk.length]));
  });
  sahne.add(cicek);
  atilacak.push(cicekGeo, cicekMat);

  // Parlama dokusu (fener, kalp, ateş böceği)
  const parlama = new THREE.CanvasTexture(
    tuval(64, (g, b) => {
      const gr = g.createRadialGradient(b / 2, b / 2, 0, b / 2, b / 2, b / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, b, b);
    }),
  );
  atilacak.push(parlama);

  // Kapılar: üstte kemer, renkli fener ve sembol; ortada renkli yarı saydam perde
  const kapiNesneleri = lab.kapilar.map((k) => {
    const rk = RENKLER.find((x) => x.id === k.renk);
    const grup = new THREE.Group();
    grup.position.set(k.x, 0, k.y);

    const kemerGeo = new RoundedBoxGeometry(1.08, 0.16, 0.3, 2, 0.06);
    const kemerMat = new THREE.MeshStandardMaterial({ color: '#f6ead6', roughness: 0.7 });
    const kemer = new THREE.Mesh(kemerGeo, kemerMat);
    kemer.position.y = 1.52;
    kemer.castShadow = true;

    const fenerGeo = new THREE.SphereGeometry(0.11, 20, 14);
    const fenerMat = new THREE.MeshStandardMaterial({ color: rk.hex, emissive: rk.hex, emissiveIntensity: 1.2, toneMapped: false });
    const fenerTop = new THREE.Mesh(fenerGeo, fenerMat);
    fenerTop.position.y = 1.32;

    const haleMat = new THREE.SpriteMaterial({
      map: parlama,
      color: rk.hex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: true,
    });
    const hale = new THREE.Sprite(haleMat);
    hale.scale.set(0.9, 0.9, 1);
    hale.position.y = 1.32;

    // Sembol: renkli yuvarlak üstünde beyaz sembol (renk görmekte zorlananlar için de)
    const sembolDoku = new THREE.CanvasTexture(
      tuval(128, (g, b) => {
        g.fillStyle = rk.hex;
        g.beginPath();
        g.arc(b / 2, b / 2, b / 2 - 4, 0, Math.PI * 2);
        g.fill();
        g.lineWidth = 6;
        g.strokeStyle = 'rgba(255,255,255,0.9)';
        g.stroke();
        g.save();
        g.translate(b * 0.2, b * 0.2);
        g.scale((b * 0.6) / 24, (b * 0.6) / 24);
        g.fillStyle = '#ffffff';
        g.fill(new Path2D(SEMBOLLER[rk.sembol]));
        g.restore();
      }),
    );
    sembolDoku.colorSpace = THREE.SRGBColorSpace;
    // toneMapped kapalı: fener ışığı rengi soldurmasın; depthWrite kapalı: köşeleri kare gibi görünmesin
    const sembolMat = new THREE.SpriteMaterial({ map: sembolDoku, transparent: true, depthWrite: false, toneMapped: false });
    const sembol = new THREE.Sprite(sembolMat);
    // Sembol kapının ortasında, göz hizasında: yaklaşınca net görünür
    sembol.scale.set(0.42, 0.42, 1);
    sembol.position.set(0, 0.78, 0);
    sembol.renderOrder = 2;

    const perdeGeo = new THREE.PlaneGeometry(0.96, 1.36);
    const perdeMat = new THREE.MeshStandardMaterial({
      color: rk.hex,
      emissive: rk.hex,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.62,
      toneMapped: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const perde = new THREE.Mesh(perdeGeo, perdeMat);
    perde.position.y = 0.7;

    // Kapının önüne ve arkasına düşen renkli ışık (uzaktan da renk anlaşılsın)
    const zeminIsikMat = new THREE.MeshBasicMaterial({
      map: parlama,
      color: rk.hex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const zeminIsikGeo = new THREE.PlaneGeometry(1.1, 2.2);
    const zeminIsik = new THREE.Mesh(zeminIsikGeo, zeminIsikMat);
    zeminIsik.rotation.x = -Math.PI / 2;
    zeminIsik.position.y = 0.012;

    grup.add(kemer, fenerTop, hale, perde, sembol, zeminIsik);
    sahne.add(grup);
    atilacak.push(kemerGeo, kemerMat, fenerGeo, fenerMat, haleMat, sembolDoku, sembolMat, perdeGeo, perdeMat, zeminIsikMat, zeminIsikGeo);
    return { grup, perde, perdeMat, hale, sembol, renk: rk.hex, acilma: 0, acik: false, ret: 0 };
  });

  // Çıkış: dönen, parlayan kalp
  const kalpSekli = new THREE.Shape();
  kalpSekli.moveTo(0, -0.28);
  kalpSekli.bezierCurveTo(-0.44, 0.04, -0.24, 0.38, 0, 0.16);
  kalpSekli.bezierCurveTo(0.24, 0.38, 0.44, 0.04, 0, -0.28);
  const kalpGeo = new THREE.ExtrudeGeometry(kalpSekli, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 18,
  });
  kalpGeo.center();
  const kalpMat = new THREE.MeshStandardMaterial({ color: '#ec8fb2', emissive: '#d4537e', emissiveIntensity: 0.55, roughness: 0.35 });
  const kalp = new THREE.Mesh(kalpGeo, kalpMat);
  kalp.position.set(lab.cikis.x, 0.7, lab.cikis.y);
  kalp.castShadow = true;
  const kalpHaleMat = new THREE.SpriteMaterial({
    map: parlama,
    color: '#f4a3c4',
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const kalpHale = new THREE.Sprite(kalpHaleMat);
  kalpHale.scale.set(1.6, 1.6, 1);
  kalpHale.position.copy(kalp.position);
  const kalpIsik = new THREE.PointLight('#f4a3c4', 1.2, 3.5, 1.6);
  kalpIsik.position.set(lab.cikis.x, 0.9, lab.cikis.y);
  sahne.add(kalp, kalpHale, kalpIsik);
  atilacak.push(kalpGeo, kalpMat, kalpHaleMat);

  // Ateş böcekleri
  const BOCEK = telefon ? 50 : 90;
  const bocekKonum = new Float32Array(BOCEK * 3);
  const bocekTaban = [];
  for (let i = 0; i < BOCEK; i++) {
    const b = [1 + r() * (lab.G - 2), 0.3 + r() * 1.6, 1 + r() * (lab.Y - 2), r() * 10];
    bocekTaban.push(b);
    bocekKonum.set([b[0], b[1], b[2]], i * 3);
  }
  const bocekGeo = new THREE.BufferGeometry();
  bocekGeo.setAttribute('position', new THREE.BufferAttribute(bocekKonum, 3));
  const bocekMat = new THREE.PointsMaterial({
    map: parlama,
    color: lab.zorluk === 'kolay' ? '#fff7d6' : '#fff2a8',
    opacity: hava.bocek ?? 1,
    size: 0.09,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  sahne.add(new THREE.Points(bocekGeo, bocekMat));
  atilacak.push(bocekGeo, bocekMat);

  // Kamera hedefi ve yumuşak geçiş
  const simdi = { x: lab.baslangic.x, z: lab.baslangic.y, aci: -lab.baslangic.yon * (Math.PI / 2) };
  let hizOrani = 0; // 0 duruyor, 1 tam hız (baş sallanması için)
  let sarsinti = 0;
  let yuruyus = 0;
  let itme = 0; // duvara çarpınca kameranın kısa geri sekmesi

  function boyutla() {
    const w = kap.clientWidth || 1;
    const h = kap.clientHeight || 1;
    ren.setSize(w, h, false);
    kamera.aspect = w / h;
    // Görüş açısı ekranın şekline göre: geniş ekranda kenarlar gerilmez, dar ekranda görüş daralmaz
    const yatay = (104 * Math.PI) / 180;
    const dikey = (2 * Math.atan(Math.tan(yatay / 2) / kamera.aspect) * 180) / Math.PI;
    kamera.fov = Math.min(80, Math.max(62, dikey));
    kamera.updateProjectionMatrix();
  }
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);
  boyutla();

  let son = performance.now();
  let dongu = 0;
  function ciz(an) {
    const dt = Math.min(0.05, (an - son) / 1000);
    son = an;
    // Gerçekçi yürüyüş: adım ritminde baş inip kalkar ve hafifçe yana salınır
    yuruyus += dt * hizOrani * 10.5;
    sarsinti *= Math.exp(-dt * 9);
    itme *= Math.exp(-dt * 10);
    const salla = Math.sin(an / 22) * sarsinti * 0.05;
    const yan = Math.sin(yuruyus / 2) * 0.012 * hizOrani + salla;
    const ileriX = -Math.sin(simdi.aci);
    const ileriZ = -Math.cos(simdi.aci);
    kamera.position.set(
      simdi.x + Math.cos(simdi.aci) * yan - ileriX * itme,
      0.64 + Math.abs(Math.sin(yuruyus)) * 0.028 * hizOrani,
      simdi.z - Math.sin(simdi.aci) * yan - ileriZ * itme,
    );
    kamera.rotation.set(Math.sin(yuruyus * 2) * 0.004 * hizOrani, simdi.aci, Math.sin(yuruyus / 2) * 0.006 * hizOrani, 'YXZ');
    fener.position.set(kamera.position.x, 0.75, kamera.position.z);

    kalp.rotation.y = an / 900;
    kalp.position.y = 0.72 + Math.sin(an / 450) * 0.06;
    kalpHale.position.y = kalp.position.y;
    kalpHale.material.opacity = 0.75 + Math.sin(an / 300) * 0.2;

    for (const k of kapiNesneleri) {
      k.hale.material.opacity = 0.8 + Math.sin(an / 400 + k.grup.position.x) * 0.2;
      if (k.acik && k.acilma < 1) {
        k.acilma = Math.min(1, k.acilma + dt * 2.2);
        k.perde.scale.y = 1 - k.acilma;
        k.perde.position.y = 0.7 + k.acilma * 0.68;
        k.perdeMat.opacity = 0.5 * (1 - k.acilma);
        k.sembol.material.opacity = 1 - k.acilma;
        if (k.acilma >= 1) k.perde.visible = k.sembol.visible = false;
      }
      if (k.ret > 0) {
        k.ret = Math.max(0, k.ret - dt * 1.6);
        k.perdeMat.color.set(k.renk).lerp(renk.set('#e2424a'), k.ret);
        k.perdeMat.emissive.copy(k.perdeMat.color);
      }
    }

    const p = bocekGeo.attributes.position.array;
    for (let i = 0; i < BOCEK; i++) {
      const b = bocekTaban[i];
      p[i * 3] = b[0] + Math.sin(an / 1700 + b[3]) * 0.35;
      p[i * 3 + 1] = b[1] + Math.sin(an / 900 + b[3] * 2) * 0.15;
      p[i * 3 + 2] = b[2] + Math.cos(an / 2100 + b[3]) * 0.35;
    }
    bocekGeo.attributes.position.needsUpdate = true;

    ren.render(sahne, kamera);
    dongu = requestAnimationFrame(ciz);
  }
  dongu = requestAnimationFrame(ciz);

  return {
    // Yürüyenin yeri ve bakış açısı (her karede); oran: hız (0-1)
    poz(x, y, aci, oran = 0, hemen = false) {
      simdi.x = x;
      simdi.z = y;
      simdi.aci = aci;
      hizOrani += (oran - hizOrani) * (hemen ? 1 : 0.2);
      if (hemen) yuruyus = 0;
    },
    // Duvara çarpınca kısa sarsıntı ve geri sekme
    carp() {
      sarsinti = 0.8;
      itme = 0.05;
    },
    kapiAc(i) {
      const k = kapiNesneleri[i];
      if (k) k.acik = true;
    },
    kapiReddet(i) {
      const k = kapiNesneleri[i];
      if (k) k.ret = 1;
      sarsinti = 1.4;
    },
    yokEt() {
      cancelAnimationFrame(dongu);
      gozcu.disconnect();
      atilacak.forEach((o) => o.dispose?.());
      ren.dispose();
      ren.forceContextLoss?.();
      ren.domElement.remove();
    },
  };
}
