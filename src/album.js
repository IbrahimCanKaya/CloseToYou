import { supabase } from './supabase.js';

// Çiftin ortak albümü: Supabase Storage'da gizli "album" kovası, <cift_id>/ klasörü.
// Kurallar sunucuda: sadece o çift görür, sadece premium çift yükler, en fazla 30 fotoğraf.

export const ALBUM_SINIRI = 30;
const BOYUT = 800; // puzzle tahtasıyla aynı: daha büyüğü gereksiz yer kaplar
const KOVA = 'album';

let onbellek = { ciftId: null, liste: null }; // son yüklenen albüm (tekrar oyna için)

// Albümdeki fotoğraflar, en yeni önce: [{ yol, url }]
export async function albumListele(ciftId) {
  const { data, error } = await supabase.storage
    .from(KOVA)
    .list(ciftId, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
  if (error) throw error;
  const yollar = data.filter((d) => d.name.endsWith('.jpg')).map((d) => `${ciftId}/${d.name}`);
  if (!yollar.length) {
    onbellek = { ciftId, liste: [] };
    return [];
  }
  const { data: imzali, error: hata2 } = await supabase.storage.from(KOVA).createSignedUrls(yollar, 3600);
  if (hata2) throw hata2;
  const liste = imzali.filter((i) => i.signedUrl).map((i) => ({ yol: i.path, url: i.signedUrl }));
  onbellek = { ciftId, liste };
  return liste;
}

export function albumOnbellegi(ciftId) {
  return onbellek.ciftId === ciftId ? onbellek.liste : null;
}

// Puzzle'da kullanmak için tek bir fotoğrafın geçici bağlantısı
export async function fotografBaglantisi(yol) {
  const { data, error } = await supabase.storage.from(KOVA).createSignedUrl(yol, 3600);
  if (error) throw error;
  return data.signedUrl;
}

// Telefonda çekilmiş büyük fotoğrafı ortadan kare kırpıp 800x800 JPEG'e küçültür
async function kareJpeg(dosya) {
  let kaynak;
  try {
    // Telefonun yan çekilmiş fotoğraflarını doğru yöne çevirir
    kaynak = await createImageBitmap(dosya, { imageOrientation: 'from-image' });
  } catch {
    kaynak = await new Promise((coz, red) => {
      const img = new Image();
      img.onload = () => coz(img);
      img.onerror = red;
      img.src = URL.createObjectURL(dosya);
    });
  }
  const w = kaynak.width;
  const h = kaynak.height;
  const kenar = Math.min(w, h);
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = BOYUT;
  const c = tuval.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(kaynak, (w - kenar) / 2, (h - kenar) / 2, kenar, kenar, 0, 0, BOYUT, BOYUT);
  kaynak.close?.();
  return new Promise((coz, red) => tuval.toBlob((b) => (b ? coz(b) : red(new Error('jpeg'))), 'image/jpeg', 0.85));
}

export async function fotografEkle(ciftId, dosya) {
  if (!dosya.type.startsWith('image/')) throw new Error('resim-degil');
  const blob = await kareJpeg(dosya);
  const ad = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage
    .from(KOVA)
    .upload(`${ciftId}/${ad}`, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
}

export async function fotografSil(yol) {
  const { error } = await supabase.storage.from(KOVA).remove([yol]);
  if (error) throw error;
}
