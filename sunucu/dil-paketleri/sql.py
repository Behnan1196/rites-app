# Paket dosyasından Supabase SQL'i: python3 sql.py ru-temel-2.txt ru-temel-2 "Temel 2" "açıklama" 2
import sys
dosya, kimlik, ad, aciklama, sira = sys.argv[1:6]
q = lambda s: "'" + s.replace("'", "''") + "'"
satirlar = []
for i, l in enumerate([x for x in open(dosya, encoding='utf-8') if x.strip()], 1):
    p = [x.strip() for x in l.split('|')] + ['']
    k, a, t, c, o, oa, n = p[:7]
    satirlar.append(f"({q(kimlik)},{i},{q(k)},{q(a)},{q(t)},{q(c)},{q(o)},{q(oa)},{q(n)})")
print(f"insert into public.dil_paket (id, dil, ad, aciklama, sira) values ({q(kimlik)},'ru',{q(ad)},{q(aciklama)},{sira}) "
      "on conflict (id) do update set ad = excluded.ad, aciklama = excluded.aciklama, sira = excluded.sira;")
print(f"delete from public.dil_paket_kelime where paket = {q(kimlik)};")
print("insert into public.dil_paket_kelime (paket, sira, kelime, anlam, tur, cins, ornek, ornek_anlam, not_metni) values\n"
      + ",\n".join(satirlar) + ";")
