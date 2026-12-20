-- CloseToYou - 2. adım: ortak gökyüzü (birlikte bitirilen her oyun bir yıldız)
-- Supabase panelinde SQL Editor'e yapıştırıp Run ile çalıştırın.

create table public.yildizlar (
  id         bigint generated always as identity primary key,
  cift_id    uuid not null references public.ciftler (id) on delete cascade,
  oyun       text not null,             -- 'puzzle', 'cizim', ...
  oturum     text not null,             -- oyunun tohumu: aynı oyun iki kez kaydedilmesin
  sure_ms    integer,
  x          real not null,             -- gökyüzündeki konum, 0-1 arası
  y          real not null,
  olusturma  timestamptz not null default now(),
  unique (cift_id, oturum)
);

create index on public.yildizlar (cift_id, id);

alter table public.yildizlar enable row level security;

-- Çift sadece kendi gökyüzünü görür
create policy "yildiz okuma" on public.yildizlar
  for select to authenticated
  using (cift_id = public.aktif_cift_id());

-- Yıldız sadece bu fonksiyonla eklenir. Oyun bitince iki oyuncu da çağırır;
-- ilk çağrı yıldızı ekler, ikincisi aynı yıldızı geri alır (çift kayıt olmaz).
create or replace function public.yildiz_ekle(p_oyun text, p_oturum text, p_sure_ms integer)
returns public.yildizlar
language plpgsql
security definer
set search_path = public
as $$
declare
  cift uuid := aktif_cift_id();
  sonuc yildizlar;
begin
  if cift is null then
    raise exception 'Aktif eşleşme yok';
  end if;

  if p_oyun not in ('puzzle', 'cizim', 'test') then
    raise exception 'Geçersiz oyun';
  end if;

  insert into yildizlar (cift_id, oyun, oturum, sure_ms, x, y)
  values (cift, p_oyun, left(p_oturum, 40), p_sure_ms, random(), random())
  on conflict (cift_id, oturum) do nothing
  returning * into sonuc;

  if sonuc.id is null then
    select * into sonuc from yildizlar where cift_id = cift and oturum = left(p_oturum, 40);
  end if;

  return sonuc;
end;
$$;

revoke execute on function public.yildiz_ekle(text, text, integer) from public, anon;
grant  execute on function public.yildiz_ekle(text, text, integer) to authenticated;
