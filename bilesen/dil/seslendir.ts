// Kelimeyi telefonun sesiyle okutma (P-138). expo-speech yeni bir yerel modül: eski derlemede
// (1.6.0 ve öncesi) bulunmaz; o zaman ses çıkmaz ama uygulama çökmez.

import { SES_DILI, vurgusuz, type DilKodu } from '@/mantik/dil';

type Speech = typeof import('expo-speech');

let modul: Speech | null | undefined;

function speech(): Speech | null {
  if (modul === undefined) {
    try {
      // Yerel modül yoksa içe alırken hata verir; bu yüzden statik import değil.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      modul = require('expo-speech') as Speech;
    } catch {
      modul = null;
    }
  }
  return modul;
}

/** Ses var mı (yeni derleme ya da tarayıcı). */
export function sesVarMi(): boolean {
  return speech() !== null;
}

/** Kart açılınca okumadan önce bekleme (ekran geçişi ve ses oturumu açılırken başı kesilmesin). */
export const ACILIS_BEKLEMESI = 450;
/** Önceki okuma durdurulduktan sonra bekleme: hemen başlayan okumanın başı durdurmayla kesiliyordu (P-139). */
const DURDURMA_BEKLEMESI = 150;

/** Ses çıkışını uyandıran, duyulmayan okuma (P-141). */
const ISINMA: Record<DilKodu, string> = { ru: 'а, а', it: 'a, a' };

let sonIstek = 0;
const bekle = (ms: number) => new Promise<void>((tamam) => setTimeout(tamam, ms));

/**
 * Metni okur; vurgu işareti kaldırılır. Ses yoksa false. Okuma sürüyorsa önce durdurulur ve kısa
 * beklenir; arka arkaya basılırsa yalnız sonuncusu okunur.
 */
export function seslendir(metin: string, dil: DilKodu, yavas = false, gecikme = 0): boolean {
  const s = speech();
  if (!s) return false;
  const no = ++sonIstek;
  void (async () => {
    if (gecikme > 0) await bekle(gecikme);
    if (no !== sonIstek) return;
    if (await s.isSpeakingAsync().catch(() => false)) {
      await s.stop();
      await bekle(DURDURMA_BEKLEMESI);
      if (no !== sonIstek) return;
    }
    // P-141: telefonun ses çıkışı uykudan uyanırken ilk sesin başı kesiliyor; önce duyulmayan kısa
    // bir okuma çıkışı uyandırır, asıl metin ardından (sıraya girer) tam duyulur.
    s.speak(ISINMA[dil], { language: SES_DILI[dil], volume: 0, rate: 1 });
    s.speak(vurgusuz(metin), { language: SES_DILI[dil], rate: yavas ? 0.6 : 0.85 });
  })();
  return true;
}

export function sesiDurdur(): void {
  sonIstek++;
  void speech()?.stop();
}
