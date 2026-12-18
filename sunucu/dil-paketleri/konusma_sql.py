# Konuşma konuları (P-151): konusma.txt → denetim ve iki dilin üniteleri (ru-kNN, it-kNN; seviye 'K').
# Kullanım (bu klasörden): python3 konusma_sql.py         → denetler, sunucuda ayrıştıran tek SQL'i yazar
#                          python3 konusma_sql.py --json  → uygulamanın beklediği biçim (web denemesi)
import json, os, re, sys
KOK = os.path.dirname(os.path.abspath(__file__))
V = 'аеёиоуыэюяАЕЁИОУЫЭЮЯ'
sorun = 0
def hata(*a):
    global sorun
    print(*a, file=sys.stderr); sorun += 1
def vurgu(n, metin):
    for w in re.findall(r"[А-Яа-яЁё́-]+", metin):
        for p in w.split('-'):
            if p and sum(ch in V for ch in p) > 1 and p.count('́') + p.lower().count('ё') != 1 and p.lower() not in {'мои', 'его', 'ее'}:
                hata(n, 'vurgu?', w)
    if re.search('[A-Za-z]', metin): hata(n, 'latin', metin)

metin = open(os.path.join(KOK, 'konusma.txt'), encoding='utf-8').read()
konular = []
for n, l in enumerate(metin.split('\n'), 1):
    if l.startswith('#') or not l.strip(): continue
    if l.startswith('=== '):
        k, sira, baslik, ozet = [x.strip() for x in l[4:].split('|')]
        if not re.fullmatch(r'k\d\d', k): hata(n, 'kimlik', k)
        konular.append(dict(k=k, sira=int(sira), baslik=baslik, ozet=ozet, kalip=[], diyalog=[], b=False)); continue
    if l.strip() == '---': konular[-1]['b'] = True; continue
    p = [x.strip() for x in l.split('|')]
    if len(p) != 3 or not all(p): hata(n, 'biçim', l); continue
    vurgu(n, p[1])
    if re.search('[\u0400-\u04ff]', p[2]): hata(n, 'kiril', p[2])
    konular[-1]['diyalog' if konular[-1]['b'] else 'kalip'].append(p)
for k in konular:
    if not k['kalip'] or not k['diyalog']: hata(k['k'], 'eksik')
if sorun: print(sorun, 'sorun', file=sys.stderr); sys.exit(1)

def unite(k, dil):
    i = 1 if dil == 'ru' else 2
    kural = '## Kalıplar\n' + '\n'.join(f'> {p[i]} | {p[0]}' for p in k['kalip']) + \
            '\n## Diyaloğun metni\n' + '\n'.join(f'> {p[i]} | {p[0]}' for p in k['diyalog'])
    return {'id': f"{dil}-{k['k']}", 'dil': dil, 'seviye': 'K', 'sira': k['sira'], 'baslik': k['baslik'], 'ozet': k['ozet'],
            'kural': kural, 'guncelleme': 't1',
            'dil_alistirma': [{'sira': j, 'tur': 'dinle', 'cumle': p[i], 'cevap': '', 'secenekler': [], 'ipucu': '', 'anlam': p[0]}
                              for j, p in enumerate(k['diyalog'], 1)]}
uniteler = [unite(k, d) for d in ('ru', 'it') for k in konular]
print(len(konular), 'konu,', sum(len(u['dil_alistirma']) for u in uniteler), 'replik (iki dil)', file=sys.stderr)
if '--json' in sys.argv:
    print(json.dumps(uniteler, ensure_ascii=False)); sys.exit(0)
govde = metin[metin.index('\n=== ') + 1:].rstrip()
assert '$t$' not in govde
# Dosya $t$…$t$ içinde gider; satırlar sunucuda ayrılır (sorgu kısa kalır).
print(f"""with src(txt) as (values ($t${govde}$t$)),
s as (select l, n from src, string_to_table(txt, E'\\n') with ordinality t(l, n) where btrim(l) <> ''),
b as (select n bas, lead(n, 1, 1000000) over (order by n) son, string_to_array(substr(l, 5), '|') p from s where l like '=== %'),
u as (select b.*, (select min(n) from s where s.n > b.bas and s.n < b.son and btrim(s.l) = '---') ayr from b),
d(dil, i) as (values ('ru', 2), ('it', 3)),
satir as (select d.dil, d.dil || '-' || btrim(u.p[1]) id, s.n, s.n > u.ayr diyalog, btrim(split_part(s.l, '|', 1)) tr,
  btrim(split_part(s.l, '|', d.i)) yabanci from u cross join d join s on s.n > u.bas and s.n < u.son and btrim(s.l) <> '---'),
ust as (insert into public.dil_unite (id, dil, seviye, sira, baslik, ozet, kural, aktif)
  select d.dil || '-' || btrim(u.p[1]), d.dil, 'K', btrim(u.p[2])::int, btrim(u.p[3]), btrim(u.p[4]),
    '## Kalıplar' || E'\\n' || (select string_agg('> ' || yabanci || ' | ' || tr, E'\\n' order by n) from satir x where x.id = d.dil || '-' || btrim(u.p[1]) and not diyalog)
    || E'\\n## Diyaloğun metni\\n' || (select string_agg('> ' || yabanci || ' | ' || tr, E'\\n' order by n) from satir x where x.id = d.dil || '-' || btrim(u.p[1]) and diyalog), true
  from u cross join d
  on conflict (id) do update set dil = excluded.dil, seviye = excluded.seviye, sira = excluded.sira, baslik = excluded.baslik,
    ozet = excluded.ozet, kural = excluded.kural, aktif = true, guncelleme = now() returning id),
sil as (delete from public.dil_alistirma where unite ~ '^(ru|it)-k[0-9]+$')
insert into public.dil_alistirma (unite, sira, tur, cumle, cevap, secenekler, ipucu, anlam)
select id, row_number() over (partition by id order by n), 'dinle', yabanci, '', '{{}}'::text[], '', tr
from satir where diyalog and id in (select id from ust);""")
