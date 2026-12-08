-- P-142 (8 Aralık): dil ilerlemesine yazım ve grup. sema.sql'in son bölümüyle aynı.

-- P-142 (8 Aralık): yazımın ayrı takvimi; grup (Yazabildiğim · Anlamını bildiğim · Bilmediğim · Yeni).
alter table public.dil_ilerleme add column if not exists grup text not null default '';
alter table public.dil_ilerleme add column if not exists yazim_aralik integer not null default 0;
alter table public.dil_ilerleme add column if not exists yazim_hata integer not null default 0;
alter table public.dil_ilerleme add column if not exists yazim_sonraki date;

create or replace function public.dil_ilerleme_yaz(p_dil text, p_satirlar jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if auth.uid() is null then raise exception 'oturum yok'; end if;
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 5000 then raise exception 'satirlar'; end if;
  delete from public.dil_ilerleme where kullanici = auth.uid() and dil = p_dil;
  insert into public.dil_ilerleme (kullanici, dil, sade, kelime, anlam, paket, durum, aralik, gorulme, hata, sonraki,
                                   grup, yazim_aralik, yazim_hata, yazim_sonraki)
    select distinct on (x->>'sade') auth.uid(), p_dil, x->>'sade', x->>'kelime', coalesce(x->>'anlam', ''),
      coalesce(x->>'paket', ''), x->>'durum', coalesce((x->>'aralik')::int, 0), coalesce((x->>'gorulme')::int, 0),
      coalesce((x->>'hata')::int, 0), nullif(x->>'sonraki', '')::date,
      coalesce(x->>'grup', ''), coalesce((x->>'yazim_aralik')::int, 0), coalesce((x->>'yazim_hata')::int, 0),
      nullif(x->>'yazim_sonraki', '')::date
    from jsonb_array_elements(p_satirlar) x
    where coalesce(x->>'sade', '') <> '';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke execute on function public.dil_ilerleme_yaz(text, jsonb) from anon, public;
grant execute on function public.dil_ilerleme_yaz(text, jsonb) to authenticated;
