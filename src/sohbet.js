import { sesCal } from './ses.js';
import { supabase } from './supabase.js';
import { t } from './dil.js';

// Yazılı sohbet: sağ altta bir düğme ve açılır bir panel.
// Mesajlar veritabanına kaydedilir (geçmiş kalır) ve çiftin kanalından anında iletilir.

let durum = null; // { kanal, benimId, partnerAdi, ciftId, kok, okunmamis, acik, yuklendi, dinlemeyiBirak }

const saat = (tarih) =>
  new Date(tarih).toLocaleTimeString(document.documentElement.lang, { hour: '2-digit', minute: '2-digit' });

export function sohbetiBaslat({ kanal, benimId, partnerAdi, ciftId }) {
  if (durum?.ciftId === ciftId) {
    durum.partnerAdi = partnerAdi;
    return;
  }
  sohbetiKapat();

  const kok = document.createElement('div');
  kok.id = 'sohbet';
  kok.innerHTML = `
    <button class="sohbet-dugme" id="sohbetDugme" aria-label="${t('sohbet')}">
      💬<span class="rozet" id="sohbetRozet" hidden></span>
    </button>
    <section class="sohbet-panel" id="sohbetPanel" hidden>
      <header>
        <strong id="sohbetBaslik"></strong>
        <button class="metin-btn kapat" id="sohbetKapat" aria-label="${t('kapat')}">✕</button>
      </header>
      <ol class="mesajlar" id="mesajListesi"></ol>
      <form class="sohbet-form" id="sohbetForm">
        <input id="sohbetGirdi" maxlength="500" placeholder="${t('mesajYaz')}" autocomplete="off" />
        <button type="submit" aria-label="${t('gonder')}">➤</button>
      </form>
    </section>
  `;
  document.body.append(kok);

  durum = { kanal, benimId, partnerAdi, ciftId, kok, okunmamis: 0, acik: false, yuklendi: false };
  kok.querySelector('#sohbetBaslik').textContent = partnerAdi;
  kok.querySelector('#sohbetDugme').onclick = () => (durum.acik ? paneliKapat() : paneliAc());
  kok.querySelector('#sohbetKapat').onclick = paneliKapat;
  kok.querySelector('#sohbetForm').onsubmit = (e) => {
    e.preventDefault();
    gonder();
  };

  durum.dinlemeyiBirak = kanal.dinle((tip, veri) => {
    if (tip !== 'sohbet') return;
    mesajEkle(veri, false);
    if (!durum.acik) {
      sesCal('mesaj');
      durum.okunmamis++;
      rozetGuncelle();
    }
  });
}

export function sohbetiKapat() {
  if (!durum) return;
  durum.dinlemeyiBirak?.();
  durum.kok.remove();
  durum = null;
}

// Giriş ve eşleşme ekranında sohbet gizlenir
export function sohbetGorunur(gorunur) {
  if (durum) durum.kok.hidden = !gorunur;
}

// Oyun odasında düğme sol üste, "Odadan çık"ın yanına taşınır (oyun alanını kapatmasın)
export function sohbetOdada(odada) {
  durum?.kok.classList.toggle('oda', odada);
}

async function paneliAc() {
  durum.acik = true;
  durum.okunmamis = 0;
  rozetGuncelle();
  durum.kok.querySelector('#sohbetPanel').hidden = false;
  durum.kok.classList.add('acik');

  if (!durum.yuklendi) {
    durum.yuklendi = true;
    const { data, error } = await supabase
      .from('mesajlar')
      .select('id, gonderen, metin, olusturma')
      .eq('cift_id', durum.ciftId)
      .order('id', { ascending: false })
      .limit(50);
    if (!error && durum) {
      const liste = durum.kok.querySelector('#mesajListesi');
      const canlilar = [...liste.children]; // panel açılmadan gelen mesajlar
      liste.innerHTML = '';
      data.reverse().forEach((m) => mesajEkle(m, false));
      canlilar.filter((li) => !liste.querySelector(`[data-id="${li.dataset.id}"]`)).forEach((li) => liste.append(li));
    }
  }
  asagiKaydir();
  durum?.kok.querySelector('#sohbetGirdi').focus();
}

function paneliKapat() {
  durum.acik = false;
  durum.kok.querySelector('#sohbetPanel').hidden = true;
  durum.kok.classList.remove('acik');
}

async function gonder() {
  const girdi = durum.kok.querySelector('#sohbetGirdi');
  const metin = girdi.value.trim().slice(0, 500);
  if (!metin) return;
  girdi.value = '';

  const { data, error } = await supabase
    .from('mesajlar')
    .insert({ cift_id: durum.ciftId, metin })
    .select('id, gonderen, metin, olusturma')
    .single();

  if (error) {
    girdi.value = metin; // gönderilemedi, yazılanı geri koy
    return;
  }
  mesajEkle(data, true);
  durum.kanal.gonder('sohbet', data);
}

function mesajEkle(m, kaydir = true) {
  if (!durum) return;
  const liste = durum.kok.querySelector('#mesajListesi');
  if (liste.querySelector(`[data-id="${m.id}"]`)) return; // aynı mesaj iki kez gelmesin

  const li = document.createElement('li');
  li.dataset.id = m.id;
  li.className = m.gonderen === durum.benimId ? 'benim' : 'onun';
  const balon = document.createElement('p');
  balon.textContent = m.metin; // kullanıcı metni: her zaman textContent
  const zaman = document.createElement('time');
  zaman.textContent = saat(m.olusturma);
  li.append(balon, zaman);
  liste.append(li);
  if (kaydir || durum.acik) asagiKaydir();
}

function asagiKaydir() {
  const liste = durum?.kok.querySelector('#mesajListesi');
  if (liste) liste.scrollTop = liste.scrollHeight;
}

function rozetGuncelle() {
  const rozet = durum.kok.querySelector('#sohbetRozet');
  rozet.hidden = durum.okunmamis === 0;
  rozet.textContent = durum.okunmamis > 9 ? '9+' : String(durum.okunmamis);
}
