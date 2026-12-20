// Dil öğrenimi (P-137, P-138; `docs/dil-ogrenimi.md`): kelime kartları, aralıklı tekrar,
// Claude'un hazırladığı paketi okuma ve dağarcığı paylaşılacak metne çevirme.

import { gunEkle, uzunTarih, type Gun } from './tarih';

export type DilKodu = 'ru' | 'it';

export const DILLER: readonly DilKodu[] = ['ru', 'it'];
export const DIL_ADI: Record<DilKodu, string> = { ru: 'Rusça', it: 'İtalyanca' };
/** Seslendirmede kullanılan dil etiketi. */
export const SES_DILI: Record<DilKodu, string> = { ru: 'ru-RU', it: 'it-IT' };

/** Adres parametresinden dil (P-150); bilinmeyen ya da boş: Rusça. */
export function dilKodu(deger: unknown): DilKodu {
  return deger === 'it' ? 'it' : 'ru';
}

/** Kelimenin bilgisi (paketten gelir). */
export interface KelimeBilgisi {
  kelime: string;
  anlam: string;
  tur: string;
  /** 'e' eril · 'd' dişil · 'n' nötr · '' yok */
  cins: string;
  ornek: string;
  ornekAnlam: string;
  not: string;
  /** P-144: boşluk doldurma (tur 'cumle'): boşluğa gelen kelimenin yalın hâli. */
  ipucu?: string;
  /** P-144: gramer konusu ("Yer: в / на + -е"). */
  konu?: string;
}

/**
 * P-144: boşluk doldurma kartı. `ornek` boşluklu cümle (`___`), `kelime` boşluğa gelen çekimli
 * kelime (yazılacak cevap), `ipucu` yalın hâli, `anlam` ve `ornekAnlam` cümlenin Türkçesi.
 */
export const CUMLE = 'cumle';
export const BOSLUK = '___';

export function cumleMi(k: Pick<KelimeBilgisi, 'tur'>): boolean {
  return k.tur === CUMLE;
}

/** Boşluğu cevapla doldurulmuş cümle (seslendirme ve kartın arkası). */
export function doluCumle(k: Pick<KelimeBilgisi, 'ornek' | 'kelime'>): string {
  return k.ornek.replace(BOSLUK, k.kelime);
}

/** Telefonda tekil anahtar: kelimede kelimenin sade hâli, cümlede cümlenin. */
export function anahtar(k: Pick<KelimeBilgisi, 'tur' | 'kelime' | 'ornek'>): string {
  return cumleMi(k) ? `c:${sade(k.ornek)}` : sade(k.kelime);
}

/** Telefondaki kelime: bilgisi ve tekrar durumu. */
export interface Kelime extends KelimeBilgisi {
  id: string;
  dil: DilKodu;
  paket: string;
  sira: number;
  /** Kaç kez cevaplandı / kaç kez "Tekrar" dendi. */
  gorulme: number;
  hata: number;
  /** Gün olarak ara; 0: öğreniliyor (bugün yeniden). */
  aralik: number;
  /** Bir sonraki tekrar günü; null: hiç çalışılmadı. */
  sonraki: Gun | null;
  /** İlk çalışıldığı gün (günlük yeni kelime sınırı için). */
  ilk: Gun | null;
  /** P-142: yazımın ayrı tekrar takvimi (Yazarak çalış). Üstteki alanlar anlamın takvimi. */
  yazim: TekrarAlanlari;
  /** P-145: dinle-anla takvimi (örnek cümleyi yazısız dinleyip anlamak). */
  dinleme: TekrarAlanlari;
  /** P-147: Sözlük'te yıldızlı (zorlandığı). */
  yildiz?: boolean;
  /** P-152: A1, A2… (kendi eklenenlerde boş). */
  seviye?: string;
}

/** Hangi takvim: anlam (dinle, göster), yazım (dinle, yaz) ya da dinleme (cümleyi dinle, anla). */
export type Iz = 'anlam' | 'yazim' | 'dinleme';

export const BOS_TEKRAR: TekrarAlanlari = { gorulme: 0, hata: 0, aralik: 0, sonraki: null, ilk: null };

/** Kelimeyi seçilen takvimin alanlarıyla verir (yazımda tekrar alanları yazımınkiler). */
export function izGorunumu(k: Kelime, iz: Iz): Kelime {
  return iz === 'anlam' ? k : { ...k, ...(iz === 'yazim' ? k.yazim : k.dinleme) };
}

