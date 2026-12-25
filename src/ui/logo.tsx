// El logo de Fortka y su nombre.
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';
import { LIGHT_TONES } from '@/theme/light-tones';
import { LOGO, LOGO_SMALL, type Face } from '@/ui/logo-shapes';
import { Txt } from '@/ui/primitives';

export const APP_NAME = 'Fortka';

/** Las caras de un nivel, cada una con su degradado. `id` no se puede repetir en la pantalla. */
export function LogoFaces({ faces, id }: { faces: readonly Face[]; id: string }) {
  // En el tema claro los grises se cambian por su pareja; los rojos son iguales.
  const { light } = useTheme();
  const pairs: Record<string, string | undefined> = LIGHT_TONES;
  const shown = (hex: string) => (light && pairs[hex.toUpperCase()]) || hex;
  return (
    <>
      <Defs>
        {faces.map((f, i) => (
          <LinearGradient key={f.d} id={`${id}${i}`} x1={0} y1={f.from} x2={0} y2={f.to} gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={shown(f.colors[0])} />
            <Stop offset={1} stopColor={shown(f.colors[1])} />
          </LinearGradient>
        ))}
      </Defs>
      {faces.map((f, i) => (
        <Path key={f.d} d={f.d} fill={`url(#${id}${i})`} />
      ))}
    </>
  );
}

export function Logo({ size }: { size: number }) {
  // En la web los degradados de todos los dibujos comparten nombres.
  const id = useId().replace(/\W/g, '');
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {(size < 40 ? LOGO_SMALL : LOGO).map((faces, i) => (
        <G key={i}>
          <LogoFaces faces={faces} id={`l${id}${i}`} />
        </G>
      ))}
    </Svg>
  );
}

export function Wordmark({ size }: { size: number }) {
  return (
    <Txt
      variant="hero"
      allowFontScaling={false}
      style={{ fontSize: size, lineHeight: Math.round(size * 1.15), letterSpacing: size * -0.035, fontWeight: '700' }}>
      {APP_NAME}
    </Txt>
  );
}

export function LogoWithName() {
  return (
    <View accessible accessibilityLabel={APP_NAME} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Logo size={34} />
      <Wordmark size={23} />
    </View>
  );
}
