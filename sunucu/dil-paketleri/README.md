# Dil paketleri (P-140)

Supabase'deki `dil_paket` / `dil_paket_kelime` tablolarının kaynağı. Her dosya bir paket; satır biçimi `mantik/dil.ts` → `paketOku` ile aynı:

`kelime | anlam | tür | cins (e/d/n) | örnek | örneğin anlamı | not`

Yazmadan önce denetim (depo kökünden): `python3 sunucu/dil-paketleri/denetle.py sunucu/dil-paketleri/ru-temel-2.txt` (Latin harf, vurgu, tür, cins, tekrar; deneme paketinde ve öbür paketlerde olan kelimeler). SQL: `python3 sql.py ru-temel-2.txt ru-temel-2 "Temel 2" "açıklama" 2`.

| Paket | Kimlik | Kelime | İçerik |
|---|---|---|---|
| Deneme | `ru-deneme` | 30 | İlk deneme: en sık 30 kelime (uygulamada da gömülü) |
| Temel 1 | `ru-temel-1` | 100 | Zamirler, soru sözcükleri, sayılar, aile, yiyecek ve sık fiiller |
| Temel 2 | `ru-temel-2` | 100 | Günlük işler ve kısa sohbet: selamlaşma, gün ve zaman, ev, sık fiiller |
| Hâl 1 · Nerede? (-е) | `ru-hal-1` | 32 cümle | в / на + -е, boşluk doldurma; kural `kural-hal-1.txt`; SQL `sql_cumle.py` |
| Temel 3 | `ru-temel-3` | 100 | Dinlemek için: bağlaçlar ve konuşma sözcükleri, sık fiiller (tamamlanmış), tanışma, yolculuk, mevsimler |

## A1 kursu (P-147)

Eski paketler (`ru-deneme`, `ru-temel-1…3`, `ru-hal-1`) sunucuda kapalı (`aktif = false`); dosyaları geçmiş için duruyor. Yerlerine:

- **Sözlük:** `a1/NN.txt`, 20 konu, 778 kelime. İlk satır `# Konu`, gerisi paket satırları. Sunucuda `ru-a1-NN` paketleri; konu `dil_paket_kelime.konu`da. Denetim: `denetle.py` (her dosya öbürleriyle karşılaştırılır); SQL: `python3 a1_sql.py` (bütün sözlüğü baştan yazar).
- **Üniteler:** `a1-uniteler.txt`, 14 ünite, 231 alıştırma (biçim dosyanın başında). Denetim ve SQL: `python3 a1_uniteler_sql.py > /tmp/uniteler.sql` (vurgu, Latin harf, boşluk, seçenek denetler; sorun varsa SQL üretmez). `--json` uygulamanın beklediği biçimde çıktı verir (web denemesi için).
- İçerik değişince sunucuya yazılan ünite / paketin `guncelleme`si yenilenir, telefon Rusça ekranı açılınca kendiliğinden indirir.


## İtalyanca A1 (P-150)

- **Sözlük:** `it-a1/NN.txt`, aynı 20 konu, 613 kelime (cins yalnız `e` / `d`). Sunucuda `it-a1-NN` paketleri (`dil = 'it'`).
- **Üniteler:** `it-a1-uniteler.txt`, 13 ünite, 208 alıştırma; biçim Rusçayla aynı.
- **Denetim:** `python3 it_a1_sql.py kelime` ve `python3 it_a1_sql.py unite` (biçim, tür, cins, tekrar, Kiril harf, boşluk, seçenek; sorun varsa çıkış 1). Bu komutlar tam SQL de üretir.
- **Yükleme (kısa sorgu):** `python3 it_a1_yukle_sql.py a1 01 10`, `… a1 11 20`, `python3 it_a1_unite_yukle_sql.py a1`: dosyalar `$t$…$t$` içinde gider, satırlar sunucuda ayrılır.

## İtalyanca A2 (P-152)

- **Sözlük:** `it-a2/NN.txt`, 23 konu (A1'in 20'si ve Duygular ve kişilik, İletişim ve teknoloji, Toplum ve gündem), 761 kelime; sunucuda `it-a2-NN`.
- **Üniteler:** `it-a2-uniteler.txt`, 12 ünite, 193 alıştırma.
- **Betikler seviye alır** (adları `it_a1_…` kaldı): `python3 it_a1_sql.py kelime` (bütün seviyeler, seviyeler arası tekrar dahil), `python3 it_a1_sql.py unite a2`, `python3 it_a1_yukle_sql.py a2 01 12`, `python3 it_a1_unite_yukle_sql.py a2`.

## Konuşma konuları (P-151)

- `konusma.txt`: her satır `Türkçe | Rusça | İtalyanca`; konu başına kalıplar, `---`, diyalog. 11 konu, iki dilde 22 ünite (`ru-kNN`, `it-kNN`, seviye `K`).
- `python3 konusma_sql.py`: denetim (Rusça vurgu, Latin / Kiril karışması) ve sunucuda ayrıştıran tek SQL; `--json` uygulama biçimi.

## Rusça A2 (P-153)

- **Sözlük:** `a2/NN.txt`, 23 konu, 572 kelime; sunucuda `ru-a2-NN`. Denetim: `python3 ru_denetle.py a2` (vurgu, harf, tekrar A1'e karşı).
- **Üniteler:** `a2-uniteler.txt`, 12 ünite, 192 alıştırma. Denetim ve SQL: `python3 a1_uniteler_sql.py a2` (`--json` web denemesi için).
