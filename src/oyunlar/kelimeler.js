// Çiz-Tahmin Et kelimeleri. Tahmin iki dilden biriyle de kabul edilir.
// Yeni kelime eklerken çizilebilir, somut şeyler seç.
export const KELIMELER = [
  // Çiftlere özel
  { tr: 'kalp', en: 'heart' },
  { tr: 'yüzük', en: 'ring' },
  { tr: 'çiçek', en: 'flower' },
  { tr: 'mektup', en: 'letter' },
  { tr: 'hediye', en: 'gift' },
  { tr: 'mum', en: 'candle' },
  { tr: 'öpücük', en: 'kiss' },
  { tr: 'sarılmak', en: 'hug' },
  { tr: 'gül', en: 'rose' },
  { tr: 'pasta', en: 'cake' },
  { tr: 'uçak', en: 'plane' },
  { tr: 'bavul', en: 'suitcase' },
  { tr: 'telefon', en: 'phone' },
  { tr: 'harita', en: 'map' },
  { tr: 'tren', en: 'train' },
  // Doğa
  { tr: 'güneş', en: 'sun' },
  { tr: 'ay', en: 'moon' },
  { tr: 'yıldız', en: 'star' },
  { tr: 'bulut', en: 'cloud' },
  { tr: 'şimşek', en: 'lightning' },
  { tr: 'gökkuşağı', en: 'rainbow' },
  { tr: 'dağ', en: 'mountain' },
  { tr: 'ağaç', en: 'tree' },
  { tr: 'deniz', en: 'sea' },
  { tr: 'ada', en: 'island' },
  { tr: 'yanardağ', en: 'volcano' },
  { tr: 'kar tanesi', en: 'snowflake' },
  { tr: 'kardan adam', en: 'snowman' },
  { tr: 'mantar', en: 'mushroom' },
  { tr: 'kaktüs', en: 'cactus' },
  // Hayvanlar
  { tr: 'kedi', en: 'cat' },
  { tr: 'köpek', en: 'dog' },
  { tr: 'balık', en: 'fish' },
  { tr: 'kuş', en: 'bird' },
  { tr: 'kelebek', en: 'butterfly' },
  { tr: 'tavşan', en: 'rabbit' },
  { tr: 'zürafa', en: 'giraffe' },
  { tr: 'fil', en: 'elephant' },
  { tr: 'yılan', en: 'snake' },
  { tr: 'penguen', en: 'penguin' },
  { tr: 'ahtapot', en: 'octopus' },
  { tr: 'salyangoz', en: 'snail' },
  { tr: 'arı', en: 'bee' },
  { tr: 'baykuş', en: 'owl' },
  // Yiyecek
  { tr: 'pizza', en: 'pizza' },
  { tr: 'dondurma', en: 'ice cream' },
  { tr: 'kahve', en: 'coffee' },
  { tr: 'elma', en: 'apple' },
  { tr: 'muz', en: 'banana' },
  { tr: 'karpuz', en: 'watermelon' },
  { tr: 'hamburger', en: 'hamburger' },
  { tr: 'yumurta', en: 'egg' },
  { tr: 'çilek', en: 'strawberry' },
  { tr: 'simit', en: 'bagel' },
  // Eşyalar
  { tr: 'ev', en: 'house' },
  { tr: 'araba', en: 'car' },
  { tr: 'bisiklet', en: 'bicycle' },
  { tr: 'gemi', en: 'ship' },
  { tr: 'şemsiye', en: 'umbrella' },
  { tr: 'gözlük', en: 'glasses' },
  { tr: 'saat', en: 'clock' },
  { tr: 'kitap', en: 'book' },
  { tr: 'gitar', en: 'guitar' },
  { tr: 'balon', en: 'balloon' },
  { tr: 'anahtar', en: 'key' },
  { tr: 'makas', en: 'scissors' },
  { tr: 'ampul', en: 'light bulb' },
  { tr: 'çadır', en: 'tent' },
  { tr: 'roket', en: 'rocket' },
  { tr: 'taç', en: 'crown' },
  { tr: 'şapka', en: 'hat' },
  { tr: 'ayakkabı', en: 'shoe' },
  { tr: 'kamera', en: 'camera' },
  { tr: 'robot', en: 'robot' },
  { tr: 'uçurtma', en: 'kite' },
];

// Tahmini karşılaştırmak için sadeleştirir: küçük harf, Türkçe harfler sade,
// boşluk ve noktalama yok. Böylece "Köpek", "kopek" ve "köpek " aynı sayılır.
export function sadelestir(metin) {
  return metin
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}
