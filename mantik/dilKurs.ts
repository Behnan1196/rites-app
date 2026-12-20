// P-147: Rusça kurs düzeni (`docs/dil-ogrenimi.md` §11). Seviye → ünite (bilgi kartı) → alıştırmalar;
// Sözlük (arama, dizme, yıldız). Saf mantık: arayüzden ve veritabanından bağımsız.

import { BOSLUK, cumleMi, DILLER, sade, TUR_GRUPLARI, type DilKodu, type Kelime } from './dil';
import type { Gun } from './tarih';

export type AlistirmaTuru = 'bosluk' | 'sec' | 'dinle' | 'kur';

export const ALISTIRMA_ADI: Record<AlistirmaTuru, string> = {
  bosluk: 'Boşluğu doldur',
  sec: 'Doğru biçimi seç',
  dinle: 'Dinle ve anla',
  kur: 'Cümleyi kur',
};

export interface Alistirma {
  tur: AlistirmaTuru;
  /** bosluk / sec: boşluklu cümle (`___`); dinle / kur: tam cümle. */
  cumle: string;
  /** bosluk / sec: boşluğa gelen. */
  cevap: string;
  /** sec: yanlış seçenekler. */
  secenekler: string[];
  /** bosluk: yalın hâl ya da mastar. */
  ipucu: string;
  /** Cümlenin Türkçesi. */
  anlam: string;
}

export interface Unite {
  id: string;
  dil: DilKodu;
  seviye: string;
  sira: number;
  baslik: string;
  ozet: string;
  kural: string;
  guncelleme: string;
  alistirmalar: Alistirma[];
  /** Telefonda: ünitenin bittiği gün ve son sonuç. */
  tamam: Gun | null;
  dogru: number;
  toplam: number;
}

/** Sunucudan gelen ünite (telefondaki bitiş bilgisi olmadan). */
export type SunucuUnitesi = Omit<Unite, 'tamam' | 'dogru' | 'toplam'>;

export const SEVIYE_ADI: Record<string, string> = {
  A1: 'A1 · Temel düzey',
  A2: 'A2 · Temel düzey 2',
  K: 'Konuşma',
};

/**
 * P-151: konuşma konuları (yol tarifi, günlük rutin…). Gramer üniteleri gibi saklanır ama seviyesi
 * 'K'; her dilde aynı konu aynı numarayla (`ru-k05` ↔ `it-k05`). Kalıplar bilgi kartında, diyalog
 * "dinle" alıştırmaları olarak.
 */
export const KONUSMA = 'K';

export function konusmaMi(u: Pick<Unite, 'seviye'>): boolean {
  return u.seviye === KONUSMA;
}

/** Kursun gramer üniteleri (konuşma konuları hariç). */
export function kursUniteleri<T extends Pick<Unite, 'seviye'>>(uniteler: readonly T[]): T[] {
  return uniteler.filter((u) => !konusmaMi(u));
}

/** Konuşma konusunun öbür dildeki kimliği: `it-k05` → `ru-k05`. Konuşma değilse null. */
export function oburDildeki(id: string, dil: DilKodu): { dil: DilKodu; id: string } | null {
  const m = /^[a-z]+-(k\d+)$/.exec(id);
  const obur = DILLER.find((d) => d !== dil);
  return m && obur ? { dil: obur, id: `${obur}-${m[1]}` } : null;
}

/** Seviyedeki ilk bitmemiş ünite (sıradaki); hepsi bittiyse null. Konuşma konuları sayılmaz. */
export function siradakiUnite(uniteler: readonly Unite[]): Unite | null {
  return (
    kursUniteleri(uniteler)
      .sort((a, b) => a.sira - b.sira)
      .find((u) => u.tamam === null) ?? null
  );
}

export function seviyeOzeti(uniteler: readonly Unite[]): { tamam: number; toplam: number } {
  return { tamam: uniteler.filter((u) => u.tamam !== null).length, toplam: uniteler.length };
}

/** Alıştırmanın sonundaki (ya da boşluktaki) dolu cümle. */
export function doluAlistirma(a: Pick<Alistirma, 'cumle' | 'cevap'>): string {
  return a.cumle.includes(BOSLUK) ? a.cumle.replace(BOSLUK, a.cevap) : a.cumle;
}

/** Fisher–Yates; `rasgele` 0–1 verir (denemede sabit). */
export function karistir<T>(dizi: readonly T[], rasgele: () => number = Math.random): T[] {
  const s = [...dizi];
  for (let i = s.length - 1; i > 0; i--) {
    const j = Math.floor(rasgele() * (i + 1));
    [s[i], s[j]] = [s[j] as T, s[i] as T];
  }
  return s;
}

