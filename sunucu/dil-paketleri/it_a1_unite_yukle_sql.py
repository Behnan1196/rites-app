# İtalyanca ünitelerini tek SQL'de yükler: it-aN-uniteler.txt $t$…$t$ içinde, ayrıştırma sunucuda.
# Önce: python3 it_a1_sql.py unite a2 (denetim). Kullanım: python3 it_a1_unite_yukle_sql.py a2 > /tmp/u.sql
import os, sys
SV = sys.argv[1] if len(sys.argv) > 1 else 'a1'
KOK = os.path.dirname(os.path.abspath(__file__))
metin = open(os.path.join(KOK, f'it-{SV}-uniteler.txt'), encoding='utf-8').read()
govde = metin[metin.index('\n=== ') + 1:].rstrip()
print(f"""with src(txt) as (values ($t${govde}$t$)),
s as (select l, n from src, string_to_table(txt, E'\\n') with ordinality t(l, n)),
b as (select n bas, lead(n, 1, 1000000) over (order by n) son, string_to_array(substr(l, 5), '|') p from s where l like '=== %'),
u as (select b.*, (select min(n) from s where s.n > b.bas and s.n < b.son and btrim(s.l) = '---') ayr from b),
ust as (insert into public.dil_unite (id, dil, seviye, sira, baslik, ozet, kural, aktif)
  select btrim(p[1]), 'it', '{SV.upper()}', btrim(p[2])::int, btrim(p[3]), btrim(p[4]),
    btrim((select string_agg(l, E'\\n' order by n) from s where s.n > u.bas and s.n < u.ayr), E'\\n '), true from u
  on conflict (id) do update set seviye = excluded.seviye, sira = excluded.sira, baslik = excluded.baslik, ozet = excluded.ozet,
    kural = excluded.kural, aktif = true, guncelleme = now() returning id),
sil as (delete from public.dil_alistirma where unite like 'it-{SV}-u%'),
al as (select btrim(u.p[1]) unite, row_number() over (partition by u.bas order by s.n) sira, string_to_array(s.l, '|') q
  from u join s on s.n > u.ayr and s.n < u.son where btrim(s.l) <> '')
insert into public.dil_alistirma (unite, sira, tur, cumle, cevap, secenekler, ipucu, anlam)
select unite, sira, btrim(q[1]), btrim(q[2]),
  case when btrim(q[1]) in ('bosluk', 'sec') then btrim(q[3]) else '' end,
  case when btrim(q[1]) = 'sec' then array(select btrim(x) from unnest(string_to_array(q[4], ';')) x where btrim(x) <> '') else '{{}}'::text[] end,
  case when btrim(q[1]) = 'bosluk' then btrim(q[4]) else '' end,
  btrim(case when btrim(q[1]) in ('bosluk', 'sec') then q[5] else q[3] end)
from al where unite in (select id from ust);""")
