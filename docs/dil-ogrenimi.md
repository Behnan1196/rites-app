# Rites: dil öğrenimi modülü (plan)

_8 Aralık 2026 · taslak · P-137, P-138_

Kendi kendine çalışma; koçluk değil. İlk dil Rusça, sonra başka diller de olabilir (ör. İtalyanca). Rites'ın listelerine oturmuyor, kendi tablosu ve ekranları olan ayrı bir modül. Yeri **Programlar** ekranı.

## 1. Yöntem (Behnan'ın anlattığı, P-138)

1. **Dağarcık önce.** En çok kullanılan 300–400 kelimelik ilk paket. Sonra 200 kelimelik ikinci paket. Sonra ilgi alanına göre ek paketler: spor ve egzersiz videoları, podcast'ler, diziler.
2. **Anki'ye benzer kartlar.** Kart açılınca önce dinlenir. Sonra kelime görünür. İstenirse klavyeyle yazılır, yazı doğruysa "biliyorum" sayılır. Başta yazma atlanabilir; o zaman yalnız anlamın bilinip bilinmediği işaretlenir.
3. **Gerçek dağarcık görünür.** Uygulama neyin bilindiğini tutar. Claude bunu görerek çalışır.
4. **Claude ile çalışma, uygulamanın dışında (sohbette):**
   - bilinen kelimelerle hikâye yazmak;
   - YouTube videosu ya da transkripti verilince yeni kelimeleri bulmak ve onlarla öğretici cümleler kurmak;
   - istenen kelimeleri dağarcığa eklemek.
5. **Kartta:** kelime, türü (isim, fiil, sıfat…), cinsiyeti (eril, dişil, nötr), örnek cümle ve cümlenin anlamı. Fiil çekimleri, ses uyumu ve hâller sonra.
6. **Neden hazır videolar yetmiyor:** kişinin dağarcığını bilmiyorlar. Bir süre sonra yarardan çok sıkıyorlar ve kişiyi uzaklaştırıyorlar.
7. **Rusçaya özgü:** Kiril alfabesi okunuyor ama yazma denenmedi. Yazmak bu yüzden önemli.

## 2. Kart akışı

| Adım | Ne olur |
|---|---|
| **Dinle** | Kartın önünde yalnız 🔊. Kelime telefonun Rusça sesiyle okunur. iOS'ta ses hazır gelir, internet gerekmez. |
| **Yaz** (ayardan açılır) | Rusça klavyeyle yazılır. Büyük-küçük harf, vurgu işareti ve е/ё farkı sayılmaz. Doğruysa "Doğru" ve Biliyorum; yanlışsa harf harf karşılaştırma ve Tekrar. |
| **Göster** | Vurgulu kelime (молоко́), anlamı, türü, cinsiyeti, örnek cümle ve Türkçesi. Cümle de dinlenebilir. Notta fiil çifti ya da sıfatın öbür biçimleri olabilir. |
| **Biliyorum / Tekrar** | Aralıklı tekrar. Kaç gün sonra geleceğini kişi düşünmez. |

**Aralıklı tekrar (ilk sürüm, iki düğme):**
- **Yeni kelimede:**
  - "Biliyorum" → 3 gün sonra. İkinci kez bilinince "biliyorum" sayılır.
  - "Tekrar" → aynı çalışmada birkaç kart sonra yeniden gelir; bilinince ertesi gün.
- **Tekrarda:**
  - "Biliyorum" → ara 2,5 katına çıkar (en az +1 gün, en çok 180 gün).
  - "Tekrar" → ara sıfırlanır.
- **Günlük yeni kelime sınırı:** varsayılan 10, ayardan 5, 10, 15 ya da 20. Vadesi gelen tekrarların hepsi gelir.
- **Dağarcıktaki durum:**
  - **Biliyorum:** ara en az 7 gün.
  - **Öğreniyorum:** çalışıldı ama ara 7 günden kısa.
  - **Zorlandıklarım:** en az 3 kez "Tekrar" denmiş ve ara 14 günden kısa.
  - **Yeni:** hiç çalışılmadı.

