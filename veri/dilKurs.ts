// P-147: Rusça kursunun üniteleri (sunucudan iner, telefonda saklanır) ve bitip bitmedikleri.
// Tablo: dil_unite (göç 38). Alıştırmalar JSON olarak ünitenin satırında.

import type { DilKodu } from '@/mantik/dil';
import type { Alistirma, SunucuUnitesi, Unite } from '@/mantik/dilKurs';
import type { Gun } from '@/mantik/tarih';

import type { Kapi, Okuyucu } from './kapi';

interface Satir {
  id: string;
  dil: string;
  seviye: string;
  sira: number;
  baslik: string;
  ozet: string;
  kural: string;
  alistirmalar: string;
  guncelleme: string;
  tamam: string | null;
  dogru: number;
  toplam: number;
}

function alistirmalarOku(json: string): Alistirma[] {
  try {
    const d: unknown = JSON.parse(json);
    return Array.isArray(d) ? (d as Alistirma[]) : [];
  } catch {
    return [];
  }
}

function satirdan(s: Satir): Unite {
  return {
    id: s.id,
    dil: s.dil as DilKodu,
    seviye: s.seviye,
    sira: s.sira,
    baslik: s.baslik,
    ozet: s.ozet,
    kural: s.kural,
    guncelleme: s.guncelleme,
    alistirmalar: alistirmalarOku(s.alistirmalar),
    tamam: (s.tamam ?? null) as Gun | null,
    dogru: s.dogru,
    toplam: s.toplam,
  };
}

export async function uniteler(oku: Okuyucu, dil: DilKodu): Promise<Unite[]> {
  const satirlar = await oku.hepsi<Satir>('SELECT * FROM dil_unite WHERE dil = ? ORDER BY seviye, sira', [dil]);
  return satirlar.map(satirdan);
}

/**
 * Sunucudaki üniteleri yazar: yeni ya da değişmiş olanlar (guncelleme farklı) yazılır, bitip
 * bitmedikleri kalır; sunucuda artık olmayanlar silinir. Değişen ünite sayısı döner.
 */
export async function uniteleriEsitle(kapi: Kapi, dil: DilKodu, gelen: readonly SunucuUnitesi[]): Promise<number> {
  let degisen = 0;
  await kapi.yaz(['dil'], async (y) => {
    const var_ = await y.hepsi<{ id: string; guncelleme: string }>(
      'SELECT id, guncelleme FROM dil_unite WHERE dil = ?',
      [dil],
    );
    const eski = new Map(var_.map((v) => [v.id, v.guncelleme]));
    for (const u of gelen) {
      if (eski.get(u.id) === u.guncelleme) continue;
      degisen++;
      await y.calistir(
        `INSERT INTO dil_unite (id, dil, seviye, sira, baslik, ozet, kural, alistirmalar, guncelleme)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET dil = excluded.dil, seviye = excluded.seviye, sira = excluded.sira,
           baslik = excluded.baslik, ozet = excluded.ozet, kural = excluded.kural,
           alistirmalar = excluded.alistirmalar, guncelleme = excluded.guncelleme`,
        [u.id, dil, u.seviye, u.sira, u.baslik, u.ozet, u.kural, JSON.stringify(u.alistirmalar), u.guncelleme],
      );
    }
    const kalan = new Set(gelen.map((u) => u.id));
    for (const id of eski.keys()) {
      if (kalan.has(id)) continue;
      degisen++;
      await y.calistir('DELETE FROM dil_unite WHERE id = ?', [id]);
    }
  });
  return degisen;
}

/** Ünite bitti: gün ve sonuç. */
export function uniteSonucuYaz(kapi: Kapi, id: string, tamam: Gun, dogru: number, toplam: number): Promise<void> {
  return kapi.yaz(['dil'], (y) =>
    y.calistir('UPDATE dil_unite SET tamam = ?, dogru = ?, toplam = ? WHERE id = ?', [tamam, dogru, toplam, id]),
  );
}