export function izAlanlari(k: Kelime, iz: Iz): TekrarAlanlari {
  if (iz === 'yazim') return k.yazim;
  if (iz === 'dinleme') return k.dinleme;
  return { gorulme: k.gorulme, hata: k.hata, aralik: k.aralik, sonraki: k.sonraki, ilk: k.ilk };
}

/**
 * P-145: dinle-anla kartı olabilir mi: örnek cümlesi olan ve bilinen kelime (anlamda ya da
 * yazımda son cevabı doğru) ya da bilinen boşluk doldurma cümlesi. Yeni kelimenin cümlesi
 * anlaşılmaz; önce kelime öğrenilir.
 */
export function dinlenebilirMi(k: Kelime): boolean {
  return !!k.ornek && (k.aralik > 0 || k.yazim.aralik > 0);
}

/** Dinlenecek cümle (boşluk doldurmada dolu hâli). */
export function dinlemeMetni(k: Kelime): string {
  return cumleMi(k) ? doluCumle(k) : k.ornek;
}

/** P-145: anladığın cümleler / dinlenebilir cümleler. */
export function dinlemeSayilari(kelimeler: readonly Kelime[]): { anladigim: number; toplam: number } {
  const d = kelimeler.filter(dinlenebilirMi);
  return { anladigim: d.filter((k) => k.dinleme.aralik > 0).length, toplam: d.length };
}

export type KelimeDurumu = 'yeni' | 'ogreniyor' | 'biliyor' | 'zor';

export const DURUM_ADI: Record<KelimeDurumu, string> = {
  biliyor: 'Biliyorum',
  ogreniyor: 'Öğreniyorum',
  zor: 'Zorlandıklarım',
  yeni: 'Henüz görmediklerim',
};

export const CINS_ADI: Record<string, string> = { e: 'eril', d: 'dişil', n: 'nötr' };

/** P-141: 0 = sınırsız. */
export const GUNLUK_YENI_SECENEKLERI = [5, 10, 20, 50, 0] as const;
export const SINIRSIZ = 0;

export function gunlukYeniMetni(n: number): string {
  return n <= SINIRSIZ ? 'Sınırsız' : String(n);
}
export const VARSAYILAN_GUNLUK_YENI = 10;

/** Biliyorum sayılması için en az ara (gün). */
const BILIYOR_ARALIK = 7;
const EN_UZUN_ARALIK = 180;
/** Yeni kelimede ilk "Biliyorum" sonrası ara. */
const ILK_BILIYORUM_ARALIK = 3;
/** "Tekrar" denen kart aynı çalışmada kaç kart sonra yeniden gelir. */
export const YENIDEN_GELME = 3;

// ── Yazım ──────────────────────────────────────────────────────────────────

/** Kiril ünlünün ardındaki vurgu işareti (U+0301). İtalyancadaki é gibi harfler korunur. */
const VURGU = /([\u0400-\u04ff])\u0301/g;
/** Latin harfin üstündeki işaretler (à, é…): yalnız karşılaştırmada atılır (P-150). */
const LATIN_IMLER = /([A-Za-z])[\u0300-\u036f]+/g;

/** Rusçadaki vurgu işaretini kaldırır (seslendirme ve karşılaştırma için). */
export function vurgusuz(metin: string): string {
  return metin.normalize('NFD').replace(VURGU, '$1').normalize('NFC');
}

