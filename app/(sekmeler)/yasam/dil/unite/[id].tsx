// P-147: ünite: bilgi kartı (kural, tablo, dinlenebilir örnekler) ve alıştırmalara başlama.
// Bitmişse son sonuç ve "Yeniden çalış".

import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { KuralGorunumu } from '@/bilesen/dil/KuralGorunumu';
import { Dugme } from '@/bilesen/Dugme';
import { EkranKabi } from '@/bilesen/EkranKabi';
import { Bolum } from '@/bilesen/Secim';
import { renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import { DIL_ADI, dilKodu } from '@/mantik/dil';
import { ALISTIRMA_ADI, type AlistirmaTuru } from '@/mantik/dilKurs';
import { goreliTarih } from '@/mantik/tarih';
import { uniteler } from '@/veri/dilKurs';
import { useSorgu } from '@/veri/kancalar';
import { useBugun } from '@/veri/useBugun';

export default function UniteEkrani() {
  const { id, dil } = useLocalSearchParams<{ id: string; dil?: string }>();
  const DIL = dilKodu(dil);
  const bugun = useBugun();
  const liste = useSorgu(['dil'], (o) => uniteler(o, DIL), []);
  const u = (liste.veri ?? []).find((x) => x.id === id);

  if (!u) {
    return (
      <EkranKabi geri={DIL_ADI[DIL]} baslik="Ünite">
        {!liste.yukleniyor && <Yazi tur="ikincil">Bu ünite bulunamadı.</Yazi>}
      </EkranKabi>
    );
  }

  const sayilar = new Map<AlistirmaTuru, number>();
  for (const a of u.alistirmalar) sayilar.set(a.tur, (sayilar.get(a.tur) ?? 0) + 1);
  const turler = [...sayilar.entries()].map(([t, n]) => `${ALISTIRMA_ADI[t]} (${n})`);
  const baslat = () => router.push(`/dil/calis?unite=${u.id}&dil=${DIL}`);

  return (
    <EkranKabi geri={DIL_ADI[DIL]} baslik={`${u.sira}. ${u.baslik}`} altBaslik={u.ozet || undefined}>
      {u.tamam !== null && (
        <View style={stiller.tamam}>
          <Yazi kalinlik="yariKalin" renk={renk.anaKoyu}>
            {`Tamamlandı · ${u.dogru}/${u.toplam} doğru · ${goreliTarih(u.tamam, bugun)}`}
          </Yazi>
        </View>
      )}

      {!!u.kural && (
        <Bolum style={stiller.bolum}>
          <Yazi tur="kutuBasligi" accessibilityRole="header">
            Bilgi kartı
          </Yazi>
          <KuralGorunumu kural={u.kural} dil={DIL} />
        </Bolum>
      )}

      {u.alistirmalar.length > 0 && (
        <Bolum style={stiller.bolum}>
          <Yazi tur="kutuBasligi" accessibilityRole="header">
            {`Alıştırmalar · ${u.alistirmalar.length}`}
          </Yazi>
          <Yazi tur="ikincil">{turler.join(' · ')}</Yazi>
          <Dugme tur="ana" etiket={u.tamam !== null ? 'Yeniden çalış' : 'Alıştırmalara başla'} onPress={baslat} />
        </Bolum>
      )}
    </EkranKabi>
  );
}

const stiller = StyleSheet.create({
  bolum: { gap: 12 },
  tamam: { padding: 12, borderRadius: 12, backgroundColor: renk.anaAcik },
});
