// Klasik yapboz parçaları: her iç kenarda bir çıkıntı (erkek uç) ve
// karşısındaki parçada ona uyan bir girinti (dişi uç) olur.

// Bir kenarın şekli, kenar boyunca 0-1 arası x ve dışa doğru y ile tanımlı.
// Şekil ortaya göre simetrik olduğu için iki komşu parçada birebir örtüşür.
const SEKIL = [
  // [kontrol1, kontrol2, bitiş]
  [[0.34, 0.0], [0.42, 0.0], [0.4, 0.1]],
  [[0.37, 0.18], [0.3, 0.3], [0.5, 0.3]],
  [[0.7, 0.3], [0.63, 0.18], [0.6, 0.1]],
  [[0.58, 0.0], [0.66, 0.0], [1.0, 0.0]],
];
export const CIKINTI = 0.3; // çıkıntının parça boyuna oranı

// A'dan B'ye bir kenar çizer. yon: 1 çıkıntı, -1 girinti, 0 düz kenar.
function kenar(c, ax, ay, bx, by, yon) {
  if (yon === 0) {
    c.lineTo(bx, by);
    return;
  }
  const dx = bx - ax;
  const dy = by - ay;
  // Saat yönünde dolaşırken dışarısı, gidiş yönünün solunda kalır
  const nx = dy * yon;
  const ny = -dx * yon;
  const nokta = ([t, s]) => [ax + dx * t + nx * s, ay + dy * t + ny * s];
  for (const [k1, k2, son] of SEKIL) {
    c.bezierCurveTo(...nokta(k1), ...nokta(k2), ...nokta(son));
  }
}

// Tüm kenarların yönlerini tohuma göre belirler
export function kenarHaritasi(izgara, rastgele) {
  const yatay = []; // yatay[satir][sutun]: satırın alt kenarı (1 = aşağı çıkıntı)
  const dikey = []; // dikey[satir][sutun]: sütunun sağ kenarı (1 = sağa çıkıntı)
  for (let s = 0; s < izgara; s++) {
    yatay.push([]);
    dikey.push([]);
    for (let k = 0; k < izgara; k++) {
      yatay[s].push(rastgele.pick([1, -1]));
      dikey[s].push(rastgele.pick([1, -1]));
    }
  }
  return { yatay, dikey };
}

// Bir parçanın resmini kendi şekliyle keserek ayrı bir tuvale çizer.
// Dönen tuvalin ortası, parçanın kare hücresinin ortasıdır.
export function parcaTuvali(kaynak, satir, sutun, boyut, izgara, harita) {
  const pay = Math.ceil(boyut * (CIKINTI + 0.04));
  const tam = boyut + pay * 2;
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = tam;
  const c = tuval.getContext('2d');

  const ust = satir === 0 ? 0 : -harita.yatay[satir - 1][sutun];
  const sag = sutun === izgara - 1 ? 0 : harita.dikey[satir][sutun];
  const alt = satir === izgara - 1 ? 0 : harita.yatay[satir][sutun];
  const sol = sutun === 0 ? 0 : -harita.dikey[satir][sutun - 1];

  const x0 = pay;
  const y0 = pay;
  const x1 = pay + boyut;
  const y1 = pay + boyut;

  c.beginPath();
  c.moveTo(x0, y0);
  kenar(c, x0, y0, x1, y0, ust);
  kenar(c, x1, y0, x1, y1, sag);
  kenar(c, x1, y1, x0, y1, alt);
  kenar(c, x0, y1, x0, y0, sol);
  c.closePath();

  // Resmi parçanın şekliyle kes
  c.save();
  c.clip();
  c.drawImage(kaynak, pay - sutun * boyut, pay - satir * boyut);
  // Kenarlarda hafif iç gölge: parçalar birbirinden ayırt edilsin
  c.lineWidth = 6;
  c.strokeStyle = 'rgba(43,45,66,0.35)';
  c.stroke();
  c.restore();

  // İnce açık renkli dış çizgi
  c.lineWidth = 1.5;
  c.strokeStyle = 'rgba(255,244,230,0.55)';
  c.stroke();

  return tuval;
}
