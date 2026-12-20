// Dil öğrenimi kelimeleri (P-138; `mantik/dil.ts`). Tablo: dil_kelime (göç 34).

import {
  anahtar,
  atla,
  cevapla,
  izAlanlari,
  type DilKodu,
  type Iz,
  type Kelime,
  type Paket,
  type TekrarAlanlari,
} from '@/mantik/dil';
import type { Gun } from '@/mantik/tarih';

import type { Kapi, Okuyucu } from './kapi';

interface Satir {
  id: string;
  dil: string;
  paket: string;
  sira: number;
  kelime: string;
  anlam: string;
  tur: string;
  cins: string;
  ornek: string;
  ornek_anlam: string;
  not_metni: string;
  ipucu: string | null;
  konu: string | null;
  gorulme: number;
  hata: number;
  aralik: number;
  sonraki: string | null;
  ilk: string | null;
  y_gorulme: number;
  y_hata: number;
  y_aralik: number;
  y_sonraki: string | null;
  y_ilk: string | null;
  d_gorulme: number;
  d_hata: number;
  d_aralik: number;
  d_sonraki: string | null;
  d_ilk: string | null;
  yildiz: number | null;
  seviye: string | null;
}

function satirdan(s: Satir): Kelime {
  return {
    id: s.id,
    dil: s.dil as DilKodu,
    paket: s.paket,
    sira: s.sira,
    kelime: s.kelime,
    anlam: s.anlam,
    tur: s.tur,
    cins: s.cins,
    ornek: s.ornek,
    ornekAnlam: s.ornek_anlam,
    not: s.not_metni,
    ipucu: s.ipucu ?? '',
    konu: s.konu ?? '',
    gorulme: s.gorulme,
    hata: s.hata,
    aralik: s.aralik,
    sonraki: s.sonraki as Gun | null,
    ilk: s.ilk as Gun | null,
    yazim: {
      gorulme: s.y_gorulme ?? 0,
      hata: s.y_hata ?? 0,
      aralik: s.y_aralik ?? 0,
      sonraki: (s.y_sonraki ?? null) as Gun | null,
      ilk: (s.y_ilk ?? null) as Gun | null,
    },
    dinleme: {
      gorulme: s.d_gorulme ?? 0,
      hata: s.d_hata ?? 0,
      aralik: s.d_aralik ?? 0,
      sonraki: (s.d_sonraki ?? null) as Gun | null,
      ilk: (s.d_ilk ?? null) as Gun | null,
    },
    yildiz: s.yildiz === 1,
    seviye: s.seviye ?? '',
  };
}

export async function kelimeler(oku: Okuyucu, dil: DilKodu): Promise<Kelime[]> {
  const satirlar = await oku.hepsi<Satir>('SELECT * FROM dil_kelime WHERE dil = ? ORDER BY sira', [dil]);
  return satirlar.map(satirdan);
}

export async function kelime(oku: Okuyucu, id: string): Promise<Kelime | null> {
  const s = await oku.ilk<Satir>('SELECT * FROM dil_kelime WHERE id = ?', [id]);
  return s ? satirdan(s) : null;
}

/**
 * Paketteki kelimeleri ekler; zaten olanları atlar. Eklenen ve atlanan sayısı döner.
 * P-147: `guncelle` ile zaten olan kelimenin bilgisi (anlam, tür, örnek, konu…) paketteki ile
 * değişir (sunucudaki içerik düzeltilince); yıldızı ve paketi kalır.
 */
