import { supabase } from './supabase.js';

// Bir çiftin iki tarafını birbirine bağlayan gerçek zamanlı kanal.
// - Presence: partner şu an uygulamada mı?
// - Broadcast: davet, oyun hamleleri, imleç konumu gibi anlık mesajlar.
export function ciftKanali(ciftId, benimId) {
  const durumDinleyicileri = new Set();
  const mesajDinleyicileri = new Set();
  let partnerCevrimici = false;

  const kanal = supabase.channel(`cift:${ciftId}`, {
    config: {
      presence: { key: benimId },
      broadcast: { self: false },
    },
  });

  kanal.on('presence', { event: 'sync' }, () => {
    const anahtarlar = Object.keys(kanal.presenceState());
    partnerCevrimici = anahtarlar.some((k) => k !== benimId);
    durumDinleyicileri.forEach((f) => f(partnerCevrimici));
  });

  kanal.on('broadcast', { event: 'mesaj' }, ({ payload }) => {
    mesajDinleyicileri.forEach((f) => f(payload.tip, payload.veri));
  });

  kanal.subscribe(async (durum) => {
    if (durum === 'SUBSCRIBED') await kanal.track({ giris: Date.now() });
  });

  return {
    get partnerCevrimici() {
      return partnerCevrimici;
    },

    gonder(tip, veri = {}) {
      return kanal.send({ type: 'broadcast', event: 'mesaj', payload: { tip, veri } });
    },

    // Dinlemeyi bırakmak için dönen fonksiyonu çağır
    dinle(fonksiyon) {
      mesajDinleyicileri.add(fonksiyon);
      return () => mesajDinleyicileri.delete(fonksiyon);
    },

    durumDinle(fonksiyon) {
      durumDinleyicileri.add(fonksiyon);
      fonksiyon(partnerCevrimici);
      return () => durumDinleyicileri.delete(fonksiyon);
    },

    kapat() {
      return supabase.removeChannel(kanal);
    },
  };
}
