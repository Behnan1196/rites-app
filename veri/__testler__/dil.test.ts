/**
 * @jest-environment node
 */
import { paketOku } from '@/mantik/dil';
import { DENEME_PAKETI } from '@/mantik/dilPaketleri';
import { YEDEK_TABLOLARI } from '@/mantik/yedek';

import { atlaYaz, cevapYaz, kelimeler, kelimeyiSifirla, paketiEkle } from '../dil';
import { gocleriUygula } from '../gocler';
import { kapiOlustur, okuyucuOlustur, type Kapi, type Okuyucu } from '../kapi';
import { yayinOlustur } from '../yayin';
import { sqljsVeriTabani } from './sqljsVeriTabani';

let kapi: Kapi;
let oku: Okuyucu;
let sayac = 0;
const idUret = () => `d${++sayac}`;
const BUGUN = '2026-12-08';

beforeEach(async () => {
  const db = await sqljsVeriTabani();
  await gocleriUygula(db);
  kapi = kapiOlustur(db, yayinOlustur());
  oku = okuyucuOlustur(db);
  sayac = 0;
});

describe('Dil kelimeleri (P-138)', () => {
  it('paket eklenir, aynı kelime ikinci kez eklenmez; sıra sürer', async () => {
    expect(await paketiEkle(kapi, paketOku(DENEME_PAKETI), BUGUN, idUret)).toEqual({ eklenen: 30, atlanan: 0 });
    const ikinci = paketOku('#rites-dil ru | Ek\nмолоко | süt\nкни́га | kitap | isim | d');
    expect(await paketiEkle(kapi, ikinci, BUGUN, idUret)).toEqual({ eklenen: 1, atlanan: 1 });
    const hepsi = await kelimeler(oku, 'ru');
    expect(hepsi).toHaveLength(31);
    expect(hepsi[30]).toMatchObject({ kelime: 'кни́га', paket: 'Ek', sira: 31, sonraki: null });
  });

  it('boşluk doldurma: ipucu ve konu saklanır, aynı cümle iki kez eklenmez (P-144)', async () => {
    const cumle = {
      kelime: 'Москве́',
      anlam: "Moskova'da yaşıyorum.",
      tur: 'cumle',
      cins: '',
      ornek: 'Я живу́ в ___.',
      ornekAnlam: "Moskova'da yaşıyorum.",
      not: '',
      ipucu: 'Москва́',
      konu: 'Yer',
    };
    const paket = {
      dil: 'ru' as const,
      ad: 'Hâl 1',
      kelimeler: [cumle, { ...cumle, kelime: 'до́ме', ornek: 'Он в ___.' }],
      hatalar: [],
    };
    expect(await paketiEkle(kapi, paket, BUGUN, idUret)).toEqual({ eklenen: 2, atlanan: 0 });
    expect(await paketiEkle(kapi, paket, BUGUN, idUret)).toEqual({ eklenen: 0, atlanan: 2 });
    expect((await kelimeler(oku, 'ru'))[0]).toMatchObject({ tur: 'cumle', ipucu: 'Москва́', konu: 'Yer' });
  });

  it('cevap yazılır, sıfırlanır; tablo yedeğe girer', async () => {
    await paketiEkle(kapi, paketOku('дом | ev'), BUGUN, idUret);
    const [k] = await kelimeler(oku, 'ru');
    await cevapYaz(kapi, oku, k!.id, true, BUGUN);
    expect((await kelimeler(oku, 'ru'))[0]).toMatchObject({ aralik: 3, sonraki: '2026-12-11', ilk: BUGUN });
    // P-142: yazım ayrı takvim.
    await cevapYaz(kapi, oku, k!.id, false, BUGUN, 'yazim');
    expect((await kelimeler(oku, 'ru'))[0]).toMatchObject({ aralik: 3, yazim: { aralik: 0, hata: 1, sonraki: BUGUN } });
    await atlaYaz(kapi, oku, k!.id, BUGUN);
    // P-145: dinlemenin takvimi.
    await cevapYaz(kapi, oku, k!.id, true, BUGUN, 'dinleme');
    expect((await kelimeler(oku, 'ru'))[0]!.dinleme).toMatchObject({ aralik: 3, sonraki: '2026-12-11' });
    expect((await kelimeler(oku, 'ru'))[0]!.yazim).toMatchObject({ hata: 1, sonraki: '2026-12-11' });
    await kelimeyiSifirla(kapi, k!.id);
    expect((await kelimeler(oku, 'ru'))[0]).toMatchObject({
      aralik: 0,
      sonraki: null,
      ilk: null,
      gorulme: 0,
      yazim: { gorulme: 0, sonraki: null },
      dinleme: { gorulme: 0, sonraki: null },
    });
    expect(YEDEK_TABLOLARI).toContain('dil_kelime');
  });
});
