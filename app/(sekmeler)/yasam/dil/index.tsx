// Rusça (P-138; `docs/dil-ogrenimi.md`): Programlar → Rusça. Bugünkü kartlar ve "Çalışmaya başla";
// dağarcık (Biliyorum · Öğreniyorum · Zorlandıklarım · Henüz görmediklerim); paket ekleme (Claude'un
// hazırladığı metni yapıştırma ya da 30 kelimelik deneme paketi); dağarcığı Claude'a yapıştırılacak
// metin olarak paylaşma; yazma ve günlük yeni kelime ayarı.

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';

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
  dagarcikMetni,
  DURUM_ADI,
  durumSayilari,
  GUNLUK_YENI_SECENEKLERI,
  paketOku,
  VARSAYILAN_GUNLUK_YENI,
  type DilKodu,
  type KelimeDurumu,
} from '@/mantik/dil';
import { DENEME_PAKETI, DENEME_PAKETI_ADI } from '@/mantik/dilPaketleri';
import { ayarYaz } from '@/veri/ayar';
import { kelimeler, paketiEkle } from '@/veri/dil';
import { useAyar, useSorgu } from '@/veri/kancalar';
import { yeniKimlik } from '@/veri/kimlik';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const DIL: DilKodu = 'ru';
const DURUMLAR: KelimeDurumu[] = ['biliyor', 'ogreniyor', 'zor', 'yeni'];

