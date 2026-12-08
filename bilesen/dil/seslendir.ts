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

/** Metni okur; vurgu işareti kaldırılır. Ses yoksa false. */
export function seslendir(metin: string, dil: DilKodu, yavas = false): boolean {
  const s = speech();
  if (!s) return false;
  void s.stop();
  s.speak(vurgusuz(metin), { language: SES_DILI[dil], rate: yavas ? 0.6 : 0.85 });
  return true;
}

export function sesiDurdur(): void {
  void speech()?.stop();
}
