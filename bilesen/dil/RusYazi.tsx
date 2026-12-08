// Kiril yazı: sistem yazı tipiyle (uygulamanın yazı tipinde Kiril harfi ve vurgu işareti yok).

import { Text, type TextProps } from 'react-native';

import { renk as renkler } from '@/bilesen/tema';

export function RusYazi({
  boyut = 17,
  kalin = false,
  renk = renkler.yazi,
  style,
  ...geri
}: TextProps & { boyut?: number; kalin?: boolean; renk?: string }) {
  return (
    <Text
      {...geri}
      style={[
        { fontSize: boyut, lineHeight: Math.round(boyut * 1.3), color: renk, fontWeight: kalin ? '700' : '400' },
        style,
      ]}
    />
  );
}
