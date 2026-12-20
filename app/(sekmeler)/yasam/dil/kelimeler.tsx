// Sözlük (P-147; P-138'deki Kelimelerim'in yerine). Kelimelerin hepsi bilindiği varsayılır; takip
// yalnız yıldız. P-150: `?dil=it` İtalyanca. Arama (öğrenilen dil ya da Türkçe), dizme (А–Я / A–Z · Tür · Konu), Yıldızlılar süzgeci,
// + Kelime ekle. Kelimeye dokununca: dinle, tür, anlam, örnek ve Türkçesi, yıldız; kendi eklediğin
// kelimede Sil. "Dinle": görünen kelimelerin örnek cümleleri kart kart (dinle ve anla).

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AltSayfa } from '@/bilesen/AltSayfa';
import { dinlemeListesiniKur } from '@/bilesen/dil/dinlemeListesi';
import { RusYazi } from '@/bilesen/dil/RusYazi';
import { seslendir } from '@/bilesen/dil/seslendir';
import { Dugme } from '@/bilesen/Dugme';
import { EkranKabi } from '@/bilesen/EkranKabi';
import { useKisaMesaj } from '@/bilesen/KisaMesaj';
import { SecenekHapi } from '@/bilesen/Secim';
import { olcu, renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import { DIL_ADI, dilKodu, turMetni, type DilKodu, type Kelime } from '@/mantik/dil';
import {
  BENIM_KELIMELERIM,
  dinlemeOgeleri,
  EKLENEBILIR_TURLER,
  harfSirasiAdi,
  kelimeSeviyesi,
  SOZLUK_SIRASI_ADI,
  sozlukAra,
  sozlukBolumleri,
  sozlukKelimeleri,
  sozlukSeviyeleri,
  type SozlukSirasi,
} from '@/mantik/dilKurs';
import { kelimeler, kelimeyiSil, paketiEkle, yildizYaz } from '@/veri/dil';
import { useSorgu } from '@/veri/kancalar';
import { yeniKimlik } from '@/veri/kimlik';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const SIRALAR: SozlukSirasi[] = ['harf', 'tur', 'konu'];
const CINSLER: { k: string; ad: string }[] = [
  { k: 'e', ad: 'eril' },
  { k: 'd', ad: 'dişil' },
  { k: 'n', ad: 'nötr' },
];
/** İtalyancada nötr yok. */
const DIL_CINSLERI: Record<DilKodu, string[]> = { ru: ['e', 'd', 'n'], it: ['e', 'd'] };
const ORNEKLER: Record<DilKodu, { kelime: string; cumle: string }> = {
  ru: { kelime: 'молоко́', cumle: 'Я пью молоко.' },
  it: { kelime: 'latte', cumle: 'Bevo il latte.' },
};

const BOS_TASLAK = { kelime: '', anlam: '', tur: 'isim', cins: '', ornek: '', ornekAnlam: '' };

export default function Sozluk() {
  const { dil } = useLocalSearchParams<{ dil?: string }>();
  const DIL = dilKodu(dil);
  const { kapi } = useVeri();
  const bugun = useBugun();
  const kisaMesaj = useKisaMesaj();
  const hepsi = sozlukKelimeleri(useSorgu(['dil'], (o) => kelimeler(o, DIL), []).veri ?? []);
  const [aranan, setAranan] = useState('');
  const [sira, setSira] = useState<SozlukSirasi>('konu');
  const [yalnizYildiz, setYalnizYildiz] = useState(false);
  // P-152: Tümü · A1 · A2 (birden çok seviye varsa).
  const [seviye, setSeviye] = useState('');
  const seviyeler = sozlukSeviyeleri(hepsi);
  const [acikId, setAcikId] = useState<string | null>(null);
  const [silOnayi, setSilOnayi] = useState(false);
  const [ekleAcik, setEkleAcik] = useState(false);
  const [taslak, setTaslak] = useState(BOS_TASLAK);

  const acik = hepsi.find((k) => k.id === acikId) ?? null;
  const yildizlilar = hepsi.filter((k) => k.yildiz).length;
  const gorunen = sozlukAra(
    hepsi.filter((k) => (!yalnizYildiz || k.yildiz) && (!seviye || kelimeSeviyesi(k) === seviye)),
    aranan,
  );
  const bolumler = sozlukBolumleri(gorunen, sira);
  const cumleler = dinlemeOgeleri(gorunen);

  const dinle = () => {
    const ad = [aranan.trim() && `"${aranan.trim()}"`, yalnizYildiz && 'Yıldızlılar'].filter(Boolean).join(' · ');
    dinlemeListesiniKur(cumleler, ad);
    router.push(`/dil/calis?mod=dinle&dil=${DIL}`);
  };

  const ekle = () => {
    const k = taslak.kelime.trim();
    const a = taslak.anlam.trim();
    if (!k || !a) return;
    void paketiEkle(
      kapi,
      {
        dil: DIL,
        ad: BENIM_KELIMELERIM,
        hatalar: [],
        kelimeler: [
          {
            kelime: k,
            anlam: a,
            tur: taslak.tur,
            cins: taslak.tur === 'isim' ? taslak.cins : '',
            ornek: taslak.ornek.trim(),
            ornekAnlam: taslak.ornekAnlam.trim(),
            not: '',
            ipucu: '',
            konu: 'Benim kelimelerim',
          },
        ],
      },
      bugun,
      yeniKimlik,
    ).then(({ eklenen }) => {
      kisaMesaj(eklenen > 0 ? `"${k}" sözlüğe eklendi.` : `"${k}" zaten sözlükte.`);
      setEkleAcik(false);
      setTaslak(BOS_TASLAK);
    });
  };

  return (
    <EkranKabi
      geri={DIL_ADI[DIL]}
      baslik="Sözlük"
      altBaslik={[`${hepsi.length} kelime`, yildizlilar > 0 && `★ ${yildizlilar}`].filter(Boolean).join(' · ')}
      baslikSag={
        <Pressable
          onPress={() => setEkleAcik(true)}
          accessibilityRole="button"
          accessibilityLabel="Kelime ekle"
          hitSlop={8}
          style={stiller.ustDugme}
        >
          <Ionicons name="add" size={28} color={renk.ana} />
        </Pressable>
      }
    >
      <View style={stiller.arama}>
        <Ionicons name="search" size={20} color={renk.soluk} />
        <TextInput
          value={aranan}
          onChangeText={setAranan}
          placeholder={`Ara: ${DIL_ADI[DIL]} ya da Türkçe`}
          placeholderTextColor={renk.soluk}
          autoCapitalize="none"
          autoCorrect={false}
          clearButtonMode="while-editing"
          accessibilityLabel="Sözlükte ara"
          style={stiller.aramaGirisi}
        />
      </View>

      <View style={stiller.cipler}>
        {SIRALAR.map((s) => (
          <SecenekHapi
            key={s}
            etiket={s === 'harf' ? harfSirasiAdi(DIL) : SOZLUK_SIRASI_ADI[s]}
            secili={sira === s}
            onPress={() => setSira(s)}
          />
        ))}
        <SecenekHapi
          etiket={`★ ${yildizlilar}`}
          erisimEtiketi="Yalnız yıldızlılar"
          secili={yalnizYildiz}
          onPress={() => setYalnizYildiz((y) => !y)}
        />
      </View>

      {seviyeler.length > 1 && (
        <View style={stiller.cipler}>
          {['', ...seviyeler].map((s) => (
            <SecenekHapi
              key={s || 'tumu'}
              etiket={s || 'Tümü'}
              erisimEtiketi={s ? `Yalnız ${s} kelimeleri` : 'Bütün seviyeler'}
              secili={seviye === s}
              onPress={() => setSeviye(s)}
            />
          ))}
        </View>
      )}

      <Dugme
        tur="ikincil"
        etiket={cumleler.length > 0 ? `Görünenleri dinle (${cumleler.length} cümle)` : 'Dinlenecek cümle yok'}
        pasif={cumleler.length === 0}
        onPress={dinle}
      />

      {gorunen.length === 0 && (
        <Yazi tur="ikincil">{yalnizYildiz && !aranan ? 'Yıldızlı kelime yok.' : 'Bulunamadı.'}</Yazi>
      )}

      {bolumler.map((b) => (
        <View key={b.baslik || 'hepsi'} style={stiller.grup}>
          {!!b.baslik && (
            <Yazi tur="kutuBasligi" accessibilityRole="header" style={stiller.grupBasi}>
              {`${b.baslik} · ${b.kelimeler.length}`}
            </Yazi>
          )}
          {b.kelimeler.map((k) => (
            <KelimeSatiri
              key={k.id}
              k={k}
              onAc={() => setAcikId(k.id)}
              onYildiz={() => void yildizYaz(kapi, k.id, !k.yildiz)}
              dil={DIL}
              seviyeGoster={seviyeler.length > 1}
            />
          ))}
        </View>
      ))}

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
            <View style={stiller.kelimeBasi}>
              <RusYazi boyut={34} kalin style={stiller.esnek} accessibilityLanguage={DIL}>
                {acik.kelime}
              </RusYazi>
              <Pressable
                onPress={() => seslendir(acik.kelime, DIL)}
                accessibilityRole="button"
                accessibilityLabel="Dinle"
                hitSlop={6}
                style={stiller.sesDugmesi}
              >
                <Ionicons name="volume-high" size={26} color={renk.yuzey} />
              </Pressable>
            </View>
            {!!turMetni(acik) && <Yazi tur="ikincil">{[turMetni(acik), acik.konu].filter(Boolean).join(' · ')}</Yazi>}
            <Yazi tur="bolumBasligi">{acik.anlam}</Yazi>
            {!!acik.ornek && (
              <Pressable
                onPress={() => seslendir(acik.ornek, DIL)}
                accessibilityRole="button"
                accessibilityLabel={`Örnek cümleyi dinle: ${acik.ornekAnlam}`}
                style={({ pressed }) => [stiller.ornek, pressed && { opacity: 0.75 }]}
              >
                <View style={stiller.ornekSatir}>
                  <Ionicons name="volume-medium-outline" size={22} color={renk.ana} />
                  <RusYazi boyut={19} style={stiller.esnek} accessibilityLanguage={DIL}>
                    {acik.ornek}
                  </RusYazi>
                </View>
                {!!acik.ornekAnlam && <Yazi tur="ikincil">{acik.ornekAnlam}</Yazi>}
              </Pressable>
            )}
            {!!acik.not && (
              <RusYazi boyut={16} renk={renk.ikincil}>
                {acik.not}
              </RusYazi>
            )}
            <Dugme
              tur={acik.yildiz ? 'ikincil' : 'vurgu'}
              etiket={acik.yildiz ? 'Yıldızı kaldır' : '★ Yıldızla (zorlandığım)'}
              onPress={() => void yildizYaz(kapi, acik.id, !acik.yildiz)}
            />
            {acik.paket === BENIM_KELIMELERIM && <Dugme tur="tehlike" etiket="Sil" onPress={() => setSilOnayi(true)} />}
          </View>
        )}
      </AltSayfa>

      <AltSayfa
        gorunur={ekleAcik}
        onKapat={() => {
          setEkleAcik(false);
          setTaslak(BOS_TASLAK);
        }}
        baslik="Kelime ekle"
        solVazgec
        degisti={!!taslak.kelime.trim() || !!taslak.anlam.trim()}
        sagEylem={{ etiket: 'Ekle', pasif: !taslak.kelime.trim() || !taslak.anlam.trim(), onPress: ekle }}
      >
        <View style={stiller.sayfa}>
          <Alan
            etiket={DIL_ADI[DIL]}
            deger={taslak.kelime}
            onDegis={(v) => setTaslak((t) => ({ ...t, kelime: v }))}
            ornek={ORNEKLER[DIL].kelime}
            rus
          />
          <Alan
            etiket="Türkçesi"
            deger={taslak.anlam}
            onDegis={(v) => setTaslak((t) => ({ ...t, anlam: v }))}
            ornek="süt"
          />
          <Yazi kalinlik="yariKalin">Türü</Yazi>
          <View style={stiller.cipler}>
            {EKLENEBILIR_TURLER.map((t) => (
              <SecenekHapi
                key={t}
                etiket={t}
                secili={taslak.tur === t}
                onPress={() => setTaslak((x) => ({ ...x, tur: t }))}
              />
            ))}
          </View>
          {taslak.tur === 'isim' && (
            <>
              <Yazi kalinlik="yariKalin">Cinsiyeti</Yazi>
              <View style={stiller.cipler}>
                {CINSLER.filter((c) => DIL_CINSLERI[DIL].includes(c.k)).map((c) => (
                  <SecenekHapi
                    key={c.k}
                    etiket={c.ad}
                    secili={taslak.cins === c.k}
                    onPress={() => setTaslak((x) => ({ ...x, cins: x.cins === c.k ? '' : c.k }))}
                  />
                ))}
              </View>
            </>
          )}
          <Alan
            etiket="Örnek cümle (isteğe bağlı)"
            deger={taslak.ornek}
            onDegis={(v) => setTaslak((t) => ({ ...t, ornek: v }))}
            ornek={ORNEKLER[DIL].cumle}
            rus
          />
          <Alan
            etiket="Örneğin Türkçesi"
            deger={taslak.ornekAnlam}
            onDegis={(v) => setTaslak((t) => ({ ...t, ornekAnlam: v }))}
            ornek="Süt içiyorum."
          />
        </View>
      </AltSayfa>
    </EkranKabi>
  );
}

