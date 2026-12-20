# Teknik yapı

_Son güncelleme: 16 Ekim 2026_

## Yığın

- Expo SDK 57, React Native 0.86, React 19.2, TypeScript (strict, `noUncheckedIndexedAccess`), expo-router.
- Yerel veri: expo-sqlite. Sunucu: Supabase (Postgres + e-posta kodu ile giriş + satır düzeyi yetki + Realtime + bir Edge Function).
- Bildirim: expo-notifications (yalnız yerel). Alarm: react-native-alarm-scheduler (iOS 26 AlarmKit). Ses: expo-audio. Dosya/fotoğraf: expo-image-picker, expo-document-picker, expo-file-system. Rehber: expo-contacts (seçici).
- Derleme ve dağıtım: EAS Build, TestFlight (EAS Submit), EAS Update.

## Klasörler

| Klasör | Ne var |
|---|---|
| `app/` | Ekranlar (expo-router). `(sekmeler)/` dört sekme, her sekmenin kendi yığını. `kart/[id]` tam ekran kart görünümü. |
| `bilesen/` | Arayüz parçaları; konuya göre alt klasörler (ajanda, giris, kart, plan, gruplar, listeler, kutuphane, oturum, paylasim…). |
| `mantik/` | Saf mantık; arayüzden ve veritabanından bağımsız; Jest testleri `__testler__`. |
| `veri/` | Yerel veritabanı: göçler, **tek yazma kapısı** (`kapi.ts`), değişiklik yayını (`yayin.ts`), kancalar (`useSorgu`, `useAyar`). |
| `sunucu/` | Supabase istemcisi, şema (`sema.sql`), şema denemesi (PGlite), Edge Function, kurulum notu (`KURULUM.md`). |
| `docs/` | Bu belgeler. |

Kural: veritabanına yazan her şey `veri/kapi.ts` üzerinden geçer ve hangi konuların değiştiğini duyurur (`ayar · kart · not · plan · animsatici · kisi · kutuphane`); ekranlar ilgilendikleri konulara abone olup kendiliğinden tazelenir.

## Veri: nerede ne durur

**Telefon (SQLite, göç sürümü `PRAGMA user_version`):**

