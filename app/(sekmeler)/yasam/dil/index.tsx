// Rusça (P-138; `docs/dil-ogrenimi.md`): Programlar → Rusça. Bugünkü kartlar ve "Çalışmaya başla";
// dağarcık (Biliyorum · Öğreniyorum · Zorlandıklarım · Henüz görmediklerim); paket ekleme (Claude'un
// hazırladığı metni yapıştırma ya da 30 kelimelik deneme paketi); dağarcığı Claude'a yapıştırılacak
// metin olarak paylaşma; günlük yeni kelime ayarı (P-143: çalışma hep yazarak; türe göre bildiklerin). P-139: paketler sunucudan iner;
// oturum açıksa ilerleme kişinin kendi sunucu satırlarına yazılır (Claude oradan okur).

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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
  GRUP_ADI,
  GRUPLAR,
  grupSayilari,
  konuDagilimi,
  cumleMi,
  dinlemeSayilari,
  dinlenebilirMi,
  type TurSatiri,
  turDagilimi,
  fiilCiftleri,
  izGorunumu,
  GUNLUK_YENI_SECENEKLERI,
  gunlukYeniMetni,
  paketOku,
  VARSAYILAN_GUNLUK_YENI,
  type DilKodu,
  type Kelime,
  type Paket,
} from '@/mantik/dil';
import { DENEME_PAKETI, DENEME_PAKETI_ADI } from '@/mantik/dilPaketleri';
import { dilPaketleri, ilerlemeYaz, paketIndir, type SunucuPaketi } from '@/sunucu/dil';
import { sunucu } from '@/sunucu/istemci';
import { useOturum } from '@/sunucu/oturum';
import { useSunucu } from '@/sunucu/useSunucu';
import { ayarYaz } from '@/veri/ayar';
import { kelimeler, paketiEkle } from '@/veri/dil';
import { useAyar, useSorgu } from '@/veri/kancalar';
import { yeniKimlik } from '@/veri/kimlik';
import { useBugun } from '@/veri/useBugun';
import { useVeri } from '@/veri/VeriSaglayici';

const DIL: DilKodu = 'ru';
/** İlerleme değişince sunucuya yazmadan önce bekleme (çalışırken her cevapta gitmesin). */
const ESITLEME_BEKLEMESI = 4000;
/** Son gönderilen dağarcığın imzası (ekran yeniden açılınca aynısı gitmesin). */
let sonImza = '';

function imza(kelimeler: readonly Kelime[]): string {
  return kelimeler
    .map(
      (k) =>
        `${k.id}:${k.aralik}:${k.hata}:${k.sonraki ?? ''}:${k.yazim.aralik}:${k.yazim.hata}:${k.yazim.sonraki ?? ''}:${k.dinleme.aralik}:${k.dinleme.sonraki ?? ''}`,
    )
    .join('|');
}

