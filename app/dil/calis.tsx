// Dil çalışması (P-138; `docs/dil-ogrenimi.md` §2): bugünkü kartlar tek tek. Kart açılınca kelime
// okunur (Dinle); yazma açıksa klavyeyle yazılır ve denetlenir; Göster'de kelime vurgulu, anlamı,
// türü, cinsiyeti, örnek cümle ve Türkçesi. Biliyorum / Tekrar; "Tekrar" denen kart birkaç kart
// sonra yeniden gelir. Bitince kısa özet. P-142: Yazarak çalış açıksa yazımın ayrı takvimi;
// seçenekler Atla (yazımını henüz bilmiyorum; birkaç gün sonra) · Göster (öğren, yeniden sorulur) · Denetle.
// P-143: çalışma hep yazarak (iz hep 'yazim'); anlamın dalları eski kayıtlar için duruyor.
// P-144: boşluk doldurma kartı (tur 'cumle'): önde boşluklu cümle, yalın hâl ve Türkçesi (ses yok,
// cevabı söylemesin); boşluğa gelen çekimli kelime yazılır; arkada dolu cümle okunur, konu ve kural.
// P-145: yazma yeniden seçenek ("Yazarak çalış", kapalıyken anlamın takvimi). `?mod=dinle`:
// dinle-anla: bilinen kelimelerin örnek cümleleri yazısız okunur; Göster → Rusçası ve Türkçesi;
// Anladım / Anlamadım (dinlemenin takvimi).

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AltSayfa } from '@/bilesen/AltSayfa';
import { RusYazi } from '@/bilesen/dil/RusYazi';
import { ACILIS_BEKLEMESI, sesiDurdur, sesVarMi, seslendir } from '@/bilesen/dil/seslendir';
import { Dugme } from '@/bilesen/Dugme';
import { olcu, renk } from '@/bilesen/tema';
import { Yazi } from '@/bilesen/Yazi';
import {
  bugunkuKartlar,
  DIL_ADI,
  BOSLUK,
  cumleMi,
  dinlemeMetni,
  dinlenebilirMi,
  doluCumle,
  harfKarsilastir,
  izGorunumu,
  siraIlerlet,
  turMetni,
  VARSAYILAN_GUNLUK_YENI,
  yaziDogruMu,
  type DilKodu,
  type Iz,
  type Kelime,
} from '@/mantik/dil';
import { atlaYaz, cevapYaz, kelimeler } from '@/veri/dil';
import { useAyar, useSorgu } from '@/veri/kancalar';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const DIL: DilKodu = 'ru';

type Asama = 'dinle' | 'goster';

