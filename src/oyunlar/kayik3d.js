// İki Kürekçi: 3D nehir sahnesi (Three.js).
// Sadece bu oyun açılınca yüklenir. Kayığın yeri her karede dışarıdan verilir (guncelle),
// sahne sadece çizer: su, kıyılar, ağaçlar, kayalar, nilüferler, kayık ve iki kürekçi.

const HAVA = {
  kolay: { gokUst: '#f6c6da', gokAlt: '#fff1e3', sis: [22, 70], hemi: 1.15, gunes: 1.6, su: '#a3d8f7', suKoyu: '#7cbde9', cimen: '#a6cf7f' },
  orta: { gokUst: '#f3a77c', gokAlt: '#ffe2bd', sis: [18, 60], hemi: 1.0, gunes: 1.45, su: '#94cbef', suKoyu: '#6aaade', cimen: '#98c46e' },
  zor: { gokUst: '#9a8fd1', gokAlt: '#f4d9e8', sis: [10, 42], hemi: 0.9, gunes: 1.2, su: '#8ec1ea', suKoyu: '#5f9ad4', cimen: '#86b566' },
};

const ADIM = 1; // nehir şeridinin z adımı

function tuval(g, y, ciz) {
  const c = document.createElement('canvas');
  c.width = g;
  c.height = y;
  ciz(c.getContext('2d'), g, y);
  return c;
}

