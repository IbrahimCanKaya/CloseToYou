// Puzzle fotoğrafları: Lorem Picsum (Unsplash fotoğrafları, ücretsiz, anahtar gerekmez).
// Aynı tohum her zaman aynı fotoğrafı verir; böylece iki oyuncu aynı resmi görür.
// Yüklenemezse null döner ve oyun kodla çizilen resimlere geçer.

const ZAMAN_ASIMI = 8000; // ms

// url verilirse (albümdeki fotoğraf) picsum yerine o yüklenir
export function fotografYukle(tohum, boyut, url = null) {
  return new Promise((coz) => {
    const img = new Image();
    // Resmin piksellerini okuyabilmek için (parçaların tıklama alanı) CORS izni gerekli
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    const zamanlayici = setTimeout(() => {
      img.onload = img.onerror = null;
      img.src = '';
      coz(null);
    }, ZAMAN_ASIMI);

    img.onload = () => {
      clearTimeout(zamanlayici);
      try {
        const tuval = document.createElement('canvas');
        tuval.width = tuval.height = boyut;
        const c = tuval.getContext('2d');
        // Kare değilse ortadan kırp (cover)
        const olcek = Math.max(boyut / img.naturalWidth, boyut / img.naturalHeight);
        const w = img.naturalWidth * olcek;
        const h = img.naturalHeight * olcek;
        c.drawImage(img, (boyut - w) / 2, (boyut - h) / 2, w, h);
        c.getImageData(0, 0, 1, 1); // CORS sorunu varsa burada hata verir
        coz(tuval);
      } catch {
        coz(null);
      }
    };
    img.onerror = () => {
      clearTimeout(zamanlayici);
      coz(null);
    };

    img.src = url || `https://picsum.photos/seed/closetoyou-${encodeURIComponent(tohum)}/${boyut}/${boyut}`;
  });
}
