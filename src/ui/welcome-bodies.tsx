// El dibujo de la bienvenida: el de ayer en gris y, saliendo de él, el de hoy en rojo y más grande.
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Rect, Stop } from 'react-native-svg';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { FLAT_FRONT, FLAT_VIEW } from '@/domain/body-2d';
import { useTheme } from '@/theme';
import { Half } from '@/ui/body-flat';
import { useOpened } from '@/ui/first-time';
import type { Tones } from '@/ui/rank-colors';

const YESTERDAY = {
  muscle: { base: '#3D3D3D', light: '#565656', shade: '#2B2B2B' },
  plain: { base: '#262626', light: '#363636', shade: '#1B1B1B' },
};
const TODAY = {
  muscle: { base: '#A81F1F', light: '#B33C3C', shade: '#761616' },
  plain: { base: '#343434', light: '#4E4E4E', shade: '#242424' },
};

function Figure({ width, tones }: { width: number; tones: { muscle: Tones; plain: Tones } }) {
  const { x, y, width: w, height: h, axis } = FLAT_VIEW;
  const colors = Object.fromEntries(MUSCLES.map((m) => [m, tones.muscle])) as Record<Muscle, Tones>;
  const half = <Half drawing={FLAT_FRONT} colors={colors} plain={tones.plain} selected={null} />;
  return (
    <Svg width={width} height={(width * h) / w} viewBox={`${x} ${y} ${w} ${h}`}>
      {half}
      <G transform={`translate(${axis * 2} 0) scale(-1 1)`}>{half}</G>
    </Svg>
  );
}

/** Se borra hacia abajo. `from` y `to` van de 0 a 1 en el alto. */
function Fade({ id, from, to, opacity = 1 }: { id: string; from: number; to: number; opacity?: number }) {
  const c = useTheme();
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1={0} y1={0} x2={0} y2={1}>
          <Stop offset={from} stopColor={c.background} stopOpacity={0} />
          <Stop offset={to} stopColor={c.background} stopOpacity={opacity} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** `floor`: a qué altura de la pantalla (0 a 1) empieza la frase. Ahí los cuerpos ya se están borrando. */
export function WelcomeBodies({ width, top, floor }: { width: number; top: number; floor: number }) {
  const opened = useOpened();
  const p = useSharedValue(0);
  useEffect(() => {
    if (opened) p.set(withDelay(250, withTiming(1, { duration: 1000, easing: Easing.bezier(0.2, 0.75, 0.2, 1) })));
  }, [opened, p]);
  // El dibujo está hecho para 390 de ancho.
  const s = Math.min(width, 520) / 390;
  const arriving = useAnimatedStyle(() => {
    const v = p.get();
    return {
      opacity: Math.min(1, v / 0.75),
      transform: [{ translateX: -150 * s * (1 - v) }, { translateY: 56 * s * (1 - v) }, { scale: 0.73 + 0.27 * v }],
    };
  });
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: 'hidden', pointerEvents: 'none' }]}>
      <View style={{ position: 'absolute', left: (width - 390 * s) / 2, top, width: 390 * s }}>
        <View style={{ position: 'absolute', left: -46 * s, top: 128 * s, height: 520 * s, overflow: 'hidden' }}>
          <Figure width={232 * s} tones={YESTERDAY} />
          <Fade id="welcomeYesterday" from={0.3} to={0.62} opacity={0.9} />
        </View>
        <Animated.View
          style={[{ position: 'absolute', left: 104 * s, top: 72 * s, transformOrigin: 'top left' }, arriving]}>
          <Figure width={318 * s} tones={TODAY} />
        </Animated.View>
      </View>
      <Fade id="welcomeFloor" from={floor - 0.15} to={floor + 0.06} />
    </View>
  );
}
