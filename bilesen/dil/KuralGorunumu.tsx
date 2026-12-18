// P-147: ünitenin bilgi kartı (`mantik/dilKurs` kuralBloklari): başlık, metin, madde, tablo ve
// dinlenebilir örnek. Metinde Kiril harf olduğu için hepsi sistem yazı tipiyle (RusYazi).

import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { RusYazi } from '@/bilesen/dil/RusYazi';
import { seslendir } from '@/bilesen/dil/seslendir';
import { olcu, renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import type { DilKodu } from '@/mantik/dil';
import { kuralBloklari } from '@/mantik/dilKurs';

export function KuralGorunumu({ kural, dil }: { kural: string; dil: DilKodu }) {
  const bloklar = kuralBloklari(kural);
  return (
    <View style={stiller.kap}>
      {bloklar.map((b, i) => {
        switch (b.tur) {
          case 'baslik':
            return (
              <RusYazi key={i} boyut={19} kalin renk={renk.anaKoyu} style={stiller.baslik} accessibilityRole="header">
                {b.metin}
              </RusYazi>
            );
          case 'metin':
            return (
              <RusYazi key={i} boyut={17}>
                {b.metin}
              </RusYazi>
            );
          case 'madde':
            return (
              <View key={i} style={stiller.madde}>
                <RusYazi boyut={17}>•</RusYazi>
                <RusYazi boyut={17} style={stiller.esnek}>
                  {b.metin}
                </RusYazi>
              </View>
            );
          case 'tablo':
            return (
              <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false}>
                <View style={stiller.tablo}>
                  {b.satirlar.map((satir, j) => (
                    <View key={j} style={[stiller.tabloSatiri, j === 0 && stiller.tabloBasi]}>
                      {satir.map((h, k) => (
                        <RusYazi key={k} boyut={16} kalin={j === 0} style={stiller.hucre}>
                          {h}
                        </RusYazi>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            );
          case 'ornek':
            return (
              <Pressable
                key={i}
                onPress={() => seslendir(b.ru, dil)}
                accessibilityRole="button"
                accessibilityLabel={`Dinle: ${b.tr}`}
                style={({ pressed }) => [stiller.ornek, pressed && { opacity: 0.75 }]}
              >
                <Ionicons name="volume-medium-outline" size={20} color={renk.ana} />
                <View style={stiller.esnek}>
                  <RusYazi boyut={18} accessibilityLanguage={dil}>
                    {b.ru}
                  </RusYazi>
                  {!!b.tr && <Yazi tur="ikincil">{b.tr}</Yazi>}
                </View>
              </Pressable>
            );
        }
      })}
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { gap: 10 },
  baslik: { marginTop: 8 },
  madde: { flexDirection: 'row', gap: 8, paddingLeft: 4 },
  tablo: { borderWidth: 1, borderColor: renk.cizgi, borderRadius: olcu.kose.etiket, overflow: 'hidden' },
  tabloSatiri: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: renk.satirCizgi },
  tabloBasi: { backgroundColor: renk.anaAcik, borderTopWidth: 0 },
  hucre: { width: 112, paddingHorizontal: 10, paddingVertical: 8 },
  ornek: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: renk.zemin,
  },
  esnek: { flex: 1 },
});