/** "Doğru biçimi seç"in seçenekleri: cevap ve yanlışlar, karışık, yinelenmeden. */
export function secenekler(a: Pick<Alistirma, 'cevap' | 'secenekler'>, rasgele?: () => number): string[] {
  const hepsi = [a.cevap, ...a.secenekler.filter((s) => sade(s) !== sade(a.cevap))];
  return karistir([...new Set(hepsi)], rasgele);
}

/** "Cümleyi kur"un parçaları: sözcükler (noktalama sözcükte kalır). */
export function kurParcalari(cumle: string): string[] {
  return cumle.split(/\s+/).filter(Boolean);
}

/** Parçalar asıl sıradan farklı olsun diye en çok birkaç kez yeniden karıştırılır. */
export function kurKaristir(cumle: string, rasgele?: () => number): string[] {
  const parcalar = kurParcalari(cumle);
  let s = karistir(parcalar, rasgele);
  for (let i = 0; i < 5 && parcalar.length > 1 && s.join(' ') === parcalar.join(' '); i++)
    s = karistir(parcalar, rasgele);
  return s;
}

/** Dizilen cümle doğru mu (vurgu, büyük harf, noktalama ve ё sayılmaz). */
export function kurDogruMu(dizilen: readonly string[], cumle: string): boolean {
  return sade(dizilen.join(' ')) === sade(cumle);
}

// ---- Bilgi kartı (kural metni) -----------------------------------------------------------------
// Satır biçimleri: "## başlık" · "- madde" · "| a | b |" (art arda satırlar tablo; ilk satır başlık)
// · "> Rusça cümle | Türkçesi" (dinlenebilir örnek) · boş satır paragraf ayırır · gerisi metin.

export type KuralBlogu =
  | { tur: 'baslik'; metin: string }
  | { tur: 'metin'; metin: string }
  | { tur: 'madde'; metin: string }
  | { tur: 'tablo'; satirlar: string[][] }
  | { tur: 'ornek'; ru: string; tr: string };

export function kuralBloklari(kural: string): KuralBlogu[] {
  const bloklar: KuralBlogu[] = [];
  let paragraf: string[] = [];
  let tablo: string[][] | null = null;
  const paragrafiBitir = () => {
    if (paragraf.length > 0) bloklar.push({ tur: 'metin', metin: paragraf.join(' ') });
    paragraf = [];
  };
  const tabloyuBitir = () => {
    if (tablo && tablo.length > 0) bloklar.push({ tur: 'tablo', satirlar: tablo });
    tablo = null;
  };
  for (const ham of kural.split('\n')) {
    const satir = ham.trim();
    if (satir.startsWith('|')) {
      paragrafiBitir();
      const hucreler = satir
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((h) => h.trim());
      // "|---|---|" ayırıcı satırı atlanır.
      if (hucreler.every((h) => /^:?-{2,}:?$/.test(h))) continue;
      (tablo ??= []).push(hucreler);
      continue;
    }
    tabloyuBitir();
    if (!satir) {
      paragrafiBitir();
    } else if (satir.startsWith('## ')) {
      paragrafiBitir();
      bloklar.push({ tur: 'baslik', metin: satir.slice(3).trim() });
    } else if (satir.startsWith('- ')) {
      paragrafiBitir();
      bloklar.push({ tur: 'madde', metin: satir.slice(2).trim() });
    } else if (satir.startsWith('> ')) {
      paragrafiBitir();
      const [ru = '', tr = ''] = satir.slice(2).split('|');
      bloklar.push({ tur: 'ornek', ru: ru.trim(), tr: tr.trim() });
    } else {
      paragraf.push(satir);
    }
  }
  tabloyuBitir();
  paragrafiBitir();
  return bloklar;
}

// ---- Sözlük -------------------------------------------------------------------------------------

export type SozlukSirasi = 'harf' | 'tur' | 'konu';

export const SOZLUK_SIRASI_ADI: Record<SozlukSirasi, string> = { harf: 'А–Я', tur: 'Tür', konu: 'Konu' };

/** Sözlükte harf sırası düğmesinin adı. */
export function harfSirasiAdi(dil: DilKodu): string {
  return dil === 'ru' ? 'А–Я' : 'A–Z';
}

/** Kendi eklediği kelimelerin paketi. */
export const BENIM_KELIMELERIM = 'Benim kelimelerim';

export const EKLENEBILIR_TURLER = [
  'isim',
  'fiil',
  'sıfat',
  'zarf',
  'zamir',
  'edat',
  'bağlaç',
  'sayı',
  'ifade',
] as const;

/** Sözlükteki kelimeler (eski gramer cümleleri hariç). */
export function sozlukKelimeleri(kelimeler: readonly Kelime[]): Kelime[] {
  return kelimeler.filter((k) => !cumleMi(k));
}

function turkceKucuk(metin: string): string {
  return metin.toLocaleLowerCase('tr');
}

