// Dil öğrenimi kelimeleri (P-138; `mantik/dil.ts`). Tablo: dil_kelime (göç 34).

import { cevapla, sade, type DilKodu, type Kelime, type Paket } from '@/mantik/dil';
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
  gorulme: number;
  hata: number;
  aralik: number;
  sonraki: string | null;
  ilk: string | null;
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
    gorulme: s.gorulme,
    hata: s.hata,
    aralik: s.aralik,
    sonraki: s.sonraki as Gun | null,
    ilk: s.ilk as Gun | null,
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

/** Paketteki kelimeleri ekler; zaten olanları atlar. Eklenen ve atlanan sayısı döner. */
export async function paketiEkle(
  kapi: Kapi,
  paket: Paket,
  bugun: Gun,
  idUret: () => string,
): Promise<{ eklenen: number; atlanan: number }> {
  let eklenen = 0;
  let atlanan = 0;
  await kapi.yaz(['dil'], async (y) => {
    const son = await y.ilk<{ s: number | null }>('SELECT MAX(sira) AS s FROM dil_kelime WHERE dil = ?', [paket.dil]);
    let sira = son?.s ?? 0;
    for (const k of paket.kelimeler) {
      const var_ = await y.ilk<{ id: string }>('SELECT id FROM dil_kelime WHERE dil = ? AND sade = ?', [
        paket.dil,
        sade(k.kelime),
      ]);
      if (var_) {
        atlanan++;
        continue;
      }
      sira++;
      await y.calistir(
        `INSERT INTO dil_kelime (id, dil, paket, sira, kelime, sade, anlam, tur, cins, ornek, ornek_anlam, not_metni, eklendi)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          idUret(),
          paket.dil,
          paket.ad,
          sira,
          k.kelime,
          sade(k.kelime),
          k.anlam,
          k.tur,
          k.cins,
          k.ornek,
          k.ornekAnlam,
          k.not,
          bugun,
        ],
      );
      eklenen++;
    }
  });
  return { eklenen, atlanan };
}

/** Kartın cevabını yazar (Biliyorum / Tekrar). */
export async function cevapYaz(kapi: Kapi, oku: Okuyucu, id: string, biliyorum: boolean, bugun: Gun): Promise<void> {
  const k = await kelime(oku, id);
  if (!k) return;
  const yeni = cevapla(k, biliyorum, bugun);
  await kapi.yaz(['dil'], (y) =>
    y.calistir('UPDATE dil_kelime SET gorulme = ?, hata = ?, aralik = ?, sonraki = ?, ilk = ? WHERE id = ?', [
      yeni.gorulme,
      yeni.hata,
      yeni.aralik,
      yeni.sonraki,
      yeni.ilk,
      id,
    ]),
  );
}

/** Kelimeyi sıfırlar: hiç çalışılmamış gibi (Kelimelerim'de "Baştan öğren"). */
export function kelimeyiSifirla(kapi: Kapi, id: string): Promise<void> {
  return kapi.yaz(['dil'], (y) =>
    y.calistir('UPDATE dil_kelime SET gorulme = 0, hata = 0, aralik = 0, sonraki = NULL, ilk = NULL WHERE id = ?', [
      id,
    ]),
  );
}

export function kelimeyiSil(kapi: Kapi, id: string): Promise<void> {
  return kapi.yaz(['dil'], (y) => y.calistir('DELETE FROM dil_kelime WHERE id = ?', [id]));
}
