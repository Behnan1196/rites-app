# İtalyanca (P-150 A1, P-152 A2): it-aN/NN.txt (sözlük) ve it-aN-uniteler.txt → denetim ve Supabase SQL.
# Kullanım (bu klasörden): python3 it_a1_sql.py kelime > /tmp/it-kelime.sql ; python3 it_a1_sql.py unite [a1|a2] > /tmp/it-unite.sql
# Tekrar denetimi bütün seviyeler arasında yapılır (A2'de A1 kelimesi olmaz).
# Sorun varsa stderr'e yazar, çıkış 1. Biçimler Rusça a1_sql.py / a1_uniteler_sql.py ile aynı; vurgu denetimi yok.
import glob, os, re, sys, unicodedata
q = lambda s: "'" + s.replace("'", "''") + "'"
KOK = os.path.dirname(os.path.abspath(__file__))
TURLER = {'isim', 'fiil', 'sıfat', 'zarf', 'zamir', 'sayı', 'edat', 'bağlaç', 'ifade'}
sorun = 0
def hata(*a):
    global sorun
    print(*a, file=sys.stderr); sorun += 1
def kiril(n, m):
    if re.search('[\u0400-\u04ff]', m): hata(n, 'kiril', m)
def sade(s):
    s = unicodedata.normalize('NFD', s.lower())
    return re.sub(r"[^a-z ]", '', ''.join(c for c in s if unicodedata.category(c) != 'Mn')).strip()

def kelime():
    out = []; gorulen = {}
    for f in sorted(glob.glob(os.path.join(KOK, 'it-a[0-9]', '*.txt'))):
        no = os.path.basename(f)[:2]; sv = os.path.basename(os.path.dirname(f))[3:]
        satirlar = [x.rstrip('\n') for x in open(f, encoding='utf-8') if x.strip()]
        konu = satirlar[0][1:].strip(); kimlik = f'it-{sv}-{no}'
        out.append(f"insert into public.dil_paket (id, dil, ad, aciklama, sira, tur, aktif) values ({q(kimlik)},'it',{q(konu)},{q(sv.upper())},{100 * int(sv[1]) + int(no)},'kelime',true) "
                   "on conflict (id) do update set ad = excluded.ad, aciklama = excluded.aciklama, sira = excluded.sira, aktif = true, guncelleme = now();")
        out.append(f"delete from public.dil_paket_kelime where paket = {q(kimlik)};")
        d = []
        for i, l in enumerate(satirlar[1:], 1):
            p = [x.strip() for x in l.split('|')] + ['']
            if len(p) < 7: hata(f, i, 'biçim', l); continue
            k, a, t, c, o, oa, n = p[:7]
            if t not in TURLER: hata(f, i, 'tür', t)
            if c not in ('', 'e', 'd'): hata(f, i, 'cins', c)
            if t == 'isim' and not c: hata(f, i, 'cins yok', k)
            if not (k and a and o and oa): hata(f, i, 'eksik', l)
            kiril(f'{f}:{i}', l)
            s = sade(k)
            if s in gorulen: hata(f, i, 'tekrar', k, gorulen[s])
            gorulen[s] = f'{sv}/{no}:{i}'
            d.append(f"({q(kimlik)},{i},{q(k)},{q(a)},{q(t)},{q(c)},{q(o)},{q(oa)},{q(n)},{q(konu)})")
        out.append("insert into public.dil_paket_kelime (paket, sira, kelime, anlam, tur, cins, ornek, ornek_anlam, not_metni, konu) values\n" + ",\n".join(d) + ";")
    print(len(gorulen), 'kelime', file=sys.stderr)
    return out

def unite():
    uniteler = []
    for n, l in enumerate(open(os.path.join(KOK, f'it-{SV}-uniteler.txt'), encoding='utf-8'), 1):
        l = l.rstrip('\n')
        if l.startswith('# ') and not uniteler: continue
        if l.startswith('=== '):
            kim, sira, baslik, ozet = [x.strip() for x in l[4:].split('|')]
            uniteler.append({'id': kim, 'sira': int(sira), 'baslik': baslik, 'ozet': ozet, 'kural': [], 'al': [], 'b': False}); continue
        if not uniteler: continue
        u = uniteler[-1]
        if l.strip() == '---': u['b'] = True; continue
        kiril(n, l)
        if not u['b']: u['kural'].append(l); continue
        if not l.strip(): continue
        p = [x.strip() for x in l.split('|')]; t = p[0]
        if t == 'bosluk' and len(p) == 5: a = dict(tur=t, cumle=p[1], cevap=p[2], sec=[], ipucu=p[3], anlam=p[4])
        elif t == 'sec' and len(p) == 5: a = dict(tur=t, cumle=p[1], cevap=p[2], sec=[x.strip() for x in p[3].split(';') if x.strip()], ipucu='', anlam=p[4])
        elif t in ('kur', 'dinle') and len(p) == 3: a = dict(tur=t, cumle=p[1], cevap='', sec=[], ipucu='', anlam=p[2])
        else: hata(n, 'biçim', l); continue
        if t in ('bosluk', 'sec') and a['cumle'].count('___') != 1: hata(n, 'boşluk yok')
        if t == 'sec' and (len(a['sec']) < 2 or a['cevap'] in a['sec']): hata(n, 'seçenek')
        if not a['anlam']: hata(n, 'Türkçesi yok')
        u['al'].append(a)
    out = [f"delete from public.dil_alistirma where unite like 'it-{SV}-u%';"]
    for u in uniteler:
        kural = '\n'.join(u['kural']).strip()
        out.append(f"insert into public.dil_unite (id, dil, seviye, sira, baslik, ozet, kural, aktif) values ({q(u['id'])},'it',{q(SV.upper())},{u['sira']},{q(u['baslik'])},{q(u['ozet'])},{q(kural)},true) "
                   "on conflict (id) do update set seviye = excluded.seviye, sira = excluded.sira, baslik = excluded.baslik, ozet = excluded.ozet, kural = excluded.kural, aktif = true, guncelleme = now();")
        d = [f"({q(u['id'])},{i},{q(a['tur'])},{q(a['cumle'])},{q(a['cevap'])},array[{','.join(q(x) for x in a['sec'])}]::text[],{q(a['ipucu'])},{q(a['anlam'])})" for i, a in enumerate(u['al'], 1)]
        out.append("insert into public.dil_alistirma (unite, sira, tur, cumle, cevap, secenekler, ipucu, anlam) values\n" + ",\n".join(d) + ";")
    print(len(uniteler), 'ünite,', sum(len(u['al']) for u in uniteler), 'alıştırma', file=sys.stderr)
    return out

SV = next((a for a in sys.argv[1:] if re.fullmatch(r'a\d', a)), 'a1')
out = kelime() if 'kelime' in sys.argv else unite()
if sorun: print(sorun, 'sorun', file=sys.stderr); sys.exit(1)
print('\n'.join(out))
