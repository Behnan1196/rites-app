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
import { cumleMi, doluCumle, GRUP_ADI, ogrenmeGrubu, turMetni, type DilKodu, type OgrenmeGrubu } from '@/mantik/dil';
import type { Gun } from '@/mantik/tarih';
import { goreliTarih } from '@/mantik/tarih';
import { kelimeler, kelimeyiSifirla, kelimeyiSil } from '@/veri/dil';
import { useSorgu } from '@/veri/kancalar';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const DIL: DilKodu = 'ru';
/** P-142: önce çalışılması gerekenler. */
const SIRA: OgrenmeGrubu[] = ['ogreniyor', 'bildigim', 'yeni'];

export default function Kelimelerim() {
  const { kapi } = useVeri();
  const bugun = useBugun();
  const hepsi = useSorgu(['dil'], (o) => kelimeler(o, DIL), []).veri ?? [];
  const [acikId, setAcikId] = useState<string | null>(null);
  const [silOnayi, setSilOnayi] = useState(false);
  const acik = hepsi.find((k) => k.id === acikId) ?? null;
  // P-144: kelimeler ve gramer cümleleri ayrı.
  const sozcukler = hepsi.filter((k) => !cumleMi(k));
  const cumleler = hepsi.filter(cumleMi).sort((a, b) => a.sira - b.sira);

  const gunMetni = (g: Gun | null) => (g === null ? '' : g <= bugun ? 'bugün' : goreliTarih(g, bugun));

  return (
    <EkranKabi
      geri="Rusça"
      baslik="Kelimelerim"
      altBaslik={[`${sozcukler.length} kelime`, cumleler.length > 0 && `${cumleler.length} cümle`]
        .filter(Boolean)
        .join(' · ')}
    >
      {SIRA.map((g) => {
        const grup = sozcukler.filter((k) => ogrenmeGrubu(k) === g);
        if (grup.length === 0) return null;
        return (
          <View key={g} style={stiller.grup}>
            <Yazi tur="bolumBasligi" accessibilityRole="header">{`${GRUP_ADI[g]} (${grup.length})`}</Yazi>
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
                {!!gunMetni(k.yazim.sonraki) && <Yazi tur="etiket">{gunMetni(k.yazim.sonraki)}</Yazi>}
              </Pressable>
            ))}
          </View>
        );
      })}

      {cumleler.length > 0 && (
        <View style={stiller.grup}>
          <Yazi tur="bolumBasligi" accessibilityRole="header">{`Gramer cümleleri (${cumleler.length})`}</Yazi>
          {cumleler.map((k) => (
            <Pressable
              key={k.id}
              onPress={() => setAcikId(k.id)}
              accessibilityRole="button"
              accessibilityLabel={`${doluCumle(k)}, ${k.ornekAnlam}, ${GRUP_ADI[ogrenmeGrubu(k)]}`}
              style={({ pressed }) => [stiller.cumleSatir, pressed && { opacity: 0.7 }]}
            >
              <RusYazi boyut={17} style={stiller.esnek} accessibilityLanguage="ru">
                {doluCumle(k)}
              </RusYazi>
              <Yazi tur="etiket" renk={ogrenmeGrubu(k) === 'bildigim' ? renk.ana : renk.ikincil}>
                {GRUP_ADI[ogrenmeGrubu(k)]}
              </Yazi>
            </Pressable>
          ))}
        </View>
      )}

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
                acik.gorulme > 0 && `Anlam: ${acik.gorulme} kez çalıştın, ${acik.hata} kez tekrar dedin`,
                acik.sonraki && `Anlamda sıradaki tekrar: ${gunMetni(acik.sonraki)}`,
                acik.yazim.gorulme > 0 &&
                  `Yazım: ${acik.yazim.gorulme} kez yazdın, ${acik.yazim.gorulme - acik.yazim.hata} doğru`,
                acik.yazim.sonraki && `Yazımda sıradaki: ${gunMetni(acik.yazim.sonraki)}`,
              ]
                .filter(Boolean)
                .join('\n')}
            </Yazi>
            {(acik.sonraki !== null || acik.yazim.sonraki !== null) && (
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
  cumleSatir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 52,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: renk.satirCizgi,
  },
  esnek: { flex: 1 },
});
