// Kelimelerim (P-138): bütün kelimeler durumlarına göre. Kelimeye dokununca ayrıntısı: dinle,
// "Baştan öğren" (hiç çalışılmamış gibi), "Sil".

import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AltSayfa } from '@/bilesen/AltSayfa';
import { RusYazi } from '@/bilesen/dil/RusYazi';
import { seslendir } from '@/bilesen/dil/seslendir';
import { Dugme } from '@/bilesen/Dugme';
import { EkranKabi } from '@/bilesen/EkranKabi';
import { renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import { DURUM_ADI, kelimeDurumu, turMetni, type DilKodu, type Kelime, type KelimeDurumu } from '@/mantik/dil';
import { goreliTarih } from '@/mantik/tarih';
import { kelimeler, kelimeyiSifirla, kelimeyiSil } from '@/veri/dil';
import { useSorgu } from '@/veri/kancalar';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const DIL: DilKodu = 'ru';
const DURUMLAR: KelimeDurumu[] = ['zor', 'ogreniyor', 'biliyor', 'yeni'];

export default function Kelimelerim() {
  const { kapi } = useVeri();
  const bugun = useBugun();
  const hepsi = useSorgu(['dil'], (o) => kelimeler(o, DIL), []).veri ?? [];
  const [acikId, setAcikId] = useState<string | null>(null);
  const [silOnayi, setSilOnayi] = useState(false);
  const acik = hepsi.find((k) => k.id === acikId) ?? null;

  const sonrakiMetni = (k: Kelime) =>
    k.sonraki === null ? '' : k.sonraki <= bugun ? 'bugün' : goreliTarih(k.sonraki, bugun);

  return (
    <EkranKabi geri="Rusça" baslik="Kelimelerim" altBaslik={`${hepsi.length} kelime`}>
      {DURUMLAR.map((d) => {
        const grup = hepsi.filter((k) => kelimeDurumu(k) === d);
        if (grup.length === 0) return null;
        return (
          <View key={d} style={stiller.grup}>
            <Yazi tur="bolumBasligi" accessibilityRole="header">{`${DURUM_ADI[d]} (${grup.length})`}</Yazi>
            {grup.map((k) => (
              <Pressable
                key={k.id}
                onPress={() => setAcikId(k.id)}
                accessibilityRole="button"
                accessibilityLabel={`${k.kelime}, ${k.anlam}`}
                style={({ pressed }) => [stiller.satir, pressed && { opacity: 0.7 }]}
              >
                <RusYazi boyut={19} kalin style={stiller.kelime} accessibilityLanguage="ru">
                  {k.kelime}
                </RusYazi>
                <Yazi tur="ikincil" style={stiller.esnek} numberOfLines={1}>
                  {k.anlam}
                </Yazi>
                {!!sonrakiMetni(k) && <Yazi tur="etiket">{sonrakiMetni(k)}</Yazi>}
              </Pressable>
            ))}
          </View>
        );
      })}

      <AltSayfa
        gorunur={!!acik}
        onKapat={() => {
          setAcikId(null);
          setSilOnayi(false);
        }}
        sagKapat="Kapat"
        onay={
          silOnayi && acik
            ? {
                baslik: `"${acik.kelime}" silinsin mi?`,
                aciklama: 'Bu kelimedeki ilerlemen de silinir.',
                secenekler: [
                  {
                    etiket: 'Sil',
                    tur: 'tehlike',
                    onPress: () => {
                      void kelimeyiSil(kapi, acik.id);
                      setSilOnayi(false);
                      setAcikId(null);
                    },
                  },
                  { etiket: 'Vazgeç', tur: 'yazi', onPress: () => setSilOnayi(false) },
                ],
              }
            : null
        }
      >
        {acik && (
          <View style={stiller.sayfa}>
            <View style={stiller.ustSatir}>
              <RusYazi boyut={34} kalin style={stiller.esnek} accessibilityLanguage="ru">
                {acik.kelime}
              </RusYazi>
              <Pressable
                onPress={() => seslendir(acik.kelime, DIL)}
                accessibilityRole="button"
                accessibilityLabel="Dinle"
                hitSlop={8}
              >
                <Ionicons name="volume-high" size={30} color={renk.ana} />
              </Pressable>
            </View>
            {!!turMetni(acik) && <Yazi tur="ikincil">{turMetni(acik)}</Yazi>}
            <Yazi tur="kartBasligi">{acik.anlam}</Yazi>
            {!!acik.ornek && (
              <Pressable onPress={() => seslendir(acik.ornek, DIL)} accessibilityRole="button">
                <RusYazi boyut={18} accessibilityLanguage="ru">
                  {acik.ornek}
                </RusYazi>
                <Yazi tur="ikincil">{acik.ornekAnlam}</Yazi>
              </Pressable>
            )}
            {!!acik.not && (
              <RusYazi boyut={16} renk={renk.ikincil}>
                {acik.not}
              </RusYazi>
            )}
            <Yazi tur="etiket">
              {[
                `Paket: ${acik.paket}`,
                acik.gorulme > 0 && `${acik.gorulme} kez çalıştın, ${acik.hata} kez tekrar dedin`,
                acik.sonraki && `Sıradaki tekrar: ${sonrakiMetni(acik)}`,
              ]
                .filter(Boolean)
                .join('\n')}
            </Yazi>
            {acik.sonraki !== null && (
              <Dugme
                tur="ikincil"
                etiket="Baştan öğren"
                onPress={() => {
                  void kelimeyiSifirla(kapi, acik.id);
                  setAcikId(null);
                }}
              />
            )}
            <Dugme tur="tehlike" etiket="Kelimeyi sil" onPress={() => setSilOnayi(true)} />
          </View>
        )}
      </AltSayfa>
    </EkranKabi>
  );
}

const stiller = StyleSheet.create({
  grup: { gap: 4 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: renk.satirCizgi,
  },
  kelime: { minWidth: 110 },
  sayfa: { gap: 12, paddingBottom: 16 },
  ustSatir: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  esnek: { flex: 1 },
});
