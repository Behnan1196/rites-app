import {
  bugunkuKartlar,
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

describe('Dağarcık metni (P-138)', () => {
  it('durumlara göre gruplanır', () => {
    const m = dagarcikMetni(
      [
        k(1, { kelime: 'да', sonraki: BUGUN, aralik: 8 }),
        k(2, { kelime: 'нет' }),
        k(3, { kelime: 'дом', sonraki: BUGUN, aralik: 1 }),
      ],
      'ru',
      BUGUN,
    );
    expect(m).toContain('Rusça dağarcığım');
    expect(m).toContain('Biliyorum (1):\nда');
    expect(m).toContain('Öğreniyorum (1):\nдом');
    expect(m).toContain('Henüz görmediklerim (1):\nнет');
    expect(m).not.toContain('Zorlandıklarım');
  });
});
