import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anahtar = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anahtar) {
  throw new Error('.env.local dosyası bulunamadı ya da eksik. Sunucuyu yeniden başlatmayı dene.');
}

export const supabase = createClient(url, anahtar);
