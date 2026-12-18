import {
  anahtar,
  dilKodu,
  kurulacakPaketler,
  dinlemeMetni,
  dinlemeSayilari,
  dinlenebilirMi,
  atla,
  BOSLUK,
  doluCumle,
  konuDagilimi,
  BOS_TEKRAR,
  bugunkuKartlar,
  fiilCiftleri,
  grupSayilari,
  turDagilimi,
  izGorunumu,
  ogrenmeGrubu,
  bugunMetni,
  cevapla,
  dagarcikMetni,
  harfKarsilastir,
  kelimeDurumu,
  paketOku,
  sade,
  siraIlerlet,
  turMetni,
  vurgusuz,
  yaziDogruMu,
  type Kelime,
} from '../dil';
import { DENEME_PAKETI, DENEME_PAKETI_ADI } from '../dilPaketleri';

const BUGUN = '2026-12-08';

function k(sira: number, ek: Partial<Kelime> = {}): Kelime {
  return {
    id: `k${sira}`,
    dil: 'ru',
    paket: 'p',
    sira,
    kelime: `слово${sira}`,
    anlam: '',
    tur: '',
    cins: '',
    ornek: '',
    ornekAnlam: '',
    not: '',
    gorulme: 0,
    hata: 0,
    aralik: 0,
    sonraki: null,
    ilk: null,
    yazim: BOS_TEKRAR,
    dinleme: BOS_TEKRAR,
    ...ek,
  };
}

describe('Yazım (P-138)', () => {
  it('vurgu, büyük harf, ё ve noktalama sayılmaz', () => {
    expect(vurgusuz('молоко́')).toBe('молоко');
    expect(sade('Ёлка!')).toBe('елка');
    expect(yaziDogruMu('Молоко', 'молоко́')).toBe(true);
    expect(yaziDogruMu('малако', 'молоко́')).toBe(false);
    expect(yaziDogruMu('  ', 'да')).toBe(false);
  });

  it('harf harf karşılaştırma', () => {
    const r = harfKarsilastir('малак', 'молоко́');
    expect(r.harfler.map((h) => h.dogru)).toEqual([true, false, true, false, true]);
    expect(r.eksik).toBe(1);
  });

  it('İtalyanca (P-150): à, è imleri karşılaştırmada sayılmaz; й ve yazılan biçim kalır', () => {
    expect(sade('Perché? Già!')).toBe('perche gia');
    expect(yaziDogruMu('citta', 'città')).toBe(true);
    expect(yaziDogruMu("l'amico", "L'amico")).toBe(true);
    expect(vurgusuz('città')).toBe('città');
    expect(sade('чай')).toBe('чай');
    expect(harfKarsilastir('perche', 'perché').harfler.every((h) => h.dogru)).toBe(true);
    expect(dilKodu('it')).toBe('it');
    expect(dilKodu('fr')).toBe('ru');
    expect(dilKodu(undefined)).toBe('ru');
  });
});

describe('Aralıklı tekrar (P-138)', () => {
  it('yeni kelime: Biliyorum 3 gün; Tekrar bugün, sonra bilinince ertesi gün; ara büyür', () => {
    const yeni = k(1);
    expect(cevapla(yeni, true, BUGUN)).toMatchObject({ aralik: 3, sonraki: '2026-12-11', ilk: BUGUN, gorulme: 1 });
    const t = cevapla(yeni, false, BUGUN);
    expect(t).toMatchObject({ aralik: 0, sonraki: BUGUN, hata: 1 });
    const b = cevapla(t, true, BUGUN);
    expect(b).toMatchObject({ aralik: 1, sonraki: '2026-12-09', ilk: BUGUN });
    expect(cevapla({ ...b, aralik: 3 }, true, BUGUN).aralik).toBe(8);
    expect(cevapla({ ...b, aralik: 1 }, true, BUGUN).aralik).toBe(3);
    expect(cevapla({ ...b, aralik: 100 }, true, BUGUN).aralik).toBe(180);
  });

  it('durum: yeni, öğreniyor, biliyor, zor', () => {
    expect(kelimeDurumu(k(1))).toBe('yeni');
    expect(kelimeDurumu(k(1, { sonraki: BUGUN, aralik: 3 }))).toBe('ogreniyor');
    expect(kelimeDurumu(k(1, { sonraki: BUGUN, aralik: 8 }))).toBe('biliyor');
    expect(kelimeDurumu(k(1, { sonraki: BUGUN, aralik: 8, hata: 3 }))).toBe('zor');
    expect(kelimeDurumu(k(1, { sonraki: BUGUN, aralik: 20, hata: 3 }))).toBe('biliyor');
  });

  it('bugünkü kartlar: vadesi gelen tekrarlar, sonra günlük sınır kadar yeni', () => {
    const liste = [
      k(1, { sonraki: '2026-12-07', aralik: 1, ilk: '2026-12-06' }),
      k(2, { sonraki: '2026-12-10', aralik: 3, ilk: '2026-12-07' }),
      k(3, { sonraki: '2026-12-05', aralik: 3, ilk: '2026-12-02' }),
      k(4, { sonraki: '2026-12-09', aralik: 1, ilk: BUGUN }),
      k(5),
      k(6),
      k(7),
    ];
    const r = bugunkuKartlar(liste, BUGUN, 3);
    expect(r.map((x) => x.id)).toEqual(['k3', 'k1', 'k5', 'k6']);
    expect(bugunMetni(r)).toBe('2 tekrar · 2 yeni');
    expect(bugunMetni([])).toBe('Bugünlük bitti');
    // P-141: 0 sınırsız.
    expect(bugunkuKartlar(liste, BUGUN, 0).map((x) => x.id)).toEqual(['k3', 'k1', 'k5', 'k6', 'k7']);
  });

  it('Tekrar denen kart birkaç kart sonra yeniden gelir', () => {
    expect(siraIlerlet(['a', 'b', 'c', 'd', 'e'], 'a', false)).toEqual(['b', 'c', 'd', 'a', 'e']);
    expect(siraIlerlet(['a', 'b'], 'a', false)).toEqual(['b', 'a']);
    expect(siraIlerlet(['a', 'b'], 'a', true)).toEqual(['b']);
  });
});