/** P-139: oturum açıksa dağarcık değişince ilerleme sunucuya yazılır. */
function useIlerlemeEsitleme(kelimelerListesi: readonly Kelime[] | undefined) {
  const oturum = useOturum();
  const acik = oturum.durum === 'var';
  const simdiki = kelimelerListesi ? imza(kelimelerListesi) : null;
  useEffect(() => {
    if (!acik || simdiki === null || simdiki === sonImza || !kelimelerListesi) return;
    const zaman = setTimeout(() => {
      ilerlemeYaz(DIL, kelimelerListesi).then(
        () => {
          sonImza = simdiki;
        },
        (e: unknown) => console.warn('Dil ilerlemesi yazılamadı', e),
      );
    }, ESITLEME_BEKLEMESI);
    return () => clearTimeout(zaman);
    // imza değişince yeniden kurulur; liste aynı imzayla yeniden gelirse beklemez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acik, simdiki]);
}

/** Bir satır: ad, bildiğin / toplam ve çubuk. */
function OranSatiri({ s, ek, onPress }: { s: TurSatiri; ek?: string; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={stiller.turSatiri}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${s.ad}: ${s.toplam} içinden ${s.bildigim} tanesini biliyorsun`}
    >
      <View style={stiller.turUst}>
        <Yazi style={stiller.esnek}>{s.ad}</Yazi>
        <Yazi tur="ikincil">{`${s.bildigim} / ${s.toplam}`}</Yazi>
        {onPress && <Ionicons name="book-outline" size={18} color={renk.ana} />}
      </View>
      <View style={stiller.cubuk}>
        <View style={[stiller.cubukDolu, { width: `${Math.round((100 * s.bildigim) / s.toplam)}%` }]} />
      </View>
      {!!ek && <Yazi tur="etiket">{ek}</Yazi>}
    </Pressable>
  );
}

export default function Rusca() {
  const { kapi } = useVeri();
  const bugun = useBugun();
  const kisaMesaj = useKisaMesaj();
  const liste = useSorgu(['dil'], (o) => kelimeler(o, DIL), []);
  const gunlukYeni = useAyar('dil_gunluk_yeni').veri ?? VARSAYILAN_GUNLUK_YENI;
  const [paketAcik, setPaketAcik] = useState(false);
  const [paylasAcik, setPaylasAcik] = useState(false);
  const [metin, setMetin] = useState('');
  const sunucuPaketleri = useSunucu(sunucu ? () => dilPaketleri(DIL) : null, 'dil-paketleri');
  const [inen, setInen] = useState<string | null>(null);
  useIlerlemeEsitleme(liste.veri);

  const hepsi = liste.veri ?? [];
  const eklenenPaketler = new Set(hepsi.map((k) => k.paket));
  // P-145: yazma yeniden seçenek; kapalıyken anlamın takvimi. Dinle-anla ayrı.
  const yazma = useAyar('dil_yazma').veri === true;
  const bugunku = bugunkuKartlar(
    hepsi.map((k) => izGorunumu(k, yazma ? 'yazim' : 'anlam')),
    bugun,
    gunlukYeni,
  );
  const dinlenecek = bugunkuKartlar(
    hepsi.filter(dinlenebilirMi).map((k) => izGorunumu(k, 'dinleme')),
    bugun,
    gunlukYeni,
  );
  const dinlemeSayisi = dinlemeSayilari(hepsi);
  const sayilar = grupSayilari(hepsi);
  const turler = turDagilimi(hepsi);
  const ciftler = fiilCiftleri(hepsi);
  const konular = konuDagilimi(hepsi);
  const kurallar = useAyar('dil_kurallar').veri ?? {};
  const [kuralAcik, setKuralAcik] = useState<{ baslik: string; metin: string } | null>(null);
  const konununKurali = (konu: string) => {
    const k = hepsi.find((x) => cumleMi(x) && (x.konu || x.paket) === konu);
    return k ? kurallar[k.paket] : undefined;
  };
  const denemeVar = hepsi.some((k) => k.paket === DENEME_PAKETI_ADI);
  const okunan = metin.trim() ? paketOku(metin) : null;

  const ekle = (paketMetni: string) => paketiKaydet(paketOku(paketMetni));

  const sunucudanEkle = (p: SunucuPaketi) => {
    setInen(p.id);
    paketIndir(p)
      .then(
        (paket) => {
          if (p.kural) void ayarYaz(kapi, 'dil_kurallar', { ...kurallar, [p.ad]: p.kural });
          paketiKaydet(paket);
        },
        () => kisaMesaj('Şu an bağlanamıyor; biraz sonra yeniden dene.'),
      )
      .finally(() => setInen(null));
  };

  const paketiKaydet = (p: Paket) => {
    if (p.kelimeler.length === 0) {
      kisaMesaj('Pakette kelime bulunamadı.');
      return;
    }
    const ne = p.kelimeler.some(cumleMi) ? 'cümle' : 'kelime';
    void paketiEkle(kapi, p, bugun, yeniKimlik).then(({ eklenen, atlanan }) => {
      kisaMesaj(atlanan > 0 ? `${eklenen} ${ne} eklendi; ${atlanan} tanesi zaten vardı.` : `${eklenen} ${ne} eklendi.`);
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
            Kelime paketlerini Claude hazırlar; aşağıdaki paketlerden birini ekle ya da önce 30 kelimelik denemeyle
            başla.
          </Yazi>
          <Dugme tur="ana" etiket="Deneme paketini ekle (30 kelime)" onPress={() => ekle(DENEME_PAKETI)} />
          <Dugme tur="ikincil" etiket="Paket yapıştır" onPress={() => setPaketAcik(true)} />
        </Bolum>
      )}

      {hepsi.length > 0 && (
        <>
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi">{yazma ? 'Bugün · kelimeler (yazarak)' : 'Bugün · kelimeler'}</Yazi>
            <Yazi tur="bolumBasligi">{bugunMetni(bugunku)}</Yazi>
            <Dugme
              tur="ana"
              etiket="Kelime çalış"
              pasif={bugunku.length === 0}
              onPress={() => router.push('/dil/calis')}
            />
          </Bolum>

          {/* P-145: dinle-anla: bilinen kelimelerin örnek cümleleri yazısız. */}
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi">Dinle ve anla</Yazi>
            <Yazi tur="bolumBasligi">
              {dinlemeSayisi.toplam === 0 ? 'Kelime öğrendikçe cümleler gelir' : bugunMetni(dinlenecek)}
            </Yazi>
            {dinlemeSayisi.toplam > 0 && (
              <Yazi tur="ikincil">{`Anladığın cümleler: ${dinlemeSayisi.anladigim} / ${dinlemeSayisi.toplam}`}</Yazi>
            )}
            <Dugme
              tur="ikincil"
              etiket="Dinleyerek çalış"
              pasif={dinlenecek.length === 0}
              onPress={() => router.push('/dil/calis?mod=dinle')}
            />
          </Bolum>

          <Pressable
            onPress={() => router.push('/yasam/dil/kelimeler')}
            accessibilityRole="button"
            accessibilityLabel={`Kelimelerim: ${GRUPLAR.map((g) => `${GRUP_ADI[g]} ${sayilar[g]}`).join(', ')}`}
            style={({ pressed }) => [stiller.dagarcik, pressed && { opacity: 0.75 }]}
          >
            <View style={stiller.dagarcikBaslik}>
              <Yazi tur="kartBasligi" style={stiller.esnek}>{`Kelimelerim (${hepsi.length})`}</Yazi>
              <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
            </View>
            <View style={stiller.sayilar}>
              {GRUPLAR.map((g) => (
                <View key={g} style={stiller.sayi}>
                  <Yazi tur="bolumBasligi" renk={g === 'bildigim' ? renk.ana : renk.yazi}>
                    {String(sayilar[g])}
                  </Yazi>
                  <Yazi tur="etiket" style={stiller.ortala}>
                    {GRUP_ADI[g]}
                  </Yazi>
                </View>
              ))}
            </View>
          </Pressable>

          {/* P-143: türe göre bildiklerin. */}
          <Bolum style={stiller.bolum}>
            <Yazi tur="kutuBasligi" accessibilityRole="header">
              Türe göre bildiklerin
            </Yazi>
            {turler.map((s) => (
              <OranSatiri
                key={s.ad}
                s={s}
                ek={
                  s.ad === 'Fiil' && ciftler.toplam > 0
                    ? `Tamamlanmış / süren çifti olan fiiller: ${ciftler.bildigim} / ${ciftler.toplam}`
                    : undefined
                }
              />
            ))}
          </Bolum>

          {/* P-144: gramer (boşluk doldurma) konuları; dokununca kuralı. */}
          {konular.length > 0 && (
            <Bolum style={stiller.bolum}>
              <Yazi tur="kutuBasligi" accessibilityRole="header">
                Gramer
              </Yazi>
              {konular.map((s) => {
                const kural = konununKurali(s.ad);
                return (
                  <OranSatiri
                    key={s.ad}
                    s={s}
                    onPress={kural ? () => setKuralAcik({ baslik: s.ad, metin: kural }) : undefined}
                  />
                );
              })}
            </Bolum>
          )}

          <Dugme tur="ikincil" etiket="Dağarcığımı paylaş" onPress={() => setPaylasAcik(true)} />
          <Dugme tur="ikincil" etiket="Paket ekle" onPress={() => setPaketAcik(true)} />

          <Bolum style={stiller.bolum}>
            <View style={stiller.ayarSatiri}>
              <View style={stiller.esnek}>
                <Yazi kalinlik="yariKalin">Yazarak çalış</Yazi>
                <Yazi tur="ikincil">Kelimeyi dinledikten sonra klavyeyle yaz; doğruysa biliyorsun.</Yazi>
              </View>
              <AcKapa acik={yazma} etiket="Yazarak çalış" onDegis={(a) => void ayarYaz(kapi, 'dil_yazma', a)} />
            </View>
            <Yazi kalinlik="yariKalin">Günde yeni kelime</Yazi>
            <View style={stiller.cipler}>
              {GUNLUK_YENI_SECENEKLERI.map((n) => (
                <SecenekHapi
                  key={n}
                  etiket={gunlukYeniMetni(n)}
                  secili={gunlukYeni === n}
                  onPress={() => void ayarYaz(kapi, 'dil_gunluk_yeni', n)}
                />
              ))}
            </View>
          </Bolum>
        </>
      )}

      {(sunucuPaketleri.veri ?? []).length > 0 && (
        <View style={stiller.paketler}>
          <Yazi tur="bolumBasligi" accessibilityRole="header">
            Paketler
          </Yazi>
          {(sunucuPaketleri.veri ?? []).map((p) => {
            const eklendi = eklenenPaketler.has(p.ad);
            return (
              <View key={p.id} style={stiller.paketSatiri}>
                <View style={stiller.esnek}>
                  <Yazi tur="kartBasligi">{p.ad}</Yazi>
                  <Yazi tur="ikincil">
                    {[`${p.sayi} ${p.tur === 'cumle' ? 'cümle' : 'kelime'}`, p.aciklama].filter(Boolean).join(' · ')}
                  </Yazi>
                  {!!p.kural && (
                    <Pressable
                      onPress={() => setKuralAcik({ baslik: p.ad, metin: p.kural })}
                      accessibilityRole="button"
                      hitSlop={8}
                    >
                      <Yazi tur="etiket" renk={renk.ana} kalinlik="yariKalin">
                        Kuralı oku
                      </Yazi>
                    </Pressable>
                  )}
                </View>
                {eklendi ? (
                  <Yazi tur="etiket" renk={renk.ana} kalinlik="yariKalin">
                    Eklendi ✓
                  </Yazi>
                ) : (
                  <Dugme
                    tur="vurgu"
                    etiket={inen === p.id ? 'İniyor…' : 'Ekle'}
                    pasif={inen !== null}
                    onPress={() => sunucudanEkle(p)}
                  />
                )}
              </View>
            );
          })}
        </View>
      )}

      <AltSayfa gorunur={!!kuralAcik} onKapat={() => setKuralAcik(null)} baslik={kuralAcik?.baslik} sagKapat="Kapat">
        <View style={stiller.sayfa}>
          <RusYazi boyut={17} selectable>
            {kuralAcik?.metin}
          </RusYazi>
        </View>
      </AltSayfa>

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
  paketler: { gap: 8 },
  ayarSatiri: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  paketSatiri: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.cizgi,
    borderRadius: olcu.kose.kart,
    padding: olcu.kartIci,
  },
  turSatiri: { gap: 4 },
  turUst: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cubuk: { height: 8, borderRadius: 4, backgroundColor: renk.cizgi, overflow: 'hidden' },
  cubukDolu: { height: 8, borderRadius: 4, backgroundColor: renk.ana },
  esnek: { flex: 1 },
});
