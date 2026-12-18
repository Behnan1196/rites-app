// P-147: ünite: bilgi kartı (kural, tablo, dinlenebilir örnekler) ve alıştırmalara başlama.
// Bitmişse son sonuç ve "Yeniden çalış". P-151: konuşma konusu: önce diyaloğu yazısız dinle, sonra
// kalıplar ve diyaloğun metni; aynı konu öbür dilde açılabilir.

import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { KuralGorunumu } from '@/bilesen/dil/KuralGorunumu';
import { Dugme } from '@/bilesen/Dugme';
import { EkranKabi } from '@/bilesen/EkranKabi';
import { Bolum } from '@/bilesen/Secim';
import { renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import { DIL_ADI, dilKodu } from '@/mantik/dil';
import { ALISTIRMA_ADI, konusmaMi, oburDildeki, type AlistirmaTuru } from '@/mantik/dilKurs';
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
  const obur = oburDildeki(id ?? '', DIL);
  const oburListe = useSorgu(['dil'], (o) => (obur ? uniteler(o, obur.dil) : Promise.resolve([])), [obur?.dil]);
  const oburVar = !!obur && (oburListe.veri ?? []).some((x) => x.id === obur.id);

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

  if (konusmaMi(u)) {
    return (
      <EkranKabi geri={DIL_ADI[DIL]} baslik={u.baslik} altBaslik={u.ozet || undefined}>
        {u.tamam !== null && (
          <View style={stiller.tamam}>
            <Yazi kalinlik="yariKalin" renk={renk.anaKoyu}>
              {`Dinlendi · ${goreliTarih(u.tamam, bugun)}`}
            </Yazi>
          </View>
        )}
        {u.alistirmalar.length > 0 && (
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi" accessibilityRole="header">
              {`Diyalog · ${u.alistirmalar.length} replik`}
            </Yazi>
            <Yazi tur="ikincil">Önce yazısız dinle; her replikte Göster ile metni ve Türkçesini gör.</Yazi>
            <Dugme tur="ana" etiket={u.tamam !== null ? 'Yeniden dinle' : 'Diyaloğu dinle'} onPress={baslat} />
          </Bolum>
        )}
        {!!u.kural && (
          <Bolum style={stiller.bolum}>
            <KuralGorunumu kural={u.kural} dil={DIL} />
          </Bolum>
        )}
        {obur && oburVar && (
          <Dugme
            tur="ikincil"
            etiket={`Aynı konu ${DIL_ADI[obur.dil]}da`}
            onPress={() => router.replace(`/yasam/dil/unite/${obur.id}?dil=${obur.dil}`)}
          />
        )}
      </EkranKabi>
    );
  }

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
