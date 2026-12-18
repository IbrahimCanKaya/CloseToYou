-- CloseToYou - 1. adım: kullanıcılar, çiftler ve partner kodu ile eşleşme
-- Supabase panelinde SQL Editor'e yapıştırıp Run ile çalıştırın.

-- =========================================================
-- TABLOLAR
-- =========================================================

-- Her giriş yapan kullanıcı için bir profil (auth.users tablosuna bağlı)
create table public.kullanicilar (
  id         uuid primary key references auth.users (id) on delete cascade,
  ad         text not null default '',
  avatar     text,
  olusturma  timestamptz not null default now()
);

-- Çiftler: kullanici2 boşsa kod bekleniyor demektir
create table public.ciftler (
  id            uuid primary key default gen_random_uuid(),
  kullanici1    uuid not null references public.kullanicilar (id) on delete cascade,
  kullanici2    uuid references public.kullanicilar (id) on delete cascade,
  partner_kodu  text unique,
  olusturma     timestamptz not null default now(),
  ayrilma       timestamptz,                         -- doluysa eşleşme bozulmuş
  check (kullanici1 <> kullanici2)
);

create index on public.ciftler (kullanici1);
create index on public.ciftler (kullanici2);

alter table public.kullanicilar enable row level security;
alter table public.ciftler      enable row level security;

-- =========================================================
-- YARDIMCI: giriş yapan kullanıcının aktif çifti
-- =========================================================
create or replace function public.aktif_cift_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from ciftler
  where ayrilma is null
    and kullanici2 is not null
    and auth.uid() in (kullanici1, kullanici2)
  limit 1;
$$;

-- =========================================================
-- GÜVENLİK KURALLARI (RLS)
-- =========================================================

-- Kullanıcı kendi profilini ve aktif partnerinin profilini görebilir
create policy "profil okuma" on public.kullanicilar
  for select to authenticated
  using (
    id = auth.uid()
    or id in (
      select case when c.kullanici1 = auth.uid() then c.kullanici2 else c.kullanici1 end
      from public.ciftler c
      where c.id = public.aktif_cift_id()
    )
  );

-- Kullanıcı sadece kendi profilini düzenleyebilir
create policy "profil guncelleme" on public.kullanicilar
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Kullanıcı sadece içinde olduğu çift kayıtlarını görebilir
create policy "cift okuma" on public.ciftler
  for select to authenticated
  using (auth.uid() in (kullanici1, kullanici2));

-- ciftler tablosuna doğrudan yazma izni yok: tüm değişiklikler aşağıdaki fonksiyonlarla yapılır

-- =========================================================
-- YENİ KAYITTA OTOMATİK PROFİL
-- =========================================================
create or replace function public.yeni_kullanici()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into kullanicilar (id, ad)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1), ''));
  return new;
end;
$$;

create trigger kayit_olunca_profil
  after insert on auth.users
  for each row execute function public.yeni_kullanici();

-- =========================================================
-- EŞLEŞME FONKSİYONLARI
-- =========================================================

-- Partner kodu oluşturur (6 karakter, karışabilecek 0/O, 1/I harfleri yok)
create or replace function public.kod_olustur()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  harfler constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  yeni_kod text;
begin
  if auth.uid() is null then
    raise exception 'Giriş yapılmamış';
  end if;

  if aktif_cift_id() is not null then
    raise exception 'Zaten bir partnerle eşleşmişsin';
  end if;

  -- Bekleyen eski kodu varsa sil
  delete from ciftler where kullanici1 = auth.uid() and kullanici2 is null;

  loop
    yeni_kod := '';
    for i in 1..6 loop
      yeni_kod := yeni_kod || substr(harfler, 1 + floor(random() * length(harfler))::int, 1);
    end loop;
    exit when not exists (select 1 from ciftler where partner_kodu = yeni_kod);
  end loop;

  insert into ciftler (kullanici1, partner_kodu) values (auth.uid(), yeni_kod);
  return yeni_kod;
end;
$$;

-- Partnerin verdiği kodu girerek eşleşir, çiftin id'sini döner
create or replace function public.kodla_eslesme(kod text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  cift ciftler%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Giriş yapılmamış';
  end if;

  if aktif_cift_id() is not null then
    raise exception 'Zaten bir partnerle eşleşmişsin';
  end if;

  select * into cift
  from ciftler
  where partner_kodu = upper(trim(kod))
    and kullanici2 is null
  for update;

  if not found then
    raise exception 'Kod bulunamadı';
  end if;

  if cift.kullanici1 = auth.uid() then
    raise exception 'Kendi kodunu giremezsin';
  end if;

  -- Bu kullanıcının bekleyen kendi kodu varsa sil
  delete from ciftler where kullanici1 = auth.uid() and kullanici2 is null;

  update ciftler
  set kullanici2 = auth.uid(), partner_kodu = null
  where id = cift.id;

  return cift.id;
end;
$$;

-- Fonksiyonları sadece giriş yapmış kullanıcılar çağırabilsin
revoke execute on function public.kod_olustur()        from public, anon;
revoke execute on function public.kodla_eslesme(text)   from public, anon;
revoke execute on function public.aktif_cift_id()      from public, anon;
grant  execute on function public.kod_olustur()        to authenticated;
grant  execute on function public.kodla_eslesme(text)   to authenticated;
grant  execute on function public.aktif_cift_id()      to authenticated;