## 3. Claude ile köprü (veri telefonda kalır)

> P-146: "Paket ekle" ve "Dağarcığımı paylaş" ekrandan kalktı. Paketler sunucudan kendiliğinden kurulur (§10); Claude dağarcığı sunucudaki ilerlemeden okur (§7). Aşağıdaki metin biçimi paket dosyalarının (`sunucu/dil-paketleri/`) biçimi olarak sürüyor.

Claude telefondaki veriyi göremez; kişisel veri telefonda kalır kuralı da sürüyor. Köprü elle ve metinle kurulur.

- **Paket içeri.** Claude paketi bir metin olarak hazırlar, kişi Rusça çalışma ekranında "Paket ekle"ye yapıştırır. Zaten olan kelime atlanır.
  ```
  #rites-dil ru | Temel 1
  молоко́ | süt | isim | n | Я пью́ молоко́. | Süt içiyorum.
  чита́ть | okumak | fiil | | Я чита́ю кни́гу. | Kitap okuyorum. | tamamlanmış: прочита́ть
  ```
  - Alanlar sırasıyla: kelime · anlam · tür · cinsiyet (e / d / n) · örnek · örneğin anlamı · not (isteğe bağlı).
  - Vurgu, ünlünün ardındaki U+0301 işaretiyle yazılır. `#` ile başlayan satırlar açıklamadır.
- **Dağarcık dışarı.** "Dağarcığımı paylaş" düğmesi kelimeleri durumlarına göre tek bir metin hâlinde verir: biliyorum, öğreniyorum, zorlandıklarım, henüz görmediklerim. Kişi bu metni Rusça Claude projesine yapıştırır. Claude hikâyeyi, transkriptteki yeni kelimeleri ve yeni paketi buna göre hazırlar.

## 4. Gramer (öneri; aynı kartlarla, küçük dozlarla)

- **Fiil çiftleri:** читать / прочитать (yapmakta / yapıp bitirmek). Rusçanın en zorlayan konusu bu. Kartın notunda yer alır; sonra kartın arkasında я / ты / он çekimiyle.
- **Örnek cümlede hâl:** ek renkli ve küçük etiketli gösterilir ("в шко́ле → -е, yer"). Kural ezberlenmez, görülerek alışılır. _Sonraki sürüm._
- **Kalıp paketleri:** "у меня́ есть / нет", "в / на + yer", sayılar; her biri 20–30 kart.
- **Sesli okuma ve konuşma:** sohbette, sesle (Rusça Claude projesi).

## 5. Aşamalar

1. **Deneme (bu sürüm):**
   - 30 kelimelik deneme paketi; Dinle → Göster → Biliyorum / Tekrar; Yaz ayarı;
   - paket yapıştırma; dağarcığı paylaşma; Kelimelerim listesi;
   - Programlar'da "Rusça" girişi ve bugünkü kart sayısı.
   - Telefonun sesi ve vurgusu burada denenir.
2. **İlk paket:** 300–400 kelime, Claude'dan (birkaç parça hâlinde yapıştırılabilir).
3. **Ajandada günlük madde:** "Rusça · 15 kart"; çalışma bitince kendiliğinden işaretlenir.
4. **Fiil kartlarında çekim, örnek cümlede hâl gösterimi, kalıp paketleri.**
5. **Başka dil** (aynı tablo; `dil` sütunu).

## 6. Teknik

- **Tablo:** `dil_kelime` (yerel göç 34). Kelime bilgisi ve tekrar durumu aynı satırda. Yedeğe girer.
- **Ses:** `expo-speech` (iOS'ta hazır sesler, web'de tarayıcının sesi).
  - Yeni yerel modül olduğu için **yeni derleme gerekir**. Eski derlemede uygulama çökmez, yalnız ses çıkmaz.
  - Sese vurgu işaretsiz metin verilir. Telefonun vurguyu yanlış koyduğu kelimeler denemede not edilecek; gerekirse pakete ses dosyası eklenir.