function KelimeSatiri({
  k,
  onAc,
  onYildiz,
  dil: DIL,
  seviyeGoster,
}: {
  k: Kelime;
  onAc: () => void;
  onYildiz: () => void;
  dil: DilKodu;
  seviyeGoster: boolean;
}) {
  // A1 en kalabalık seviye; yalnız üsttekiler etiketlenir.
  const sv = seviyeGoster ? kelimeSeviyesi(k) : '';
  const etiket = sv && sv !== 'A1' ? sv : '';
  return (
    <View style={stiller.satir}>
      <Pressable
        onPress={onAc}
        accessibilityRole="button"
        accessibilityLabel={`${k.kelime}, ${k.anlam}${etiket ? `, ${etiket}` : ''}`}
        style={({ pressed }) => [stiller.satirIci, pressed && { opacity: 0.7 }]}
      >
        <RusYazi boyut={19} kalin style={stiller.kelime} accessibilityLanguage={DIL}>
          {k.kelime}
        </RusYazi>
        <Yazi tur="ikincil" style={stiller.esnek} numberOfLines={1}>
          {k.anlam}
        </Yazi>
        {!!etiket && (
          <View style={stiller.seviyeEtiketi}>
            <Yazi tur="etiket" renk={renk.anaKoyu}>
              {etiket}
            </Yazi>
          </View>
        )}
      </Pressable>
      <Pressable
        onPress={onYildiz}
        accessibilityRole="button"
        accessibilityLabel={k.yildiz ? 'Yıldızı kaldır' : 'Yıldızla'}
        accessibilityState={{ selected: !!k.yildiz }}
        hitSlop={6}
        style={stiller.yildiz}
      >
        <Ionicons name={k.yildiz ? 'star' : 'star-outline'} size={22} color={k.yildiz ? renk.vurgu : renk.pasif} />
      </Pressable>
    </View>
  );
}