function sus(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ayar: { solAd, sagAd, benSol }
export async function sahneKur(kap, nehir, ayar) {
  const THREE = await import('three');
  const hava = HAVA[nehir.zorluk] || HAVA.kolay;
  const telefon = Math.min(window.innerWidth, window.innerHeight) < 600;
  const r = sus(Math.round(-nehir.bitis * 97 + nehir.kayalar.length));
  const atilacak = [];
  const at = (...o) => (atilacak.push(...o), o[0]);

  const ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, telefon ? 1.75 : 2));
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping;
  ren.toneMappingExposure = 1.05;
  ren.outputColorSpace = THREE.SRGBColorSpace;
  ren.domElement.className = 'kayik-tuval';
  // İlk kare çizilene kadar da gökyüzü renginde dursun (beyaz parlama olmasın)
  ren.setClearColor(hava.gokAlt, 1);
  kap.style.background = hava.gokAlt;
  kap.append(ren.domElement);

  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(58, 1, 0.1, 140);

  // Gökyüzü
  const gok = at(
    new THREE.CanvasTexture(
      tuval(4, 256, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        gr.addColorStop(0, hava.gokUst);
        gr.addColorStop(0.7, hava.gokAlt);
        gr.addColorStop(1, hava.gokAlt);
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      }),
    ),
  );
  gok.colorSpace = THREE.SRGBColorSpace;
  sahne.background = gok;
  sahne.fog = new THREE.Fog(hava.gokAlt, hava.sis[0], hava.sis[1]);

  // Işıklar: gölge kamerası kayığı takip eder
  sahne.add(new THREE.HemisphereLight(hava.gokUst, hava.cimen, hava.hemi));
  const gunes = new THREE.DirectionalLight('#fff0dc', hava.gunes);
  gunes.castShadow = true;
  Object.assign(gunes.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  gunes.shadow.mapSize.set(telefon ? 1024 : 2048, telefon ? 1024 : 2048);
  gunes.shadow.bias = -0.0005;
  gunes.shadow.normalBias = 0.04;
  gunes.shadow.radius = 4;
  sahne.add(gunes, gunes.target);

  // ------------------------------------------------------------ su
  const suDoku = at(
    new THREE.CanvasTexture(
      tuval(256, 256, (g, w, h) => {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, w, h);
        // Yumuşak dalga çizgileri
        for (let i = 0; i < 70; i++) {
          const x = r() * w;
          const y = r() * h;
          const u = 14 + r() * 40;
          g.strokeStyle = `rgba(40, 90, 150, ${0.05 + r() * 0.08})`;
          g.lineWidth = 1.5 + r() * 2;
          g.beginPath();
          g.moveTo(x - u, y);
          g.quadraticCurveTo(x, y - 4 - r() * 4, x + u, y);
          g.stroke();
        }
        for (let i = 0; i < 40; i++) {
          g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.35})`;
          g.beginPath();
          g.ellipse(r() * w, r() * h, 2 + r() * 6, 0.8 + r() * 1.2, 0, 0, Math.PI * 2);
          g.fill();
        }
      }),
    ),
  );
  suDoku.wrapS = suDoku.wrapT = THREE.RepeatWrapping;
  suDoku.colorSpace = THREE.SRGBColorSpace;

  // Nehir şeridi: merkez çizgisini takip eden şerit (v koordinatı z boyunca)
  const basZ = 14;
  const sonZ = nehir.bitis - 30;
  const satir = Math.ceil((basZ - sonZ) / ADIM) + 1;
  function serit(kesitler, renkFn) {
    // kesitler: [{ ofset (merkezden x), y }] soldan sağa
    const n = kesitler.length;
    const konum = new Float32Array(satir * n * 3);
    const uv = new Float32Array(satir * n * 2);
    const renk = renkFn ? new Float32Array(satir * n * 3) : null;
    const c = new THREE.Color();
    for (let j = 0; j < satir; j++) {
      const z = basZ - j * ADIM;
      const m = nehir.merkez(Math.min(0, Math.max(nehir.bitis - 8, z)));
      for (let i = 0; i < n; i++) {
        const k = kesitler[i];
        const p = (j * n + i) * 3;
        konum[p] = m + k.ofset;
        konum[p + 1] = k.y + (k.dalga ? (r() - 0.5) * k.dalga : 0);
        konum[p + 2] = z;
        uv[(j * n + i) * 2] = k.ofset / 6;
        uv[(j * n + i) * 2 + 1] = -z / 6;
        if (renk) {
          c.set(renkFn(k, i));
          renk[p] = c.r;
          renk[p + 1] = c.g;
          renk[p + 2] = c.b;
        }
      }
    }
    const indis = [];
    for (let j = 0; j < satir - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const a = j * n + i;
        const b = a + n;
        indis.push(a, a + 1, b, b, a + 1, b + 1); // yüzler yukarı baksın
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (renk) geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    geo.setIndex(indis);
    geo.computeVertexNormals();
    return at(geo);
  }

  const Y = nehir.yari;
  const suGeo = serit([
    { ofset: -Y - 0.9, y: 0 },
    { ofset: -Y * 0.5, y: 0 },
    { ofset: 0, y: 0 },
    { ofset: Y * 0.5, y: 0 },
    { ofset: Y + 0.9, y: 0 },
  ]);
  const suMat = at(
    new THREE.MeshStandardMaterial({ color: hava.su, map: suDoku, roughness: 0.3, metalness: 0, transparent: true, opacity: 0.9 }),
  );
  const su = new THREE.Mesh(suGeo, suMat);
  su.receiveShadow = true;
  sahne.add(su);
  // Suyun altı biraz daha koyu (derinlik hissi)
  const dipGeo = serit([
    { ofset: -Y - 1, y: -0.35 },
    { ofset: Y + 1, y: -0.35 },
  ]);
  const dip = new THREE.Mesh(dipGeo, at(new THREE.MeshBasicMaterial({ color: hava.suKoyu })));
  sahne.add(dip);

  // Kıyılar: suya inen kumlu şev, sonra çimenli düzlük
  const kiyiKesit = (s) =>
    (s < 0
      ? [
          { ofset: -Y - 60, y: 0.32, t: 'c' },
          { ofset: -Y - 3, y: 0.32, t: 'c', dalga: 0.12 },
          { ofset: -Y - 1.2, y: 0.24, t: 'k' },
          { ofset: -Y - 0.25, y: -0.12, t: 'k' },
        ]
      : [
          { ofset: Y + 0.25, y: -0.12, t: 'k' },
          { ofset: Y + 1.2, y: 0.24, t: 'k' },
          { ofset: Y + 3, y: 0.32, t: 'c', dalga: 0.12 },
          { ofset: Y + 60, y: 0.32, t: 'c' },
        ]);
  const kiyiMat = at(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  for (const s of [-1, 1]) {
    const geo = serit(kiyiKesit(s), (k) => (k.t === 'k' ? '#ecd9b0' : hava.cimen));
    const m = new THREE.Mesh(geo, kiyiMat);
    m.receiveShadow = true;
    sahne.add(m);
  }

  // ------------------------------------------------------------ ağaçlar, çalılar, çiçekler
  const agacYerleri = [];
  for (let z = basZ; z > sonZ; z -= 1.6) {
    for (const s of [-1, 1]) {
      if (r() < 0.55) continue;
      const m = nehir.merkez(Math.min(0, Math.max(nehir.bitis - 8, z)));
      agacYerleri.push({ x: m + s * (Y + 2.6 + r() * 9), z: z + (r() - 0.5) * 1.4, b: 0.75 + r() * 0.7, pembe: r() < 0.22 });
    }
  }
  const govdeGeo = at(new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6));
  const yaprakGeo = at(new THREE.IcosahedronGeometry(0.9, 1));
  const govdeMat = at(new THREE.MeshStandardMaterial({ color: '#8a5d3b', roughness: 1 }));
  const yaprakMat = at(new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }));
  const govdeler = new THREE.InstancedMesh(govdeGeo, govdeMat, agacYerleri.length);
  const yapraklar = new THREE.InstancedMesh(yaprakGeo, yaprakMat, agacYerleri.length * 2);
  const mt = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const olcek = new THREE.Vector3();
  const renk = new THREE.Color();
  const yesiller = ['#6fae52', '#5e9e48', '#82bd5e', '#4f8f43'];
  const pembeler = ['#f4b6cd', '#eea0bd', '#f8c9d9'];
  agacYerleri.forEach((a, i) => {
    mt.compose(v.set(a.x, 0.32 + 0.6 * a.b, a.z), q.identity(), olcek.set(a.b, a.b, a.b));
    govdeler.setMatrixAt(i, mt);
    for (let k = 0; k < 2; k++) {
      const yb = a.b * (k ? 0.75 : 1.05);
      e.set(r() * 3, r() * 3, r() * 3);
      mt.compose(v.set(a.x + (k ? 0.35 : 0) * a.b, 0.32 + a.b * (1.55 + k * 0.7), a.z + (k ? -0.2 : 0)), q.setFromEuler(e), olcek.set(yb, yb * 0.9, yb));
      yapraklar.setMatrixAt(i * 2 + k, mt);
      renk.set(a.pembe ? pembeler[(i + k) % 3] : yesiller[(i + k) % 4]);
      yapraklar.setColorAt(i * 2 + k, renk);
    }
  });
  govdeler.castShadow = yapraklar.castShadow = true;
  sahne.add(govdeler, yapraklar);

  // Kıyıda çiçekler (küçük renkli noktalar)
  const cicekSayisi = telefon ? 260 : 420;
  const cicekGeo = at(new THREE.IcosahedronGeometry(0.09, 0));
  const cicekMat = at(new THREE.MeshStandardMaterial({ roughness: 0.6 }));
  const cicekler = new THREE.InstancedMesh(cicekGeo, cicekMat, cicekSayisi);
  const cicekRenk = ['#ffffff', '#f7a8c4', '#fcd77f', '#c9b6f2'];
  for (let i = 0; i < cicekSayisi; i++) {
    const z = basZ - r() * (basZ - sonZ);
    const s = r() < 0.5 ? -1 : 1;
    const m = nehir.merkez(Math.min(0, Math.max(nehir.bitis - 8, z)));
    mt.compose(v.set(m + s * (Y + 1.3 + r() * 6), 0.36, z), q.identity(), olcek.set(1, 1, 1));
    cicekler.setMatrixAt(i, mt);
    cicekler.setColorAt(i, renk.set(cicekRenk[i % 4]));
  }
  sahne.add(cicekler);

  // ------------------------------------------------------------ kayalar ve köpük halkaları
  const kayaGeo = at(new THREE.DodecahedronGeometry(1, 1));
  {
    // Kayaları biraz düzensiz yap
    const p = kayaGeo.attributes.position;
    const rr = sus(7);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      v.multiplyScalar(0.85 + rr() * 0.3);
      v.y *= 0.8;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    kayaGeo.computeVertexNormals();
  }
  const kayaMat = at(new THREE.MeshStandardMaterial({ color: '#b7b3ad', roughness: 0.95, flatShading: true }));
  const kayalar = new THREE.InstancedMesh(kayaGeo, kayaMat, Math.max(1, nehir.kayalar.length));
  const kayaRenk = ['#b9b5ae', '#a9a7a3', '#c4bfb6', '#9f9c99'];
  nehir.kayalar.forEach((k, i) => {
    e.set(r() * 0.5, r() * Math.PI * 2, r() * 0.5);
    mt.compose(v.set(k.x, 0.05, k.z), q.setFromEuler(e), olcek.set(k.r, k.r * (0.75 + r() * 0.35), k.r));
    kayalar.setMatrixAt(i, mt);
    kayalar.setColorAt(i, renk.set(kayaRenk[i % 4]));
  });
  kayalar.castShadow = kayalar.receiveShadow = true;
  sahne.add(kayalar);

  const kopukDoku = at(
    new THREE.CanvasTexture(
      tuval(128, 128, (g, w) => {
        const gr = g.createRadialGradient(w / 2, w / 2, w * 0.3, w / 2, w / 2, w / 2);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.55, 'rgba(255,255,255,0.85)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, w, w);
      }),
    ),
  );
  const kopukMat = at(new THREE.MeshBasicMaterial({ map: kopukDoku, transparent: true, depthWrite: false, opacity: 0.7 }));
  const kopukGeo = at(new THREE.PlaneGeometry(1, 1));
  const kopukler = new THREE.InstancedMesh(kopukGeo, kopukMat, Math.max(1, nehir.kayalar.length));
  const kopukTaban = nehir.kayalar.map((k) => ({ x: k.x, z: k.z, s: k.r * 2.6, f: r() * 6 }));
  sahne.add(kopukler);

  // ------------------------------------------------------------ nilüferler
  const yaprakSekli = new THREE.Shape();
  yaprakSekli.absarc(0, 0, 0.48, 0.35, Math.PI * 2 - 0.35, false);
  yaprakSekli.lineTo(0, 0);
  const pedGeo = at(new THREE.ShapeGeometry(yaprakSekli, 16));
  pedGeo.rotateX(-Math.PI / 2);
  const pedMat = at(new THREE.MeshStandardMaterial({ color: '#6fb35a', roughness: 0.7, side: THREE.DoubleSide }));
  const tacGeo = at(new THREE.ConeGeometry(0.11, 0.3, 5));
  tacGeo.translate(0, 0.15, 0);
  const tacMat = at(new THREE.MeshStandardMaterial({ color: '#f59bbd', emissive: '#7a2346', emissiveIntensity: 0.25, roughness: 0.5 }));
  const ortaMat = at(new THREE.MeshStandardMaterial({ color: '#fcd77f', emissive: '#6b4a00', emissiveIntensity: 0.3 }));
  const ortaGeo = at(new THREE.SphereGeometry(0.07, 8, 6));
  const nilufer = nehir.nilufer.map((n) => {
    const g = new THREE.Group();
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.rotation.y = r() * Math.PI * 2;
    ped.position.y = 0.03;
    g.add(ped);
    const cicek = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Mesh(tacGeo, tacMat);
      p.rotation.set(0.75, (i / 7) * Math.PI * 2, 0, 'YXZ');
      cicek.add(p);
    }
    const o = new THREE.Mesh(ortaGeo, ortaMat);
    o.position.y = 0.1;
    cicek.add(o);
    cicek.position.y = 0.04;
    g.add(cicek);
    g.position.set(n.x, 0, n.z);
    sahne.add(g);
    return { g, cicek, alindi: false, an: 0 };
  });

  // ------------------------------------------------------------ bitiş iskelesi ve kalp kemer
  const bitisGrup = new THREE.Group();
  {
    const m = nehir.merkez(nehir.bitis);
    bitisGrup.position.set(m, 0, nehir.bitis - 1.2);
    const tahtaMat = at(new THREE.MeshStandardMaterial({ color: '#c99766', roughness: 0.9 }));
    const direkGeo = at(new THREE.CylinderGeometry(0.16, 0.18, 3.6, 8));
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(direkGeo, tahtaMat);
      d.position.set(s * (Y + 0.4), 1.3, 0);
      d.castShadow = true;
      bitisGrup.add(d);
    }
    // Kemer üstünde ip ve renkli bayraklar
    const bayrakGeo = at(new THREE.ConeGeometry(0.22, 0.45, 3));
    bayrakGeo.rotateX(Math.PI);
    const bayrakRenk = ['#f4a3c0', '#fcd77f', '#9fd0f2', '#bfe3a6', '#cdb8f3'];
    const say = Math.round(Y * 2.4);
    for (let i = 0; i <= say; i++) {
      const t = i / say;
      const x = (t * 2 - 1) * (Y + 0.4);
      const b = new THREE.Mesh(bayrakGeo, at(new THREE.MeshStandardMaterial({ color: bayrakRenk[i % 5], side: THREE.DoubleSide })));
      b.position.set(x, 3.0 - Math.sin(t * Math.PI) * 0.5, 0);
      bitisGrup.add(b);
    }
    // Ortada parlayan kalp
    const kalp = new THREE.Shape();
    kalp.moveTo(0, -0.9);
    kalp.bezierCurveTo(-0.2, -0.65, -1.1, -0.15, -1.1, 0.35);
    kalp.bezierCurveTo(-1.1, 0.85, -0.55, 1.05, 0, 0.6);
    kalp.bezierCurveTo(0.55, 1.05, 1.1, 0.85, 1.1, 0.35);
    kalp.bezierCurveTo(1.1, -0.15, 0.2, -0.65, 0, -0.9);
    const kalpGeo = at(new THREE.ExtrudeGeometry(kalp, { depth: 0.25, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3 }));
    kalpGeo.center();
    const kalpM = new THREE.Mesh(kalpGeo, at(new THREE.MeshStandardMaterial({ color: '#f07aa3', emissive: '#d4537e', emissiveIntensity: 0.55, roughness: 0.4 })));
    kalpM.position.set(0, 3.75, 0);
    kalpM.scale.setScalar(0.7);
    kalpM.castShadow = true;
    bitisGrup.add(kalpM);
    bitisGrup.userData.kalp = kalpM;
    // İskele: ileride suyun üstünde tahta platform
    const iskele = new THREE.Mesh(at(new THREE.BoxGeometry(Y * 2 + 2, 0.18, 4)), tahtaMat);
    iskele.position.set(0, 0.2, -4.2);
    iskele.receiveShadow = iskele.castShadow = true;
    bitisGrup.add(iskele);
  }
  sahne.add(bitisGrup);

  // ------------------------------------------------------------ kayık ve kürekçiler
  const kayik = new THREE.Group();
  const kayikMat = at(new THREE.MeshStandardMaterial({ color: '#d9a679', roughness: 0.75 }));
  const icMat = at(new THREE.MeshStandardMaterial({ color: '#b98557', roughness: 0.9 }));
  {
    // Kutuyu uçlara doğru daraltıp kaldırarak kayık gövdesi
    const geo = at(new THREE.BoxGeometry(1.1, 0.42, 2.7, 4, 2, 10));
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      let y = p.getY(i);
      const z = p.getZ(i);
      const u = Math.abs(z) / 1.35;
      const dar = 1 - Math.pow(u, 2.2) * 0.82;
      // Alt kısım yuvarlansın
      const alt = y < 0 ? 1 - Math.pow(Math.abs(x) / 0.55, 2) * 0.35 : 1;
      y = y * alt + Math.pow(u, 3) * 0.16;
      p.setXYZ(i, x * dar * (y < 0 ? 0.85 : 1), y, z);
    }
    geo.computeVertexNormals();
    const govde = new THREE.Mesh(geo, kayikMat);
    govde.position.y = 0.16;
    govde.castShadow = true;
    kayik.add(govde);
    const ic = new THREE.Mesh(at(new THREE.BoxGeometry(0.86, 0.02, 2.0)), icMat);
    ic.position.y = 0.33;
    kayik.add(ic);
    // Kenar şeridi
    const serit = new THREE.Mesh(at(new THREE.BoxGeometry(1.12, 0.06, 1.9)), at(new THREE.MeshStandardMaterial({ color: '#f2c7d6', roughness: 0.6 })));
    serit.position.y = 0.38;
    kayik.add(serit);
    // Oturaklar
    for (const z of [-0.5, 0.5]) {
      const o = new THREE.Mesh(at(new THREE.BoxGeometry(0.9, 0.06, 0.28)), icMat);
      o.position.set(0, 0.42, z);
      kayik.add(o);
    }
  }

  // Kürekçi: yuvarlak gövde, kafa, saç, atkı. Önde sol kürek, arkada sağ kürek.
  const tenMat = at(new THREE.MeshStandardMaterial({ color: '#f6d3bd', roughness: 0.8 }));
  function kurekci(govdeRenk, sacRenk) {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(at(new THREE.CapsuleGeometry(0.2, 0.24, 4, 10)), at(new THREE.MeshStandardMaterial({ color: govdeRenk, roughness: 0.7 })));
    govde.position.y = 0.32;
    govde.castShadow = true;
    const kafa = new THREE.Mesh(at(new THREE.SphereGeometry(0.2, 16, 12)), tenMat);
    kafa.position.y = 0.75;
    kafa.castShadow = true;
    const sac = new THREE.Mesh(at(new THREE.SphereGeometry(0.215, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)), at(new THREE.MeshStandardMaterial({ color: sacRenk, roughness: 0.8 })));
    sac.position.y = 0.77;
    sac.rotation.x = 0.25;
    const yanak = at(new THREE.MeshBasicMaterial({ color: '#f59bb4' }));
    const gozMat = at(new THREE.MeshBasicMaterial({ color: '#3a2e39' }));
    for (const s of [-1, 1]) {
      const goz = new THREE.Mesh(at(new THREE.SphereGeometry(0.025, 8, 6)), gozMat);
      goz.position.set(s * 0.07, 0.77, -0.185);
      const y = new THREE.Mesh(at(new THREE.SphereGeometry(0.03, 8, 6)), yanak);
      y.position.set(s * 0.12, 0.71, -0.165);
      y.scale.z = 0.4;
      g.add(goz, y);
    }
    g.add(govde, kafa, sac);
    return g;
  }
  const kurekMat = at(new THREE.MeshStandardMaterial({ color: '#8a5a35', roughness: 0.8 }));
  const sapGeo = at(new THREE.CylinderGeometry(0.03, 0.03, 1.9, 6));
  sapGeo.rotateZ(Math.PI / 2);
  const palaGeo = at(new THREE.BoxGeometry(0.42, 0.04, 0.2));
  const kurekler = [];
  const kisiler = [];
  [
    { s: -1, z: -0.5, x: -0.17, renk: '#f29bb9', sac: '#5b3a2e' }, // sol kürek, önde
    { s: 1, z: 0.5, x: 0.17, renk: '#8fc1ea', sac: '#2f2a35' }, // sağ kürek, arkada
  ].forEach((k, i) => {
    const kisi = kurekci(k.renk, k.sac);
    kisi.position.set(k.x, 0.28, k.z);
    kayik.add(kisi);
    kisiler.push(kisi);
    const kol = new THREE.Group(); // küreğin kayığa bağlandığı nokta
    kol.position.set(k.s * 0.52, 0.5, k.z);
    const sap = new THREE.Mesh(sapGeo, kurekMat);
    sap.position.x = k.s * 0.75;
    const pala = new THREE.Mesh(palaGeo, kurekMat);
    pala.position.x = k.s * 1.62;
    pala.castShadow = sap.castShadow = true;
    kol.add(sap, pala);
    kayik.add(kol);
    kurekler.push({ kol, pala, s: k.s, faz: 0, guc: 0, suda: false, i });
  });
  // Oyuncuların adı: kimin hangi kürekte olduğu görünsün
  function etiket(metin, ben) {
    const c = tuval(256, 80, (g, w, h) => {
      g.font = '700 38px Nunito, system-ui, sans-serif';
      const yazi = metin.length > 12 ? metin.slice(0, 11) + '…' : metin;
      const gen = Math.min(w - 8, g.measureText(yazi).width + 40);
      g.fillStyle = ben ? 'rgba(212, 83, 126, 0.92)' : 'rgba(43, 45, 66, 0.78)';
      g.beginPath();
      g.roundRect((w - gen) / 2, 8, gen, h - 16, 30);
      g.fill();
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(yazi, w / 2, h / 2 + 1);
    });
    const d = at(new THREE.CanvasTexture(c));
    d.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(at(new THREE.SpriteMaterial({ map: d, depthTest: false, transparent: true })));
    s.scale.set(1.1, 0.34, 1);
    s.renderOrder = 10;
    return s;
  }
  const et0 = etiket(ayar.solAd, ayar.benSol);
  const et1 = etiket(ayar.sagAd, !ayar.benSol);
  et0.position.set(-0.62, 1.35, -0.5);
  et1.position.set(0.62, 1.35, 0.5);
  kayik.add(et0, et1);
  sahne.add(kayik);

  // ------------------------------------------------------------ parçacıklar: su sıçraması, iz, konfeti
  const PARCA = 160;
  const parcaGeo = at(new THREE.SphereGeometry(0.05, 6, 4));
  const parcaMat = at(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9 }));
  const parcalar = new THREE.InstancedMesh(parcaGeo, parcaMat, PARCA);
  parcalar.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parcalar.frustumCulled = false;
  sahne.add(parcalar);
  const parca = Array.from({ length: PARCA }, () => ({ omur: 0 }));
  let parcaSira = 0;
  function sicrat(x, y, z, adet, guc, renkHex = '#ffffff') {
    for (let i = 0; i < adet; i++) {
      const p = parca[parcaSira];
      parcaSira = (parcaSira + 1) % PARCA;
      const a = Math.random() * Math.PI * 2;
      const h = guc * (0.4 + Math.random() * 0.6);
      Object.assign(p, {
        x, y, z,
        vx: Math.cos(a) * h, vz: Math.sin(a) * h, vy: guc * (1.2 + Math.random() * 1.4),
        omur: 0.6 + Math.random() * 0.5, tam: 1, b: 0.6 + Math.random() * 0.9,
      });
      p.tam = p.omur;
      parcalar.setColorAt(parca.indexOf(p), renk.set(renkHex));
    }
    if (parcalar.instanceColor) parcalar.instanceColor.needsUpdate = true;
  }

  // ------------------------------------------------------------ durum ve döngü
  const k = { x: nehir.merkez(0), z: 0, a: 0, vx: 0, vz: 0 };
  let g0 = 0;
  let g1 = 0;
  let sarsinti = 0;
  let bitti = 0;
  const kam = { x: k.x, z: k.z + 6, a: 0 };

  function boyutla() {
    const w = kap.clientWidth || 1;
    const h = kap.clientHeight || 1;
    ren.setSize(w, h, false);
    kamera.aspect = w / h;
    // Dik ekranda biraz daha geniş görüş
    kamera.fov = w / h < 0.9 ? 70 : 58;
    kamera.updateProjectionMatrix();
    // Dik ekranda isimler küçük kalmasın
    const b = w / h < 0.9 ? 1.7 : 1.15;
    et0.scale.set(b, b * 0.31, 1);
    et1.scale.set(b, b * 0.31, 1);
    et0.position.x = -0.45 - b * 0.15;
    et1.position.x = 0.45 + b * 0.15;
  }
  const gozcu = new ResizeObserver(boyutla);
  gozcu.observe(kap);
  boyutla();

  let son = performance.now();
  let dongu = 0;
  let akis = 0;
  function ciz(an) {
    const dt = Math.min(0.05, (an - son) / 1000);
    son = an;

    // Su akar
    akis += dt * nehir.akinti * 0.35;
    suDoku.offset.set(Math.sin(an / 3000) * 0.02, -akis);

    // Kayık
    const hiz = Math.hypot(k.vx, k.vz);
    kayik.position.set(k.x, Math.sin(an / 520) * 0.035, k.z);
    kayik.rotation.set(Math.sin(an / 37) * sarsinti * 0.12, k.a, Math.sin(an / 700) * 0.035 + Math.sin(an / 29) * sarsinti * 0.15 + (g0 - g1) * 0.03);
    sarsinti *= Math.exp(-dt * 4);

    // Kürekler: basılıyken sürekli çekiş döngüsü, ikisi birlikteyse aynı ritme oturur
    kurekler[0].guc += (g0 - kurekler[0].guc) * Math.min(1, dt * 5);
    kurekler[1].guc += (g1 - kurekler[1].guc) * Math.min(1, dt * 5);
    const birlikte = g0 > 0.5 && g1 > 0.5;
    const ortak = (kurekler[0].faz + kurekler[1].faz) / 2;
    for (const kr of kurekler) {
      const onceki = Math.sin(kr.faz);
      kr.faz += dt * (kr.guc > 0.05 ? 5.5 : 0) * Math.max(0.4, kr.guc);
      if (birlikte) kr.faz += (ortak - kr.faz) * Math.min(1, dt * 3);
      const c = Math.sin(kr.faz);
      const d = Math.cos(kr.faz);
      // Çekişte pala suda (aşağıda), dönüşte havada
      kr.kol.rotation.y = kr.s * c * 0.55 * kr.guc;
      kr.kol.rotation.z = kr.s * (0.22 - (d > 0 ? 0.32 : -0.05) * kr.guc);
      const kisi = kisiler[kr.i];
      kisi.rotation.x = -c * 0.18 * kr.guc;
      kisi.rotation.z = kr.s * c * 0.05 * kr.guc;
      // Pala suya girerken sıçrama
      if (kr.guc > 0.3 && onceki < 0.95 && c >= 0.95) {
        kr.pala.getWorldPosition(v);
        sicrat(v.x, 0.05, v.z, 5, 0.8);
      }
    }
    // Hızlı giderken kıçta köpük izi
    if (hiz > 1.6 && Math.random() < hiz * dt * 6) {
      const fx = -Math.sin(k.a);
      const fz = -Math.cos(k.a);
      sicrat(k.x - fx * 1.4 + (Math.random() - 0.5) * 0.6, 0.04, k.z - fz * 1.4, 1, 0.25);
    }

    // Parçacıklar
    for (let i = 0; i < PARCA; i++) {
      const p = parca[i];
      if (p.omur > 0) {
        p.omur -= dt;
        p.vy -= 6 * dt;
        p.x += p.vx * dt;
        p.y = Math.max(0.02, p.y + p.vy * dt);
        p.z += p.vz * dt;
        const s = Math.max(0, p.omur / p.tam) * p.b;
        mt.compose(v.set(p.x, p.y, p.z), q.identity(), olcek.set(s, s, s));
      } else mt.makeScale(0, 0, 0);
      parcalar.setMatrixAt(i, mt);
    }
    parcalar.instanceMatrix.needsUpdate = true;

    // Kaya köpükleri yavaşça nefes alır
    kopukTaban.forEach((b, i) => {
      const s = b.s * (1 + Math.sin(an / 600 + b.f) * 0.06);
      mt.compose(v.set(b.x, 0.03, b.z - 0.15), q.setFromEuler(e.set(-Math.PI / 2, 0, 0)), olcek.set(s, s * 1.15, 1));
      kopukler.setMatrixAt(i, mt);
    });
    kopukler.instanceMatrix.needsUpdate = true;

    // Nilüferler sallanır; alınınca çiçek yükselip kaybolur
    for (const n of nilufer) {
      if (!n.g.visible) continue;
      if (n.alindi) {
        n.an += dt;
        n.cicek.position.y = 0.04 + n.an * 1.8;
        n.cicek.scale.setScalar(1 + n.an * 1.2);
        n.cicek.rotation.y += dt * 8;
        n.g.children[0].scale.setScalar(Math.max(0.01, 1 - n.an * 1.5));
        if (n.an > 0.7) n.g.visible = false;
      } else {
        n.g.position.y = Math.sin(an / 800 + n.g.position.x) * 0.02;
        n.cicek.rotation.y = an / 2500;
      }
    }

    // Bitiş kalbi döner
    const kalp = bitisGrup.userData.kalp;
    kalp.rotation.y = an / 900;
    kalp.position.y = 3.75 + Math.sin(an / 450) * 0.1;
    if (bitti > 0) {
      bitti -= dt;
      if (Math.random() < 0.6) sicrat(kalp.getWorldPosition(v).x + (Math.random() - 0.5) * 4, 3.6, v.z, 2, 1.2, ['#f4a3c0', '#fcd77f', '#9fd0f2', '#bfe3a6'][(Math.random() * 4) | 0]);
    }

    // Kamera: arkadan ve yukarıdan, yumuşak takip
    let fark = k.a - kam.a;
    while (fark > Math.PI) fark -= Math.PI * 2;
    while (fark < -Math.PI) fark += Math.PI * 2;
    kam.a += fark * Math.min(1, dt * 2.2);
    kam.x += (k.x - kam.x) * Math.min(1, dt * 5);
    kam.z += (k.z - kam.z) * Math.min(1, dt * 5);
    const dik = kamera.aspect < 0.9;
    const geri = dik ? 6.4 : 5.4;
    const yuk = dik ? 4.8 : 3.0;
    const ileri = dik ? 7 : 5;
    const ss = Math.sin(an / 23) * sarsinti * 0.25;
    kamera.position.set(kam.x + Math.sin(kam.a) * geri + ss, yuk + Math.abs(ss) * 0.5, kam.z + Math.cos(kam.a) * geri);
    kamera.lookAt(kam.x - Math.sin(kam.a) * ileri, 0, kam.z - Math.cos(kam.a) * ileri);

    gunes.position.set(k.x - 8, 18, k.z + 6);
    gunes.target.position.set(k.x, 0, k.z - 4);

    ren.render(sahne, kamera);
    dongu = requestAnimationFrame(ciz);
  }
  // Gölge ve malzemeler ilk karede derlenir: sayım başlamadan bir kez çiz
  ren.compile(sahne, kamera);
  ciz(performance.now());

  return {
    // Kayığın çizilecek durumu ve kürek güçleri (0-1)
    guncelle(durum, sol, sag) {
      k.x = durum.x;
      k.z = durum.z;
      k.a = durum.a;
      k.vx = durum.vx || 0;
      k.vz = durum.vz || 0;
      g0 = sol;
      g1 = sag;
    },
    carp(sertlik, x, z) {
      sarsinti = Math.min(1, sarsinti + sertlik * 0.45);
      sicrat(x ?? k.x, 0.1, z ?? k.z, Math.round(6 + sertlik * 6), 1 + sertlik * 0.4);
    },
    niluferAl(i) {
      const n = nilufer[i];
      if (!n || n.alindi) return;
      n.alindi = true;
      sicrat(n.g.position.x, 0.2, n.g.position.z, 10, 1, '#f7a8c4');
    },
    bitis() {
      bitti = 3;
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