- **Kod:**
  - `mantik/dil.ts`: paket okuma, karşılaştırma, aralıklı tekrar, dağarcık metni.
  - `mantik/dilPaketleri.ts`: deneme paketi.
  - `veri/dil.ts`: veritabanı işlemleri.
  - Ekranlar: `app/(sekmeler)/yasam/dil/`, çalışma ekranı `app/dil/calis.tsx`.

## 7. Sunucu (P-139)

- Paketler Supabase'de; Rusça ekranında **Paketler** listesinden eklenir. Claude paketleri Supabase bağlayıcısıyla yazar.
- İlerleme (oturum açıksa) kişinin kendi `dil_ilerleme` satırlarına gider; Claude dağarcığı oradan okur. "Dağarcığımı paylaş" yine duruyor.
- Kartta göstermeden **Biliyorum** denebilir.

## 8. Gramer: boşluk doldurma (P-144)

- Kart: boşluklu cümle, yalın hâl, Türkçesi → çekimli hâli yazılır. Önde ses yok; cevaptan sonra dolu cümle okunur, kural bir dokunuşta.
- Konular sırayla: yer (в / на + -е) → belirtme hâli → у меня́ есть / нет → fiil çekimi → geçmiş zaman → sıfat-isim uyumu. Her konu ayrı paket ve kısa kural.
- Cümleler bildiğin kelimelerle kurulur; yeni olan hâl ekidir.

## 9. Dinlemeye ağırlık (P-145)

- Hedef: A1 kelime listesi (ТРКИ ≈ 780), sonra A2 (≈ 1300). Sıklık paketleri + podcast bölümlerinden paketler.
- Yazma seçenek; "Dinle ve anla": bilinen kelimelerin cümleleri yazısız dinlenir, Anladım / Anlamadım.
- Gramer (boşluk doldurma) dinleme oturduktan sonra sürer.

## 10. Tek müfredat, sade ekran (P-146)

- Sunucudaki etkin paketler tek bir A1 müfredatı gibi, sırasıyla, kendiliğinden kurulur. Sunucuda değişen (`dil_paket.guncelleme`) ya da yeni eklenen paket bir sonraki açılışta iner; olan kelimeler atlanır, yeni gelenler kısa mesajla duyurulur.
- Rusça ekranı: Bugün · Dinle ve anla · Kelimelerim · Türe göre · Gramer · Ayarlar. Paket listesi, "Paket ekle", "Dağarcığımı paylaş" yok.
- Yeni paketi Claude yalnız Supabase'e yazar; telefonda bir şey yapmak gerekmez.

## 11. Kurs düzeni (P-147)

Aralıklı tekrarın yerine kurs: **seviye → ünite → bilgi kartı + alıştırmalar**, ayrıca **Sözlük**.

- **Rusça ekranı:** seviye başlığı (A1 · 3 / 14 ünite), üniteler (numara, başlık, kısa özet, ✓ ya da son sonuç), Sözlük satırı, Dinle ve anla satırı.
- **Ünite:** bilgi kartı (kural, tablo, örnekler; cümleler dinlenir) → "Alıştırmalara başla". Alıştırmalar sırayla: boşluk doldur (yazarak; yalın hâl ipucu), doğru biçimi seç, cümle kur (karışık kelimeler), dinle ve anla. Bitişte "9/12 doğru", yanlışları yeniden çalış; ünite tamamlandı.
- **Sözlük:** arama (Rusça ya da Türkçe), dizme (A–Я · Tür · Konu), süzgeç (Hepsi · Yıldızlılar · konu), yıldız, + Kelime ekle, kelimenin sayfası (dinle, anlam, tür, cinsiyet, örnek ve Türkçesi). "Dinle" düğmesi görünen kelimelerin örnek cümlelerini kart kart okutur.
- **İçerik:** üniteler `dil_unite` (kural metni), alıştırmalar `dil_alistirma`; kelimeler eskisi gibi `dil_paket_kelime`, `konu` sütununda konu. Yeni ya da değişen içerik kendiliğinden iner (P-146).
- **A2:** aynı düzen, ikinci seviye.

