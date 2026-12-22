// Puzzle fotoğrafları: Lorem Picsum (Unsplash fotoğrafları, ücretsiz, anahtar gerekmez).
// Aynı tohum her zaman aynı fotoğrafı verir; böylece iki oyuncu aynı resmi görür.
// Sadece elle seçilmiş fotoğraflar kullanılır (aşağıdaki SECILENLER).
// Yüklenemezse null döner ve oyun kodla çizilen resimlere geçer.

const ZAMAN_ASIMI = 8000; // ms

// Picsum'daki 993 fotoğraftan elle seçilmiş 392'si: renkli, ayrıntılı, puzzle'a uygun olanlar.
// (Masa üstü laptoplar, siyah-beyazlar, sisli/düz kareler ve boş gökyüzleri çıkarıldı.)
const SECILENLER = [
  10, 13, 15, 16, 17, 28, 29, 34, 35, 37, 45, 46, 49, 54, 57, 62, 64, 65, 71, 74, 75, 76, 77,
  78, 82, 84, 85, 90, 92, 102, 103, 104, 106, 110, 111, 112, 116, 118, 127, 128, 129, 132, 133,
  136, 142, 146, 152, 155, 162, 163, 164, 167, 168, 169, 174, 176, 177, 182, 183, 191, 193, 195,
  197, 199, 200, 202, 204, 206, 211, 216, 217, 219, 225, 231, 234, 235, 237, 239, 244, 247, 249,
  250, 257, 259, 274, 278, 281, 287, 288, 289, 292, 296, 299, 306, 308, 309, 314, 316, 320, 322,
  323, 324, 327, 328, 335, 336, 337, 342, 348, 351, 352, 354, 360, 364, 369, 371, 372, 374, 376,
  381, 382, 390, 392, 395, 397, 398, 400, 401, 402, 403, 408, 411, 412, 419, 424, 425, 428, 429,
  431, 433, 434, 436, 437, 440, 441, 447, 448, 450, 451, 456, 466, 469, 471, 476, 477, 478, 479,
  480, 482, 483, 484, 488, 492, 499, 502, 503, 506, 507, 509, 511, 512, 514, 516, 517, 518, 519,
  520, 521, 522, 523, 525, 526, 530, 537, 543, 546, 547, 549, 553, 555, 557, 558, 560, 563, 564,
  566, 569, 573, 574, 575, 577, 582, 584, 585, 593, 599, 603, 606, 610, 611, 613, 617, 623, 626,
  627, 629, 634, 638, 639, 640, 643, 645, 646, 651, 652, 655, 659, 664, 666, 667, 670, 674, 675,
  676, 678, 684, 686, 688, 689, 690, 692, 693, 695, 696, 699, 701, 702, 703, 704, 705, 715, 717,
  718, 719, 724, 729, 736, 740, 741, 743, 756, 757, 766, 767, 770, 772, 773, 776, 780, 785, 787,
  788, 789, 790, 791, 797, 798, 799, 803, 806, 815, 817, 818, 819, 822, 823, 824, 828, 829, 835,
  836, 837, 838, 839, 849, 851, 857, 859, 860, 862, 864, 865, 867, 870, 871, 872, 873, 875, 881,
  883, 888, 889, 894, 896, 900, 901, 902, 903, 904, 905, 906, 907, 908, 910, 912, 916, 918, 919,
  921, 923, 924, 933, 935, 937, 940, 943, 944, 946, 947, 953, 955, 958, 959, 960, 961, 967, 970,
  973, 974, 976, 977, 979, 980, 981, 982, 984, 987, 988, 995, 997, 1002, 1003, 1011, 1015, 1016,
  1018, 1020, 1024, 1025, 1026, 1029, 1032, 1035, 1036, 1039, 1040, 1043, 1047, 1050, 1053,
  1057, 1059, 1060, 1062, 1063, 1067, 1069, 1070, 1072, 1074, 1080, 1084,
];

function picsumAdresi(tohum, boyut) {
  // Tohum sayı ise doğrudan, değilse basit bir özetle listeden bir fotoğraf seçilir.
  // İki tarafta aynı tohum = aynı fotoğraf.
  let n = Number(tohum);
  if (!Number.isFinite(n)) n = [...String(tohum)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const id = SECILENLER[Math.abs(Math.floor(n)) % SECILENLER.length];
  return `https://picsum.photos/id/${id}/${boyut}/${boyut}`;
}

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

    img.src = url || picsumAdresi(tohum, boyut);
  });
}