| Sürüm | Tablolar |
|---|---|
| 1 | `ayar` (anahtar-değer: ad, giriş kutuları, son yedek, ilk açılış, bağlı e-posta…) |
| 2 | `kart`, `blok`, `kayit` (kartın tanımı ayrı, her günün kaydı ayrı) |
| 3 | `not` |
| 4 | `plan`, `alan_durumu`, `soru_cevap` |
| 5 | `animsatici`, `animsatici_gun` |
| 6 | `kisi` (Kişilerim; kişinin verdiği adlar telefonda kalır) |
| 7 | `kutuphane` (kart ya da planın kayıtsız kopyası, JSON içerik) |
| 8 | `animsatici.alarm` (alarm olarak çalar) |
| 9 | `paylasilan` (başka uygulamadan paylaşılan bağlantılar, Gelenler'de), `kart.alarm` |
| 10 | `blok.durum` ("Proje adımları"nın kalıcı durumu, JSON: adım başına yapıldığı gün, bitiş günü) |
| 11 | `animsatici.bitis` ("Süre sonra"nın çalacağı an, ISO); `animsatici.gunler` artık hafta günü listesi (JSON, 0 = Pzt); eski `hergun / haftaici / haftasonu` okurken çevrilir |
| 12 | `kart.sira` görünen sırayla yeniden numaralanır (saat, sonra eski sıra); ajanda artık yalnız `sira`ya göre dizilir. Yeni kartın sırası `yeniKartKaydet` içinde `yeniKartSirasi` ile verilir; sürüklemede `siraDegisikligi` (komşuların ortası) → `siralariYaz` |
| 13 | `kart.bag`: kartın bir grup etkinliğine bağı (`bulusma:<id>\|<gün>\|<saat>`); kaynağı `grup` olan kart (grubun adı `gelen_kimden`de) |
| 14 | `animsatici.ses` (bildirim sesi; null = telefonun sesi) |
| 15 | Planlar yerine **programlar**: pilottaki planlar, kartları ve kütüphanedeki plan kopyaları silinir; `plan` ve `soru_cevap` kalkar. Yeni: `program` (ad, alanlar JSON, neden, süre gün / null, durum `hazir\|uygulaniyor\|ara\|bitti`, son başlangıç, yıldız, değerlendirme, kaynak), `program_kart` (programın kartı: gün = başlangıçtan kaç gün sonra, saat, hatırlatma, alarm, tekrar, bloklar JSON). `alan_durumu`na `ad`, `aciklama`, `sira` (kişinin eklediği alan, anahtar `ozel-<id>`). `kart.plan_id` artık programı gösterir |
| 16 | `not.igneli` (Giriş'te görünen notlar) |
| 17 | Zamanlayıcı: `animsatici.toplam_ms` (halka için toplam süre, ms; +1 dk ile büyür), `animsatici.duraklama` (duraklatılmışsa kalan süre, ms; çalışırken NULL). Duraklatılmış zamanlayıcı hiçbir güne düşmez (bildirim / alarm planına girmez) ve eski "Süre sonra" temizliğinde silinmez |
| 18 | `kart.alarm_sesi`, `program_kart.alarm_sesi` (alarmın sesi: `mantik/sesler` adı ya da NULL = telefonun alarm sesi). Alarm modülüne `soundName` (`zil.wav` …) olarak gider; ses alarm imzasına ve `metadata.ses`e girer, değişince alarm yeniden kurulur |
| 19 | `kart.seri_say` (tekrarlı kartta seri sayılsın mı: 1 / 0; NULL: kural, `mantik/karakter.ts`) |
| 20 | `kart.cesit` (kartın açıldığı isimli çeşit, `KartCesidi.id`; NULL: çeşitsiz). Bölmede yeni karta geçer |
| 21 | `program_kart.cesit` (programın kartının çeşidi; ajandaya geçen karta geçer) |
| 22 | Listelerim (P-58): `yerel_liste` (ad, açıklama, sıra, oluşturma) ve `yerel_madde` (liste → silinince maddeleri de silinir; metin, yapıldı, tarih, sıra). Kimlikleri `y-` ile başlar (`yerelListeMi`); ortak listeler sunucudadır. Tarihli madde `BanaVerilenler` üzerinden ajandaya düşer. Açılışta bir kez (`ayar.listeler_tasindi`) yalnız liste parçalarından oluşan tekrarsız, programsız, bağsız kartlar yerel listeye çevrilip silinir (`listeKartlariniTasi`) |
| 23 | Liste çeşitleri (P-61): `yerel_liste.cesit` (`yapilacak \| alisveris \| hazirlik \| not`, varsayılan `yapilacak`), `yerel_madde.miktar` (alışverişte "2 kg"; yoksa boş). Davranış `mantik/listeCesidi.ts`; alışveriş önerileri için `ayar.alisveris_gecmisi` (yalnız telefonda) |
| 24 | Görünümde sabit (P-65): `blok.sabit` (0/1) ve `kart.sabitler` (JSON: `tarih` (süre de), `saat` (hatırlatma da), `baslik`, `aciklama`; eski `zaman` = tarih+saat (P-67); NULL: hepsi değişir, ama eski kilitli kartta yalnız saat). Kural `mantik/gorunumDegisimi.ts`; paket, kütüphane içeriği ve verilen kart taşır |
| 25 | Alışkanlıklar (P-78): `kart.aliskanlik` (0/1) ve `kart.ajandada` (1/0; NULL: varsayılan: alışkanlık ajandada görünmez, öbürleri görünür). Kural `mantik/aliskanlik.ts` (`aliskanlikMi`: tekrarlı ve seçilmiş ya da programın kartı; `ajandadaMi`); `gununKartlari` ajandada olmayanları süzer. Bölme ve düzenlemede kartla taşınır |

Var olan bir göç değiştirilmez; yapı değişince yeni sürüm eklenir. Fotoğraf, ses ve belgeler uygulamanın `dosyalar/` klasöründe; tablolarda yolları durur.

**Sunucu (Supabase, `sunucu/sema.sql`):** `kullanici`, `baglanti`, `davet`, `gelen` (gönderilen kart, alınınca silinir), `grup`, `grup_uye`, `liste` (P-61: `cesit`), `liste_erisim`, `madde` (P-61: `miktar`). Kart verme (P-62): `ajanda_izni` (sahip, yetkili, durum `istek | izinli`), `verilen_kart` (veren, alan, kart JSON paket, başlangıç, durum `aktif | birakildi`), `verilen_yapildi` (kart, gün); yazma `ajanda_izni_iste`, `ajanda_izni_ver`, `kart_ver`, `karti_birak` işlevleriyle; `bulusma.baglanti` (görüntülü görüşme). Telefonda verilen kart `bag = verilen:<id>`, `kaynak = koc`, `kilitli`; eşitleme `bilesen/gruplar/KartVerme.tsx` (`verilenEslemesi`). İçerik kataloğu: `icerik_alan`, `icerik_kart`, `icerik_program`, `icerik_cesit` (isimli kart çeşitleri, P-41) herkese yalnız okunur; `icerik_cesit`e yalnız `tasarimci` tablosundaki hesaplar yazar (`tasarimci_miyim()`), yayında olmayanı da onlar görür. Bütün tablolarda satır düzeyi yetki; yazmaların çoğu işlevlerle (`kisi_ekle`, `grup_kur`, `liste_olustur`…). `npm run sunucu-denemesi` şemayı yerelde gerçek Postgres (PGlite) üzerinde dener.

## Yedek dosyası biçimi

Yeni bir ürünün pilot kullanıcılarının verisini taşıyabilmesi için bu biçim önemlidir.

- Tek JSON dosyası, adı `rites-yedek-YYYY-AA-GG.json`, parolasız.
- Alanlar:
  - `bicim`: `"rites-yedek"`
  - `surum`: veritabanı göç sürümü (şu an 16)
  - `olusturma`: ISO zaman
  - `dosyaKlasoru`: yedeği alan telefondaki dosya klasörü (geri yüklemede yollar yeni klasöre çevrilir)
  - `tablolar`: `{ tabloAdı: satır[] }` — satırlar SQLite sütun adlarıyla; JSON sütunlar metin olarak
  - `dosyalar`: `{ dosyaAdı: base64 }` — fotoğraf, ses, belge
- Yedeğe giren tablolar: `ayar, kart, blok, kayit, not, program, program_kart, alan_durumu, animsatici, animsatici_gun, kisi, kutuphane, paylasilan, yerel_liste, yerel_madde`. Sürüm 15'ten eski yedek geri yüklenirken plan kartları (ve blok / kayıtları) ile kütüphanedeki plan kopyaları alınmaz (`eskiPlanlariAyikla`).
- Geri yükleme tek işlemdir: telefondaki veriler silinir, yedektekiler yazılır; eski sürümden yedekte olmayan sütunlar varsayılanını alır; daha yeni sürümün yedeği reddedilir.

## Derleme ve dağıtım

| Ne | Nasıl |
|---|---|
| Günlük geliştirme | Geliştirme derlemesi (`expo-dev-client`, EAS profili `development`), kod `npx expo start` ile bilgisayardan gelir |
| Pilot kullanıcılar | TestFlight (EAS profili `production`, `eas build --platform ios --auto-submit`) |
| Küçük düzeltmeler | EAS Update (`eas update --channel production --environment production --platform ios --message "…"`); yalnız JavaScript değişikliklerinde. `--platform ios` şart: yoksa web paketi de üretilmeye çalışılır ve expo-sqlite'ın web dosyası (wa-sqlite.wasm) yüzünden hata verir (17 Ekim). Yeni yerel modül ya da izin değişikliği yeni derleme ister. |

- **İki uygulama:** TestFlight sürümü "Rites" (`com.behnanozturkmen.ritespilot`, şema `rites`); geliştirme derlemesi "Rites Dev" (`com.behnanozturkmen.ritespilot.dev`, şema `rites-dev`, koyu simge). Ayrım `app.config.js`te, `APP_VARIANT=development` ile (eas.json → development profili). İkisi aynı telefonda yan yana durur; verileri ayrıdır.
- Paket kimliği: `com.behnanozturkmen.ritespilot`. `runtimeVersion` politikası `appVersion`: uygulama sürümü (`app.json` → `version`) artırılınca eski derlemeler yeni güncellemeyi almaz. Yerel bir şey değiştiğinde sürüm artırılır ve yeniden derlenir.
- Sunucu adresi ve yayımlanabilir anahtar `.env.local`te (depoya girmez); EAS derlemeleri ve güncellemeleri için aynı değerler EAS ortam değişkenlerine (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) girilir.
- **Paketler `npm ci` ile kurulur, `npm install` ile değil.** Windows'taki `npm install` kilit dosyasından (`package-lock.json`) isteğe bağlı bir paketi (react-native-worklets) düşürdü; EAS'ın `npm ci` adımı bu yüzden "Install dependencies" aşamasında hata verdi (14 Ekim). Yeni paket yalnız `npx expo install <paket>` ile eklenir ve kilit dosyası değişince EAS'tan önce `npm ci` denenir.
- Expo Go ile kendi derleme arasında veri taşınmaz (iki ayrı uygulama); geçişte yedek alınıp geri yüklenir.

## Alarmlar (iOS 26 AlarmKit)

- `mantik/alarm.ts` planı kurar: alarmlı her (anımsatıcı, saat) için haftalık tekrarlı bir alarm; bugün ertelenmiş saat için tek seferlik alarm. Kimlikler metinden türetilen kararlı UUID'ler; `veri/alarmlar.ts` telefondakilerle farkı uygular (eksik eklenir, fazla ya da saati değişen kaldırılır).
- Tekrarlı alarm telefonda durur; Rites açılmasa da her gün çalar. Bildirim planı alarmlı anımsatıcıları atlar (yalnız alarm izni varsa).
- Alarmdaki Durdur / Ertele düğmesi Rites'ı açar; modül basışı telefonda kaydeder, `BildirimYoneticisi` açılışta ve öne gelişte okuyup işler.
- Modül yalnız kendi derlemede vardır (`requireOptionalNativeModule`); yoksa her şey bildirimle sürer. Info.plist'e `NSAlarmKitUsageDescription` eklentiyle girer.
- Kart alarmı: alarmlı kartın önümüzdeki 3 gündeki hatırlatmaları belirli tarihli tek seferlik alarmlar (`kartAlarmPlani`); Ertele düğmesi yok, Durdur kartı açar.
- Modüle yama: `patches/react-native-alarm-scheduler+1.0.1.patch` zaman damgası verilen tek seferlik alarmı AlarmKit `.fixed(Date)` ile kurar (modül normalde saatin ilk gelişinde çalar). `npm ci` sonrası `postinstall: patch-package` uygular; modül sürümü değişirse yama yeniden üretilmeli.
- Alarmdaki Ertele (`.custom` ikinci düğme) alarmı susturmuyor (P-4); Rites basışı işlerken `completeNativeAlarmAsync` + `cancelAlarmAsync` ile susturur, plan tekrarlıyı yeniden kurar.
- Sürüm 1.2.0 (16 Ekim: WebView ve modül yaması yeni derleme istedi). 14 Ekim: yeni yerel modül olduğu için sürüm 1.1.0 (`runtimeVersion` değişti): 1.0.0 derlemeleri bu güncellemeyi almaz, yeni derleme gerekir.

## Paylaşımla içerik almak

- `expo-sharing` eklentisi iOS'ta bir paylaşım eklentisi (share extension) ekler; App Group `group.com.behnanozturkmen.ritespilot` (EAS kendisi kaydeder). Kabul edilen: metin ve en çok 1 web adresi.
- 16 Ekim'den beri `eklentiler/paylasimAdi.js` eklentinin kodunu yamalar: paylaşılan App Group'taki listeye **eklenir** (her paylaşımın başında `rites-paylasim:<zaman>` işaret öğesi), "Gelenler'e eklendi." gösterilir, uygulama açılmaz. Yama uygulanamazsa (expo-sharing kodu değişmişse) derleme hata verir.
- `bilesen/paylasim/PaylasimAlici.tsx` Rites açılınca / öne gelince `Sharing.getSharedPayloads()` ile listeyi okur, temizler, işaretlere göre paylaşımlara böler (`paylasimlaraBol`), her bağlantıyı başlığıyla `paylasilan` tablosuna yazar. Eski eklenti `rites://expo-sharing` ile açarsa `+native-intent` Gelenler'e götürür.
- Video başlığı: `https://www.youtube.com/oembed?format=json&url=…` (anahtar yok, 4 sn zaman aşımı). Bu istek yalnız kişi paylaştığında, yalnız o bağlantı için gider.
- Paylaşım menüsündeki ad: `eklentiler/paylasimAdi.js` eklentinin görünen adını "Rites" yapar (app.json'da expo-sharing'den önce yazılmalı).
- Gömülü oynatma: `bilesen/kart/YoutubeOynatici.tsx`, `react-native-webview` içinde YouTube iframe'i. Sayfanın adresi (`baseUrl`) `https://<paket kimliği>`: YouTube gömülü oynatıcı Referer ister, yoksa "Hata 153" verir. Oynatıcıdaki bağlantılar dışarıda (YouTube uygulamasında) açılır.

## Denetim

`npm run denetim` = tip denetimi + lint + Jest (mantık testleri ve gerçek SQLite (sql.js) üzerinde veri testleri). `npm run sunucu-denemesi` = sunucu şeması.

## Fotoğraf büyütme

`bilesen/kart/BuyutulebilirFoto.tsx`: Modal içinde iOS `ScrollView` (`maximumZoomScale` 6, `centerContent`); çift dokunuş `scrollResponderZoomTo` ile. Ek yerel modül yok, EAS update ile gider. Yakınlaştırma yalnız iOS'ta (Android'de ScrollView zoom desteklemez; web'de yalnız tam ekran).

## Grup etkinlikleri: Buluşma (sunucu)

- Tablolar `bulusma` (grup, kuran, baslik, gun, saat?, yer) ve `bulusma_yanit` (geliyorum · belki · gelemem). Yazma yalnız işlevlerle: `bulusma_kur` (kuran geliyor sayılır), `bulusma_duzenle` (yalnız kuran; gün ya da saat değişince öteki yanıtlar silinir), `bulusma_yanitla` (null: geri al). Okuma `bulusmalarim()` (üyesi olduğum grupların son 30 günden bu yana buluşmaları). Silme: kuran ya da grubun kurucusu.
- Telefonda: "Geliyorum" denince yerel kart eklenir (`bulusmaKarti`; saatliyse 1 saat önce bildirim), başka yanıtta silinir. `BulusmaSaglayici` her okumadan sonra eşitler: buluşma artık yoksa, gün/saat değiştiyse ya da yanıtım "Geliyorum" değilse kart kalkar (`kaldirilacakKartlar`; dünden eski kartlara dokunulmaz). Eşitleme kart eklemez; kişinin sildiği kart geri gelmez.
- Sunucu şeması güncellenmeden yeni sürüm açılırsa Buluşmalar "Şu an bağlanamıyor" gibi davranır; listeler etkilenmez.

## Grup etkinlikleri: Birlikte rutin (sunucu)

- Tablolar `rutin` (grup, kuran, ad, hedef 1–7: haftada kaç kez), `rutin_katilim`, `rutin_kayit` (rutin, kullanıcı, gün). Yazma yalnız işlevlerle: `rutin_kur` (kuran katılmış sayılır), `rutin_duzenle` (kuran), `rutine_katil(p_katil)` (ayrılınca kayıtları da silinir), `rutin_isaretle` (yalnız katılan, kendi adına). Okuma `rutinlerim(p_ilk)`: katılanlar ve p_ilk'ten bu yana yaptıkları günler. Silme: kuran ya da grubun kurucusu.
- Telefonda: katılınca (ya da kurunca) seçilen günlerde tekrarlı yerel kart (`rutinKarti`, `bag` = `rutin:<id>`). `RutinSaglayici` kartlarda değişiklik olunca (1,5 sn sonra), uygulama öne dönünce ve grup ekranı öne gelince eşitler: telefondaki "Yaptım"lar doğrudur, geçen haftanın Pazartesi'sinden bugüne fark sunucuya yazılır (`isaretFarki`); rutin silindiyse ya da artık katılmıyorsam kartın dizisi dün biter, bağı kopar, geçmiş kayıtları kalır (`bagiBitir`). Hafta Pazartesi başlar.

## Grup etkinlikleri: Nöbet / sıra (sunucu)

- Tablolar `nobet` (grup, kuran, ad, gunler int[] 0 = Pzt, sira uuid[], baslangic) ve `nobet_kayit` (nöbet, gün, yapan; günde bir kayıt). Yazma yalnız işlevlerle: `nobet_kur`, `nobet_duzenle` (kuran; sıradaki herkes grubun üyesi olmalı), `nobet_isaretle` (grubun herhangi bir üyesi; geri alma yalnız kendi işareti). Okuma `nobetlerim(p_ilk)`.
- Kimin günü olduğu telefonda hesaplanır (`siradaki`: `baslangic`tan o güne kadarki nöbet günü sayısı mod sıra uzunluğu); sunucu hesaplamaz. Günler ya da sıra değişince `baslangic` bugün olur.
- `NobetSaglayici` eşitler: önümüzdeki 14 günde sırası bende olan her gün için tek seferlik yerel kart (`bag` = `nobet:<id>|<gün>`), fazlası silinir (geçmiş kartlara dokunulmaz); son 14 günün "Yaptım"ları sunucuya yazılır (`nobetIsaretFarki`: başkası o günü işaretlediyse yeniden yazılmaz).

## Grup etkinlikleri: İş (sunucu)

- Tablo `grup_is` (`is` SQL'de ayrılmış kelime): grup, isteyen, baslik, tarih?, kime? (null = herkes), durum (acik · istendi · alindi · reddedildi · yapildi), alan, yapilma. Yazma yalnız işlevlerle: `is_ekle`, `is_duzenle` (isteyen; kime değişince ya da ret sonrası iş yeniden açılır/istenir), `is_yanitla(p_eylem)`: al · reddet · birak · yaptim · geri, her biri durum ve kişi denetimiyle. Okuma `islerim()` (yapılanlar 7 gün). Silme: isteyen ya da grubun kurucusu.
- `IsSaglayici` eşitler (`isEslemesi`): bende (alındı/yaptığım) olan işin kartı yoksa eklenir (tarih yoksa bugün); kartta "Yaptım" sunucuda `yaptim`, işaret kalkınca `geri`; artık bende olmayan işin yapılmamış kartı silinir, yapılmışsa kalır. Grup ekranındaki düğmeler sunucuyu ve kartı birlikte değiştirir.

## Grup etkinlikleri: Karar / oylama (sunucu)

- Tablolar `karar` (grup, kuran, soru, tur metin|gun, coklu, son_gun?, yer, sonuc?, bulusma?), `karar_secenek` (metin ya da gün + saat?, sıra), `karar_oy` (seçenek, kullanıcı). Yazma yalnız işlevlerle: `karar_kur` (2–10 seçenek, jsonb), `karar_oyla(p_secenekler uuid[])` (oylarımın yerine; tek seçimde en çok bir; karar verildiyse ya da son gün geçtiyse kapalı), `karar_ver` (yalnız kuran; gün kararında `bulusma` + kuranın "geliyorum" yanıtını kurar, buluşma kimliğini döner). Okuma `kararlarim()` (açıklar ve son 7 günde verilenler). Silme: kuran ya da grubun kurucusu.
- Telefonda kart yok (`KararSaglayici` yalnız okur ve yazar); gün kararında kurulan buluşmanın kartı kuranın ajandasına eklenir, ötekiler Buluşma'dan yanıtlar.
- Grup ekranındaki sıra: İşler · Kararlar · Buluşmalar · Birlikte rutinler · Nöbetler · Listeler · + Ekle · Üyeler (boş bölümler görünmez; Buluşmalar ve Listeler boşken de görünür).

## Gruplardan bekleyenler (Gelenler)

- `mantik/grupBekleyenler.ts` `banaBekleyenler`: dört sağlayıcının (İş, Buluşma, Karar, Rutin) verisinden bana yanıt bekleyenler; `gelen_gizli` ayarındaki (en çok 200) anahtarlar düşer. `useGrupBekleyenleri` Gelenler ekranı, Giriş'teki Gelenler kutusu ve Gruplar sekmesi kullanır; ekranlar öne gelince dört sağlayıcıyı tazeler. Sunucu değişmedi.

## Anında güncelleme (Supabase Realtime)

- `sema.sql` sonundaki blok grup, grup_uye, liste_erisim, gelen, baglanti, bulusma, bulusma_yanit, grup_is, karar, karar_oy, rutin, rutin_katilim, rutin_kayit, nobet, nobet_kayit tablolarını `supabase_realtime` yayınına ekler (madde zaten vardı).
- `sunucu/istemci.ts` `tablolariDinle(ad, tablolar, onDegisti)`: değişiklik haberi gelince (yarım saniye birleştirerek) yeniden okunur; haberin içeriği kullanılmaz, okuma her zamanki yetkiyle (RLS) yapılır. Sağlayıcılar (Buluşma, İş, Karar, Rutin, Nöbet) oturum açıkken dinler; `useSunucu(yukle, anahtar, dinle)` üçüncü parametreyle Gelenler, Kişilerim, Gruplarım ve Ortak listeler için.
- Supabase'de Realtime açık olmalı (varsayılan). Denetim: Database → Publications → supabase_realtime'da tablolar görünür. Web denemesinde sahte sunucu Realtime vermez; gerçek iki telefonla denenir.

## Bildirim sesleri

- `assets/sesler/*.wav` (44,1 kHz, 16 bit, tek kanal, 0,7–2,6 sn; Python ile üretildi). `app.json` → `expo-notifications` eklentisinin `sounds` seçeneğiyle uygulamaya gömülür; bildirimde `sound: '<ad>.wav'` (`mantik/sesler.ts` `bildirimSesi`). Yeni ses = yeni derleme.
- `animsatici.ses` (göç 14), ayar `hatirlatma_sesi` (kart hatırlatmaları). Önizleme `bilesen/SesSecici.tsx` (expo-audio).

## Telefona bildirim (sunucudan)

- Tablo `bildirim_adresi` (jeton = Expo bildirim adresi, kullanıcı, açık). Telefon oturum açılınca ve tercih değişince `bildirim_adresi_yaz(jeton, acik)` çağırır (`bilesen/GelenBildirimi.tsx`); aynı telefonda başka kullanıcı girerse jeton ona geçer.
- `bildirim_tetik()` tetikleyicisi gelen, baglanti, grup_uye, grup_is, bulusma, karar, rutin, nobet tablolarında; `bildirim_gonder(alicilar, baslik, govde, veri)` açık jetonlara tek istekte (en çok 100) `net.http_post` ile `https://exp.host/--/api/v2/push/send`. `pg_net` yoksa (yerel deneme) gönderilmez; gönderim hatası asıl yazmayı bozmaz. Yerel denemede `net.http_post`'un sahtesi istekleri bir tabloya yazar.
- Bildirimin `data.tur = 'gelen'`; dokununca `BildirimYoneticisi` Gelenler'i açar.
- Apple'a gönderim için EAS'ta bir kez bildirim anahtarı (APNs key) kurulur; Expo'nun bildirim servisi anahtarsız ("enhanced security" kapalı) kullanılır.

## Programlar (telefon)

- Mantık `mantik/program.ts`, veri `veri/programlar.ts`, ekranlar `app/(sekmeler)/yasam/` (`index`, `alan/[alan]`, `program/[id]`, `oneri/[id]`, `kutuphane/`), parçalar `bilesen/yasam/` (`useProgramlar`, `ProgramFormu`, `ProgramSayfalari`).
- Programın kartı `program_kart`ta durur. **Başlat** (`programBaslat`): her kart için `ajandaKarti` → ajandaya kart; `kart.plan_id = program`, `kart.bag = program:<programKartı>`; gün `başlangıç + gün`, tekrarlının bitişi programın son günü (`programBitisi`).
- Uygulanırken programa kart eklenince (`programKartiEkle`) o günden itibaren ajandaya düşer. Ajandada kart düzenlenince (`KartFormu` → `programaYansit`; "yalnız bu gün" hariç) programdaki karşılığı da değişir. Ajandadaki bir kart "⋯ → Programa ekle" ile (`karttanProgramaEkle`) uygulanan programa bağlanır, öbürlerine kopyalanır.
- **Ara ver / Bitir / Sil / programdan kart çıkar:** `durdurmaFarki` → bugünden önce başlamış dizilerin bitişi dün, gelecekteki ve bugünün yapılmamış kartları silinir; kalanların bağı kopar (geçmiş kayıtları durur). Süresi geçen program ekranda "bitti" sayılır (`etkinDurum`), değerlendirilince kapanır.
- Kart formu programın kartında tarih yerine "N. gün" gösterir (`ProgramGunu`; formun içinde sabit bir Pazartesi 1. gün sayılır); tekrar programla biter ("Kaç gün sürecek?" sorulmaz).
- Kişinin alanları açılışta ve her `alanDurumlari` okumasında `ozelAlanlariAyarla` ile `mantik/alanlar`a bildirilir (`alanAdi` her yerde bilir).
- Rites önerileri `ONERILER` (`mantik/alanlar` hazır paketlerinden); "Programlarıma ekle" kopyasını `kaynak = Rites önerisi` ile kurar.

## İçerik kataloğu

- Biçim ve denetim `mantik/katalog.ts` (`katalogCoz`: bozuk / pasif öğe atlanır, programın bilinmeyen kartı atlanır, alansız katalog geçersiz). Uygulamayla gelen içerik `mantik/hazirIcerik.ts` → `gomuluKatalog()`. Şu anki katalog `katalog()`; `alanlar.ts` (hazır alanlar, simge, varsayılan açık) ve `program.ts` (`oneriler`, `oneriKartlari`) buradan okur.
- Sunucu: `icerik_alan`, `icerik_kart`, `icerik_program` (`sema.sql`; RLS: `aktif` olanlar anon ve authenticated için okunur, yazma kapalı; `guncelleme` tetikleyiciyle). İlk içerik `sunucu/icerik.sql` (`npx tsx sunucu/icerik-uret.ts > sunucu/icerik.sql` ile uygulamayla gelenden üretilir; `on conflict do nothing`).
- İndirme `sunucu/katalog.ts`; saklama `veri/katalog.ts` (`ayar`: `katalog`, `katalog_denendi`, `gizli_oneriler`); `bilesen/KatalogGuncelleyici.tsx` açılışta ve öne dönünce, en çok 6 saatte bir indirir (P-81: `ayar.katalog_surumu` uygulamanın `KATALOG_SURUMU`ndan farklıysa beklemeden); farklıysa kaydeder (`plan`, `kutuphane` konuları duyurulur, ekranlar tazelenir). Açılışta saklı katalog `VeriSaglayici`de yüklenir.
- Kütüphanem'de öneri kartları kayıt biçimine çevrilir (`oneri:<id>`), aynı süzgeçten geçer; öneri ekranı `app/(sekmeler)/yasam/oneri/[id]` (`tur=kart` ya da program).

## Konuşma tanıma (sürüm 1.4.0)

- `expo-speech-recognition` (~57.1, SDK 57 çizgisi; `app.json` eklentisi: mikrofon ve konuşma tanıma izin metinleri). `bilesen/giris/useDikte.ts`: `tr-TR`, ara sonuçlar, sürekli, noktalama; `supportsOnDeviceRecognition()` doğruysa önce telefonun içinde (`requiresOnDeviceRecognition`), `language-not-supported` / `service-not-allowed` gelirse bir kez ağ tanımasıyla. Yazılan, dinleme başladığında kutuda olan metnin sonuna eklenir. iOS 18'de her duraklamada parça `isFinal` gelir ve sonraki parça baştan başlar: kesin parça birikene eklenir; kesin işareti gelmeden metin baştan başlarsa (`mantik/dikte.ts` `baslangicTutar`) önceki parça da korunur.
- Ses kaydı `useSesKaydi` (`expo-audio`, m4a); `iptal()` kaydı saklamadan durdurur. Paylaşım `veri/dosyalar.ts` `sesliNotuPaylas` (geçici klasöre okunur adla kopya, `expo-sharing`, `audio/mp4`).

## Biçimli metin (sürüm 1.5.0)

- Kütüphane: `react-native-enriched-html` (yeni mimari; iOS, Android, web). Editör `EnrichedTextInput` (denetimsiz; `onChangeHtml`), görünüm `EnrichedText`. Bileşenler: `bilesen/ZenginMetin.tsx` (`ZenginMetinAlani`, `ZenginMetin`).
- Saklanan değer editörün HTML'i: `<html><p>…</p><ul><li>…</li></ul><ol>…</ol><ul data-type="checkbox"><li checked>…</li></ul></html>`. `<html>` ile başlamayan metin düz metindir (eski kartlar). Yardımcılar `mantik/zenginMetin.ts`: `metniHtml`, `htmldenDuz` (arama, kısa gösterim), `htmlMaddeleri` / `maddelerdenHtml` (liste editörü ↔ `blok.maddeler`).
- Alanlar: `kart.kisa`, `program_kart.kisa`, talimat bloğunun `metin`i. Veritabanı değişmedi. Liste ve proje adımlarında `maddeler` düz metin kalır.
- P-75: `kart.kisa` boş dize = açıklama yok; `BOS_ACIKLAMA` (`<html><p></p></html>`) = kartta duran boş açıklama (`aciklamaVarMi`). Gösterilen her yerde `metinDoluMu` ile boş sayılır.
- Editör açılışta kendi biçimine çevirirken `onChangeHtml` gönderebilir; kişi alana dokunmadan gelen değişiklik yok sayılır (form "değişti" sanmasın).


## Liste parçaları (P-83, 1 Kasım)

- Blok türleri: `adimlar` (işaretler kalıcı, `durum`), `liste` (işaretler günün kaydında), `bilgi` (işaretsiz; yalnız `maddeler`), `listebag` (Listeler'deki bir listeye bağlantı: `metin` listenin kimliği, yerelse `y-` ile başlar; `ad` son bilinen adı). `mantik/kart.ts`: `LISTE_BLOKLARI`, `maddeliListeMi`. Veritabanı şeması değişmedi (`blok.tur` serbest metin).
- `parcaSecimi`: dördü de "Liste" sayılır (kartta biri varsa şeritte Liste yok; Daha'da ayrı görünmez).
- Düzenleyici (`BlokDuzenleyici`): maddeli türler arasında geçişte maddeler kalır; `listebag`e ya da ondan geçişte `metin`, `ad`, `maddeler` boşalır. Bağlı liste seçicisi ve kartta görünümü `bilesen/kart/BagliListe.tsx` (yerel listeler + paylaşılanlar; dokununca `/giris/liste/[id]`).
- Eski sürüm uygulama `bilgi` / `listebag` parçasını tanımaz (paylaşılan kartta görünmez); pilotta herkes güncel.

## Listeler ve madde düzeltme (P-86, 1 Kasım)

- `ListeCesidi`: `yapilacak` (Adımlar) · `gunluk` · `not` (Bilgi listesi); bilinmeyen / eski değer (`alisveris`, `hazirlik`) Adımlar sayılır (`cesitTanimi`). Günlük kontrolde işaret yalnız `yapildiGun` bugünse görünür (`isaretliGorunur`); işaretlerken gün yazılır.
- Yerel göç 26: `yerel_madde.yapildi_gun`; eski çeşitler `yapilacak`, miktarlar boş. `yerelListeleriOku` günlükte bugün işaretlenmeyeni kalan sayar (`date('now','localtime')`).
- Sunucu: `guncelleme-p86.sql` (ve `sema.sql`): `liste_cesit_check` üç değer, `madde.yapildi_gun date`, `grant update (metin, yapildi_gun)`. `miktar` sütunları duruyor (kullanılmıyor).
- Kartta düzeltme: `veri/kartlar.ts` `blokMaddesiYaz(kapi, blokId, i, yeni | null)`; Adımlar'da durum dizisinden silinen adım çıkar, Günlük listede o günün işareti de (`mantik/maddeDuzeltme.ts`). Ortak bileşen `bilesen/MaddeDuzeltici.tsx`.

## Günlük ölçümler ve gidişat (P-87, 4 Kasım)

- `mantik/olcumHazirlari.ts`: `COKLU_PARCALAR` (adet, olcum, puan: bir kartta birden çok), `OLCUM_HAZIRLARI`, `OLCUM_TURLERI`, `hazirKarttaMi`. `parcaSecimi`: şeritte `olcum` hep durur ("Ölçüm"); Daha yalnız öbür parçalar kalınca.
- `bilesen/kart/OlcumSecici.tsx`: hazırlar + Kendin kur; kart görünümünde hazır hemen `blokEkle`, kendin kur `ParcaAyarSayfasi`; formda taslağa eklenir.
- `mantik/gidisat.ts` `gidisatTablosu(bloklar, kayitlar, bugun, gunSayisi)`: sütunlar, satırlar (en yeni başta), hücre `{deger, yogunluk}`, son 7 gün ortalaması; değerler `kayit.degerler[blok.id]` ("7,5" de okunur). Ekran `app/kart/gidisat/[id].tsx` (sütun sığmazsa yana kayar).

## Ölçümlerim (P-91, 5 Kasım)

- Yerel göç 27: `kart.olcumlerim` (1 / 0). `Kart.olcumlerim`; `olcumlerimiOku`, `olcumlerimiKur` (her gün, süresiz, `ajandada = 0`). `aliskanlikMi` false; `ajandadaMi` yalnız `ajandada = 1` ise.
- Sıklık ölçüm parçasının (adet, olcum, puan) kullanılmayan `metin` alanında: `hafta:0` (Pzt) … `hafta:6` (Paz); boş = her gün (`mantik/olcumHazirlari`: `olcumGunu`, `siklikYaz`, `olcumGunuMu`). `BlokDuzenleyici` / `ParcaAyarSayfasi` `siklik` ile gösterir.
- Giriş kutusu `bilesen/giris/OlcumlerimKutusu.tsx` (`KutuAnahtari` `olcum`). `olcumKayitlari` (program değerlendirmesi) yalnız `olcumlerim = 1` kartın parçaları.

## Rutin (P-93, 5 Kasım)

- Yerel göç 28: `kart.rutin` (1 / 0), `kart.ust` (adımın rutini), `kart.ust_sira`; indeks `kart_ust`. `Kart.rutin`, `Kart.ust`, `Kart.ustSira`.
- Adım kartı her gün süresiz tekrarlı bir karttır (`ust` dolu); `ajandadaMi` ve `aliskanlikMi` false; kart görünümünde zaman satırı yok.
- `veri/rutinler.ts`: `rutinAdimlari`, `rutinAdimiEkle`, `rutinYap`, `adimlarinYeriniDegistir`, `rutinAdimiIsaretle` (hepsi yapıldıysa rutin yapıldı, değilse geri alınır), `rutineCevir` (listenin maddeleri → adımlar). `mantik/rutinAdimlari.ts`: `adimSirasi`, `rutinDurumu`. (`mantik/rutin.ts` Birlikte rutin, gruplar.)
- Rutin silinince adımları da silinir (`kartlariSil`, `islemleriUygula` `kartSil`); "bu gün ve sonrası" bölmesinde adımlar yeni karta geçer (`kayitTasi` `sonrasi`).
- P-105: `kart.rutin` artık listenin çeşidi: 1 Günlük kontrol (`RUTIN_GUNLUK`, `gunYapilanlari`), 2 Adımlar (`RUTIN_KALICI`, `kaliciYapilanlar`: adımın herhangi bir günkü `yapildi` kaydı), 3 Bilgi listesi (`RUTIN_BILGI`, işaret yok). Göç gerekmedi (eski 1 = Günlük kontrol). `rutinYapilanlari(oku, rutin, gun)` çeşide göre seçer; `rutinAdimiIsaretle` Bilgi'de bir şey yapmaz, Adımlar'da işaret kaldırma bütün günleri sıfırlar. `rutineCevir` blok türünden çeşidi alır, Adımlar'ın yapıldığı günleri taşır; yalnız yeni kartın formundan (`KartFormu`, hedef `yeni`) çağrılır. `adimlarListeParcasi` (mantik) dışarı giden içerikte (Paylaş, Birine ver, Kütüphane, `karttanProgramaEkle`, `programaYansit`) adımları `cesittenListe` türünde tek liste parçası yapar. `ListeCesidiSecici` "+ Ekle → Liste" ve listenin adına dokununca açılır.
- P-110: yerel göç 30 `kart.listede` (`Kart.listede`). Listeler'deki liste = `listede=1`, `rutin>0` kart (her gün, `ajandada` false). `veri/listeKartlari.ts`: `listeKartlariniOku`, `listeKartiKur` (maddeleriyle), `listedeYaz` (Listeler'e taşı; `ajandada=1`), `adimGunuYaz` (gün → adımın `tekrar` NULL, `tarih` gün; null → her gün), `listeMaddeleri` (paylaşım için yazı), `listeKartiSil`, `yerelListeleriKartaCevir` (bir kez, ayar `listeler_karta`; `VeriSaglayici` açılışta). `ajandadaMi`: `listede` → yalnız `ajandada===true`; adım → yalnız tekrarsızsa. Ajandada adımın `listeAdi`'si üst kartın başlığı (kaynak 'liste'); adım işareti `rutinAdimiIsaretle`. `aliskanlikMi`: adım `aliskanlik` ve tekrarlıysa alışkanlık; `useAliskanliklar` adımın `tarih`/`tekrar`/`bitis`/`atlanan`ını listeninkiyle değiştirir, `liste` adını verir; Devam edenler adımı `rutinAdimiIsaretle` ile işaretler. `yerel_liste` / `yerel_madde` ve `YerelListeEkrani` artık kullanılmıyor (çevrilmemiş eski kimlikler için duruyor).
- P-95: ölçüm parçasının `metin` etiketleri "|" ile: `hafta:N`, `alan:<anahtar>` (`olcumAlani`, `siklikDegistir`). (alan bağı P-96'da kalktı; `alan:` etiketi okunur ama yazılmaz; göç 29 bu parçaları sildi.) `OlcumSadeBaglami` (BlokUygulama): Ölçümlerim'de geçmiş çubukları ve "Önceki" yok. `EkranKabi klavyeKapatir` (`keyboardShouldPersistTaps="never"`); sayı alanında iOS `InputAccessoryView` "Bitti".

## Listeler'de tablo, günlük listeler ajandada (P-120, 13 Kasım)

- Yerel göç 31: `UPDATE kart SET listede = 0 WHERE listede = 1 AND ust IS NULL AND (ajandada = 1 OR rutin = 1)`. `listeKartiKur` Günlük kontrolde `listede` vermez (ajandada kurulur). Kart ekranında Listeler'deki listede "Ajandaya taşı" = `listedeYaz(false)`.
- Blok türü `tablo` (`ICERIK_BLOKLARI`): `metin` sütun adları JSON dizisi (P-121: işaret açıksa `{"sutunlar": [...], "isaret": true}`), `maddeler` her satır bir JSON dizisi (işaretliyse `{"h": [...], "y": true}`). En çok 5 sütun; `TabloParcasi` ilk sütunu sabit tutar, öbürlerini yatay `ScrollView`da gösterir (satır yüksekliği sabit 48). `mantik/tablo.ts`: `tabloOku`, `tabloYaz`, `sutunlariDuzelt`, `sutunlariDegistir`, `sayiMi`, `satirlariSirala`, `satirUyar`, `tabloCsv`, `TABLO_ORNEKLERI`. `bilesen/kart/TabloParcasi.tsx` (BlokUygulama `onTablo`). `veri/listeKartlari.ts`: `tabloKartiKur` (listede, ajandada false, rutin 0, tek tablo parçası); `listeKartlariniOku` `tablo` satır sayısını verir. `veri/tabloDosyasi.ts`: `tabloyuDisaVer` (expo-file-system cache + expo-sharing, CSV). Yeni liste sayfası `bilesen/listeler/YeniListe.tsx` (Adımlar · Bilgi listesi · Tablo).
- P-122: `metin` {"sutunlar": [{"ad", "tur": "yazi"|"sayi"|"tarih"|"isaret", "toplam"?}]}; satır hücreleri metin (tarih "YYYY-MM-DD", işaret "1"/""). Eski biçimler (`["Ad", …]`, P-121 `{"sutunlar": [adlar], "isaret": true}` + `{"h", "y"}` satırları) `tabloOku`'da çevrilir (işaret başta "Alındı" sütunu). `mantik/tablo.ts`: `SUTUN_TURLERI`, `hucreMetni`, `sutunToplami`, `sayiMetni`, `satirIsaretliMi`, `satirlariSirala(…, tur)`. `TabloParcasi`'nda `SutunDuzenleyici` (YeniListe de kullanır).

## Tam ekran ve ekran yönü (P-124, 13 Kasım, sürüm 1.6.0)

- `app.json`: `orientation` "default", `ios.requireFullScreen`, eklenti `expo-screen-orientation` (`initialOrientation` PORTRAIT_UP), sürüm 1.6.0 (`runtimeVersion` appVersion: yeni derleme). Kök `Stack` `screenOptions.orientation` "portrait_up"; `tam-ekran` ekranı `orientation: "default"` (modal değil, Katman üstünde çizilsin diye). `app/tam-ekran.tsx` (`kartId`, `blokId`): video `VideolarGorunumu` (genişlik yüksekliğe göre 16:9), tablo `TabloParcasi` (`parcaDegisir` ise `blokIcerikYaz`). Kart ekranında parça başlığında "Tam ekran" (tablo ya da videolu video parçası).


## Setler (P-127, 19 Kasım)

- Kayıt parçası `setler` (`KAYIT_BLOKLARI`; `BLOK_TURLERI`: "Setler", `barbell-outline`); `SERIT_PARCALARI`nda (normal kullanıcıda da, karta bir kez).
- `mantik/setler.ts`: hedef `blok.metin` = `{"set","tekrar","agirlik","dinlenme"}` (`setHedefiOku` / `setHedefiYaz`, varsayılan 3 × 10, 60 sn; ağırlık "12,5" metni, boş olabilir). Günün setleri `kayit.degerler[blok.id]` = `[{"t","a","y"}]` (`setleriOku` kayıt yoksa hedefle dolu; `setleriYaz` bütün setler bitince `yapildi = true`, sınırdan dönünce false). `setOzeti`, `gecenSefer`, `setGecmisi` (yeniden eskiye; `toplamTekrar`, `enAgir`).
- `bilesen/kart/SetlerParcasi.tsx`: satırlar (işaret, set, tekrar, kg; `onBlur` ile kaydeder), "+ Set ekle" / "Son seti sil", dinlenme sayacı (`expo-audio` ile `bip.wav`, `Vibration`; yalnız uygulama açıkken). `onYapildi` listenin maddesinde `rutinAdimiIsaretle` çağırır.
- Ayar: `BlokDuzenleyici` `SetAyari` (kart görünümünde `ParcaAyarSayfasi`, `AYARLI`da). Gidişat ekranında Setler bölümü (son 4 hafta); kartın ⋯ menüsünde Gidişat setler varsa da çıkar, listenin maddesinde de.
- Veritabanı değişmedi; yeni yerel modül yok (EAS güncellemesi).

## Sekmeler ve antrenman (P-133, 19 Kasım)

- `app/(sekmeler)/_layout.tsx`: giris · ajandam · kocum · yasam (başlık "Programlar") · gruplar. `bilesen/AltMenu.tsx` simgeleri (`kocum` person, `yasam` grid). `app/(sekmeler)/kocum/` (yalnız `index`).
- Yerel göç 32: `DELETE FROM alan_durumu; UPDATE program SET alanlar = '[]'`. `app/(sekmeler)/yasam/index.tsx` alansız; `ProgramFormu` alan sormaz. `alan/[alan]` ekranı duruyor, bağlantısı yok.
- `mantik/antrenman.ts`: `setBlogu`, `antrenmanMi`, `adimHedefi`, `siradakiAdim`, `antrenmanOzeti` (set, tekrar, rekor), `gecenSure`, `antrenmanSuresi`, `antrenmanKaydiYaz` (`degerler.antrenman` = `{sure, puan, not}`). `veri/antrenman.ts`: `antrenmanAdimlari` (adımlar, parçaları, kayıtları, o günkü işaret), `antrenmanVarMi` (adımlarda `setler` parçası), `antrenmaniKaydet`. Ekran `app/antrenman/[id].tsx` (`id` listenin kartı, `gun`); setler `SetlerParcasi` ile, işaret `rutinAdimiIsaretle`.

## Koç paketi, beslenme planı, bölümler (P-134, 19 Kasım)

- Yerel göç 33: `kart.bolum` ('isinma' · 'soguma'; NULL = ana). `Kart.bolum`, `BOLUMLER` (`mantik/kart`). `veri/rutinler.ts` `adimBolumuYaz`. `mantik/antrenman.ts` `bolumeGoreSirala`, `bolumluMu`; `antrenmanAdimlari` bölüme göre dizer.
- `mantik/kocPaketi.ts`: `KocPaketi` (surum 1), `paketKartlari` (liste kartı + adımlar + beslenme kartı; bağ `ornekkoc:antrenman:<A>`, `ornekkoc:egzersiz:<A>:<i>`, `ornekkoc:beslenme`), `kocBilgisi`, `ORNEK_PAKET`. `veri/kocPaketi.ts`: `paketiKur`, `ornegiKaldir`, `kocKartKimlikleri`. Ayar `koc` (`KocBilgisi`).
- Kayıt parçası `beslenme` (`KAYIT_BLOKLARI`; `parcaSecimi`'nde seçilemez). `mantik/beslenme.ts`: plan `blok.metin` (`planOku`/`planYaz`; `gunler` 7 ya da 1), `gununOgunleri`, kayıt `degerler[blok.id]` = `{<öğün>: {d:'yedi'} | {d:'farkli', ne, m}}` (`ogunYaz`: hepsi işaretlenince Yaptım), fotoğraf `fotolar["<blok>:<öğün>"]`. Bileşen `bilesen/kart/BeslenmeParcasi.tsx` (öğün sayfası, tarifler, `listeKartiKur` ile "Market").
- `kaynakEtiketi`: bağı `ornekkoc:` olan koç kartında "Koç: …".
- `app/(sekmeler)/kocum/index.tsx`: ayar yoksa koçsuz ekran ve "Örnek koçla dene"; varsa koçlar, Program (haftanın antrenmanları, Başla → `/antrenman/[id]?gun=`), Beslenme (hafta şeridi + `BeslenmeParcasi`), "Örneği kaldır".

## Dil öğrenimi (P-138, 8 Aralık)

- **Yeni yerel modül `expo-speech` (~57.0.3): yeni derleme gerekir.** `bilesen/dil/seslendir.ts` modülü `require` ile ve `try` içinde yükler. Eski derlemede (1.6.0) EAS güncellemesiyle gelen kod çökmez, yalnız ses çıkmaz ve kartta "Ses uygulamanın yeni sürümüyle gelecek" yazar. Sese vurgu işaretsiz metin gider, dil `ru-RU`. Web'de tarayıcının sesi kullanılır.
- Yerel göç 34: `dil_kelime` tablosu. Kelime bilgisi ve tekrar durumu aynı satırda:
  - kelime bilgisi: `id, dil, paket, sira, kelime, sade, anlam, tur, cins, ornek, ornek_anlam, not_metni, eklendi`;
  - tekrar durumu: `gorulme, hata, aralik, sonraki, ilk`;
  - tekil indeks `(dil, sade)`.
  - Yayın konusu `dil`. Tablo yedeğe ve sıfırlamaya girer.
  - Ayarlar: `dil_gunluk_yeni` (varsayılan 10), `dil_yazma`.
- `mantik/dil.ts`:
  - yazım: `vurgusuz`, `sade` (küçük harf, vurgusuz, ё→е, noktalamasız), `yaziDogruMu`, `harfKarsilastir`;
  - aralıklı tekrar: `cevapla`, `kelimeDurumu`, `bugunkuKartlar`, `bugunMetni`, `siraIlerlet`;
  - paket ve dağarcık: `paketOku`, `dagarcikMetni`, `durumSayilari`.
  - Paket biçimi: `#rites-dil ru | Ad`, sonra satır satır `kelime | anlam | tür | cins | örnek | örneğin anlamı | not`.
  - `mantik/dilPaketleri.ts`: 30 kelimelik deneme paketi.
- `veri/dil.ts`: `kelimeler`, `paketiEkle` (aynı kelime atlanır), `cevapYaz`, `kelimeyiSifirla`, `kelimeyiSil`.
- Ekranlar:
  - `app/(sekmeler)/yasam/dil/index.tsx` (Rusça) ve `kelimeler.tsx`;
  - çalışma ekranı `app/dil/calis.tsx` (sekmesiz; sıra bir kez kurulur, "Tekrar" denen kart 3 kart sonra yeniden gelir).
  - Kiril yazı sistem yazı tipiyle gösterilir (`bilesen/dil/RusYazi.tsx`), çünkü Atkinson'da Kiril harfleri yok.

## Dil: sunucu (P-139, 8 Aralık)

- Sunucu: `dil_paket` (id, dil, ad, açıklama, sıra, aktif), `dil_paket_kelime` (paket, sıra, kelime, anlam, tür, cins, örnek, örnek_anlam, not_metni); anon ve authenticated yalnız okur (aktif paketler). `dil_ilerleme` (kullanıcı, dil, sade, kelime, anlam, paket, durum, aralik, gorulme, hata, sonraki); yalnız sahibi okur, yazma `dil_ilerleme_yaz(p_dil, p_satirlar jsonb)` ile (o dilin satırları silinip yeniden yazılır). SQL: `sunucu/guncelleme-p139.sql` (sema.sql'in son bölümü); `npm run sunucu-denemesi` dener.
- Uygulama: `sunucu/dil.ts` (`dilPaketleri`, `paketIndir`, `ilerlemeYaz`); `mantik/dil.ts` `ilerlemeSatirlari`, `sunucuKelimesi`. Rusça ekranında `useIlerlemeEsitleme` (oturum açıksa dağarcığın imzası değişince 4 sn sonra yazar; aynı imza yeniden gitmez). Eklenen paket yerelde paket adıyla tutulur ("Eklendi ✓" adla bakar).
- Ses: `seslendir(metin, dil, yavas, gecikme)` okuma sürüyorsa önce durdurur, 150 ms bekler; arka arkaya istekte yalnız sonuncusu okunur. Kart açılışında 450 ms gecikme (`ACILIS_BEKLEMESI`).
- Apple ITMS-90725 (build 14 ile geldi): Nisan 2027'den sonra yükleme için iOS 27 SDK (Xcode 27) gerekir.
- P-141: `seslendir` her okumadan önce `volume: 0` ile kısa bir ısınma okuması sıraya koyar (ses çıkışı uyansın). `dil_gunluk_yeni` 0 = sınırsız (`SINIRSIZ`, `gunlukYeniMetni`).
- P-142: yerel göç 35 `dil_kelime.y_gorulme, y_hata, y_aralik, y_sonraki, y_ilk` (yazımın takvimi). `Kelime.yazim`, `Iz` ('anlam' | 'yazim'), `izGorunumu`, `izAlanlari`, `atla` (3 gün), `ogrenmeGrubu`, `GRUPLAR`, `grupSayilari`; `cevapYaz(…, iz)`, `atlaYaz`. Sunucu `dil_ilerleme` + `grup`, `yazim_aralik`, `yazim_hata`, `yazim_sonraki` (`sunucu/guncelleme-p142.sql`, uygulandı). Paket kaynakları `sunucu/dil-paketleri/` (`denetle.py`, `sql.py`).
- P-143: çalışma hep yazım takviminden (`app/dil/calis.tsx` iz 'yazim'; `dil_yazma` ayarı kullanılmıyor). `OgrenmeGrubu` = 'bildigim' | 'ogreniyor' | 'yeni'; `turDagilimi`, `TUR_GRUPLARI`, `ciftliFiilMi`, `fiilCiftleri`. Sunucuya giden `grup` değerleri de bunlar. Paket `ru-deneme` (`sunucu/dil-paketleri/ru-deneme.txt`).
- P-144: boşluk doldurma `dil_kelime` satırı: `tur='cumle'`, `kelime` = çekimli cevap, `ornek` = boşluklu cümle (`___`, `BOSLUK`), `anlam`/`ornek_anlam` = Türkçesi, yerel göç 36 `ipucu` (yalın hâl), `konu`. Tekil anahtar `anahtar()` (cümlede `c:` + cümlenin sade hâli). `cumleMi`, `doluCumle`, `konuDagilimi`; `bugunkuKartlar` yeni kelime ve cümleyi sırayla karıştırır. Sunucu: `dil_paket.tur`, `dil_paket.kural`, `dil_paket_kelime.ipucu`, `konu` (`sunucu/guncelleme-p144.sql`, uygulandı). Kural ayarı `dil_kurallar` (paket adı → metin). Paket kaynağı `sunucu/dil-paketleri/ru-hal-1.txt` + `kural-hal-1.txt`, SQL `sql_cumle.py`.
- P-145: yerel göç 37 `dil_kelime.d_gorulme, d_hata, d_aralik, d_sonraki, d_ilk` (dinleme takvimi; `Kelime.dinleme`, `Iz` 'dinleme'). `dinlenebilirMi` (örnek cümlesi olan ve anlamda ya da yazımda bilinen), `dinlemeMetni`, `dinlemeSayilari`. Çalışma ekranı `/dil/calis?mod=dinle`. `dil_yazma` yeniden kullanılıyor (kapalıyken anlamın takvimi). `ogrenmeGrubu`: anlamda ya da yazımda `aralik > 0` → bildigim.
- P-146: Rusça ekranı paketleri kendiliğinden kurar (`usePaketKurulumu`, `app/(sekmeler)/yasam/dil/index.tsx`): `dilPaketleri` artık `guncelleme`yi de seçer; `kurulacakPaketler(paketler, surumler)` (mantik/dil) ayardaki `dil_paket_surumleri` {id → guncelleme} ile farklı olanları verir; her biri `paketIndir` → `paketiEkle` → (kural varsa) `dil_kurallar` → sürüm yazılır. Ref ile eşzamanlı çalışma engellenir. Paket yapıştırma ve dağarcık paylaşma ekranı kalktı (`paketOku`, `dagarcikMetni`, `DENEME_PAKETI` mantıkta ve testlerde duruyor).
- P-147: kurs düzeni. Sunucu `dil_unite` (id, seviye, sıra, başlık, özet, kural, aktif, guncelleme), `dil_alistirma` (ünite, sıra, tür `bosluk|sec|dinle|kur`, cümle, cevap, seçenekler text[], ipucu, anlam), `dil_unite_ilerleme` + `dil_unite_yaz` (`sunucu/guncelleme-p147.sql`, uygulandı). Yerel göç 38: `dil_kelime.yildiz`, eski boşluk doldurma satırları silinir, `dil_unite` (alıştırmalar JSON; `tamam`, `dogru`, `toplam`; yedeğe girer). `mantik/dilKurs.ts`: `Unite`, `Alistirma`, `kuralBloklari` (## başlık, - madde, | tablo |, > örnek | Türkçesi), `secenekler`, `kurKaristir`/`kurDogruMu`, `sozlukAra`, `sozlukBolumleri` (`KONU_SIRASI`), `dinlemeOgeleri`. `veri/dilKurs.ts`: `uniteler`, `uniteleriEsitle`, `uniteSonucuYaz`; `veri/dil.ts`: `yildizYaz`, `paketiEkle(…, guncelle)`. İçerik eşitleme `bilesen/dil/useDilIcerik.ts` (`useDilIcerigi`, `useIlerlemeEsitleme`). Ekranlar: Rusça (`yasam/dil/index`), ünite (`yasam/dil/unite/[id]`, `KuralGorunumu`), Sözlük (`yasam/dil/kelimeler`), alıştırmalar (`/dil/calis?unite=` ya da `?mod=dinle`; dinleme listesi `bilesen/dil/dinlemeListesi`). Aralıklı tekrar işlevleri `mantik/dil.ts`te ve testlerde duruyor, ekranlarda kullanılmıyor.
- P-150: İtalyanca. `DilKodu = 'ru' | 'it'`, `DILLER`, `DIL_ADI`, `SES_DILI`, `dilKodu(param)` (bilinmeyen → 'ru'). `sade` / `harfKarsilastir` Latin imleri (à, è…) de atar; `vurgusuz` yalnız Kiril vurgusunu siler (görünen yazı bozulmaz). Ekranlar dili adres parametresinden alır: `/yasam/dil?dil=it`, `/yasam/dil/kelimeler?dil=`, `/yasam/dil/unite/[id]?dil=`, `/dil/calis?…&dil=` (`calis.tsx`'te `DilBaglami` context; klavye ipucu dile göre). Programlar'da `DilSatiri` her dil için. `useIlerlemeEsitleme`'nin son imzası dil başına. Sunucu şeması değişmedi (`dil` sütunu zaten vardı); içerik `it-a1-NN` paketleri, `it-a1-uNN` üniteleri. Kaynak `sunucu/dil-paketleri/it-a1/`, `it-a1-uniteler.txt`; denetim `it_a1_sql.py kelime|unite`; yükleme ayrıştırmayı sunucuda yapan tek sorgular `it_a1_yukle_sql.py`, `it_a1_unite_yukle_sql.py` (yükleme sonrası md5 karşılaştırıldı).
- P-151: konuşma konuları. Yeni şema yok: `dil_unite` satırı, `seviye = 'K'`, kimlik `ru-kNN` / `it-kNN` (aynı NN iki dilde aynı konu). Kural metni "## Kalıplar" ve "## Diyaloğun metni" (`> yabancı | Türkçe`), alıştırmalar diyaloğun "dinle" replikleri. `mantik/dilKurs.ts`: `KONUSMA`, `konusmaMi`, `kursUniteleri` (gramer üniteleri), `oburDildeki(id, dil)`; `siradakiUnite` konuşmaları saymaz. Dil ekranında "Konuşma" bölümü; ünite ekranı konuşmada "Diyaloğu dinle", kalıplar ve öbür dile geçiş (öbür dilin içeriği telefonda varsa); `calis.tsx` konuşmanın bitişini dinleme gibi gösterir. Kaynak `sunucu/dil-paketleri/konusma.txt` (Türkçe | Rusça | İtalyanca); `konusma_sql.py` denetler (Rusça vurgu, harf), sunucuda ayrıştıran tek sorguyu yazar; `--json` web denemesi için.
- P-152: İtalyanca A2. Yerel göç 39: `dil_kelime.seviye` (A1, A2…; kendi eklenenlerde '') ve `dil_paket_surumleri` ayarı silinir, böylece bütün paketler bir kez yeniden kurulur ve var olan kelimelere seviye yazılır (yıldız, ilerleme kalır). Seviye sunucu paketinin kimliğinden okunur (`kelimeSeviyesi`: `it-a2-05` → 'A2'; `paketIndir` → `Paket.seviye`; `paketiEkle` ekler ve günceller). Sözlük'te `sozlukSeviyeleri` birden çoksa Tümü · A1 · A2 süzgeci ve A2 etiketi. `KONU_SIRASI`'na üç yeni konu. Sunucu: `it-a2-NN` paketleri (sira 201–223, aciklama 'A2'), `it-a2-uNN` üniteleri (seviye 'A2'). Kaynak `sunucu/dil-paketleri/it-a2/`, `it-a2-uniteler.txt`; `it_a1_sql.py` artık seviye alıyor (`unite a2`; tekrar denetimi bütün seviyelerde), yükleme betikleri de (`it_a1_yukle_sql.py a2 01 10`, `it_a1_unite_yukle_sql.py a2`). İçerik önce `aktif = false` yüklendi, dosyalarla md5 karşılaştırıldı, web'de 6 ünite oynandı, sonra açıldı.
- P-153: Rusça A2, yalnız içerik (uygulama değişmedi; göç 39 ve süzgeç P-152'den). Sunucu: `ru-a2-NN` paketleri (sira 201–223, aciklama 'A2'), `ru-a2-uNN` üniteleri. Kaynak `sunucu/dil-paketleri/a2/`, `a2-uniteler.txt`. Yeni `ru_denetle.py [a2]`: biçim, tür, cins, vurgu (kelime ve örnek), Latin ya da Rusça dışı harf, iki seçenekli örnek ve seviyeler arası tekrar. `a1_uniteler_sql.py` seviye alıyor (`a2`, `--json`). İçerik `aktif = false` yüklendi, denetlendi (154 tekrar çıkarıldı, vurgu ve harf düzeltmeleri), dosyalarla md5 karşılaştırıldı, web'de 3 ünite oynandı, sonra açıldı.