## 12. İtalyanca (P-150)

Rusçayla aynı düzen, ayrı dil (`dil = 'it'`): Programlar → İtalyanca → A1 üniteleri, Sözlük, Dinle ve anla.

- **İçerik:** 13 ünite (208 alıştırma), 613 kelime, aynı 20 konu. Ünite sırası "Profilo della lingua italiana" A1 dilbilgisine göre (kararlar.md, P-150).
- **Farklar:** cins yalnız eril / dişil; sıralama A–Z; telefonun İtalyanca sesi (it-IT); klavye ipucu "à, è gibi imler gerekmez"; yazımda imler sayılmaz.
- **Konuşma konuları (P-151):** iki dilde ortak; bkz. §13.
- **Ölçü:** Rusçayla yan yana ilerleme (ünite sayısı, yıldızlar) kendini değerlendirmek için; Claude dil başına okur.

## 14. İtalyanca A2 (P-152)

- **Neden:** A1 kelimelerinin çoğu zaten biliniyor; sözlük ve gramer genişlesin.
- **İçerik:** 12 ünite (193 alıştırma) ve 761 yeni kelime (toplam 1374). Üniteler geçmiş zamanlar, gelecek, şart kipi, zamirler, emir kipi ve karşılaştırma; A2 hemen açık.
- **Sözlük:** tek liste; Tümü · A1 · A2 süzgeci, A2 kelimelerinde etiket.
- **Kaynak:** `sunucu/dil-paketleri/it-a2/`, `it-a2-uniteler.txt`.

## 15. Rusça A2 (P-153)

- **İçerik:** 12 ünite (192 alıştırma), 572 yeni kelime (toplam 1350). Üniteler hallerin tamamı (tekil ve çoğul), fiil görünüşü, ön ekli hareket fiilleri, -ся fiilleri, кото́рый, koşul ve бы, karşılaştırma, zaman ifadeleri.
- **Düzen:** İtalyanca A2 gibi; Sözlük'te A1 / A2 süzgeci.
- **Kaynak:** `sunucu/dil-paketleri/a2/`, `a2-uniteler.txt`; denetim `ru_denetle.py a2`, `a1_uniteler_sql.py a2`.

## 13. Paralel konuşma konuları (P-151)

Gramer her dilde kendi sırasıyla; günlük durumlar iki dilde aynı. Aynı Türkçe cümleyi iki dilde duymak hem karşılaştırma hem akılda kalma için.

- **Konular:** tanışma, günlük rutin, aile, hava ve saat, yol tarifi, ulaşım ve bilet, otel, kafe ve lokanta, pazar ve market, eczane ve doktor, telefon.
- **İçerik:** kalıp cümleler (8–9) ve kısa diyalog (8 replik). Diyalog önce yazısız dinlenir; Göster ile metin ve Türkçesi.
- **Geçiş:** konunun sayfasında "Aynı konu Rusçada / İtalyancada".
- **Kaynak:** tek dosya, üç sütun (Türkçe | Rusça | İtalyanca); her yeni konu iki dile birden eklenir.

## Açık sorular

- Yazmada yanlış cevap verilince "Aslında biliyordum" diye düzeltme olsun mu?
- Ses dosyası gerekecek mi? Telefonun okuyuşu denenince karar verilecek.
- El yazısı (Kiril el yazısı basılı harften farklı) ayrıca çalışılacak mı?
