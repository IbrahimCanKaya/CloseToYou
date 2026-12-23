import { supabase } from './supabase.js';

// "Beni Ne Kadar Tanıyorsun?" için çiftin kendi yazdığı sorular.
// Kurallar sunucuda: herkes sadece kendi adına yazar ve kendi sorusunu siler, kişi başı en fazla 50 soru.

export const OZEL_SORU_SINIRI = 50;
export const SORU_UZUNLUK = 140;
export const SIK_UZUNLUK = 40;

// Çiftin bütün özel soruları: [{ id, yazan, soru, siklar }]
export async function ozelSorulariListele(ciftId) {
  const { data, error } = await supabase
    .from('ozel_sorular')
    .select('id, yazan, soru, siklar')
    .eq('cift_id', ciftId)
    .order('id');
  if (error) throw error;
  return data || [];
}

export async function ozelSoruEkle(ciftId, yazan, soru, siklar) {
  const { error } = await supabase.from('ozel_sorular').insert({ cift_id: ciftId, yazan, soru, siklar });
  if (error) throw error;
}

export async function ozelSoruSil(id) {
  const { error } = await supabase.from('ozel_sorular').delete().eq('id', id);
  if (error) throw error;
}