export async function paketiEkle(
  kapi: Kapi,
  paket: Paket,
  bugun: Gun,
  idUret: () => string,
  guncelle = false,
): Promise<{ eklenen: number; atlanan: number }> {
  let eklenen = 0;
  let atlanan = 0;
  await kapi.yaz(['dil'], async (y) => {
    const son = await y.ilk<{ s: number | null }>('SELECT MAX(sira) AS s FROM dil_kelime WHERE dil = ?', [paket.dil]);
    let sira = son?.s ?? 0;
    for (const k of paket.kelimeler) {
      const var_ = await y.ilk<{ id: string }>('SELECT id FROM dil_kelime WHERE dil = ? AND sade = ?', [
        paket.dil,
        anahtar(k),
      ]);
      if (var_) {
        atlanan++;
        if (guncelle)
          await y.calistir(
            'UPDATE dil_kelime SET kelime = ?, anlam = ?, tur = ?, cins = ?, ornek = ?, ornek_anlam = ?, not_metni = ?, ipucu = ?, konu = ?, seviye = ? WHERE id = ?',
            [
              k.kelime,
              k.anlam,
              k.tur,
              k.cins,
              k.ornek,
              k.ornekAnlam,
              k.not,
              k.ipucu ?? '',
              k.konu ?? '',
              paket.seviye ?? '',
              var_.id,
            ],
          );
        continue;
      }
      sira++;
      await y.calistir(
        `INSERT INTO dil_kelime (id, dil, paket, sira, kelime, sade, anlam, tur, cins, ornek, ornek_anlam, not_metni, eklendi, ipucu, konu, seviye)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          idUret(),
          paket.dil,
          paket.ad,
          sira,
          k.kelime,
          anahtar(k),
          k.anlam,
          k.tur,
          k.cins,
          k.ornek,
          k.ornekAnlam,
          k.not,
          bugun,
          k.ipucu ?? '',
          k.konu ?? '',
          paket.seviye ?? '',
        ],
      );
      eklenen++;
    }
  });
  return { eklenen, atlanan };
}

function izYaz(kapi: Kapi, id: string, iz: Iz, a: TekrarAlanlari): Promise<void> {
  const on = iz === 'anlam' ? '' : iz === 'yazim' ? 'y_' : 'd_';
  return kapi.yaz(['dil'], (y) =>
    y.calistir(
      `UPDATE dil_kelime SET ${on}gorulme = ?, ${on}hata = ?, ${on}aralik = ?, ${on}sonraki = ?, ${on}ilk = ? WHERE id = ?`,
      [a.gorulme, a.hata, a.aralik, a.sonraki, a.ilk, id],
    ),
  );
}

/** Kartın cevabını yazar (Biliyorum / Tekrar); P-142: anlamın ya da yazımın takvimine. */
export async function cevapYaz(
  kapi: Kapi,
  oku: Okuyucu,
  id: string,
  biliyorum: boolean,
  bugun: Gun,
  iz: Iz = 'anlam',
): Promise<void> {
  const k = await kelime(oku, id);
  if (!k) return;
  await izYaz(kapi, id, iz, cevapla(izAlanlari(k, iz), biliyorum, bugun));
}

/** P-142: yazımda "Atla": birkaç gün sonra yeniden sorulur, denenmiş sayılmaz. */
export async function atlaYaz(kapi: Kapi, oku: Okuyucu, id: string, bugun: Gun): Promise<void> {
  const k = await kelime(oku, id);
  if (!k) return;
  await izYaz(kapi, id, 'yazim', atla(k.yazim, bugun));
}

/** Kelimeyi sıfırlar: hiç çalışılmamış gibi (Kelimelerim'de "Baştan öğren"). */
export function kelimeyiSifirla(kapi: Kapi, id: string): Promise<void> {
  return kapi.yaz(['dil'], (y) =>
    y.calistir(
      'UPDATE dil_kelime SET gorulme = 0, hata = 0, aralik = 0, sonraki = NULL, ilk = NULL, y_gorulme = 0, y_hata = 0, y_aralik = 0, y_sonraki = NULL, y_ilk = NULL, d_gorulme = 0, d_hata = 0, d_aralik = 0, d_sonraki = NULL, d_ilk = NULL WHERE id = ?',
      [id],
    ),
  );
}

export function kelimeyiSil(kapi: Kapi, id: string): Promise<void> {
  return kapi.yaz(['dil'], (y) => y.calistir('DELETE FROM dil_kelime WHERE id = ?', [id]));
}

/** P-147: Sözlük'te yıldız. */
export function yildizYaz(kapi: Kapi, id: string, yildiz: boolean): Promise<void> {
  return kapi.yaz(['dil'], (y) => y.calistir('UPDATE dil_kelime SET yildiz = ? WHERE id = ?', [yildiz ? 1 : 0, id]));
}
