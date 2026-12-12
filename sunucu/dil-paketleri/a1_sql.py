# A1 sözlüğü (P-147): a1/NN.txt → Supabase SQL. İlk satır "# Konu"; gerisi paket satırları
# (kelime | anlam | tür | cins | örnek | örneğin anlamı | not). Konu, kelimenin `konu` sütununa da yazılır.
# Kullanım (bu klasörden): python3 a1_sql.py > /tmp/a1.sql
import glob, os
q = lambda s: "'" + s.replace("'", "''") + "'"
print("update public.dil_paket set aktif = false where id in ('ru-deneme','ru-temel-1','ru-temel-2','ru-temel-3','ru-hal-1');")
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'a1', '*.txt'))):
    no = os.path.basename(f)[:2]
    satirlar = [x.rstrip('\n') for x in open(f, encoding='utf-8') if x.strip()]
    konu = satirlar[0][1:].strip()
    kimlik = f'ru-a1-{no}'
    print(f"insert into public.dil_paket (id, dil, ad, aciklama, sira, tur, aktif) values ({q(kimlik)},'ru',{q(konu)},'A1',{100 + int(no)},'kelime',true) "
          "on conflict (id) do update set ad = excluded.ad, aciklama = excluded.aciklama, sira = excluded.sira, aktif = true, guncelleme = now();")
    print(f"delete from public.dil_paket_kelime where paket = {q(kimlik)};")
    d = []
    for i, l in enumerate(satirlar[1:], 1):
        p = [x.strip() for x in l.split('|')] + ['']
        k, a, t, c, o, oa, n = p[:7]
        d.append(f"({q(kimlik)},{i},{q(k)},{q(a)},{q(t)},{q(c)},{q(o)},{q(oa)},{q(n)},{q(konu)})")
    print("insert into public.dil_paket_kelime (paket, sira, kelime, anlam, tur, cins, ornek, ornek_anlam, not_metni, konu) values\n" + ",\n".join(d) + ";")
