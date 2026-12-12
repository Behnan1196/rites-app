// P-147: Sözlük'ten "Dinle" denince görünen kelimelerin örnek cümleleri çalışma ekranına bu
// değişkenle geçer (adres satırına sığmaz). Ekran açılınca bir kez okunur.

import type { DinlemeOgesi } from '@/mantik/dilKurs';

let liste: DinlemeOgesi[] = [];
let baslik = '';

export function dinlemeListesiniKur(yeni: DinlemeOgesi[], yeniBaslik: string): void {
  liste = yeni;
  baslik = yeniBaslik;
}

export function dinlemeListesi(): { liste: DinlemeOgesi[]; baslik: string } {
  return { liste, baslik };
}
