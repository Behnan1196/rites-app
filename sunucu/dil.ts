// Dil öğrenimi (P-139): kelime paketleri sunucudan iner (oturumsuz da; içerik, kişisel değil);
// ilerleme (hangi kelime ne durumda) oturum açıksa kişinin kendi satırlarına yazılır.

import { ilerlemeSatirlari, sunucuKelimesi, type DilKodu, type Kelime, type Paket } from '@/mantik/dil';
import { kelimeSeviyesi, type Alistirma, type AlistirmaTuru, type SunucuUnitesi } from '@/mantik/dilKurs';
import type { Gun } from '@/mantik/tarih';

import { sunucu, sunucuGerekli } from './istemci';

export interface SunucuPaketi {
  id: string;
  dil: DilKodu;
  ad: string;
  aciklama: string;
  sayi: number;
  /** P-144: 'kelime' ya da 'cumle' (boşluk doldurma). */
  tur: string;
  /** P-144: gramer paketinin kısa kuralı. */
  kural: string;
  /** P-146: paket sunucuda en son ne zaman değişti (telefon değişince yeniden kurar). */
  guncelleme: string;
}

export async function dilPaketleri(dil: DilKodu): Promise<SunucuPaketi[]> {
  if (!sunucu) return [];
  const { data, error } = await sunucu
    .from('dil_paket')
    .select('id, dil, ad, aciklama, sira, tur, kural, guncelleme, dil_paket_kelime(count)')
    .eq('dil', dil)
    .order('sira');
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({
    id: p.id as string,
    dil: p.dil as DilKodu,
    ad: p.ad as string,
    aciklama: (p.aciklama as string) ?? '',
    sayi: (p.dil_paket_kelime as { count: number }[] | null)?.[0]?.count ?? 0,
    tur: (p.tur as string) ?? 'kelime',
    kural: (p.kural as string) ?? '',
    guncelleme: (p.guncelleme as string) ?? '',
  }));
}

export async function paketIndir(p: SunucuPaketi): Promise<Paket> {
  const { data, error } = await sunucuGerekli()
    .from('dil_paket_kelime')
    .select('kelime, anlam, tur, cins, ornek, ornek_anlam, not_metni, ipucu, konu')
    .eq('paket', p.id)
    .order('sira');
  if (error) throw new Error(error.message);
  return {
    dil: p.dil,
    ad: p.ad,
    seviye: kelimeSeviyesi({ paket: p.id }),
    kelimeler: (data ?? []).map(sunucuKelimesi),
    hatalar: [],
  };
}

/** Telefondaki dağarcığın tamamını yazar (telefonda olmayan sunucudan silinir). */
export async function ilerlemeYaz(dil: DilKodu, kelimeler: readonly Kelime[]): Promise<void> {
  const { error } = await sunucuGerekli().rpc('dil_ilerleme_yaz', {
    p_dil: dil,
    p_satirlar: ilerlemeSatirlari(kelimeler),
  });
  if (error) throw new Error(error.message);
}

const TURLER: readonly AlistirmaTuru[] = ['bosluk', 'sec', 'dinle', 'kur'];

/** P-147: etkin üniteler ve alıştırmaları (oturumsuz da okunur). */
export async function dilUniteleri(dil: DilKodu): Promise<SunucuUnitesi[]> {
  if (!sunucu) return [];
  const { data, error } = await sunucu
    .from('dil_unite')
    .select(
      'id, dil, seviye, sira, baslik, ozet, kural, guncelleme, dil_alistirma(sira, tur, cumle, cevap, secenekler, ipucu, anlam)',
    )
    .eq('dil', dil)
    .order('sira');
  if (error) throw new Error(error.message);
  return (data ?? []).map((u) => {
    const ham = (u.dil_alistirma as Record<string, unknown>[] | null) ?? [];
    const alistirmalar: Alistirma[] = [...ham]
      .sort((a, b) => Number(a.sira) - Number(b.sira))
      .filter((a) => TURLER.includes(a.tur as AlistirmaTuru))
      .map((a) => ({
        tur: a.tur as AlistirmaTuru,
        cumle: String(a.cumle ?? ''),
        cevap: String(a.cevap ?? ''),
        secenekler: Array.isArray(a.secenekler) ? (a.secenekler as unknown[]).map(String) : [],
        ipucu: String(a.ipucu ?? ''),
        anlam: String(a.anlam ?? ''),
      }));
    return {
      id: u.id as string,
      dil: u.dil as DilKodu,
      seviye: (u.seviye as string) ?? 'A1',
      sira: (u.sira as number) ?? 0,
      baslik: (u.baslik as string) ?? '',
      ozet: (u.ozet as string) ?? '',
      kural: (u.kural as string) ?? '',
      guncelleme: (u.guncelleme as string) ?? '',
      alistirmalar,
    };
  });
}

/** P-147: ünitenin bitişi kişinin kendi satırına (Claude oradan okur). */
export async function uniteIlerlemesiYaz(unite: string, tamam: Gun, dogru: number, toplam: number): Promise<void> {
  const { error } = await sunucuGerekli().rpc('dil_unite_yaz', {
    p_unite: unite,
    p_tamam: tamam,
    p_dogru: dogru,
    p_toplam: toplam,
  });
  if (error) throw new Error(error.message);
}
