// Rusça (P-138; `docs/dil-ogrenimi.md`): Programlar → Rusça. Bugünkü kartlar, dinle-anla, dağarcık
// (Bildiğim · Öğreniyorum · Yeni), türe göre bildiklerin, gramer konuları ve ayarlar. P-146: paket
// ekleme / paylaşma yok; sunucudaki paketler tek bir A1 müfredatı gibi kendiliğinden kurulur ve
// sunucuda değişince yenisi iner. Oturum açıksa ilerleme kişinin kendi sunucu satırlarına yazılır.

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AltSayfa } from '@/bilesen/AltSayfa';
import { RusYazi } from '@/bilesen/dil/RusYazi';
import { Dugme } from '@/bilesen/Dugme';
import { EkranKabi } from '@/bilesen/EkranKabi';
import { useKisaMesaj } from '@/bilesen/KisaMesaj';
import { AcKapa, Bolum, SecenekHapi } from '@/bilesen/Secim';
import { olcu, renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import {
  bugunkuKartlar,
  bugunMetni,
  GRUP_ADI,
  GRUPLAR,
  grupSayilari,
  konuDagilimi,
  cumleMi,
  dinlemeSayilari,
  dinlenebilirMi,
  type TurSatiri,
  turDagilimi,
  fiilCiftleri,
  izGorunumu,
  kurulacakPaketler,
  GUNLUK_YENI_SECENEKLERI,
  gunlukYeniMetni,
  VARSAYILAN_GUNLUK_YENI,
  type DilKodu,
  type Kelime,
} from '@/mantik/dil';
import { dilPaketleri, ilerlemeYaz, paketIndir, type SunucuPaketi } from '@/sunucu/dil';
import { sunucu } from '@/sunucu/istemci';
import { useOturum } from '@/sunucu/oturum';
import { useSunucu } from '@/sunucu/useSunucu';
import { ayarOku, ayarYaz } from '@/veri/ayar';
import { kelimeler, paketiEkle } from '@/veri/dil';
import { useAyar, useSorgu } from '@/veri/kancalar';
import { yeniKimlik } from '@/veri/kimlik';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const DIL: DilKodu = 'ru';
/** İlerleme değişince sunucuya yazmadan önce bekleme (çalışırken her cevapta gitmesin). */
const ESITLEME_BEKLEMESI = 4000;
/** Son gönderilen dağarcığın imzası (ekran yeniden açılınca aynısı gitmesin). */
let sonImza = '';

function imza(kelimeler: readonly Kelime[]): string {
  return kelimeler
    .map(
      (k) =>
        `${k.id}:${k.aralik}:${k.hata}:${k.sonraki ?? ''}:${k.yazim.aralik}:${k.yazim.hata}:${k.yazim.sonraki ?? ''}:${k.dinleme.aralik}:${k.dinleme.sonraki ?? ''}`,
    )
    .join('|');
}

/** P-139: oturum açıksa dağarcık değişince ilerleme sunucuya yazılır. */
function useIlerlemeEsitleme(kelimelerListesi: readonly Kelime[] | undefined) {
  const oturum = useOturum();
  const acik = oturum.durum === 'var';
  const simdiki = kelimelerListesi ? imza(kelimelerListesi) : null;
  useEffect(() => {
    if (!acik || simdiki === null || simdiki === sonImza || !kelimelerListesi) return;
    const zaman = setTimeout(() => {
      ilerlemeYaz(DIL, kelimelerListesi).then(
        () => {
          sonImza = simdiki;
        },
        (e: unknown) => console.warn('Dil ilerlemesi yazılamadı', e),
      );
    }, ESITLEME_BEKLEMESI);
    return () => clearTimeout(zaman);
    // imza değişince yeniden kurulur; liste aynı imzayla yeniden gelirse beklemez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, simdiki]);
}

/**
 * P-146: sunucudaki paketleri (sırasıyla) kurar; kurulmamış ya da sunucuda değişmiş olanları.
 * Kelimeler eklenir, var olanlar atlanır; gramer kuralı ayara yazılır. Sonuç: kuruluyor mu, hata var mı.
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
          const { eklenen } = await paketiEkle(kapi, paket, bugun, yeniKimlik);
          // İlk kurulumda değil, sonradan yeni kartlar gelince haber ver.
          if (eklenen > 0 && ilkKurulumDegil) {
            kisaMesaj(`${p.ad}: ${eklenen} yeni ${p.tur === 'cumle' ? 'cümle' : 'kelime'} geldi.`);
          }
          // Ayarı her paketten sonra güncel okuyarak yaz (araya başka yazma girerse kaybolmasın).
          if (p.kural) {
            const kurallar = (await ayarOku(oku, 'dil_kurallar')) ?? {};
            await ayarYaz(kapi, 'dil_kurallar', { ...kurallar, [p.ad]: p.kural });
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

/** Bir satır: ad, bildiğin / toplam ve çubuk. */
function OranSatiri({ s, ek, onPress }: { s: TurSatiri; ek?: string; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={stiller.turSatiri}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${s.ad}: ${s.toplam} içinden ${s.bildigim} tanesini biliyorsun`}
    >
      <View style={stiller.turUst}>
        <Yazi style={stiller.esnek}>{s.ad}</Yazi>
        <Yazi tur="ikincil">{`${s.bildigim} / ${s.toplam}`}</Yazi>
        {onPress && <Ionicons name="book-outline" size={18} color={renk.ana} />}
      </View>
      <View style={stiller.cubuk}>
        <View style={[stiller.cubukDolu, { width: `${Math.round((100 * s.bildigim) / s.toplam)}%` }]} />
      </View>
      {!!ek && <Yazi tur="etiket">{ek}</Yazi>}
    </Pressable>
  );
}

export default function Rusca() {
  const { kapi } = useVeri();
  const bugun = useBugun();
  const liste = useSorgu(['dil'], (o) => kelimeler(o, DIL), []);
  const gunlukYeni = useAyar('dil_gunluk_yeni').veri ?? VARSAYILAN_GUNLUK_YENI;
  const sunucuPaketleri = useSunucu(sunucu ? () => dilPaketleri(DIL) : null, 'dil-paketleri');
  const kurulum = usePaketKurulumu(sunucuPaketleri);
  useIlerlemeEsitleme(liste.veri);

  const hepsi = liste.veri ?? [];
  // P-145: yazma yeniden seçenek; kapalıyken anlamın takvimi. Dinle-anla ayrı.
  const yazma = useAyar('dil_yazma').veri === true;
  const bugunku = bugunkuKartlar(
    hepsi.map((k) => izGorunumu(k, yazma ? 'yazim' : 'anlam')),
    bugun,
    gunlukYeni,
  );
  const dinlenecek = bugunkuKartlar(
    hepsi.filter(dinlenebilirMi).map((k) => izGorunumu(k, 'dinleme')),
    bugun,
    gunlukYeni,
  );
  const dinlemeSayisi = dinlemeSayilari(hepsi);
  const sayilar = grupSayilari(hepsi);
  const turler = turDagilimi(hepsi);
  const ciftler = fiilCiftleri(hepsi);
  const konular = konuDagilimi(hepsi);
  const kurallar = useAyar('dil_kurallar').veri ?? {};
  const [kuralAcik, setKuralAcik] = useState<{ baslik: string; metin: string } | null>(null);
  const konununKurali = (konu: string) => {
    const k = hepsi.find((x) => cumleMi(x) && (x.konu || x.paket) === konu);
    return k ? kurallar[k.paket] : undefined;
  };

  return (
    <EkranKabi geri="Programlar" baslik="Rusça" altBaslik="A1 düzeyi: kelime, dinleme ve gramer kartları.">
      {!liste.yukleniyor && hepsi.length === 0 && (
        <Bolum style={stiller.bolum}>
          <Yazi>
            Kart açılınca kelimeyi dinlersin, sonra görürsün: anlamı, türü, örnek cümlesi. Bildiklerin seyrek,
            bilmediklerin sık gelir.
          </Yazi>
          {kurulum.hata && !kurulum.kuruluyor ? (
            <>
              <Yazi tur="ikincil">Kelimeler indirilemedi; internet bağlantısını denetleyip yeniden dene.</Yazi>
              <Dugme tur="ana" etiket="Yeniden dene" onPress={() => void sunucuPaketleri.yenile()} />
            </>
          ) : (
            <Yazi tur="ikincil">Kelimeler hazırlanıyor…</Yazi>
          )}
        </Bolum>
      )}

      {hepsi.length > 0 && (
        <>
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi">{yazma ? 'Bugün · kelimeler (yazarak)' : 'Bugün · kelimeler'}</Yazi>
            <Yazi tur="bolumBasligi">{bugunMetni(bugunku)}</Yazi>
            <Dugme
              tur="ana"
              etiket="Kelime çalış"
              pasif={bugunku.length === 0}
              onPress={() => router.push('/dil/calis')}
            />
          </Bolum>

          {/* P-145: dinle-anla: bilinen kelimelerin örnek cümleleri yazısız. */}
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi">Dinle ve anla</Yazi>
            <Yazi tur="bolumBasligi">
              {dinlemeSayisi.toplam === 0 ? 'Kelime öğrendikçe cümleler gelir' : bugunMetni(dinlenecek)}
            </Yazi>
            {dinlemeSayisi.toplam > 0 && (
              <Yazi tur="ikincil">{`Anladığın cümleler: ${dinlemeSayisi.anladigim} / ${dinlemeSayisi.toplam}`}</Yazi>
            )}
            <Dugme
              tur="ikincil"
              etiket="Dinleyerek çalış"
              pasif={dinlenecek.length === 0}
              onPress={() => router.push('/dil/calis?mod=dinle')}
            />
          </Bolum>

          <Pressable
            onPress={() => router.push('/yasam/dil/kelimeler')}
            accessibilityRole="button"
            accessibilityLabel={`Kelimelerim: ${GRUPLAR.map((g) => `${GRUP_ADI[g]} ${sayilar[g]}`).join(', ')}`}
            style={({ pressed }) => [stiller.dagarcik, pressed && { opacity: 0.75 }]}
          >
            <View style={stiller.dagarcikBaslik}>
              <Yazi
                tur="kartBasligi"
                style={stiller.esnek}
              >{`Kelimelerim (${GRUPLAR.reduce((t, g) => t + sayilar[g], 0)})`}</Yazi>
              <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
            </View>
            <View style={stiller.sayilar}>
              {GRUPLAR.map((g) => (
                <View key={g} style={stiller.sayi}>
                  <Yazi tur="bolumBasligi" renk={g === 'bildigim' ? renk.ana : renk.yazi}>
                    {String(sayilar[g])}
                  </Yazi>
                  <Yazi tur="etiket" style={stiller.ortala}>
                    {GRUP_ADI[g]}
                  </Yazi>
                </View>
              ))}
            </View>
          </Pressable>

          {/* P-143: türe göre bildiklerin. */}
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi" accessibilityRole="header">
              Türe göre bildiklerin
            </Yazi>
            {turler.map((s) => (
              <OranSatiri
                key={s.ad}
                s={s}
                ek={
                  s.ad === 'Fiil' && ciftler.toplam > 0
                    ? `Tamamlanmış / süren çifti olan fiiller: ${ciftler.bildigim} / ${ciftler.toplam}`
                    : undefined
                }
              />
            ))}
          </Bolum>

          {/* P-144: gramer (boşluk doldurma) konuları; dokununca kuralı. */}
          {konular.length > 0 && (
            <Bolum style={stiller.bolum}>
              <Yazi tur="kutuBasligi" accessibilityRole="header">
                Gramer
              </Yazi>
              {konular.map((s) => {
                const kural = konununKurali(s.ad);
                return (
                  <OranSatiri
                    key={s.ad}
                    s={s}
                    onPress={kural ? () => setKuralAcik({ baslik: s.ad, metin: kural }) : undefined}
                  />
                );
              })}
            </Bolum>
          )}

          <Bolum style={stiller.bolum}>
            <View style={stiller.ayarSatiri}>
              <View style={stiller.esnek}>
                <Yazi kalinlik="yariKalin">Yazarak çalış</Yazi>
                <Yazi tur="ikincil">Kelimeyi dinledikten sonra klavyeyle yaz; doğruysa biliyorsun.</Yazi>
              </View>
              <AcKapa acik={yazma} etiket="Yazarak çalış" onDegis={(a) => void ayarYaz(kapi, 'dil_yazma', a)} />
            </View>
            <Yazi kalinlik="yariKalin">Günde yeni kelime</Yazi>
            <View style={stiller.cipler}>
              {GUNLUK_YENI_SECENEKLERI.map((n) => (
                <SecenekHapi
                  key={n}
                  etiket={gunlukYeniMetni(n)}
                  secili={gunlukYeni === n}
                  onPress={() => void ayarYaz(kapi, 'dil_gunluk_yeni', n)}
                />
              ))}
            </View>
          </Bolum>
        </>
      )}

      <AltSayfa gorunur={!!kuralAcik} onKapat={() => setKuralAcik(null)} baslik={kuralAcik?.baslik} sagKapat="Kapat">
        <View style={stiller.sayfa}>
          <RusYazi boyut={17} selectable>
            {kuralAcik?.metin}
          </RusYazi>
        </View>
      </AltSayfa>
    </EkranKabi>
  );
}

const stiller = StyleSheet.create({
  bolum: { gap: 12 },
  dagarcik: {
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.kart,
    padding: olcu.kartIci,
    gap: 12,
  },
  dagarcikBaslik: { flexDirection: 'row', alignItems: 'center' },
  sayilar: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  sayi: { flex: 1, alignItems: 'center', gap: 2 },
  cipler: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  sayfa: { gap: 12, paddingBottom: 16 },
  ortala: { textAlign: 'center' },
  ayarSatiri: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  turSatiri: { gap: 4 },
  turUst: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cubuk: { height: 8, borderRadius: 4, backgroundColor: renk.cizgi, overflow: 'hidden' },
  cubukDolu: { height: 8, borderRadius: 4, backgroundColor: renk.ana },
  esnek: { flex: 1 },
});
