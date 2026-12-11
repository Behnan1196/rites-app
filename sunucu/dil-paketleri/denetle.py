import sys,re,unicodedata
V='аеёиоуыэюяАЕЁИОУЫЭЮЯ'
deneme=set()
for l in open('mantik/dilPaketleri.ts'):
    p=l.split('|')
    if len(p)>4: deneme.add(p[0].strip().replace('́','').lower())
import os,glob
for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'*.txt')):
    if os.path.abspath(f)==os.path.abspath(sys.argv[1]) or os.path.basename(f).startswith('ru-hal'): continue
    for l in open(f):
        p=l.split('|')
        if len(p)>4: deneme.add(p[0].strip().replace('\u0301','').lower().replace('ё','е'))
gor=set();hata=0
def kelimeler(s): return re.findall(r"[\ẃ-]+",s)
for n,l in enumerate(open(sys.argv[1]),1):
    l=l.strip()
    if not l: continue
    p=[x.strip() for x in l.split('|')]
    if len(p) not in (6,7): print(n,'alan sayısı',len(p)); hata+=1; continue
    k,a,t,c,o,oa=p[:6]
    s=k.replace('́','').lower()
    if s in deneme: print(n,'başka pakette var',k); hata+=1
    if s in gor: print(n,'tekrar',k); hata+=1
    gor.add(s)
    if t not in ['isim','fiil','sıfat','zarf','zamir','edat','bağlaç','sayı','ifade','ünlem']: print(n,'tür',t); hata+=1
    not_ = p[6] if len(p)>6 else ''
    if c not in ('','e','d','n') or (t=='isim' and c=='' and 'çoğul' not in not_) or (t!='isim' and c!=''): print(n,'cins',t,c); hata+=1
    for f in (k,o):
        if re.search('[A-Za-z]',f): print(n,'latin',f); hata+=1
    for w in kelimeler(k+' '+o):
        sesli=sum(ch in V for ch in w)
        vurgu=w.count('́')+w.lower().count('ё')
        if sesli>1 and vurgu!=1 and w.lower() not in ('мои','его'): print(n,'vurgu?',w,vurgu); hata+=1
        if vurgu>1: print(n,'çok vurgu',w); hata+=1
print(len(gor),'kelime',hata,'sorun')