/** Öğrenilen dilde (vurgusuz, ё = е, è = e) ya da Türkçe anlamda geçenler. */
export function sozlukAra(kelimeler: readonly Kelime[], aranan: string): Kelime[] {
  const a = aranan.trim();
  if (!a) return [...kelimeler];
  const ru = sade(a);
  const tr = turkceKucuk(a);
  return kelimeler.filter((k) => (ru && sade(k.kelime).includes(ru)) || turkceKucuk(k.anlam).includes(tr));
}

export interface SozlukBolumu {
  baslik: string;
  kelimeler: Kelime[];
}

function rusSirasi(a: Kelime, b: Kelime): number {
  return sade(a.kelime).localeCompare(sade(b.kelime), 'ru');
}

export function turAdi(tur: string): string {
  return TUR_GRUPLARI.find((g) => g.turler.includes(tur))?.ad ?? 'Diğer';
}

/** A1 sözlüğünün konuları, müfredat sırasıyla (sunucudaki paketlerin sırası); bilinmeyenler sonra, A–Z. */
export const KONU_SIRASI = [
  'Selamlaşma ve kalıplar',
  'Soru sözcükleri ve zamirler',
  'Küçük sözcükler',
  'İnsanlar ve aile',
  'Meslekler',
  'Sayılar',
  'Zaman ve takvim',
  'Ev ve eşyalar',
  'Yiyecek ve içecek',
  'Alışveriş ve para',
  'Şehir ve yolculuk',
  'Hava ve doğa',
  'Vücut ve sağlık',
  'Okul, iş, öğrenme',
  'Boş zaman ve kültür',
  'Nitelikler ve renkler',
  'Temel fiiller',
  'Günlük işler',
  'Hareket fiilleri',
  'Konuşma, düşünce, duygu',
  // P-152: A2'de eklenen konular.
  'Duygular ve kişilik',
  'İletişim ve teknoloji',
  'Toplum ve gündem',
];

/**
 * P-152: seviye sunucu paketinin kimliğinden okunur (`it-a2-05` → 'A2'); telefondaki kelimede
 * `seviye` alanı (kendi eklenenlerde '').
 */
export function kelimeSeviyesi(k: { paket: string; seviye?: string }): string {
  if (k.seviye !== undefined) return k.seviye;
  const m = /-(a\d|b\d)-/i.exec(k.paket);
  return m?.[1] ? m[1].toUpperCase() : '';
}

/** Sözlükteki seviyeler (A1, A2…), sıralı; tek seviye varsa süzgeç gösterilmez. */
export function sozlukSeviyeleri(kelimeler: readonly { paket: string; seviye?: string }[]): string[] {
  return [...new Set(kelimeler.map(kelimeSeviyesi).filter(Boolean))].sort();
}

/** Dizilmiş bölümler: harfte tek bölüm; türde ve konuda gruplar, içleri А–Я. */
export function sozlukBolumleri(kelimeler: readonly Kelime[], sira: SozlukSirasi): SozlukBolumu[] {
  const dizili = [...kelimeler].sort(rusSirasi);
  if (sira === 'harf') return dizili.length > 0 ? [{ baslik: '', kelimeler: dizili }] : [];
  const gruplar = new Map<string, Kelime[]>();
  const anahtar = (k: Kelime) => (sira === 'tur' ? turAdi(k.tur) : k.konu || 'Diğer');
  for (const k of dizili) {
    const g = anahtar(k);
    gruplar.set(g, [...(gruplar.get(g) ?? []), k]);
  }
  const sirali =
    sira === 'tur'
      ? [...TUR_GRUPLARI.map((g) => g.ad), 'Diğer']
      : [
          ...KONU_SIRASI,
          ...[...gruplar.keys()]
            .filter((g) => g !== 'Diğer' && !KONU_SIRASI.includes(g))
            .sort((a, b) => a.localeCompare(b, 'tr')),
          'Diğer',
        ];
  return sirali.filter((g) => gruplar.has(g)).map((g) => ({ baslik: g, kelimeler: gruplar.get(g) ?? [] }));
}

export interface DinlemeOgesi {
  ru: string;
  tr: string;
  /** Hangi kelimenin cümlesi (Göster'de altında). */
  kelime: string;
  anlam: string;
}

/** Görünen kelimelerin örnek cümleleri (dinle ve anla); aynı cümle bir kez. */
export function dinlemeOgeleri(kelimeler: readonly Kelime[]): DinlemeOgesi[] {
  const goruldu = new Set<string>();
  const sonuc: DinlemeOgesi[] = [];
  for (const k of kelimeler) {
    if (!k.ornek || cumleMi(k)) continue;
    const a = sade(k.ornek);
    if (goruldu.has(a)) continue;
    goruldu.add(a);
    sonuc.push({ ru: k.ornek, tr: k.ornekAnlam, kelime: k.kelime, anlam: k.anlam });
  }
  return sonuc;
}
