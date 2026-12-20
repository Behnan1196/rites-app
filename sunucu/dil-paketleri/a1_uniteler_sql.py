# Rusça üniteler (P-147 A1, P-153 A2): aN-uniteler.txt → denetim ve Supabase SQL. Seviye argümanı: a1 (varsayılan) ya da a2.
# Kullanım (bu klasörden): python3 a1_uniteler_sql.py > /tmp/uniteler.sql  (sorun varsa stderr'e yazar, çıkış 1)
import re, sys, os
V = 'аеёиоуыэюяАЕЁИОУЫЭЮЯ'
q = lambda s: "'" + s.replace("'", "''") + "'"
ISTISNA = {'мои', 'его', 'ее'}
SV = next((x for x in sys.argv[1:] if re.fullmatch(r'a\d', x)), 'a1')
sorun = 0
def vurgu(n, metin):
    global sorun
    for w in re.findall(r"[А-Яа-яЁё́-]+", metin):
        sesli = sum(ch in V for ch in w)
        v = w.count('́') + w.lower().count('ё')
        if sesli > 1 and v != 1 and w.lower() not in ISTISNA and '-' not in w:
            print(n, 'vurgu?', w, file=sys.stderr); sorun += 1
        if '-' in w:
            for p in w.split('-'):
                if sum(ch in V for ch in p) > 1 and p.count('́') + p.lower().count('ё') != 1 and p:
                    print(n, 'vurgu?', w, file=sys.stderr); sorun += 1
    if re.search('[A-Za-z]', metin): print(n, 'latin', metin, file=sys.stderr); sorun += 1
uniteler = []
for n, l in enumerate(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{SV}-uniteler.txt'), encoding='utf-8'), 1):
    l = l.rstrip('\n')
    if l.startswith('# ') and not uniteler: continue
    if l.startswith('=== '):
        kim, sira, baslik, ozet = [x.strip() for x in l[4:].split('|')]
        uniteler.append({'id': kim, 'sira': int(sira), 'baslik': baslik, 'ozet': ozet, 'kural': [], 'al': [], 'b': False})
        continue
    if not uniteler: continue
    u = uniteler[-1]
    if l.strip() == '---': u['b'] = True; continue
    if not u['b']:
        u['kural'].append(l)
        if l.startswith('> '): vurgu(n, l[2:].split('|')[0])
        continue
    if not l.strip(): continue
    p = [x.strip() for x in l.split('|')]
    t = p[0]
    if t == 'bosluk' and len(p) == 5: a = dict(tur=t, cumle=p[1], cevap=p[2], sec=[], ipucu=p[3], anlam=p[4])
    elif t == 'sec' and len(p) == 5: a = dict(tur=t, cumle=p[1], cevap=p[2], sec=[x.strip() for x in p[3].split(';') if x.strip()], ipucu='', anlam=p[4])
    elif t in ('kur', 'dinle') and len(p) == 3: a = dict(tur=t, cumle=p[1], cevap='', sec=[], ipucu='', anlam=p[2])
    else: print(n, 'biçim', l, file=sys.stderr); sorun += 1; continue
    if t in ('bosluk', 'sec') and a['cumle'].count('___') != 1: print(n, 'boşluk yok', file=sys.stderr); sorun += 1
    if t == 'sec' and (len(a['sec']) < 2 or a['cevap'] in a['sec']): print(n, 'seçenek', file=sys.stderr); sorun += 1
    for f in (a['cumle'], a['cevap'], a['ipucu'], *a['sec']): vurgu(n, f)
    u['al'].append(a)
if sorun: print(sorun, 'sorun', file=sys.stderr); sys.exit(1)
if '--json' in sys.argv:
    import json
    print(json.dumps([{'id': u['id'], 'dil': 'ru', 'seviye': SV.upper(), 'sira': u['sira'], 'baslik': u['baslik'], 'ozet': u['ozet'],
                       'kural': '\n'.join(u['kural']).strip(), 'guncelleme': 't1',
                       'dil_alistirma': [{'sira': i, 'tur': a['tur'], 'cumle': a['cumle'], 'cevap': a['cevap'], 'secenekler': a['sec'],
                                          'ipucu': a['ipucu'], 'anlam': a['anlam']} for i, a in enumerate(u['al'], 1)]} for u in uniteler], ensure_ascii=False))
    sys.exit(0)
print(f"delete from public.dil_alistirma where unite like 'ru-{SV}-u%';")
for u in uniteler:
    kural = '\n'.join(u['kural']).strip()
    print(f"insert into public.dil_unite (id, dil, seviye, sira, baslik, ozet, kural, aktif) values ({q(u['id'])},'ru',{q(SV.upper())},{u['sira']},{q(u['baslik'])},{q(u['ozet'])},{q(kural)},true) "
          "on conflict (id) do update set seviye = excluded.seviye, sira = excluded.sira, baslik = excluded.baslik, ozet = excluded.ozet, kural = excluded.kural, aktif = true, guncelleme = now();")
    d = [f"({q(u['id'])},{i},{q(a['tur'])},{q(a['cumle'])},{q(a['cevap'])},array[{','.join(q(x) for x in a['sec'])}]::text[],{q(a['ipucu'])},{q(a['anlam'])})" for i, a in enumerate(u['al'], 1)]
    print("insert into public.dil_alistirma (unite, sira, tur, cumle, cevap, secenekler, ipucu, anlam) values\n" + ",\n".join(d) + ";")
print(f"-- {len(uniteler)} ünite, {sum(len(u['al']) for u in uniteler)} alıştırma", file=sys.stderr)
