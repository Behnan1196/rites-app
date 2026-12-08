-- P-139 (8 Aralık): dil öğrenimi paketleri ve ilerleme. Supabase → SQL Editor'de bir kez çalıştırılır (sema.sql'in son bölümüyle aynı).

-- ---- Dil öğrenimi (8 Aralık, P-139) -------------------------------------------------
-- Kelime paketleri: içerik, kişisel değil; herkes (oturumsuz da) okur, uygulamadan
-- yazılmaz (Claude Supabase bağlayıcısıyla ya da ürün sahibi SQL Editor'den yazar).
-- İlerleme: kişinin hangi kelimeyi ne kadar bildiği; yalnız kendisi okur ve yazar
-- ("kişisel veri telefonda" ilkesine ürün sahibinin onayıyla istisna, P-139).

create table if not exists public.dil_paket (
  id         text primary key check (id ~ '^[a-z0-9_-]+$'),
  dil        text not null default 'ru',
  ad         text not null,
  aciklama   text not null default '',
  sira       integer not null default 0,
  aktif      boolean not null default true,
  guncelleme timestamptz not null default now()
);

create table if not exists public.dil_paket_kelime (
  paket       text not null references public.dil_paket(id) on delete cascade,
  sira        integer not null,
  kelime      text not null,
  anlam       text not null,
  tur         text not null default '',
  cins        text not null default '' check (cins in ('', 'e', 'd', 'n')),
  ornek       text not null default '',
  ornek_anlam text not null default '',
  not_metni   text not null default '',
  primary key (paket, sira)
);

alter table public.dil_paket enable row level security;
alter table public.dil_paket_kelime enable row level security;
drop policy if exists dil_paket_oku on public.dil_paket;
create policy dil_paket_oku on public.dil_paket for select to anon, authenticated using (aktif);
drop policy if exists dil_paket_kelime_oku on public.dil_paket_kelime;
create policy dil_paket_kelime_oku on public.dil_paket_kelime for select to anon, authenticated
  using (exists (select 1 from public.dil_paket p where p.id = paket and p.aktif));
revoke insert, update, delete, truncate on public.dil_paket, public.dil_paket_kelime from anon, authenticated;
grant select on public.dil_paket, public.dil_paket_kelime to anon, authenticated;
drop trigger if exists guncelleme on public.dil_paket;
create trigger guncelleme before update on public.dil_paket for each row execute function public.icerik_guncelleme();

create table if not exists public.dil_ilerleme (
  kullanici uuid not null references auth.users(id) on delete cascade,
  dil       text not null,
  sade      text not null,
  kelime    text not null,
  anlam     text not null default '',
  paket     text not null default '',
  durum     text not null check (durum in ('yeni', 'ogreniyor', 'biliyor', 'zor')),
  aralik    integer not null default 0,
  gorulme   integer not null default 0,
  hata      integer not null default 0,
  sonraki   date,
  guncelleme timestamptz not null default now(),
  primary key (kullanici, dil, sade)
);
alter table public.dil_ilerleme enable row level security;
drop policy if exists dil_ilerleme_oku on public.dil_ilerleme;
create policy dil_ilerleme_oku on public.dil_ilerleme for select to authenticated using (kullanici = auth.uid());
revoke insert, update, delete, truncate on public.dil_ilerleme from anon, authenticated;
revoke select on public.dil_ilerleme from anon;
grant select on public.dil_ilerleme to authenticated;

-- Telefondaki dağarcığın tamamı (o dil için) tek işlemde yazılır: telefonda olmayan silinir.
create or replace function public.dil_ilerleme_yaz(p_dil text, p_satirlar jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 5000 then raise exception 'satirlar'; end if;
  delete from public.dil_ilerleme where kullanici = auth.uid() and dil = p_dil;
  insert into public.dil_ilerleme (kullanici, dil, sade, kelime, anlam, paket, durum, aralik, gorulme, hata, sonraki)
    select distinct on (x->>'sade') auth.uid(), p_dil, x->>'sade', x->>'kelime', coalesce(x->>'anlam', ''),
      coalesce(x->>'paket', ''), x->>'durum', coalesce((x->>'aralik')::int, 0), coalesce((x->>'gorulme')::int, 0),
      coalesce((x->>'hata')::int, 0), nullif(x->>'sonraki', '')::date
    from jsonb_array_elements(p_satirlar) x
    where coalesce(x->>'sade', '') <> '';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke execute on function public.dil_ilerleme_yaz(text, jsonb) from anon, public;
grant execute on function public.dil_ilerleme_yaz(text, jsonb) to authenticated;
