import { supabase } from './supabase.js';

// Çiftin ortak profil fotoğrafı: herkese açık "profil" kovası, <cift_id>/ klasörü.
// Sıralamada herkes görür; şikâyet ve yönetici kuralları sunucuda.

const KOVA = 'profil';
const BOYUT = 256;

export function profilAdresi(yol) {
  if (!yol) return null;
  return supabase.storage.from(KOVA).getPublicUrl(yol).data.publicUrl;
}

// Ortadan kare kırpıp 256x256 JPEG yapar
async function kareJpeg(dosya) {
  let kaynak;
  try {
    kaynak = await createImageBitmap(dosya, { imageOrientation: 'from-image' });
  } catch {
    kaynak = await new Promise((coz, red) => {
      const img = new Image();
      img.onload = () => coz(img);
      img.onerror = red;
      img.src = URL.createObjectURL(dosya);
    });
  }
  const kenar = Math.min(kaynak.width, kaynak.height);
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = BOYUT;
  const c = tuval.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(kaynak, (kaynak.width - kenar) / 2, (kaynak.height - kenar) / 2, kenar, kenar, 0, 0, BOYUT, BOYUT);
  kaynak.close?.();
  return new Promise((coz, red) => tuval.toBlob((b) => (b ? coz(b) : red(new Error('jpeg'))), 'image/jpeg', 0.85));
}

// Yeni fotoğrafı yükler, profil yapar, eskisini siler. Yeni yolu döndürür.
export async function profilYukle(ciftId, dosya, eskiYol) {
  if (!dosya.type.startsWith('image/')) throw new Error('resim-degil');
  const blob = await kareJpeg(dosya);
  const yol = `${ciftId}/${Date.now().toString(36)}.jpg`;
  const { error } = await supabase.storage.from(KOVA).upload(yol, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  const { error: hata2 } = await supabase.rpc('profil_ayarla', { p_yol: yol });
  if (hata2) {
    await supabase.storage.from(KOVA).remove([yol]);
    throw hata2;
  }
  if (eskiYol) await supabase.storage.from(KOVA).remove([eskiYol]);
  return yol;
}

export async function profilKaldir(eskiYol) {
  const { error } = await supabase.rpc('profil_ayarla', { p_yol: null });
  if (error) throw error;
  if (eskiYol) await supabase.storage.from(KOVA).remove([eskiYol]);
}

export async function profilSikayet(etiket) {
  const { error } = await supabase.rpc('profil_sikayet', { p_etiket: etiket });
  if (error) throw error;
}

// Avatar: fotoğraf varsa o, yoksa iki ismin baş harfleri (pembe-mavi daire)
export function avatar(yol, ciftAdi, sinif = '') {
  const kutu = document.createElement('span');
  kutu.className = `avatar ${sinif}`.trim();
  const adres = profilAdresi(yol);
  if (adres) {
    kutu.classList.add('foto'); // fotoğraf varken renkli zemin ve halka olmasın
    const img = document.createElement('img');
    img.src = adres;
    img.alt = '';
    img.loading = 'lazy';
    // Fotoğraf yüklenemezse baş harflere dön
    img.onerror = () => {
      img.remove();
      kutu.classList.remove('foto');
      kutu.textContent = basHarfler(ciftAdi);
    };
    kutu.append(img);
  } else {
    kutu.textContent = basHarfler(ciftAdi);
  }
  return kutu;
}

function basHarfler(ciftAdi = '') {
  return ciftAdi
    .split('&')
    .map((p) => p.trim().charAt(0).toLocaleUpperCase('tr'))
    .filter(Boolean)
    .join('');
}