describe('Paket (P-138)', () => {
  it('deneme paketi: 30 kelime, hatasız, vurgulu', () => {
    const p = paketOku(DENEME_PAKETI);
    expect(p.hatalar).toEqual([]);
    expect(p.ad).toBe(DENEME_PAKETI_ADI);
    expect(p.kelimeler).toHaveLength(30);
    const su = p.kelimeler.find((x) => x.anlam === 'su')!;
    expect(su).toMatchObject({ kelime: 'вода́', tur: 'isim', cins: 'd', ornekAnlam: 'Su içiyorum.' });
    expect(turMetni(su)).toBe('isim · dişil');
    // Kiril alanlarda Latin harf kalmasın.
    for (const x of p.kelimeler) expect(`${x.kelime} ${x.ornek}`).not.toMatch(/[A-Za-z]/);
  });

  it('başlıksız metin, eksik satır, Latin harf, aynı kelime iki kez', () => {
    const p = paketOku('дом | ev\n\nhouse | ev\n| boş\nдом | ev | isim | e');
    expect(p.ad).toBe('Eklenen kelimeler');
    expect(p.kelimeler).toHaveLength(1);
    expect(p.hatalar).toHaveLength(2);
  });
});

describe('Dağarcık metni (P-138, P-143)', () => {
  it('gruplara göre: bildiğim (yazabildiğim), öğreniyorum, yeni; türe göre özet', () => {
    const m = dagarcikMetni(
      [
        k(1, {
          kelime: 'да',
          tur: 'ifade',
          sonraki: BUGUN,
          aralik: 3,
          yazim: { ...BOS_TEKRAR, aralik: 1, sonraki: BUGUN },
        }),
        k(2, { kelime: 'нет', tur: 'ifade' }),
        k(3, { kelime: 'дом', tur: 'isim', sonraki: BUGUN, aralik: 0, hata: 1 }),
      ],
      'ru',
      BUGUN,
    );
    expect(m).toContain('Rusça dağarcığım');
    expect(m).toContain('Türe göre bildiklerim: İsim 0/1 · Kalıp, ifade 1/2');
    expect(m).toContain('Bildiğim (1):\nда');
    expect(m).toContain('Öğreniyorum (1):\nдом');
    expect(m).toContain('Yeni (1):\nнет');
  });

  it('türe göre dağılım ve fiil çiftleri', () => {
    const bil = { ...BOS_TEKRAR, aralik: 3, sonraki: BUGUN };
    const liste = [
      k(1, { tur: 'fiil', not: 'tamamlanmış: прочита́ть', yazim: bil }),
      k(2, { tur: 'fiil', not: 'я могу́' }),
      k(3, { tur: 'fiil', not: 'süren: дава́ть' }),
      k(4, { tur: 'edat', yazim: bil }),
      k(5, { tur: 'bağlaç' }),
    ];
    expect(turDagilimi(liste)).toEqual([
      { ad: 'Fiil', toplam: 3, bildigim: 1 },
      { ad: 'Edat, bağlaç', toplam: 2, bildigim: 1 },
    ]);
    expect(fiilCiftleri(liste)).toEqual({ toplam: 2, bildigim: 1 });
  });
});

