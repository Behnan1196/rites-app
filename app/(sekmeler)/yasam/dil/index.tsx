// Dil kursu (P-138; `docs/dil-ogrenimi.md`): Programlar → Rusça / İtalyanca (P-150, `?dil=it`). P-147: kurs düzeni; P-151: Konuşma konuları. Seviye (A1 · tamamlanan
// üniteler), üniteler (bilgi kartı ve alıştırmalar), Sözlük, Dinle ve anla. Kelime paketleri ve üniteler
// sunucudan kendiliğinden iner (P-146); oturum açıksa yıldızlar ve ünite sonuçları kişinin kendi
// sunucu satırlarına yazılır.

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { dinlemeListesiniKur } from '@/bilesen/dil/dinlemeListesi';
import { useDilIcerigi, useIlerlemeEsitleme } from '@/bilesen/dil/useDilIcerik';
import { Dugme } from '@/bilesen/Dugme';
import { EkranKabi } from '@/bilesen/EkranKabi';
import { Bolum } from '@/bilesen/Secim';
import { olcu, renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import { DIL_ADI, dilKodu, type DilKodu } from '@/mantik/dil';
import {
  dinlemeOgeleri,
  karistir,
  konusmaMi,
  kursUniteleri,
  SEVIYE_ADI,
  seviyeOzeti,
  siradakiUnite,
  sozlukKelimeleri,
  type Unite,
} from '@/mantik/dilKurs';
import { goreliTarih, type Gun } from '@/mantik/tarih';
import { kelimeler } from '@/veri/dil';
import { uniteler } from '@/veri/dilKurs';
import { useSorgu } from '@/veri/kancalar';
import { useBugun } from '@/veri/useBugun';

export default function DilEkrani() {
  const { dil } = useLocalSearchParams<{ dil?: string }>();
  const DIL = dilKodu(dil);
  const bugun = useBugun();
  const liste = useSorgu(['dil'], (o) => kelimeler(o, DIL), []);
  const uniteListesi = useSorgu(['dil'], (o) => uniteler(o, DIL), []);
  const icerik = useDilIcerigi(DIL);
  useIlerlemeEsitleme(DIL, liste.veri);

  const sozluk = sozlukKelimeleri(liste.veri ?? []);
  const yildizli = sozluk.filter((k) => k.yildiz).length;
  const hepsi = uniteListesi.veri ?? [];
  const kurs = kursUniteleri(hepsi);
  const konusmalar = hepsi.filter(konusmaMi);
  const seviyeler = [...new Set(kurs.map((u) => u.seviye))];
  const siradaki = siradakiUnite(hepsi);
  const bos = !liste.yukleniyor && !uniteListesi.yukleniyor && sozluk.length === 0 && hepsi.length === 0;

  const hepsiniDinle = () => {
    dinlemeListesiniKur(karistir(dinlemeOgeleri(sozluk)), 'Bütün sözlük');
    router.push(`/dil/calis?mod=dinle&dil=${DIL}`);
  };

  return (
    <EkranKabi geri="Programlar" baslik={DIL_ADI[DIL]} altBaslik="Kurs gibi: üniteler, sözlük, dinleme.">
      {bos && (
        <Bolum style={stiller.bolum}>
          {icerik.hata && !icerik.kuruluyor ? (
            <>
              <Yazi>Ders içeriği indirilemedi; internet bağlantısını denetleyip yeniden dene.</Yazi>
              <Dugme tur="ana" etiket="Yeniden dene" onPress={icerik.yenile} />
            </>
          ) : (
            <Yazi tur="ikincil">Ders içeriği hazırlanıyor…</Yazi>
          )}
        </Bolum>
      )}

      {seviyeler.map((seviye) => {
        const seviyeUniteleri = kurs.filter((u) => u.seviye === seviye);
        const ozet = seviyeOzeti(seviyeUniteleri);
        return (
          <View key={seviye} style={stiller.seviye}>
            <View style={stiller.seviyeBasi}>
              <Yazi tur="bolumBasligi" accessibilityRole="header">
                {SEVIYE_ADI[seviye] ?? seviye}
              </Yazi>
              <Yazi tur="ikincil">{`${ozet.tamam} / ${ozet.toplam} ünite tamamlandı`}</Yazi>
              <View style={stiller.cubuk}>
                <View
                  style={[
                    stiller.cubukDolu,
                    { width: `${ozet.toplam ? Math.round((100 * ozet.tamam) / ozet.toplam) : 0}%` },
                  ]}
                />
              </View>
            </View>
            {seviyeUniteleri.map((u) => (
              <UniteSatiri key={u.id} u={u} siradaki={siradaki?.id === u.id} bugun={bugun} dil={DIL} />
            ))}
          </View>
        );
      })}

      {konusmalar.length > 0 && (
        <View style={stiller.seviye}>
          <View style={stiller.seviyeBasi}>
            <Yazi tur="bolumBasligi" accessibilityRole="header">
              Konuşma
            </Yazi>
            <Yazi tur="ikincil">
              {`Günlük durumlar, öbür dille aynı konular · ${seviyeOzeti(konusmalar).tamam} / ${konusmalar.length} dinlendi`}
            </Yazi>
          </View>
          {konusmalar.map((u) => (
            <UniteSatiri key={u.id} u={u} siradaki={false} bugun={bugun} dil={DIL} />
          ))}
        </View>
      )}

      {sozluk.length > 0 && (
        <View style={stiller.seviye}>
          <Satir
            simge="book-outline"
            baslik="Sözlük"
            alt={[`${sozluk.length} kelime`, yildizli > 0 && `★ ${yildizli}`].filter(Boolean).join(' · ')}
            onPress={() => router.push(`/yasam/dil/kelimeler?dil=${DIL}`)}
          />
          <Satir
            simge="headset-outline"
            baslik="Dinle ve anla"
            alt="Sözlükteki örnek cümleler, yazısız"
            onPress={hepsiniDinle}
          />
        </View>
      )}
    </EkranKabi>
  );
}

function UniteSatiri({ u, siradaki, bugun, dil }: { u: Unite; siradaki: boolean; bugun: Gun; dil: DilKodu }) {
  const bitti = u.tamam !== null;
  const konusma = konusmaMi(u);
  const durum = bitti
    ? konusma
      ? `Dinlendi · ${goreliTarih(u.tamam ?? bugun, bugun)}`
      : `Tamamlandı · ${u.dogru}/${u.toplam} · ${goreliTarih(u.tamam ?? bugun, bugun)}`
    : siradaki
      ? 'Sıradaki'
      : '';
  return (
    <Pressable
      onPress={() => router.push(`/yasam/dil/unite/${u.id}?dil=${dil}`)}
      accessibilityRole="button"
      accessibilityLabel={`${konusma ? 'Konuşma' : 'Ünite'} ${u.sira}: ${u.baslik}. ${durum}`}
      style={({ pressed }) => [stiller.unite, siradaki && stiller.uniteSiradaki, pressed && { opacity: 0.75 }]}
    >
      <View style={[stiller.numara, bitti && stiller.numaraBitti]}>
        {bitti ? (
          <Ionicons name="checkmark" size={22} color={renk.yuzey} />
        ) : (
          <Yazi kalinlik="kalin" renk={renk.ana}>
            {String(u.sira)}
          </Yazi>
        )}
      </View>
      <View style={stiller.esnek}>
        <Yazi tur="kartBasligi">{u.baslik}</Yazi>
        {!!u.ozet && (
          <Yazi tur="ikincil" numberOfLines={2}>
            {u.ozet}
          </Yazi>
        )}
        {!!durum && (
          <Yazi tur="etiket" renk={siradaki ? renk.vurguYazi : renk.ana} kalinlik="yariKalin">
            {durum}
          </Yazi>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
    </Pressable>
  );
}

function Satir({
  simge,
  baslik,
  alt,
  onPress,
}: {
  simge: keyof typeof Ionicons.glyphMap;
  baslik: string;
  alt: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${baslik}: ${alt}`}
      style={({ pressed }) => [stiller.unite, pressed && { opacity: 0.75 }]}
    >
      <View style={stiller.numara}>
        <Ionicons name={simge} size={22} color={renk.ana} />
      </View>
      <View style={stiller.esnek}>
        <Yazi tur="kartBasligi">{baslik}</Yazi>
        <Yazi tur="ikincil">{alt}</Yazi>
      </View>
      <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
    </Pressable>
  );
}

const stiller = StyleSheet.create({
  bolum: { gap: 12 },
  seviye: { gap: 8 },
  seviyeBasi: { gap: 6, marginBottom: 4 },
  cubuk: { height: 8, borderRadius: 4, backgroundColor: renk.cizgi, overflow: 'hidden' },
  cubukDolu: { height: 8, borderRadius: 4, backgroundColor: renk.ana },
  unite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.kart,
    padding: olcu.kartIci,
  },
  uniteSiradaki: { borderColor: renk.vurgu, borderWidth: 2 },
  numara: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: renk.anaAcik,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numaraBitti: { backgroundColor: renk.ana },
  esnek: { flex: 1, gap: 2 },
});
