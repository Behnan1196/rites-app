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
