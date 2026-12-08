# Dil paketleri (P-140)

Supabase'deki `dil_paket` / `dil_paket_kelime` tablolarının kaynağı. Her dosya bir paket; satır biçimi `mantik/dil.ts` → `paketOku` ile aynı:

`kelime | anlam | tür | cins (e/d/n) | örnek | örneğin anlamı | not`

Yazmadan önce denetim (depo kökünden): `python3 sunucu/dil-paketleri/denetle.py sunucu/dil-paketleri/ru-temel-1.txt` (Latin harf, vurgu, tür, cins, tekrar ve deneme paketindeki kelimeler).

| Paket | Kimlik | Kelime | İçerik |
|---|---|---|---|
| Temel 1 | `ru-temel-1` | 100 | Zamirler, soru sözcükleri, sayılar, aile, yiyecek ve sık fiiller |
