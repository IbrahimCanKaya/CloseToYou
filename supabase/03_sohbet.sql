-- CloseToYou - 3. adım: yazılı sohbet
-- Supabase panelinde SQL Editor'e yapıştırıp Run ile çalıştırın.

create table public.mesajlar (
  id         bigint generated always as identity primary key,
  cift_id    uuid not null references public.ciftler (id) on delete cascade,
  gonderen   uuid not null default auth.uid() references public.kullanicilar (id) on delete cascade,
  metin      text not null check (char_length(metin) between 1 and 500),
  olusturma  timestamptz not null default now()
);

create index on public.mesajlar (cift_id, id desc);

alter table public.mesajlar enable row level security;

-- Çift sadece kendi mesajlarını okur
create policy "mesaj okuma" on public.mesajlar
  for select to authenticated
  using (cift_id = public.aktif_cift_id());

-- Kullanıcı sadece kendi adına ve kendi aktif çiftine mesaj yazabilir
create policy "mesaj yazma" on public.mesajlar
  for insert to authenticated
  with check (cift_id = public.aktif_cift_id() and gonderen = auth.uid());

-- Mesajlar düzenlenemez ve silinemez (update/delete için kural yok)
