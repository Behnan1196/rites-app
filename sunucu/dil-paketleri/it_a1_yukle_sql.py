# İtalyanca A1 sözlüğünü tek SQL'de yükler: dosyalar $t$…$t$ içinde, ayrıştırma sunucuda (bağlayıcıya küçük sorgu).
# Kullanım: python3 it_a1_yukle_sql.py 01 10 > /tmp/a.sql  (önce it_a1_sql.py kelime ile denetle)
import glob, os, sys
KOK = os.path.dirname(os.path.abspath(__file__))
bas, son = (sys.argv[1:3] + ['01', '99'])[:2]
v = []
for f in sorted(glob.glob(os.path.join(KOK, 'it-a1', '*.txt'))):
    no = os.path.basename(f)[:2]
    if bas <= no <= son:
        v.append(f"('{no}', $t${open(f, encoding='utf-8').read().strip()}$t$)")
print(f"""with src(no, txt) as (values {', '.join(v)}),
satir as (select 'it-a1-' || no id, l, n from src, string_to_table(txt, E'\\n') with ordinality t(l, n) where btrim(l) <> ''),
paket as (insert into public.dil_paket (id, dil, ad, aciklama, sira, tur, aktif)
  select id, 'it', btrim(substr(l, 2)), 'A1', 100 + right(id, 2)::int, 'kelime', true from satir where n = 1
  on conflict (id) do update set ad = excluded.ad, aciklama = excluded.aciklama, sira = excluded.sira, aktif = true, guncelleme = now() returning id, ad),
sil as (delete from public.dil_paket_kelime where paket in (select id from paket))
insert into public.dil_paket_kelime (paket, sira, kelime, anlam, tur, cins, ornek, ornek_anlam, not_metni, konu)
select s.id, s.n - 1, btrim(split_part(l, '|', 1)), btrim(split_part(l, '|', 2)), btrim(split_part(l, '|', 3)), btrim(split_part(l, '|', 4)),
  btrim(split_part(l, '|', 5)), btrim(split_part(l, '|', 6)), btrim(split_part(l, '|', 7)), p.ad
from satir s join paket p on p.id = s.id where s.n > 1;""")