function Alan({
  etiket,
  deger,
  onDegis,
  ornek,
  rus = false,
}: {
  etiket: string;
  deger: string;
  onDegis: (v: string) => void;
  ornek: string;
  rus?: boolean;
}) {
  return (
    <View style={stiller.alan}>
      <Yazi kalinlik="yariKalin">{etiket}</Yazi>
      <TextInput
        value={deger}
        onChangeText={onDegis}
        placeholder={ornek}
        placeholderTextColor={renk.soluk}
        autoCapitalize="none"
        autoCorrect={!rus}
        accessibilityLabel={etiket}
        style={stiller.giris}
      />
    </View>
  );
}

const stiller = StyleSheet.create({
  ustDugme: { width: olcu.enAzDokunma, height: olcu.enAzDokunma, alignItems: 'center', justifyContent: 'center' },
  arama: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: olcu.kose.dugme,
    borderWidth: 1,
    borderColor: renk.cizgi,
    backgroundColor: renk.yuzey,
  },
  aramaGirisi: { flex: 1, fontSize: 17, color: renk.yazi, paddingVertical: 10 },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  seviyeEtiketi: { backgroundColor: renk.anaAcik, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  grup: { gap: 0 },
  grupBasi: { marginTop: 12, marginBottom: 4 },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderBottomWidth: 1,
    borderBottomColor: renk.satirCizgi,
  },
  satirIci: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  kelime: { minWidth: 110, maxWidth: '50%' },
  yildiz: { width: olcu.enAzDokunma, height: olcu.enAzDokunma, alignItems: 'center', justifyContent: 'center' },
  sayfa: { gap: 12, paddingBottom: 16 },
  kelimeBasi: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sesDugmesi: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: renk.ana,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ornek: { gap: 6, padding: 14, borderRadius: 12, backgroundColor: renk.zemin },
  ornekSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  alan: { gap: 6 },
  giris: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.dugme,
    paddingHorizontal: 14,
    fontSize: 18,
    color: renk.yazi,
    backgroundColor: renk.zemin,
  },
  esnek: { flex: 1 },
});