export default function Rusca() {
  const { kapi } = useVeri();
  const bugun = useBugun();
  const kisaMesaj = useKisaMesaj();
  const liste = useSorgu(['dil'], (o) => kelimeler(o, DIL), []);
  const gunlukYeni = useAyar('dil_gunluk_yeni').veri ?? VARSAYILAN_GUNLUK_YENI;
  const yazma = useAyar('dil_yazma').veri === true;
  const [paketAcik, setPaketAcik] = useState(false);
  const [paylasAcik, setPaylasAcik] = useState(false);
  const [metin, setMetin] = useState('');

  const hepsi = liste.veri ?? [];
  const bugunku = bugunkuKartlar(hepsi, bugun, gunlukYeni);
  const sayilar = durumSayilari(hepsi);
  const denemeVar = hepsi.some((k) => k.paket === DENEME_PAKETI_ADI);
  const okunan = metin.trim() ? paketOku(metin) : null;

  const ekle = (paketMetni: string) => {
    const p = paketOku(paketMetni);
    if (p.kelimeler.length === 0) {
      kisaMesaj('Pakette kelime bulunamadı.');
      return;
    }
    void paketiEkle(kapi, p, bugun, yeniKimlik).then(({ eklenen, atlanan }) => {
      kisaMesaj(
        atlanan > 0 ? `${eklenen} kelime eklendi; ${atlanan} tanesi zaten vardı.` : `${eklenen} kelime eklendi.`,
      );
      setPaketAcik(false);
      setMetin('');
    });
  };

  const dagarcik = dagarcikMetni(hepsi, DIL, bugun);

  return (
    <EkranKabi geri="Programlar" baslik="Rusça" altBaslik="Kelime kartlarıyla kendi dağarcığın.">
      {!liste.yukleniyor && hepsi.length === 0 && (
        <Bolum style={stiller.bolum}>
          <Yazi>
            Kart açılınca kelimeyi dinlersin, sonra görürsün: anlamı, türü, örnek cümlesi. Bildiklerin seyrek,
            bilmediklerin sık gelir.
          </Yazi>
          <Yazi tur="ikincil">
            Kelime paketlerini Claude hazırlar; sen buraya yapıştırırsın. Önce 30 kelimelik denemeyle başlayabilirsin.
          </Yazi>
          <Dugme tur="ana" etiket="Deneme paketini ekle (30 kelime)" onPress={() => ekle(DENEME_PAKETI)} />
          <Dugme tur="ikincil" etiket="Paket yapıştır" onPress={() => setPaketAcik(true)} />
        </Bolum>
      )}

      {hepsi.length > 0 && (
        <>
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi">Bugün</Yazi>
            <Yazi tur="bolumBasligi">{bugunMetni(bugunku)}</Yazi>
            <Dugme
              tur="ana"
              etiket="Çalışmaya başla"
              pasif={bugunku.length === 0}
              onPress={() => router.push('/dil/calis')}
            />
          </Bolum>

          <Pressable
            onPress={() => router.push('/yasam/dil/kelimeler')}
            accessibilityRole="button"
            accessibilityLabel={`Kelimelerim: ${DURUMLAR.map((d) => `${DURUM_ADI[d]} ${sayilar[d]}`).join(', ')}`}
            style={({ pressed }) => [stiller.dagarcik, pressed && { opacity: 0.75 }]}
          >
            <View style={stiller.dagarcikBaslik}>
              <Yazi tur="kartBasligi" style={stiller.esnek}>{`Kelimelerim (${hepsi.length})`}</Yazi>
              <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
            </View>
            <View style={stiller.sayilar}>
              {DURUMLAR.map((d) => (
                <View key={d} style={stiller.sayi}>
                  <Yazi tur="bolumBasligi" renk={d === 'zor' && sayilar.zor > 0 ? renk.vurguYazi : renk.yazi}>
                    {String(sayilar[d])}
                  </Yazi>
                  <Yazi tur="etiket" style={stiller.ortala}>
                    {d === 'yeni' ? 'Yeni' : DURUM_ADI[d]}
                  </Yazi>
                </View>
              ))}
            </View>
          </Pressable>

          <Dugme tur="ikincil" etiket="Dağarcığımı paylaş" onPress={() => setPaylasAcik(true)} />
          <Dugme tur="ikincil" etiket="Paket ekle" onPress={() => setPaketAcik(true)} />

          <Bolum style={stiller.bolum}>
            <View style={stiller.ayarSatiri}>
              <View style={stiller.esnek}>
                <Yazi kalinlik="yariKalin">Yazarak çalış</Yazi>
                <Yazi tur="ikincil">Dinledikten sonra kelimeyi klavyeyle yaz; doğruysa biliyorsun.</Yazi>
              </View>
              <AcKapa acik={yazma} etiket="Yazarak çalış" onDegis={(a) => void ayarYaz(kapi, 'dil_yazma', a)} />
            </View>
            <Yazi kalinlik="yariKalin">Günde yeni kelime</Yazi>
            <View style={stiller.cipler}>
              {GUNLUK_YENI_SECENEKLERI.map((n) => (
                <SecenekHapi
                  key={n}
                  etiket={String(n)}
                  secili={gunlukYeni === n}
                  onPress={() => void ayarYaz(kapi, 'dil_gunluk_yeni', n)}
                />
              ))}
            </View>
          </Bolum>
        </>
      )}

      <AltSayfa
        gorunur={paketAcik}
        onKapat={() => setPaketAcik(false)}
        baslik="Paket ekle"
        solVazgec
        sagEylem={{
          etiket: okunan && okunan.kelimeler.length > 0 ? `${okunan.kelimeler.length} kelime ekle` : 'Ekle',
          pasif: !okunan || okunan.kelimeler.length === 0,
          onPress: () => ekle(metin),
        }}
        degisti={!!metin.trim()}
      >
        <View style={stiller.sayfa}>
          <Yazi tur="ikincil">
            {
              "Claude'un hazırladığı paketi buraya yapıştır. Her satır: kelime | anlam | tür | cinsiyet | örnek | örneğin anlamı. Zaten olan kelimeler atlanır."
            }
          </Yazi>
          <TextInput
            value={metin}
            onChangeText={setMetin}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={'#rites-dil ru | Temel 1\nмолоко́ | süt | isim | n | Молоко́ холо́дное. | Süt soğuk.'}
            placeholderTextColor={renk.soluk}
            accessibilityLabel="Paket metni"
            style={stiller.paketGirisi}
          />
          {okunan && (
            <Yazi tur="ikincil">
              {[`"${okunan.ad}": ${okunan.kelimeler.length} kelime`, ...okunan.hatalar.slice(0, 5)].join('\n')}
            </Yazi>
          )}
          {!denemeVar && (
            <Dugme tur="yazi" etiket="Deneme paketini ekle (30 kelime)" onPress={() => ekle(DENEME_PAKETI)} />
          )}
        </View>
      </AltSayfa>

      <AltSayfa gorunur={paylasAcik} onKapat={() => setPaylasAcik(false)} baslik="Dağarcığım" sagKapat="Kapat">
        <View style={stiller.sayfa}>
          <Yazi tur="ikincil">
            Bu metni Rusça Claude projene yapıştır: hikâyeleri, yeni kelimeleri ve paketleri bildiklerine göre hazırlar.
          </Yazi>
          <Dugme
            tur="ana"
            etiket="Paylaş"
            onPress={() => {
              Share.share({ message: dagarcik }).catch(() => kisaMesaj('Paylaşılamadı; metni seçip kopyala.'));
            }}
          />
          <View style={stiller.dagarcikMetni}>
            <RusYazi boyut={16} selectable>
              {dagarcik}
            </RusYazi>
          </View>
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
  ayarSatiri: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cipler: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  sayfa: { gap: 12, paddingBottom: 16 },
  paketGirisi: {
    minHeight: 180,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.dugme,
    padding: 12,
    fontSize: 16,
    color: renk.yazi,
    backgroundColor: renk.zemin,
    textAlignVertical: 'top',
  },
  dagarcikMetni: { padding: 12, borderRadius: 12, backgroundColor: renk.zemin },
  ortala: { textAlign: 'center' },
  esnek: { flex: 1 },
});
