-- P-147 (12 Aralık): Rusça kurs düzeni. Seviye → ünite (bilgi kartı) → alıştırmalar; ünitelerin
-- tamamlanması kişinin kendi satırlarında. sema.sql'in son bölümüyle aynı.

create table if not exists public.dil_unite (
  id         text primary key check (id ~ '^[a-z0-9_-]+$'),
  dil        text not null default 'ru',
  seviye     text not null default 'A1',
  sira       integer not null default 0,
  baslik     text not null,
  ozet       text not null default '',
  kural      text not null default '',
  aktif      boolean not null default true,
  guncelleme timestamptz not null default now()
);

-- tur: bosluk (yazarak doldur) · sec (doğru biçimi seç) · dinle (yazısız dinle, anla) · kur (cümle kur).
-- bosluk / sec: cumle boşluklu (___), cevap boşluğa gelen; sec'te secenekler yanlışlar.
-- dinle / kur: cumle tam cümle; cevap boş.
create table if not exists public.dil_alistirma (
  unite      text not null references public.dil_unite(id) on delete cascade,
  sira       integer not null,
  tur        text not null check (tur in ('bosluk', 'sec', 'dinle', 'kur')),
  cumle      text not null,
  cevap      text not null default '',
  secenekler text[] not null default '{}',
  ipucu      text not null default '',
  anlam      text not null default '',
  primary key (unite, sira)
);

alter table public.dil_unite enable row level security;
alter table public.dil_alistirma enable row level security;
drop policy if exists dil_unite_oku on public.dil_unite;
create policy dil_unite_oku on public.dil_unite for select to anon, authenticated using (aktif);
drop policy if exists dil_alistirma_oku on public.dil_alistirma;
create policy dil_alistirma_oku on public.dil_alistirma for select to anon, authenticated
  using (exists (select 1 from public.dil_unite u where u.id = unite and u.aktif));
revoke insert, update, delete, truncate on public.dil_unite, public.dil_alistirma from anon, authenticated;
grant select on public.dil_unite, public.dil_alistirma to anon, authenticated;
drop trigger if exists guncelleme on public.dil_unite;
create trigger guncelleme before update on public.dil_unite for each row execute function public.icerik_guncelleme();

create table if not exists public.dil_unite_ilerleme (
  kullanici  uuid not null references auth.users(id) on delete cascade,
  unite      text not null,
  tamam      date,
  dogru      integer not null default 0,
  toplam     integer not null default 0,
  guncelleme timestamptz not null default now(),
  primary key (kullanici, unite)
);
alter table public.dil_unite_ilerleme enable row level security;
drop policy if exists dil_unite_ilerleme_oku on public.dil_unite_ilerleme;
create policy dil_unite_ilerleme_oku on public.dil_unite_ilerleme for select to authenticated
  using (kullanici = auth.uid());
revoke insert, update, delete, truncate on public.dil_unite_ilerleme from anon, authenticated;
revoke select on public.dil_unite_ilerleme from anon;
grant select on public.dil_unite_ilerleme to authenticated;

create or replace function public.dil_unite_yaz(p_unite text, p_tamam date, p_dogru integer, p_toplam integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  insert into public.dil_unite_ilerleme (kullanici, unite, tamam, dogru, toplam)
    values (auth.uid(), p_unite, p_tamam, greatest(p_dogru, 0), greatest(p_toplam, 0))
  on conflict (kullanici, unite) do update
    set tamam = excluded.tamam, dogru = excluded.dogru, toplam = excluded.toplam, guncelleme = now();
end;
$$;
revoke execute on function public.dil_unite_yaz(text, date, integer, integer) from anon, public;
grant execute on function public.dil_unite_yaz(text, date, integer, integer) to authenticated;
