import { BOS_TEKRAR, type Kelime } from '../dil';
import {
  dinlemeOgeleri,
  doluAlistirma,
  harfSirasiAdi,
  kelimeSeviyesi,
  sozlukSeviyeleri,
  kursUniteleri,
  oburDildeki,
  kuralBloklari,
  kurDogruMu,
  kurKaristir,
  secenekler,
  seviyeOzeti,
  siradakiUnite,
  sozlukAra,
  sozlukBolumleri,
  type Unite,
} from '../dilKurs';

function k(kelime: string, anlam: string, ek: Partial<Kelime> = {}): Kelime {
  return {
    id: kelime,
    dil: 'ru',
    paket: 'p',
    sira: 0,
    kelime,
    anlam,
    tur: 'isim',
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

function u(sira: number, tamam: string | null): Unite {
  return {
    id: `u${sira}`,
    dil: 'ru',
    seviye: 'A1',
    sira,
    baslik: '',
    ozet: '',
    kural: '',
    guncelleme: '',
    alistirmalar: [],
    tamam,
    dogru: 0,
    toplam: 0,
  };
}

// Sabit "rasgele": her zaman 0 → Fisher–Yates diziyi bir kaydırır.
const sifir = () => 0;

describe('Kurs (P-147)', () => {
  it('sıradaki ünite ilk bitmemiş olan; özet', () => {
    const l = [u(2, null), u(1, '2026-12-12'), u(3, null)];
    expect(siradakiUnite(l)?.id).toBe('u2');
    expect(seviyeOzeti(l)).toEqual({ tamam: 1, toplam: 3 });
    expect(siradakiUnite([u(1, '2026-12-12')])).toBeNull();
  });

  it('dolu cümle ve seçenekler', () => {
    expect(doluAlistirma({ cumle: 'Я живу́ в ___.', cevap: 'Москве́' })).toBe('Я живу́ в Москве́.');
    expect(doluAlistirma({ cumle: 'Да.', cevap: '' })).toBe('Да.');
    const s = secenekler({ cevap: 'мой', secenekler: ['моя', 'моё', 'мой'] }, sifir);
    expect([...s].sort()).toEqual(['моё', 'мой', 'моя'].sort());
  });

  it('cümle kurma: karışık gelir, vurgu ve noktalama sayılmadan denetlenir', () => {
    const c = 'Я живу́ в Москве́.';
    const p = kurKaristir(c, sifir);
    expect(p.join(' ')).not.toBe(c);
    expect([...p].sort()).toEqual(['Я', 'в', 'Москве́.', 'живу́'].sort());
    expect(kurDogruMu(['я', 'живу', 'в', 'Москве'], c)).toBe(true);
    expect(kurDogruMu(['в', 'Москве', 'я', 'живу'], c)).toBe(false);
  });

  it('bilgi kartı blokları', () => {
    const b = kuralBloklari(
      '## Cinsiyet\nİsmin sonu\nsöyler.\n\n- -а / -я: dişil\n| | eril | dişil |\n|---|---|---|\n| bu | э́тот | э́та |\n> Э́то мой дом. | Bu benim evim.',
    );
    expect(b).toEqual([
      { tur: 'baslik', metin: 'Cinsiyet' },
      { tur: 'metin', metin: 'İsmin sonu söyler.' },
      { tur: 'madde', metin: '-а / -я: dişil' },
      {
        tur: 'tablo',
        satirlar: [
          ['', 'eril', 'dişil'],
          ['bu', 'э́тот', 'э́та'],
        ],
      },
      { tur: 'ornek', ru: 'Э́то мой дом.', tr: 'Bu benim evim.' },
    ]);
  });

  it('sözlük: arama Rusça (vurgusuz, ё) ya da Türkçe; dizme', () => {
    const l = [
      k('ёлка', 'çam', { tur: 'isim', konu: 'Hava ve doğa' }),
      k('чита́ть', 'okumak', { tur: 'fiil', konu: 'Benim kelimelerim' }),
      k('да', 'evet', { tur: 'ifade', konu: 'Selamlaşma ve kalıplar' }),
      k('и', 've', { tur: 'bağlaç' }),
    ];
    expect(sozlukAra(l, 'елк').map((x) => x.kelime)).toEqual(['ёлка']);
    expect(sozlukAra(l, 'читать').map((x) => x.kelime)).toEqual(['чита́ть']);
    expect(sozlukAra(l, 'OKU').map((x) => x.kelime)).toEqual(['чита́ть']);
    expect(sozlukBolumleri(l, 'harf')[0]?.kelimeler.map((x) => x.kelime)).toEqual(['да', 'ёлка', 'и', 'чита́ть']);
    expect(sozlukBolumleri(l, 'tur').map((b) => b.baslik)).toEqual(['Fiil', 'İsim', 'Edat, bağlaç', 'Kalıp, ifade']);
    expect(sozlukBolumleri(l, 'konu').map((b) => b.baslik)).toEqual([
      'Selamlaşma ve kalıplar',
      'Hava ve doğa',
      'Benim kelimelerim',
      'Diğer',
    ]);
  });

  it('dinleme: örnek cümleler, aynısı bir kez', () => {
    const l = [
      k('дом', 'ev', { ornek: 'Э́то дом.', ornekAnlam: 'Bu bir ev.' }),
      k('э́то', 'bu', { ornek: 'Это дом.', ornekAnlam: 'Bu bir ev.' }),
      k('да', 'evet'),
    ];
    expect(dinlemeOgeleri(l)).toEqual([{ ru: 'Э́то дом.', tr: 'Bu bir ev.', kelime: 'дом', anlam: 'ev' }]);
  });
});

describe('İtalyanca (P-150)', () => {
  it('kesme işaretli cevap boşluğa bitişik dolar, sıra adı dile göre', () => {
    expect(doluAlistirma({ cumle: 'Lei è ___amica.', cevap: "un'" })).toBe("Lei è un'amica.");
    expect(kurDogruMu(['Parliamo', 'un', "po'", 'di', 'italiano.'], "Parliamo un po' di italiano.")).toBe(true);
    expect(harfSirasiAdi('ru')).toBe('А–Я');
    expect(harfSirasiAdi('it')).toBe('A–Z');
  });
});

describe('Konuşma konuları (P-151)', () => {
  it('gramer ilerlemesine sayılmaz; aynı konu öbür dilde', () => {
    const k = (id: string, seviye: string, sira: number): Unite =>
      ({
        id,
        dil: 'it',
        seviye,
        sira,
        baslik: id,
        ozet: '',
        kural: '',
        guncelleme: '',
        alistirmalar: [],
        tamam: null,
        dogru: 0,
        toplam: 0,
      }) as Unite;
    const l = [k('it-k01', 'K', 1), k('it-a1-u01', 'A1', 1)];
    expect(kursUniteleri(l).map((u) => u.id)).toEqual(['it-a1-u01']);
    expect(siradakiUnite([k('it-k01', 'K', 1)])).toBeNull();
    expect(oburDildeki('it-k05', 'it')).toEqual({ dil: 'ru', id: 'ru-k05' });
    expect(oburDildeki('ru-k11', 'ru')).toEqual({ dil: 'it', id: 'it-k11' });
    expect(oburDildeki('it-a1-u01', 'it')).toBeNull();
  });
});

describe('Sözlük seviyeleri (P-152)', () => {
  it('paketten okunur; kendi eklenen kelimede boş', () => {
    expect(kelimeSeviyesi({ paket: 'it-a2-05' })).toBe('A2');
    expect(kelimeSeviyesi({ paket: 'ru-a1-01' })).toBe('A1');
    expect(kelimeSeviyesi({ paket: 'benim' })).toBe('');
    expect(sozlukSeviyeleri([{ paket: 'it-a2-01' }, { paket: 'it-a1-03' }, { paket: '' }])).toEqual(['A1', 'A2']);
    // Telefondaki kelimede paket adı konu adıdır; seviye ayrı alanda.
    expect(kelimeSeviyesi({ paket: 'Selamlaşma ve kalıplar', seviye: 'A2' })).toBe('A2');
    expect(kelimeSeviyesi({ paket: 'Benim kelimelerim', seviye: '' })).toBe('');
  });
});
