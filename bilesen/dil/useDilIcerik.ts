// Dil içeriğinin eşitlenmesi (Rusça ekranı açıkken):
// - P-146: sunucudaki kelime paketleri kendiliğinden kurulur; P-147: değişen kelimenin bilgisi de güncellenir.
// - P-147: üniteler (bilgi kartı ve alıştırmalar) iner; bitip bitmedikleri telefonda kalır.
// - P-139: oturum açıksa dağarcık (P-147: yıldızlar) kişinin kendi sunucu satırlarına yazılır.

import { useEffect, useRef, useState } from 'react';

import { useKisaMesaj } from '@/bilesen/KisaMesaj';
import { kurulacakPaketler, type DilKodu, type Kelime } from '@/mantik/dil';
import { dilPaketleri, dilUniteleri, ilerlemeYaz, paketIndir, type SunucuPaketi } from '@/sunucu/dil';
import { sunucu } from '@/sunucu/istemci';
import { useOturum } from '@/sunucu/oturum';
import { useSunucu } from '@/sunucu/useSunucu';
import { ayarOku, ayarYaz } from '@/veri/ayar';
import { paketiEkle } from '@/veri/dil';
import { uniteleriEsitle } from '@/veri/dilKurs';
import { useAyar } from '@/veri/kancalar';
import { yeniKimlik } from '@/veri/kimlik';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

/** İlerleme değişince sunucuya yazmadan önce bekleme. */
const ESITLEME_BEKLEMESI = 4000;
/** Dil başına son gönderilen dağarcığın imzası (ekran yeniden açılınca aynısı gitmesin). */
const sonImza: Partial<Record<DilKodu, string>> = {};

function imza(kelimeler: readonly Kelime[]): string {
  return kelimeler.map((k) => `${k.id}:${k.yildiz ? 1 : 0}`).join('|');
}

/** P-139: oturum açıksa dağarcık değişince (kelime eklenince, yıldız değişince) sunucuya yazılır. */
export function useIlerlemeEsitleme(dil: DilKodu, kelimelerListesi: readonly Kelime[] | undefined) {
  const oturum = useOturum();
  const acik = oturum.durum === 'var';
  const simdiki = kelimelerListesi ? imza(kelimelerListesi) : null;
  useEffect(() => {
    if (!acik || simdiki === null || simdiki === sonImza[dil] || !kelimelerListesi) return;
    const zaman = setTimeout(() => {
      ilerlemeYaz(dil, kelimelerListesi).then(
        () => {
          sonImza[dil] = simdiki;
        },
        (e: unknown) => console.warn('Dil ilerlemesi yazılamadı', e),
      );
    }, ESITLEME_BEKLEMESI);
    return () => clearTimeout(zaman);
    // imza değişince yeniden kurulur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, simdiki, dil]);
}

/**
 * P-146: sunucudaki paketleri (sırasıyla) kurar: kurulmamış ya da sunucuda değişmiş olanları.
 * Yeni kelimeler eklenir; var olanların bilgisi güncellenir (P-147). Sonuç: kuruluyor mu, hata var mı.
 */
function usePaketKurulumu(paketler: { veri: SunucuPaketi[] | null; hata: boolean }) {
  const { kapi, oku } = useVeri();
  const bugun = useBugun();
  const kisaMesaj = useKisaMesaj();
  const surumler = useAyar('dil_paket_surumleri');
  const [kuruluyor, setKuruluyor] = useState(false);
  const [hata, setHata] = useState(false);
  const calisiyor = useRef(false);
  const liste = paketler.veri;
  const eksik = liste && !surumler.yukleniyor ? kurulacakPaketler(liste, surumler.veri ?? {}) : [];
  const eksikImza = eksik.map((p) => `${p.id}@${p.guncelleme}`).join('|');

  useEffect(() => {
    if (!eksikImza || calisiyor.current) return;
    calisiyor.current = true;
    setKuruluyor(true);
    setHata(false);
    const ilkKurulumDegil = Object.keys(surumler.veri ?? {}).length > 0;
    void (async () => {
      try {
        for (const p of eksik) {
          const paket = await paketIndir(p);
          const { eklenen } = await paketiEkle(kapi, paket, bugun, yeniKimlik, true);
          // İlk kurulumda değil, sonradan yeni kelimeler gelince haber ver.
          if (eklenen > 0 && ilkKurulumDegil && p.tur !== 'cumle') {
            kisaMesaj(`Sözlüğe ${eklenen} yeni kelime geldi.`);
          }
          const simdiki = (await ayarOku(oku, 'dil_paket_surumleri')) ?? {};
          await ayarYaz(kapi, 'dil_paket_surumleri', { ...simdiki, [p.id]: p.guncelleme });
        }
      } catch (e) {
        console.warn('Dil paketi kurulamadı', e);
        setHata(true);
      } finally {
        calisiyor.current = false;
        setKuruluyor(false);
      }
    })();
    // eksik, imzasıyla temsil edilir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eksikImza]);

  return { kuruluyor, hata: hata || paketler.hata };
}

/** P-147: üniteleri sunucudakiyle eşitler (yeni / değişen yazılır, kalkan silinir). */
function useUniteKurulumu(
  dil: DilKodu,
  gelen: { veri: Awaited<ReturnType<typeof dilUniteleri>> | null; hata: boolean },
) {
  const { kapi } = useVeri();
  const [hata, setHata] = useState(false);
  const veri = gelen.veri;
  const imzasi = veri ? veri.map((u) => `${u.id}@${u.guncelleme}`).join('|') : null;
  useEffect(() => {
    if (!veri) return;
    uniteleriEsitle(kapi, dil, veri).then(
      () => setHata(false),
      (e: unknown) => {
        console.warn('Üniteler yazılamadı', e);
        setHata(true);
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imzasi]);
  return { hata: hata || gelen.hata };
}

/** Rusça ekranı: kelime paketleri ve üniteler sunucudan; sonuç ve "Yeniden dene". */
export function useDilIcerigi(dil: DilKodu) {
  const paketler = useSunucu(sunucu ? () => dilPaketleri(dil) : null, `dil-paketleri-${dil}`);
  const uniteListesi = useSunucu(sunucu ? () => dilUniteleri(dil) : null, `dil-uniteleri-${dil}`);
  const paket = usePaketKurulumu(paketler);
  const unite = useUniteKurulumu(dil, uniteListesi);
  return {
    kuruluyor: paket.kuruluyor || paketler.yukleniyor || uniteListesi.yukleniyor,
    hata: paket.hata || unite.hata,
    yenile: () => {
      void paketler.yenile();
      void uniteListesi.yenile();
    },
  };
}
