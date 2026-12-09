# Gramer (boşluk doldurma) paketinden Supabase SQL'i (P-144):
# python3 sql_cumle.py ru-hal-1.txt kural-hal-1.txt ru-hal-1 "Hâl 1 · Nerede? (-е)" "açıklama" "Yer: в / на + -е" 10
# Satır: cevap | yalın hâli | boşluklu cümle (___) | Türkçesi | not
import sys
dosya, kural_dosyasi, kimlik, ad, aciklama, konu, sira = sys.argv[1:8]
q = lambda s: "'" + s.replace("'", "''") + "'"
kural = open(kural_dosyasi, encoding='utf-8').read().strip()
satirlar = []
i = 0
for l in open(dosya, encoding='utf-8'):
    l = l.strip()
    if not l or l.startswith('#'):
        continue
    i += 1
    cevap, ipucu, cumle, tr, n = [x.strip() for x in l.split('|')]
    satirlar.append(f"({q(kimlik)},{i},{q(cevap)},{q(tr)},'cumle','',{q(cumle)},{q(tr)},{q(n)},{q(ipucu)},{q(konu)})")
print(f"insert into public.dil_paket (id, dil, ad, aciklama, sira, tur, kural) values ({q(kimlik)},'ru',{q(ad)},{q(aciklama)},{sira},'cumle',{q(kural)}) "
      "on conflict (id) do update set ad = excluded.ad, aciklama = excluded.aciklama, sira = excluded.sira, tur = excluded.tur, kural = excluded.kural;")
print(f"delete from public.dil_paket_kelime where paket = {q(kimlik)};")
print("insert into public.dil_paket_kelime (paket, sira, kelime, anlam, tur, cins, ornek, ornek_anlam, not_metni, ipucu, konu) values\n"
      + ",\n".join(satirlar) + ";")