/** Karşılaştırma biçimi: küçük harf, vurgusuz, ё → е, Latin im yok (è = e), noktalama yok, tek boşluk. */
export function sade(metin: string): string {
  return vurgusuz(metin)
    .normalize('NFD')
    .replace(LATIN_IMLER, '$1')
    .normalize('NFC')
    .toLocaleLowerCase('ru')
    .replace(/ё/g, 'е')
    .replace(/[.,!?;:«»"'()—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function yaziDogruMu(yazilan: string, kelime: string): boolean {
  return sade(yazilan) !== '' && sade(yazilan) === sade(kelime);
}

/**
 * Yazılanı doğrusuyla harf harf karşılaştırır (vurgusuz, küçük harf).
 * Her harf için doğru mu; doğrusundan kısa kalan yer `eksik` sayısıyla.
 */
export function harfKarsilastir(
  yazilan: string,
  kelime: string,
): { harfler: { h: string; dogru: boolean }[]; eksik: number } {
  const y = [...vurgusuz(yazilan).trim()];
  const d = [...sade(kelime)];
  const harfler = y.map((h, i) => {
    const k = h.normalize('NFD').replace(LATIN_IMLER, '$1').normalize('NFC').toLocaleLowerCase('ru').replace('ё', 'е');
    return { h, dogru: d[i] === k };
  });
  return { harfler, eksik: Math.max(0, d.length - y.length) };
}

// ── Aralıklı tekrar ────────────────────────────────────────────────────────

export interface TekrarAlanlari {
  gorulme: number;
  hata: number;
  aralik: number;
  sonraki: Gun | null;
  ilk: Gun | null;
}

/** P-142: "Atla" (yazımını henüz bilmiyorum): denenmiş sayılmaz, birkaç gün sonra yeniden sorulur. */
export const ATLA_ARALIK = 3;

export function atla(k: TekrarAlanlari, bugun: Gun): TekrarAlanlari {
  return { ...k, aralik: 0, sonraki: gunEkle(bugun, ATLA_ARALIK), ilk: k.ilk ?? bugun };
}

/**
 * İstatistik ve Kelimelerim grupları. P-143: bilmek yazabilmektir; "Bildiğim" yazımda son cevabı
 * doğru olanlar. Çalışılmış (yazımda ya da eskiden anlamda) ama bilinmeyenler "Öğreniyorum".
 */
export type OgrenmeGrubu = 'bildigim' | 'ogreniyor' | 'yeni';

export const GRUPLAR: OgrenmeGrubu[] = ['bildigim', 'ogreniyor', 'yeni'];

export const GRUP_ADI: Record<OgrenmeGrubu, string> = {
  bildigim: 'Bildiğim',
  ogreniyor: 'Öğreniyorum',
  yeni: 'Yeni',
};

export function ogrenmeGrubu(k: Kelime): OgrenmeGrubu {
  // P-145: yazma yeniden seçenek; anlamda ya da yazımda son cevabı doğru olan "Bildiğim".
  if (k.yazim.aralik > 0 || k.aralik > 0) return 'bildigim';
  if (k.sonraki === null && k.yazim.sonraki === null) return 'yeni';
  return 'ogreniyor';
}

export function grupSayilari(kelimeler: readonly Kelime[]): Record<OgrenmeGrubu, number> {
  const s: Record<OgrenmeGrubu, number> = { bildigim: 0, ogreniyor: 0, yeni: 0 };
  for (const k of kelimeler) if (!cumleMi(k)) s[ogrenmeGrubu(k)]++;
  return s;
}

/** P-143: türe göre dağarcık (bildiğin / toplam). Edat ve bağlaç, ifade ve ünlem birlikte. */
export const TUR_GRUPLARI: { ad: string; turler: string[] }[] = [
  { ad: 'Fiil', turler: ['fiil'] },
  { ad: 'İsim', turler: ['isim'] },
  { ad: 'Sıfat', turler: ['sıfat'] },
  { ad: 'Zarf', turler: ['zarf'] },
  { ad: 'Zamir', turler: ['zamir'] },
  { ad: 'Edat, bağlaç', turler: ['edat', 'bağlaç'] },
  { ad: 'Sayı', turler: ['sayı'] },
  { ad: 'Kalıp, ifade', turler: ['ifade', 'ünlem'] },
];

export interface TurSatiri {
  ad: string;
  toplam: number;
  bildigim: number;
}

export function turDagilimi(tumu: readonly Kelime[]): TurSatiri[] {
  const kelimeler = tumu.filter((k) => !cumleMi(k));
  const bilinen = new Set(TUR_GRUPLARI.flatMap((g) => g.turler));
  const satirlar = TUR_GRUPLARI.map((g) => {
    const grup = kelimeler.filter((k) => g.turler.includes(k.tur));
    return { ad: g.ad, toplam: grup.length, bildigim: grup.filter((k) => ogrenmeGrubu(k) === 'bildigim').length };
  });
  const oburleri = kelimeler.filter((k) => !bilinen.has(k.tur));
  if (oburleri.length > 0)
    satirlar.push({
      ad: 'Diğer',
      toplam: oburleri.length,
      bildigim: oburleri.filter((k) => ogrenmeGrubu(k) === 'bildigim').length,
    });
  return satirlar.filter((s) => s.toplam > 0);
}

/** P-143: notunda tamamlanmış / süren çifti yazan fiil. */
export function ciftliFiilMi(k: Pick<Kelime, 'tur' | 'not'>): boolean {
  return k.tur === 'fiil' && /tamamlanmış|süren:/.test(k.not);
}

/** P-144: gramer konularına göre cümleler (bildiğin / toplam), paket sırasıyla. */
export function konuDagilimi(kelimeler: readonly Kelime[]): TurSatiri[] {
  const satirlar = new Map<string, TurSatiri>();
  for (const k of [...kelimeler].filter(cumleMi).sort((a, b) => a.sira - b.sira)) {
    const ad = k.konu || k.paket;
    const s = satirlar.get(ad) ?? { ad, toplam: 0, bildigim: 0 };
    s.toplam++;
    if (ogrenmeGrubu(k) === 'bildigim') s.bildigim++;
    satirlar.set(ad, s);
  }
  return [...satirlar.values()];
}

export function fiilCiftleri(kelimeler: readonly Kelime[]): { toplam: number; bildigim: number } {
  const ciftli = kelimeler.filter(ciftliFiilMi);
  return { toplam: ciftli.length, bildigim: ciftli.filter((k) => ogrenmeGrubu(k) === 'bildigim').length };
}

/** Cevaba göre kelimenin yeni tekrar durumu. */
export function cevapla(k: TekrarAlanlari, biliyorum: boolean, bugun: Gun): TekrarAlanlari {
  const ilk = k.ilk ?? bugun;
  const gorulme = k.gorulme + 1;
  if (!biliyorum) return { gorulme, hata: k.hata + 1, aralik: 0, sonraki: bugun, ilk };
  let aralik: number;
  if (k.sonraki === null) aralik = ILK_BILIYORUM_ARALIK;
  else if (k.aralik === 0) aralik = 1;
  else aralik = Math.min(EN_UZUN_ARALIK, Math.max(k.aralik + 1, Math.round(k.aralik * 2.5)));
  return { gorulme, hata: k.hata, aralik, sonraki: gunEkle(bugun, aralik), ilk };
}

export function kelimeDurumu(k: Pick<Kelime, 'sonraki' | 'aralik' | 'hata'>): KelimeDurumu {
  if (k.sonraki === null) return 'yeni';
  if (k.hata >= 3 && k.aralik < 14) return 'zor';
  return k.aralik >= BILIYOR_ARALIK ? 'biliyor' : 'ogreniyor';
}

export function vadesiGeldiMi(k: Pick<Kelime, 'sonraki'>, bugun: Gun): boolean {
  return k.sonraki !== null && k.sonraki <= bugun;
}

/** Bugünkü çalışma: vadesi gelen tekrarlar (eskisi önce), sonra sınır kadar yeni kelime (paket sırasıyla). */
export function bugunkuKartlar(kelimeler: readonly Kelime[], bugun: Gun, gunlukYeni: number): Kelime[] {
  const tekrarlar = kelimeler
    .filter((k) => vadesiGeldiMi(k, bugun))
    .sort((a, b) => (a.sonraki! < b.sonraki! ? -1 : a.sonraki! > b.sonraki! ? 1 : a.sira - b.sira));
  const bugunBaslanan = kelimeler.filter((k) => k.ilk === bugun).length;
  const kalan = gunlukYeni <= SINIRSIZ ? Infinity : Math.max(0, gunlukYeni - bugunBaslanan);
  const yeni = kelimeler.filter((k) => k.sonraki === null).sort((a, b) => a.sira - b.sira);
  // P-144: yeni kelimeler ve cümleler sırayla karışık gelir (cümle paketi sonda kalmasın).
  const yeniKelime = yeni.filter((k) => !cumleMi(k));
  const yeniCumle = yeni.filter(cumleMi);
  const karisik: Kelime[] = [];
  for (let i = 0; i < Math.max(yeniKelime.length, yeniCumle.length); i++) {
    if (yeniKelime[i]) karisik.push(yeniKelime[i]!);
    if (yeniCumle[i]) karisik.push(yeniCumle[i]!);
  }
  return [...tekrarlar, ...karisik.slice(0, kalan)];
}

/** "8 tekrar · 10 yeni" · "Bugünlük bitti" */
export function bugunMetni(kartlar: readonly Kelime[]): string {
  if (kartlar.length === 0) return 'Bugünlük bitti';
  const yeni = kartlar.filter((k) => k.sonraki === null).length;
  const tekrar = kartlar.length - yeni;
  return [tekrar > 0 && `${tekrar} tekrar`, yeni > 0 && `${yeni} yeni`].filter(Boolean).join(' · ');
}

/** Çalışma sırası: "Tekrar" denen kart birkaç kart sonra yeniden gelir. */
export function siraIlerlet(sira: readonly string[], id: string, biliyorum: boolean): string[] {
  const kalan = sira.filter((x, i) => !(i === 0 && x === id));
  if (biliyorum) return kalan;
  const yer = Math.min(YENIDEN_GELME, kalan.length);
  return [...kalan.slice(0, yer), id, ...kalan.slice(yer)];
}

// ── Paket ──────────────────────────────────────────────────────────────────

export interface Paket {
  dil: DilKodu;
  ad: string;
  /** P-152: sunucu paketinin seviyesi ('A1', 'A2'); kendi eklenenlerde yok. */
  seviye?: string;
  kelimeler: KelimeBilgisi[];
  /** Okunamayan satırlar (satır numarası ve sebebi). */
  hatalar: string[];
}

const TURLER = ['isim', 'fiil', 'sıfat', 'zarf', 'zamir', 'edat', 'bağlaç', 'sayı', 'ifade', 'ünlem'];

/**
 * Claude'un hazırladığı paket metnini okur.
 * İlk satır `#rites-dil ru | Paket adı` (yoksa Rusça, "Eklenen kelimeler").
 * Her satır: kelime | anlam | tür | cins | örnek | örneğin anlamı | not
 */
export function paketOku(metin: string): Paket {
  const satirlar = metin.replace(/\r/g, '').split('\n');
  let ad = 'Eklenen kelimeler';
  const dil: DilKodu = 'ru';
  const kelimeler: KelimeBilgisi[] = [];
  const hatalar: string[] = [];
  const gorulen = new Set<string>();
  satirlar.forEach((ham, i) => {
    const satir = ham.trim();
    if (!satir) return;
    if (satir.startsWith('#')) {
      const m = /^#\s*rites-dil\s+(\w+)\s*\|?\s*(.*)$/i.exec(satir);
      if (m && m[2]?.trim()) ad = m[2].trim();
      return;
    }
    const p = satir.split('|').map((x) => x.trim());
    const [kelime = '', anlam = '', tur = '', cins = '', ornek = '', ornekAnlam = '', not = ''] = p;
    if (!kelime || !anlam) {
      hatalar.push(`${i + 1}. satır: kelime ya da anlam eksik`);
      return;
    }
    if (!/\p{Script=Cyrillic}/u.test(kelime)) {
      hatalar.push(`${i + 1}. satır: "${kelime}" Kiril harfiyle değil`);
      return;
    }
    const anahtar = sade(kelime);
    if (gorulen.has(anahtar)) return;
    gorulen.add(anahtar);
    const c = cins.toLowerCase();
    kelimeler.push({
      kelime: kelime.normalize('NFC'),
      anlam,
      tur: TURLER.includes(tur.toLocaleLowerCase('tr')) ? tur.toLocaleLowerCase('tr') : tur,
      cins: c === 'e' || c === 'd' || c === 'n' ? c : '',
      ornek: ornek.normalize('NFC'),
      ornekAnlam,
      not,
    });
  });
  return { dil, ad, kelimeler, hatalar };
}

/** Kartın üstündeki küçük bilgi: "isim · dişil" */
export function turMetni(k: Pick<KelimeBilgisi, 'tur' | 'cins'>): string {
  return [k.tur, CINS_ADI[k.cins]].filter(Boolean).join(' · ');
}

// ── Dağarcık ───────────────────────────────────────────────────────────────

export function durumSayilari(kelimeler: readonly Kelime[]): Record<KelimeDurumu, number> {
  const s: Record<KelimeDurumu, number> = { biliyor: 0, ogreniyor: 0, zor: 0, yeni: 0 };
  for (const k of kelimeler) s[kelimeDurumu(k)]++;
  return s;
}

/** Claude'a yapıştırılacak dağarcık metni (kelimeler vurgulu, paket sırasıyla; P-142 grupları). */
export function dagarcikMetni(kelimeler: readonly Kelime[], dil: DilKodu, bugun: Gun): string {
  const sirali = [...kelimeler].filter((k) => !cumleMi(k)).sort((a, b) => a.sira - b.sira);
  const satirlar = [`${DIL_ADI[dil]} dağarcığım (Rites, ${uzunTarih(bugun)}) · ${sirali.length} kelime`];
  const turler = turDagilimi(kelimeler)
    .map((s) => `${s.ad} ${s.bildigim}/${s.toplam}`)
    .join(' · ');
  if (turler) satirlar.push(`Türe göre bildiklerim: ${turler}`);
  const konular = konuDagilimi(kelimeler)
    .map((s) => `${s.ad} ${s.bildigim}/${s.toplam}`)
    .join(' · ');
  if (konular) satirlar.push(`Gramer (boşluk doldurma): ${konular}`);
  for (const g of GRUPLAR) {
    const grup = sirali.filter((k) => ogrenmeGrubu(k) === g);
    if (grup.length === 0) continue;
    satirlar.push('', `${GRUP_ADI[g]} (${grup.length}):`, grup.map((k) => k.kelime).join(', '));
  }
  return satirlar.join('\n');
}

// ── Sunucu (P-139) ─────────────────────────────────────────────────────────

/** Sunucudaki ilerleme tablosuna giden satır (`dil_ilerleme_yaz`). */
export interface IlerlemeSatiri {
  sade: string;
  kelime: string;
  anlam: string;
  paket: string;
  durum: KelimeDurumu;
  /** P-142; P-147: 'yildiz' ya da boş. */
  grup: OgrenmeGrubu | 'yildiz' | '';
  yazim_aralik: number;
  yazim_hata: number;
  yazim_sonraki: Gun | null;
  aralik: number;
  gorulme: number;
  hata: number;
  sonraki: Gun | null;
}

export function ilerlemeSatirlari(kelimeler: readonly Kelime[]): IlerlemeSatiri[] {
  return kelimeler.map((k) => ({
    sade: anahtar(k),
    kelime: k.kelime,
    anlam: k.anlam,
    paket: k.paket,
    durum: kelimeDurumu(k),
    // P-147: kurs düzeninde takip yalnız yıldız.
    grup: k.yildiz ? 'yildiz' : '',
    yazim_aralik: k.yazim.aralik,
    yazim_hata: k.yazim.hata,
    yazim_sonraki: k.yazim.sonraki,
    aralik: k.aralik,
    gorulme: k.gorulme,
    hata: k.hata,
    sonraki: k.sonraki,
  }));
}

/** Sunucudaki paket kelimesi → paket bilgisi (paket metniyle aynı denetimden geçmeden; içerik güvenilir). */
export function sunucuKelimesi(s: {
  kelime: string;
  anlam: string;
  tur: string;
  cins: string;
  ornek: string;
  ornek_anlam: string;
  not_metni: string;
  ipucu?: string | null;
  konu?: string | null;
}): KelimeBilgisi {
  return {
    kelime: s.kelime.normalize('NFC'),
    anlam: s.anlam,
    tur: s.tur,
    cins: s.cins === 'e' || s.cins === 'd' || s.cins === 'n' ? s.cins : '',
    ornek: s.ornek.normalize('NFC'),
    ornekAnlam: s.ornek_anlam,
    not: s.not_metni,
    ipucu: s.ipucu ?? '',
    konu: s.konu ?? '',
  };
}

/**
 * P-146: sunucudaki paketler tek bir müfredat gibi kendiliğinden kurulur. Telefonda hiç kurulmamış
 * ya da sunucuda değişmiş olanlar (sırasıyla) döner. Daha önce elle eklenmiş paketler (adı
 * telefonda varsa) sürümü yokken de kurulur; eklenen zaten var olanları atlar.
 */
export function kurulacakPaketler<T extends { id: string; guncelleme: string }>(
  paketler: readonly T[],
  surumler: Readonly<Record<string, string>>,
): T[] {
  return paketler.filter((p) => surumler[p.id] !== p.guncelleme);
}
