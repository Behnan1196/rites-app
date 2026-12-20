# Rusça sözlük denetimi (P-153): a1/ ve a2/ (… ) birlikte. Biçim, tür, cins, vurgu (kelime ve örnek),
# Latin ya da Rusça dışı harf, seviyeler arası tekrar. Kullanım (bu klasörden): python3 ru_denetle.py [a2]
# Verilen seviyenin satırlarını denetler; tekrar bütün seviyelere karşı bakılır. Sorun varsa çıkış 1.
import glob, os, re, sys, unicodedata
KOK = os.path.dirname(os.path.abspath(__file__))
V = 'аеёиоуыэюяАЕЁИОУЫЭЮЯ'
TURLER = {'isim', 'fiil', 'sıfat', 'zarf', 'zamir', 'sayı', 'edat', 'bağlaç', 'ifade'}
ISTISNA = {'мои', 'его', 'ее', 'нибудь'}
SV = sys.argv[1] if len(sys.argv) > 1 else 'a2'
sorun = 0
def hata(*a):
    global sorun
    print(*a, file=sys.stderr); sorun += 1
def vurgu(yer, metin):
    for w in re.findall(r"[А-Яа-яЁё́-]+", metin):
        for p in w.split('-'):
            if p and sum(ch in V for ch in p) > 1 and p.count('́') + p.lower().count('ё') != 1 and p.lower() not in ISTISNA:
                hata(yer, 'vurgu?', w)
    if re.search(r'[A-Za-z\u00c0-\u024f]', metin): hata(yer, 'latin', metin)
    if re.search(r'[\u0400-\u040f\u0450-\u045f\u0460-\u04ff]', metin.replace('ё', '').replace('Ё', '')): hata(yer, 'rusça dışı', metin)
    if ' — ' in metin and metin.count('—') == 1 and not metin.startswith('—') and re.search(r'[.!?] — [А-Я]', metin): hata(yer, 'iki seçenek?', metin)
def sade(s):
    s = unicodedata.normalize('NFD', s.lower().replace('ё', 'е'))
    s = s.replace('\u0301', '')
    return re.sub(r'[^а-яa-z ]', '', unicodedata.normalize('NFC', s).replace('й', 'й')).strip()
gorulen = {}
for f in sorted(glob.glob(os.path.join(KOK, 'a[0-9]', '*.txt'))):
    sv = os.path.basename(os.path.dirname(f)); no = os.path.basename(f)[:2]
    for i, l in enumerate([x.rstrip('\n') for x in open(f, encoding='utf-8') if x.strip()][1:], 1):
        p = [x.strip() for x in l.split('|')] + ['']
        k, a, t, c, o, oa = p[:6]
        yer = f'{sv}/{no}:{i}'
        s = sade(k)
        if s in gorulen and sv == SV: hata(yer, 'tekrar', k, gorulen[s])
        gorulen.setdefault(s, yer)
        if sv != SV: continue
        if len(p) < 7 or not (k and a and o and oa): hata(yer, 'eksik', l)
        if t not in TURLER: hata(yer, 'tür', t)
        if c not in ('', 'e', 'd', 'n'): hata(yer, 'cins', c)
        if t == 'isim' and not c: hata(yer, 'cins yok', k)
        vurgu(yer, k); vurgu(yer, o)
print(len(gorulen), 'kelime', file=sys.stderr)
sys.exit(1 if sorun else 0)
