// Dil alıştırmaları (P-147; `docs/dil-ogrenimi.md` §11). `?unite=<id>`: ünitenin alıştırmaları sırayla
// (boşluğu doldur · doğru biçimi seç · cümleyi kur · dinle ve anla); bitince "9/12 doğru", ünite
// tamamlandı, yanlışlar yeniden çalışılabilir. `?mod=dinle`: Sözlük'ten gelen örnek cümleler kart kart,
// yazısız; Göster → cümle ve Türkçesi; P-150: `dil` (ru, it); Anladım / Anlamadım. (P-138–P-146'daki aralıklı tekrar yerine.)

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AltSayfa } from '@/bilesen/AltSayfa';
import { dinlemeListesi } from '@/bilesen/dil/dinlemeListesi';
import { KuralGorunumu } from '@/bilesen/dil/KuralGorunumu';
import { RusYazi } from '@/bilesen/dil/RusYazi';
import { ACILIS_BEKLEMESI, sesiDurdur, sesVarMi, seslendir } from '@/bilesen/dil/seslendir';
import { Dugme } from '@/bilesen/Dugme';
import { olcu, renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import { BOSLUK, dilKodu, harfKarsilastir, yaziDogruMu, type DilKodu } from '@/mantik/dil';
import {
  ALISTIRMA_ADI,
  doluAlistirma,
  konusmaMi,
  kurDogruMu,
  kurKaristir,
  secenekler as secenekleriKur,
  type Alistirma,
} from '@/mantik/dilKurs';
import { uniteIlerlemesiYaz } from '@/sunucu/dil';
import { useOturum } from '@/sunucu/oturum';
import { uniteler, uniteSonucuYaz } from '@/veri/dilKurs';
import { useSorgu } from '@/veri/kancalar';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

/** P-150: çalışılan dil (adresteki `dil`); kartlar seslendirmede kullanır. */
const DilBaglami = createContext<DilKodu>('ru');

const KLAVYE_IPUCU: Record<DilKodu, string> = {
  ru: 'Klavyeyi 🌐 ile Rusçaya çevir. Vurgu işareti gerekmez.',
  it: 'à, è gibi imler gerekmez.',
};

/** Dinlemede cümlenin hangi kelimeden geldiği (Göster'de altında). */
type Gorev = Alistirma & { kelime?: string; kelimeAnlam?: string };

export default function Alistirmalar() {
  const { kapi } = useVeri();
  const bugun = useBugun();
  const ust = useSafeAreaInsets();
  const oturum = useOturum();
  const { unite: uniteId, mod, dil } = useLocalSearchParams<{ unite?: string; mod?: string; dil?: string }>();
  const DIL = dilKodu(dil);
  const dinleModu = mod === 'dinle';
  const liste = useSorgu(['dil'], (o) => uniteler(o, DIL), []);
  const unite = uniteId ? (liste.veri ?? []).find((u) => u.id === uniteId) : undefined;

  const [gorevler, setGorevler] = useState<Gorev[] | null>(null);
  const [baslik, setBaslik] = useState('');
  const [sira, setSira] = useState(0);
  const [sonuclar, setSonuclar] = useState<boolean[]>([]);
  const [ilkTur, setIlkTur] = useState(true);
  const [kuralAcik, setKuralAcik] = useState(false);

  // Görevler bir kez, veri gelince kurulur.
  if (gorevler === null) {
    if (dinleModu) {
      const d = dinlemeListesi();
      setGorevler(
        d.liste.map((o) => ({
          tur: 'dinle',
          cumle: o.ru,
          cevap: '',
          secenekler: [],
          ipucu: '',
          anlam: o.tr,
          kelime: o.kelime,
          kelimeAnlam: o.anlam,
        })),
      );
      setBaslik(d.baslik ? `Dinle ve anla · ${d.baslik}` : 'Dinle ve anla');
    } else if (!liste.yukleniyor) {
      setGorevler(unite?.alistirmalar ?? []);
      setBaslik(unite ? (konusmaMi(unite) ? unite.baslik : `${unite.sira}. ${unite.baslik}`) : 'Alıştırmalar');
    }
  }

  useEffect(() => () => sesiDurdur(), []);

  // P-151: konuşma konusunun diyaloğu dinleme listesi gibi biter.
  const dinlemeGibi = dinleModu || (!!unite && konusmaMi(unite));
  const toplam = gorevler?.length ?? 0;
  const bitti = gorevler !== null && sira >= toplam && toplam > 0;
  const simdiki = gorevler && sira < toplam ? gorevler[sira] : undefined;
  const dogru = sonuclar.filter(Boolean).length;
  const yanlislar = (gorevler ?? []).filter((_, i) => sonuclar[i] === false);

  const sonucYaz = (d: boolean) => setSonuclar((s) => [...s.slice(0, sira), d]);

  const ilerle = () => setSira((n) => n + 1);

  // Ünitenin ilk turu bitince sonuç kaydedilir (yanlışların tekrarı sonucu değiştirmez).
  const kaydedildi = useRef(false);
  useEffect(() => {
    if (!bitti || !ilkTur || !unite || dinleModu || kaydedildi.current) return;
    kaydedildi.current = true;
    void uniteSonucuYaz(kapi, unite.id, bugun, dogru, toplam);
    if (oturum.durum === 'var')
      uniteIlerlemesiYaz(unite.id, bugun, dogru, toplam).catch((e: unknown) =>
        console.warn('Ünite ilerlemesi yazılamadı', e),
      );
    // yalnız bitişte bir kez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bitti]);

  const yanlislariCalis = () => {
    setGorevler(yanlislar);
    setSonuclar([]);
    setSira(0);
    setIlkTur(false);
  };

  return (
    <DilBaglami.Provider value={DIL}>
      <View style={[stiller.kap, { paddingTop: ust.top + 8 }]}>
        <View style={stiller.ustCubuk}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Kapat"
            hitSlop={10}
            style={stiller.kapat}
          >
            <Ionicons name="close" size={28} color={renk.yazi} />
          </Pressable>
          <Yazi tur="kartBasligi" style={stiller.esnek} numberOfLines={1}>
            {baslik}
          </Yazi>
          {!bitti && toplam > 0 && <Yazi tur="ikincil">{`${Math.min(sira + 1, toplam)} / ${toplam}`}</Yazi>}
          {!!unite?.kural && (
            <Pressable
              onPress={() => setKuralAcik(true)}
              accessibilityRole="button"
              accessibilityLabel="Bilgi kartı"
              hitSlop={8}
              style={stiller.kapat}
            >
              <Ionicons name="book-outline" size={24} color={renk.ana} />
            </Pressable>
          )}
        </View>

        <ScrollView contentContainerStyle={stiller.icerik} keyboardShouldPersistTaps="handled">
          {gorevler !== null && toplam === 0 && (
            <View style={stiller.bitis}>
              <Yazi tur="bolumBasligi">Alıştırma yok</Yazi>
              <Yazi tur="ikincil" style={stiller.ortala}>
                {dinleModu ? 'Dinlenecek örnek cümle bulunamadı.' : 'Bu ünitenin alıştırmaları henüz hazır değil.'}
              </Yazi>
              <Dugme tur="ana" etiket="Kapat" onPress={() => router.back()} />
            </View>
          )}

          {bitti && (
            <View style={stiller.bitis}>
              <Ionicons name="checkmark-circle" size={56} color={renk.ana} />
              <Yazi tur="bolumBasligi">{dinlemeGibi ? 'Bitti' : ilkTur ? 'Ünite bitti' : 'Tekrar bitti'}</Yazi>
              <Yazi style={stiller.ortala}>
                {dinlemeGibi ? `${toplam} cümle dinledin; ${dogru} tanesini anladın.` : `${dogru} / ${toplam} doğru`}
              </Yazi>
              {yanlislar.length > 0 && (
                <Dugme
                  tur="ikincil"
                  etiket={
                    dinlemeGibi
                      ? `Anlamadıklarını yeniden dinle (${yanlislar.length})`
                      : `Yanlışları yeniden çalış (${yanlislar.length})`
                  }
                  onPress={yanlislariCalis}
                />
              )}
              <Dugme tur="ana" etiket="Kapat" onPress={() => router.back()} />
            </View>
          )}

          {simdiki && (
            <View style={stiller.kart}>
              <Yazi tur="kutuBasligi" renk={renk.vurguYazi} style={stiller.ortala}>
                {ALISTIRMA_ADI[simdiki.tur]}
              </Yazi>
              {simdiki.tur === 'bosluk' && (
                <BoslukKarti key={`${ilkTur}-${sira}`} a={simdiki} onSonuc={sonucYaz} onDevam={ilerle} />
              )}
              {simdiki.tur === 'sec' && (
                <SecKarti key={`${ilkTur}-${sira}`} a={simdiki} onSonuc={sonucYaz} onDevam={ilerle} />
              )}
              {simdiki.tur === 'kur' && (
                <KurKarti key={`${ilkTur}-${sira}`} a={simdiki} onSonuc={sonucYaz} onDevam={ilerle} />
              )}
              {simdiki.tur === 'dinle' && (
                <DinleKarti key={`${ilkTur}-${sira}`} a={simdiki} onSonuc={sonucYaz} onDevam={ilerle} />
              )}
            </View>
          )}
        </ScrollView>

        <AltSayfa
          gorunur={kuralAcik}
          onKapat={() => setKuralAcik(false)}
          baslik={unite?.baslik ?? 'Bilgi kartı'}
          sagKapat="Kapat"
        >
          <View style={stiller.kuralSayfa}>{!!unite?.kural && <KuralGorunumu kural={unite.kural} dil={DIL} />}</View>
        </AltSayfa>
      </View>
    </DilBaglami.Provider>
  );
}

interface KartOzellikleri {
  a: Gorev;
  onSonuc: (dogru: boolean) => void;
  onDevam: () => void;
}

/** Boşluklu cümle; boşluk kalın çizgi ya da (cevaplanınca) renkli cevap. */
function BosluluCumle({ a, dolu, renkli }: { a: Gorev; dolu: boolean; renkli?: string }) {
  const DIL = useContext(DilBaglami);
  const [on, arka = ''] = a.cumle.split(BOSLUK);
  return (
    <RusYazi boyut={24} style={stiller.ortala} accessibilityLanguage={DIL}>
      {on}
      <RusYazi boyut={24} kalin renk={renkli ?? renk.ana}>
        {dolu ? a.cevap : ' ____ '}
      </RusYazi>
      {arka}
    </RusYazi>
  );
}

function DinleDugmesi({ metin, etiket = 'Dinle' }: { metin: string; etiket?: string }) {
  const DIL = useContext(DilBaglami);
  return (
    <Pressable
      onPress={() => seslendir(metin, DIL)}
      accessibilityRole="button"
      accessibilityLabel={etiket}
      hitSlop={6}
      style={({ pressed }) => [stiller.kucukSes, pressed && { opacity: 0.7 }]}
    >
      <Ionicons name="volume-medium-outline" size={20} color={renk.ana} />
      <Yazi tur="etiket" kalinlik="yariKalin" renk={renk.ana}>
        {etiket}
      </Yazi>
    </Pressable>
  );
}

function SonucSatiri({ dogru }: { dogru: boolean }) {
  return (
    <View style={[stiller.sonuc, { backgroundColor: dogru ? renk.anaAcik : renk.vurguAcik }]}>
      <Ionicons name={dogru ? 'checkmark-circle' : 'close-circle'} size={22} color={dogru ? renk.ana : renk.hata} />
      <Yazi kalinlik="kalin" renk={dogru ? renk.anaKoyu : renk.vurguYazi}>
        {dogru ? 'Doğru' : 'Olmadı'}
      </Yazi>
    </View>
  );
}

function BoslukKarti({ a, onSonuc, onDevam }: KartOzellikleri) {
  const DIL = useContext(DilBaglami);
  const [yazilan, setYazilan] = useState('');
  const [sonuc, setSonuc] = useState<boolean | null>(null);
  const [gosterildi, setGosterildi] = useState(false);
  const cevaplandi = sonuc !== null || gosterildi;

  const bitir = (d: boolean | null) => {
    if (d === null) setGosterildi(true);
    else setSonuc(d);
    onSonuc(d === true);
    seslendir(doluAlistirma(a), DIL);
  };

  return (
    <View style={stiller.govde}>
      <BosluluCumle a={a} dolu={cevaplandi} renkli={sonuc === false ? renk.hata : undefined} />
      {!!a.ipucu && !cevaplandi && (
        <RusYazi boyut={20} renk={renk.ikincil} style={stiller.ortala} accessibilityLanguage={DIL}>
          {`(${a.ipucu})`}
        </RusYazi>
      )}
      <Yazi tur="ikincil" style={stiller.ortala}>
        {a.anlam}
      </Yazi>
      {!cevaplandi ? (
        <>
          <TextInput
            value={yazilan}
            onChangeText={setYazilan}
            onSubmitEditing={() => yazilan.trim() && bitir(yaziDogruMu(yazilan, a.cevap))}
            placeholder="Boşluğa gelen"
            placeholderTextColor={renk.soluk}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            returnKeyType="done"
            accessibilityLabel="Boşluğa gelen kelimeyi yaz"
            style={stiller.giris}
          />
          <Yazi tur="etiket">{KLAVYE_IPUCU[DIL]}</Yazi>
          <View style={stiller.ikili}>
            <Dugme tur="ikincil" etiket="Göster" onPress={() => bitir(null)} style={stiller.esnek} />
            <Dugme
              tur="ana"
              etiket="Denetle"
              pasif={!yazilan.trim()}
              onPress={() => bitir(yaziDogruMu(yazilan, a.cevap))}
              style={stiller.esnek}
            />
          </View>
        </>
      ) : (
        <>
          {sonuc !== null && <SonucSatiri dogru={sonuc} />}
          {sonuc === false && <YanlisYazi yazilan={yazilan} kelime={a.cevap} />}
          {!!a.ipucu && (
            <RusYazi boyut={18} style={stiller.ortala} accessibilityLanguage={DIL}>
              {`${a.ipucu} → ${a.cevap}`}
            </RusYazi>
          )}
          <DinleDugmesi metin={doluAlistirma(a)} etiket="Cümleyi dinle" />
          <Dugme tur="ana" etiket="Devam" onPress={onDevam} />
        </>
      )}
    </View>
  );
}

function SecKarti({ a, onSonuc, onDevam }: KartOzellikleri) {
  const DIL = useContext(DilBaglami);
  const [secenekler] = useState(() => secenekleriKur(a));
  const [secilen, setSecilen] = useState<string | null>(null);

  const sec = (s: string) => {
    if (secilen !== null) return;
    setSecilen(s);
    onSonuc(s === a.cevap);
    seslendir(doluAlistirma(a), DIL);
  };

  return (
    <View style={stiller.govde}>
      <BosluluCumle
        a={a}
        dolu={secilen !== null}
        renkli={secilen !== null && secilen !== a.cevap ? renk.hata : undefined}
      />
      <Yazi tur="ikincil" style={stiller.ortala}>
        {a.anlam}
      </Yazi>
      <View style={stiller.secenekler}>
        {secenekler.map((s) => {
          const dogruMu = s === a.cevap;
          const secildi = s === secilen;
          const goster = secilen !== null && (dogruMu || secildi);
          return (
            <Pressable
              key={s}
              onPress={() => sec(s)}
              disabled={secilen !== null}
              accessibilityRole="button"
              accessibilityLabel={s}
              accessibilityState={{ selected: secildi }}
              style={({ pressed }) => [
                stiller.secenek,
                goster && dogruMu && stiller.secenekDogru,
                goster && !dogruMu && stiller.secenekYanlis,
                pressed && { opacity: 0.75 },
              ]}
            >
              <RusYazi
                boyut={22}
                kalin
                renk={goster ? (dogruMu ? renk.anaKoyu : renk.hata) : renk.yazi}
                accessibilityLanguage={DIL}
              >
                {s}
              </RusYazi>
            </Pressable>
          );
        })}
      </View>
      {secilen !== null && (
        <>
          <SonucSatiri dogru={secilen === a.cevap} />
          <DinleDugmesi metin={doluAlistirma(a)} etiket="Cümleyi dinle" />
          <Dugme tur="ana" etiket="Devam" onPress={onDevam} />
        </>
      )}
    </View>
  );
}

function KurKarti({ a, onSonuc, onDevam }: KartOzellikleri) {
  const DIL = useContext(DilBaglami);
  const [parcalar] = useState(() => kurKaristir(a.cumle));
  // Dizilen: parçaların sırası (aynı sözcük iki kez geçebilir, o yüzden sıra numarası).
  const [dizilen, setDizilen] = useState<number[]>([]);
  const [sonuc, setSonuc] = useState<boolean | null>(null);
  const kalan = parcalar.map((_, i) => i).filter((i) => !dizilen.includes(i));

  const denetle = () => {
    const d = kurDogruMu(
      dizilen.map((i) => parcalar[i] ?? ''),
      a.cumle,
    );
    setSonuc(d);
    onSonuc(d);
    seslendir(a.cumle, DIL);
  };

  return (
    <View style={stiller.govde}>
      <Yazi tur="bolumBasligi" style={stiller.ortala}>
        {a.anlam}
      </Yazi>
      <View style={[stiller.dizilen, sonuc === true && stiller.dizilenDogru, sonuc === false && stiller.dizilenYanlis]}>
        {dizilen.length === 0 && <Yazi tur="etiket">Sözcüklere sırayla dokun.</Yazi>}
        {dizilen.map((i) => (
          <Pressable
            key={i}
            onPress={() => sonuc === null && setDizilen((d) => d.filter((x) => x !== i))}
            disabled={sonuc !== null}
            accessibilityRole="button"
            accessibilityLabel={`${parcalar[i]}, geri al`}
            style={stiller.cip}
          >
            <RusYazi boyut={20} accessibilityLanguage={DIL}>
              {parcalar[i]}
            </RusYazi>
          </Pressable>
        ))}
      </View>
      {sonuc === null && (
        <View style={stiller.cipler}>
          {kalan.map((i) => (
            <Pressable
              key={i}
              onPress={() => setDizilen((d) => [...d, i])}
              accessibilityRole="button"
              accessibilityLabel={parcalar[i]}
              style={({ pressed }) => [stiller.cip, stiller.cipBos, pressed && { opacity: 0.7 }]}
            >
              <RusYazi boyut={20} accessibilityLanguage={DIL}>
                {parcalar[i]}
              </RusYazi>
            </Pressable>
          ))}
        </View>
      )}
      {sonuc === null ? (
        <View style={stiller.ikili}>
          <Dugme
            tur="ikincil"
            etiket="Temizle"
            pasif={dizilen.length === 0}
            onPress={() => setDizilen([])}
            style={stiller.esnek}
          />
          <Dugme tur="ana" etiket="Denetle" pasif={kalan.length > 0} onPress={denetle} style={stiller.esnek} />
        </View>
      ) : (
        <>
          <SonucSatiri dogru={sonuc} />
          {!sonuc && (
            <RusYazi boyut={22} kalin style={stiller.ortala} accessibilityLanguage={DIL}>
              {a.cumle}
            </RusYazi>
          )}
          <DinleDugmesi metin={a.cumle} etiket="Cümleyi dinle" />
          <Dugme tur="ana" etiket="Devam" onPress={onDevam} />
        </>
      )}
    </View>
  );
}

function DinleKarti({ a, onSonuc, onDevam }: KartOzellikleri) {
  const DIL = useContext(DilBaglami);
  const [acik, setAcik] = useState(false);
  useEffect(() => {
    seslendir(a.cumle, DIL, false, ACILIS_BEKLEMESI);
  }, [a.cumle, DIL]);

  const cevap = (anladim: boolean) => {
    onSonuc(anladim);
    onDevam();
  };

  return (
    <View style={stiller.govde}>
      <View style={stiller.sesSatiri}>
        <Pressable
          onPress={() => seslendir(a.cumle, DIL)}
          accessibilityRole="button"
          accessibilityLabel="Cümleyi dinle"
          style={({ pressed }) => [stiller.sesDugmesi, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="volume-high" size={40} color={renk.yuzey} />
        </Pressable>
        <Pressable
          onPress={() => seslendir(a.cumle, DIL, true)}
          accessibilityRole="button"
          accessibilityLabel="Yavaş dinle"
          style={({ pressed }) => [stiller.yavas, pressed && { opacity: 0.7 }]}
        >
          <Yazi tur="etiket" kalinlik="yariKalin" renk={renk.ana}>
            Yavaş
          </Yazi>
        </Pressable>
      </View>
      {!sesVarMi() && (
        <Yazi tur="etiket" style={stiller.ortala}>
          Ses uygulamanın yeni sürümüyle gelecek.
        </Yazi>
      )}
      {!acik ? (
        <>
          <Yazi tur="ikincil" style={stiller.ortala}>
            Cümleyi dinle, ne dediğini anlamaya çalış. İstediğin kadar yeniden dinleyebilirsin.
          </Yazi>
          <Dugme tur="ana" etiket="Göster" onPress={() => setAcik(true)} />
        </>
      ) : (
        <>
          <RusYazi boyut={22} style={stiller.ortala} accessibilityLanguage={DIL}>
            {a.cumle}
          </RusYazi>
          <Yazi tur="bolumBasligi" style={stiller.ortala}>
            {a.anlam}
          </Yazi>
          {!!a.kelime && (
            <RusYazi boyut={16} renk={renk.ikincil} style={stiller.ortala}>
              {`${a.kelime} — ${a.kelimeAnlam ?? ''}`}
            </RusYazi>
          )}
        </>
      )}
      <View style={stiller.ikili}>
        <Dugme tur="ikincil" etiket="Anlamadım" onPress={() => cevap(false)} style={stiller.esnek} />
        <Dugme tur="ana" etiket="Anladım" onPress={() => cevap(true)} style={stiller.esnek} />
      </View>
    </View>
  );
}

/** Yanlış yazılanı harf harf: yanlış harfler kırmızı, eksik harf sayısı. */
function YanlisYazi({ yazilan, kelime }: { yazilan: string; kelime: string }) {
  const DIL = useContext(DilBaglami);
  const { harfler, eksik } = harfKarsilastir(yazilan, kelime);
  return (
    <View style={[stiller.sonuc, { backgroundColor: renk.zemin }]}>
      <Yazi renk={renk.ikincil}>Sen yazdın: </Yazi>
      <RusYazi boyut={20} kalin accessibilityLanguage={DIL}>
        {harfler.map((h, i) => (
          <RusYazi key={i} boyut={20} kalin renk={h.dogru ? renk.yazi : renk.hata}>
            {h.h}
          </RusYazi>
        ))}
        {eksik > 0 && (
          <RusYazi boyut={20} renk={renk.hata}>
            {'_'.repeat(eksik)}
          </RusYazi>
        )}
      </RusYazi>
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { flex: 1, backgroundColor: renk.zemin },
  ustCubuk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: olcu.ekranKenari,
    paddingBottom: 8,
  },
  kapat: { width: olcu.enAzDokunma, height: olcu.enAzDokunma, alignItems: 'center', justifyContent: 'center' },
  icerik: { padding: olcu.ekranKenari, paddingBottom: 48, gap: 16 },
  kart: {
    backgroundColor: renk.yuzey,
    borderRadius: olcu.kose.kart,
    borderWidth: 1,
    borderColor: renk.cizgi,
    padding: 20,
    gap: 16,
  },
  govde: { gap: 14 },
  sesSatiri: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16, marginVertical: 8 },
  sesDugmesi: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: renk.ana,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yavas: {
    minHeight: olcu.enAzDokunma,
    paddingHorizontal: 14,
    borderRadius: olcu.kose.hap,
    borderWidth: 1,
    borderColor: renk.ana,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kucukSes: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    minHeight: olcu.enAzDokunma,
    paddingHorizontal: 12,
  },
  giris: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.dugme,
    paddingHorizontal: 16,
    fontSize: 24,
    color: renk.yazi,
    backgroundColor: renk.zemin,
  },
  secenekler: { gap: 10 },
  secenek: {
    minHeight: 56,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.dugme,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: renk.zemin,
  },
  secenekDogru: { borderColor: renk.ana, borderWidth: 2, backgroundColor: renk.anaAcik },
  secenekYanlis: { borderColor: renk.hata, borderWidth: 2, backgroundColor: renk.vurguAcik },
  dizilen: {
    minHeight: 64,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: renk.pasif,
  },
  dizilenDogru: { borderStyle: 'solid', borderColor: renk.ana, backgroundColor: renk.anaAcik },
  dizilenYanlis: { borderStyle: 'solid', borderColor: renk.hata },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  cip: {
    minHeight: olcu.enAzDokunma,
    paddingHorizontal: 14,
    borderRadius: olcu.kose.etiket,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.cizgi,
    justifyContent: 'center',
  },
  cipBos: { backgroundColor: renk.zemin },
  kuralSayfa: { gap: 12, paddingBottom: 16 },
  sonuc: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: 12, borderRadius: 12 },
  ikili: { flexDirection: 'row', gap: 12, marginTop: 4 },
  bitis: { alignItems: 'center', gap: 14, paddingVertical: 40 },
  ortala: { textAlign: 'center' },
  esnek: { flex: 1 },
});
