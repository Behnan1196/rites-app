// Dil öğrenimi (P-139): kelime paketleri sunucudan iner (oturumsuz da; içerik, kişisel değil);
// ilerleme (hangi kelime ne durumda) oturum açıksa kişinin kendi satırlarına yazılır.

import { ilerlemeSatirlari, sunucuKelimesi, type DilKodu, type Kelime, type Paket } from '@/mantik/dil';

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
  return { dil: p.dil, ad: p.ad, kelimeler: (data ?? []).map(sunucuKelimesi), hatalar: [] };
}

/** Telefondaki dağarcığın tamamını yazar (telefonda olmayan sunucudan silinir). */
export async function ilerlemeYaz(dil: DilKodu, kelimeler: readonly Kelime[]): Promise<void> {
  const { error } = await sunucuGerekli().rpc('dil_ilerleme_yaz', {
    p_dil: dil,
    p_satirlar: ilerlemeSatirlari(kelimeler),
  });
  if (error) throw new Error(error.message);
}