describe('Yazımın takvimi (P-142)', () => {
  it('yazım ayrı takvim; atla denenmiş sayılmaz, 3 gün sonra', () => {
    const y = k(1, { sonraki: '2026-12-20', aralik: 8, yazim: { ...BOS_TEKRAR } });
    expect(bugunkuKartlar([y], BUGUN, 10)).toHaveLength(0);
    expect(bugunkuKartlar([izGorunumu(y, 'yazim')], BUGUN, 10)).toHaveLength(1);
    const a = atla(y.yazim, BUGUN);
    expect(a).toMatchObject({ gorulme: 0, hata: 0, aralik: 0, sonraki: '2026-12-11', ilk: BUGUN });
    // P-143: yazmadan bilinmez; anlamda bilinen ama yazılmamış "Öğreniyorum".
    // P-145: anlamda bilinen de "Bildiğim" (yazma yeniden seçenek).
    expect(ogrenmeGrubu({ ...y, yazim: a })).toBe('bildigim');
    expect(ogrenmeGrubu(k(2, { yazim: a }))).toBe('ogreniyor');
    expect(grupSayilari([y, k(2)])).toEqual({ bildigim: 1, ogreniyor: 0, yeni: 1 });
  });
});

describe('Boşluk doldurma (P-144)', () => {
  const c = (sira: number, ek: Partial<Kelime> = {}) =>
    k(sira, {
      tur: 'cumle',
      kelime: 'Москве́',
      ornek: `Я живу́ в ${BOSLUK}.`,
      ipucu: 'Москва́',
      konu: 'Yer: в / на + -е',
      ...ek,
    });

  it('dolu cümle, anahtar cümleden', () => {
    expect(doluCumle(c(1))).toBe('Я живу́ в Москве́.');
    expect(anahtar(c(1))).toBe('c:я живу в ___');
    expect(anahtar(k(1, { kelime: 'Дом' }))).toBe('дом');
  });

  it('yeni kelimeler ve cümleler karışık gelir; kelime istatistiğine cümle girmez', () => {
    const liste = [k(1), k(2), k(3), c(4), c(5, { ornek: `Он в ${BOSLUK}.` })];
    expect(bugunkuKartlar(liste, BUGUN, 4).map((x) => x.id)).toEqual(['k1', 'k4', 'k2', 'k5']);
    expect(grupSayilari(liste)).toEqual({ bildigim: 0, ogreniyor: 0, yeni: 3 });
    expect(konuDagilimi(liste)).toEqual([{ ad: 'Yer: в / на + -е', toplam: 2, bildigim: 0 }]);
    expect(dagarcikMetni(liste, 'ru', BUGUN)).toContain('Gramer (boşluk doldurma): Yer: в / на + -е 0/2');
  });
});

describe('Dinle-anla (P-145)', () => {
  it('yalnız örnek cümlesi olan bilinen kelime ve cümle; ayrı takvim', () => {
    const bilinen = k(1, { ornek: 'Я до́ма.', aralik: 3, sonraki: '2026-12-11' });
    const yazilan = k(2, { ornek: 'Он там.', yazim: { ...BOS_TEKRAR, aralik: 1, sonraki: BUGUN } });
    const yeni = k(3, { ornek: 'Где метро́?' });
    const cumlesiz = k(4, { aralik: 3, sonraki: BUGUN });
    const liste = [bilinen, yazilan, yeni, cumlesiz];
    expect(liste.filter(dinlenebilirMi).map((x) => x.id)).toEqual(['k1', 'k2']);
    expect(
      bugunkuKartlar(
        liste.filter(dinlenebilirMi).map((x) => izGorunumu(x, 'dinleme')),
        BUGUN,
        10,
      ),
    ).toHaveLength(2);
    expect(dinlemeSayilari(liste)).toEqual({ anladigim: 0, toplam: 2 });
    const c = k(5, { tur: 'cumle', kelime: 'до́ме', ornek: `В ${BOSLUK} тепло́.`, aralik: 1, sonraki: BUGUN });
    expect(dinlemeMetni(c)).toBe('В до́ме тепло́.');
  });
});

describe('kurulacakPaketler (P-146)', () => {
  const p = [
    { id: 'a', guncelleme: '1' },
    { id: 'b', guncelleme: '2' },
    { id: 'c', guncelleme: '3' },
  ];
  it('hiç kurulmamışları ve sunucuda değişenleri sırasıyla verir', () => {
    expect(kurulacakPaketler(p, { a: '1', b: 'eski' }).map((x) => x.id)).toEqual(['b', 'c']);
  });
  it('hepsi güncelse boş', () => {
    expect(kurulacakPaketler(p, { a: '1', b: '2', c: '3' })).toEqual([]);
  });
});