export default function DilCalismasi() {
  const { kapi, oku } = useVeri();
  const bugun = useBugun();
  const ust = useSafeAreaInsets();
  const liste = useSorgu(['dil'], (o) => kelimeler(o, DIL), []);
  const gunlukYeni = useAyar('dil_gunluk_yeni');
  const yazmaAyari = useAyar('dil_yazma');
  const { mod } = useLocalSearchParams<{ mod?: string }>();

  const [sira, setSira] = useState<string[] | null>(null);
  const [iz, setIz] = useState<Iz>('anlam');
  const [atlanan, setAtlanan] = useState(0);
  const [toplam, setToplam] = useState(0);
  const [ilkSeferde, setIlkSeferde] = useState(0);
  const [tekrarlanan, setTekrarlanan] = useState<string[]>([]);
  const [asama, setAsama] = useState<Asama>('dinle');
  const [yazilan, setYazilan] = useState('');
  const [yaziSonucu, setYaziSonucu] = useState<boolean | null>(null);

  // Çalışma sırası bir kez, veri gelince kurulur (sonraki cevaplar sırayı değiştirmesin).
  // P-145: yazma ayara bağlı; dinle-anla ayrı mod.
  if (sira === null && !liste.yukleniyor && !gunlukYeni.yukleniyor && !yazmaAyari.yukleniyor) {
    const secilen: Iz = mod === 'dinle' ? 'dinleme' : yazmaAyari.veri === true ? 'yazim' : 'anlam';
    const kaynak = secilen === 'dinleme' ? liste.veri.filter(dinlenebilirMi) : liste.veri;
    const kartlar = bugunkuKartlar(
      kaynak.map((k) => izGorunumu(k, secilen)),
      bugun,
      gunlukYeni.veri ?? VARSAYILAN_GUNLUK_YENI,
    );
    setIz(secilen);
    setSira(kartlar.map((k) => k.id));
    setToplam(kartlar.length);
  }
  const yazma = iz === 'yazim';
  const dinleme = iz === 'dinleme';

  const kelimeHaritasi = new Map((liste.veri ?? []).map((k) => [k.id, k]));
  const simdiki: Kelime | undefined = sira?.[0] ? kelimeHaritasi.get(sira[0]) : undefined;
  const simdikiId = simdiki?.id;
  const cumle = !!simdiki && cumleMi(simdiki);
  // Kart açılınca okunan: kelime; dinle-anla'da cümle; boşluk doldurmada hiçbiri.
  const simdikiKelime = simdiki && dinleme ? dinlemeMetni(simdiki) : simdiki && !cumle ? simdiki.kelime : undefined;
  const doluMetin = simdiki && cumle ? doluCumle(simdiki) : undefined;
  const kurallar = useAyar('dil_kurallar').veri ?? {};
  const [kuralAcik, setKuralAcik] = useState(false);

  // Kart açılınca kelime bir kez okunur (cümlede değil: cevabı söylemesin).
  useEffect(() => {
    if (simdikiKelime) seslendir(simdikiKelime, DIL, false, ACILIS_BEKLEMESI);
  }, [simdikiId, simdikiKelime]);
  // P-144: cümlede cevap görününce dolu cümle okunur.
  useEffect(() => {
    if (doluMetin && asama === 'goster' && !dinleme) seslendir(doluMetin, DIL);
  }, [doluMetin, asama, dinleme]);
  useEffect(() => () => sesiDurdur(), []);

  const cevap = (biliyorum: boolean) => {
    if (!simdiki || !sira) return;
    void cevapYaz(kapi, oku, simdiki.id, biliyorum, bugun, iz);
    const ilkKez = !tekrarlanan.includes(simdiki.id);
    if (biliyorum && ilkKez) setIlkSeferde((n) => n + 1);
    if (!biliyorum && ilkKez) setTekrarlanan((t) => [...t, simdiki.id]);
    setSira(siraIlerlet(sira, simdiki.id, biliyorum));
    setAsama('dinle');
    setYazilan('');
    setYaziSonucu(null);
  };

  const atlaBunu = () => {
    if (!simdiki || !sira) return;
    void atlaYaz(kapi, oku, simdiki.id, bugun);
    setAtlanan((n) => n + 1);
    setSira(siraIlerlet(sira, simdiki.id, true));
    setYazilan('');
    setYaziSonucu(null);
  };

  const denetle = () => {
    if (!simdiki) return;
    setYaziSonucu(yaziDogruMu(yazilan, simdiki.kelime));
    setAsama('goster');
  };

  const bitti = sira !== null && sira.length === 0;
  const kalan = sira?.length ?? 0;

  return (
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
        <Yazi tur="kartBasligi" style={stiller.esnek}>
          {DIL_ADI[DIL]}
        </Yazi>
        {!bitti && sira !== null && <Yazi tur="ikincil">{`${kalan} kart kaldı`}</Yazi>}
      </View>

      <ScrollView contentContainerStyle={stiller.icerik} keyboardShouldPersistTaps="handled">
        {sira !== null && toplam === 0 && (
          <View style={stiller.bitis}>
            <Yazi tur="bolumBasligi">Bugünlük kart yok</Yazi>
            <Yazi tur="ikincil">
              {dinleme
                ? 'Dinlenecek cümle kalmadı. Kelime öğrendikçe onların cümleleri de buraya gelir.'
                : 'Tekrarı gelen kelime ve yeni kelime kalmadı. Yarın görüşürüz.'}
            </Yazi>
            <Dugme tur="ana" etiket="Kapat" onPress={() => router.back()} />
          </View>
        )}

        {bitti && toplam > 0 && (
          <View style={stiller.bitis}>
            <Ionicons name="checkmark-circle" size={56} color={renk.ana} />
            <Yazi tur="bolumBasligi">Bugünlük bitti</Yazi>
            <Yazi>
              {dinleme
                ? `${toplam} cümle dinledin; ${ilkSeferde} tanesini ilk seferde anladın.`
                : yazma
                  ? `${toplam} kelime; ${ilkSeferde} tanesini ilk seferde doğru yazdın.`
                  : `${toplam} kelime çalıştın; ${ilkSeferde} tanesini ilk seferde bildin.`}
            </Yazi>
            {atlanan > 0 && (
              <Yazi tur="ikincil">{`${atlanan} kelimeyi atladın; birkaç gün sonra yeniden sorulacak.`}</Yazi>
            )}
            {tekrarlanan.length > 0 && (
              <Yazi tur="ikincil">{`${tekrarlanan.length} kelime yarın yeniden gelecek.`}</Yazi>
            )}
            <Dugme tur="ana" etiket="Kapat" onPress={() => router.back()} />
          </View>
        )}

        {simdiki && dinleme && (
          <View style={stiller.kart}>
            <Yazi tur="kutuBasligi" renk={renk.vurguYazi} style={stiller.ortala}>
              Dinle ve anla
            </Yazi>
            <View style={stiller.sesSatiri}>
              <Pressable
                onPress={() => seslendir(dinlemeMetni(simdiki), DIL)}
                accessibilityRole="button"
                accessibilityLabel="Cümleyi dinle"
                style={({ pressed }) => [stiller.sesDugmesi, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="volume-high" size={40} color={renk.yuzey} />
              </Pressable>
              <Pressable
                onPress={() => seslendir(dinlemeMetni(simdiki), DIL, true)}
                accessibilityRole="button"
                accessibilityLabel="Yavaş dinle"
                style={({ pressed }) => [stiller.yavas, pressed && { opacity: 0.7 }]}
              >
                <Yazi tur="etiket" kalinlik="yariKalin" renk={renk.ana}>
                  Yavaş
                </Yazi>
              </Pressable>
            </View>
            {asama === 'dinle' ? (
              <>
                <Yazi tur="ikincil" style={stiller.ortala}>
                  Cümleyi dinle, ne dediğini anlamaya çalış. İstediğin kadar yeniden dinleyebilirsin.
                </Yazi>
                <Dugme tur="ana" etiket="Göster" onPress={() => setAsama('goster')} />
              </>
            ) : (
              <View style={stiller.arka}>
                <RusYazi boyut={22} style={stiller.ortala} accessibilityLanguage="ru">
                  {dinlemeMetni(simdiki)}
                </RusYazi>
                <Yazi tur="bolumBasligi" style={stiller.ortala}>
                  {simdiki.ornekAnlam}
                </Yazi>
                {!cumle && (
                  <RusYazi boyut={16} renk={renk.ikincil} style={stiller.ortala}>
                    {`${simdiki.kelime} — ${simdiki.anlam}`}
                  </RusYazi>
                )}
                <View style={stiller.ikili}>
                  <Dugme tur="ikincil" etiket="Anlamadım" onPress={() => cevap(false)} style={stiller.esnek} />
                  <Dugme tur="ana" etiket="Anladım" onPress={() => cevap(true)} style={stiller.esnek} />
                </View>
              </View>
            )}
          </View>
        )}

        {simdiki && !dinleme && (
          <View style={stiller.kart}>
            {cumle ? (
              // Kiril harfli konu adı uygulamanın yazı tipinde karışık görünüyordu: sistem yazı tipiyle.
              <RusYazi boyut={15} kalin renk={renk.vurguYazi} style={stiller.ortala}>
                {[simdiki.konu || 'Gramer', izGorunumu(simdiki, iz).sonraki === null && 'yeni']
                  .filter(Boolean)
                  .join(' · ')}
              </RusYazi>
            ) : (
              izGorunumu(simdiki, iz).sonraki === null && (
                <Yazi tur="kutuBasligi" renk={renk.vurguYazi} style={stiller.ortala}>
                  Yeni kelime
                </Yazi>
              )
            )}

            {cumle && asama === 'dinle' && (
              <View style={stiller.cumleOn}>
                <RusYazi boyut={24} style={stiller.ortala} accessibilityLanguage="ru">
                  {simdiki.ornek.split(BOSLUK)[0]}
                  <RusYazi boyut={24} kalin renk={renk.ana}>
                    {' ____ '}
                  </RusYazi>
                  {simdiki.ornek.split(BOSLUK)[1] ?? ''}
                </RusYazi>
                {!!simdiki.ipucu && (
                  <RusYazi boyut={20} renk={renk.ikincil} style={stiller.ortala} accessibilityLanguage="ru">
                    {`(${simdiki.ipucu})`}
                  </RusYazi>
                )}
                <Yazi tur="ikincil" style={stiller.ortala}>
                  {simdiki.ornekAnlam}
                </Yazi>
              </View>
            )}

            {!cumle && (
              <View style={stiller.sesSatiri}>
                <Pressable
                  onPress={() => seslendir(simdiki.kelime, DIL)}
                  accessibilityRole="button"
                  accessibilityLabel="Dinle"
                  style={({ pressed }) => [stiller.sesDugmesi, pressed && { opacity: 0.7 }]}
                >
                  <Ionicons name="volume-high" size={40} color={renk.yuzey} />
                </Pressable>
                <Pressable
                  onPress={() => seslendir(simdiki.kelime, DIL, true)}
                  accessibilityRole="button"
                  accessibilityLabel="Yavaş dinle"
                  style={({ pressed }) => [stiller.yavas, pressed && { opacity: 0.7 }]}
                >
                  <Yazi tur="etiket" kalinlik="yariKalin" renk={renk.ana}>
                    Yavaş
                  </Yazi>
                </Pressable>
              </View>
            )}
            {!sesVarMi() && (
              <Yazi tur="etiket" style={stiller.ortala}>
                Ses uygulamanın yeni sürümüyle gelecek.
              </Yazi>
            )}

            {asama === 'dinle' && yazma && (
              <View style={stiller.yazma}>
                <TextInput
                  value={yazilan}
                  onChangeText={setYazilan}
                  onSubmitEditing={denetle}
                  placeholder={cumle ? 'Boşluğa gelen kelime' : 'Duyduğunu yaz'}
                  placeholderTextColor={renk.soluk}
                  autoCapitalize="none"
                  autoCorrect={false}
                  spellCheck={false}
                  returnKeyType="done"
                  accessibilityLabel={cumle ? 'Boşluğa gelen kelimeyi yaz' : 'Duyduğun kelimeyi yaz'}
                  style={stiller.giris}
                />
                <Yazi tur="etiket">Klavyeyi 🌐 ile Rusçaya çevir. Vurgu işareti gerekmez.</Yazi>
                <View style={stiller.ikili}>
                  <Dugme
                    tur="ikincil"
                    etiket="Atla"
                    onPress={atlaBunu}
                    style={stiller.esnek}
                    erisimIpucu="Yazımını henüz bilmiyorum; birkaç gün sonra yeniden sor"
                  />
                  <Dugme tur="ikincil" etiket="Göster" onPress={() => setAsama('goster')} style={stiller.esnek} />
                  <Dugme tur="ana" etiket="Denetle" onPress={denetle} pasif={!yazilan.trim()} style={stiller.esnek} />
                </View>
              </View>
            )}

            {/* P-139: biliyorsan göstermeden geç. */}
            {asama === 'dinle' && !yazma && (
              <View style={stiller.ikili}>
                <Dugme tur="ikincil" etiket="Göster" onPress={() => setAsama('goster')} style={stiller.esnek} />
                <Dugme tur="ana" etiket="Biliyorum" onPress={() => cevap(true)} style={stiller.esnek} />
              </View>
            )}

            {asama === 'goster' && (
              <View style={stiller.arka}>
                {yaziSonucu === true && (
                  <View style={[stiller.sonuc, { backgroundColor: renk.anaAcik }]}>
                    <Ionicons name="checkmark-circle" size={22} color={renk.ana} />
                    <Yazi kalinlik="kalin" renk={renk.anaKoyu}>
                      Doğru
                    </Yazi>
                  </View>
                )}
                {yaziSonucu === false && <YanlisYazi yazilan={yazilan} kelime={simdiki.kelime} />}

                {cumle && (
                  <View style={stiller.arka}>
                    <Pressable
                      onPress={() => seslendir(doluCumle(simdiki), DIL)}
                      accessibilityRole="button"
                      accessibilityLabel={`Cümleyi dinle: ${simdiki.ornekAnlam}`}
                      style={({ pressed }) => [stiller.ornek, pressed && { opacity: 0.75 }]}
                    >
                      <View style={stiller.ornekSatir}>
                        <Ionicons name="volume-medium-outline" size={22} color={renk.ana} />
                        <RusYazi boyut={22} style={stiller.esnek} accessibilityLanguage="ru">
                          {simdiki.ornek.split(BOSLUK)[0]}
                          <RusYazi boyut={22} kalin renk={renk.ana}>
                            {simdiki.kelime}
                          </RusYazi>
                          {simdiki.ornek.split(BOSLUK)[1] ?? ''}
                        </RusYazi>
                      </View>
                      <Yazi tur="ikincil">{simdiki.ornekAnlam}</Yazi>
                    </Pressable>
                    {!!simdiki.ipucu && (
                      <RusYazi boyut={18} style={stiller.ortala} accessibilityLanguage="ru">
                        {`${simdiki.ipucu} → ${simdiki.kelime}`}
                      </RusYazi>
                    )}
                    {!!simdiki.not && (
                      <Yazi tur="ikincil" style={stiller.ortala}>
                        {simdiki.not}
                      </Yazi>
                    )}
                    {!!kurallar[simdiki.paket] && (
                      <Dugme tur="yazi" etiket="Kuralı gör" onPress={() => setKuralAcik(true)} />
                    )}
                  </View>
                )}

                {!cumle && (
                  <>
                    <RusYazi boyut={40} kalin style={stiller.ortala} accessibilityLanguage="ru">
                      {simdiki.kelime}
                    </RusYazi>
                    {!!turMetni(simdiki) && (
                      <Yazi tur="ikincil" style={stiller.ortala}>
                        {turMetni(simdiki)}
                      </Yazi>
                    )}
                    <Yazi tur="bolumBasligi" style={stiller.ortala}>
                      {simdiki.anlam}
                    </Yazi>

                    {!!simdiki.ornek && (
                      <Pressable
                        onPress={() => seslendir(simdiki.ornek, DIL)}
                        accessibilityRole="button"
                        accessibilityLabel={`Örnek cümleyi dinle: ${simdiki.ornekAnlam}`}
                        style={({ pressed }) => [stiller.ornek, pressed && { opacity: 0.75 }]}
                      >
                        <View style={stiller.ornekSatir}>
                          <Ionicons name="volume-medium-outline" size={22} color={renk.ana} />
                          <RusYazi boyut={20} style={stiller.esnek} accessibilityLanguage="ru">
                            {simdiki.ornek}
                          </RusYazi>
                        </View>
                        {!!simdiki.ornekAnlam && <Yazi tur="ikincil">{simdiki.ornekAnlam}</Yazi>}
                      </Pressable>
                    )}
                    {!!simdiki.not && (
                      <RusYazi boyut={16} renk={renk.ikincil}>
                        {simdiki.not}
                      </RusYazi>
                    )}
                  </>
                )}

                {yazma && yaziSonucu === null ? (
                  // Yazmadan gösterildi: yazımda "Tekrar" sayılır, birkaç kart sonra yeniden yazılır.
                  <Dugme tur="ana" etiket="Devam" onPress={() => cevap(false)} />
                ) : yaziSonucu === null ? (
                  <View style={stiller.ikili}>
                    <Dugme tur="ikincil" etiket="Tekrar" onPress={() => cevap(false)} style={stiller.esnek} />
                    <Dugme tur="ana" etiket="Biliyorum" onPress={() => cevap(true)} style={stiller.esnek} />
                  </View>
                ) : (
                  <Dugme tur="ana" etiket="Devam" onPress={() => cevap(yaziSonucu)} />
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <AltSayfa
        gorunur={kuralAcik}
        onKapat={() => setKuralAcik(false)}
        baslik={simdiki?.konu || 'Kural'}
        sagKapat="Kapat"
      >
        <View style={stiller.kuralSayfa}>
          <RusYazi boyut={17} selectable>
            {simdiki ? kurallar[simdiki.paket] : ''}
          </RusYazi>
        </View>
      </AltSayfa>
    </View>
  );
}

/** Yanlış yazılanı harf harf: yanlış harfler kırmızı, eksik harf sayısı. */
function YanlisYazi({ yazilan, kelime }: { yazilan: string; kelime: string }) {
  const { harfler, eksik } = harfKarsilastir(yazilan, kelime);
  return (
    <View style={[stiller.sonuc, { backgroundColor: renk.vurguAcik }]}>
      <Ionicons name="close-circle" size={22} color={renk.hata} />
      <Yazi renk={renk.vurguYazi}>Sen yazdın: </Yazi>
      <RusYazi boyut={20} kalin accessibilityLanguage="ru">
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
    gap: 12,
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
  yazma: { gap: 10 },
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
  arka: { gap: 12 },
  cumleOn: { gap: 10, paddingVertical: 8 },
  kuralSayfa: { gap: 12, paddingBottom: 16 },
  sonuc: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, padding: 12, borderRadius: 12 },
  ornek: { gap: 6, padding: 14, borderRadius: 12, backgroundColor: renk.zemin },
  ornekSatir: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ikili: { flexDirection: 'row', gap: 12, marginTop: 4 },
  bitis: { alignItems: 'center', gap: 14, paddingVertical: 40 },
  ortala: { textAlign: 'center' },
  esnek: { flex: 1 },
});
