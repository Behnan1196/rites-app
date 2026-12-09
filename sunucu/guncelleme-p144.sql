-- P-144 (9 Aralık): gramer paketleri. sema.sql'in son bölümüyle aynı.

-- P-144 (9 Aralık): gramer paketleri (boşluk doldurma). Paketin türü ve kuralı; cümlenin ipucu
-- (yalın hâl) ve konusu. Cümle satırında kelime = boşluğa gelen çekimli kelime, ornek = boşluklu
-- cümle (___), anlam ve ornek_anlam = Türkçesi, tur = 'cumle'.
alter table public.dil_paket add column if not exists tur text not null default 'kelime';
alter table public.dil_paket add column if not exists kural text not null default '';
alter table public.dil_paket_kelime add column if not exists ipucu text not null default '';
alter table public.dil_paket_kelime add column if not exists konu text not null default '';
