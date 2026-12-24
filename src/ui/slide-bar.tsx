// Una barra para elegir un valor de 0 a 1 deslizando el dedo, pintada con los colores que recorre.
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const THUMB = 28;
const STEP = 0.05;

export function SlideBar({
  id,
  label,
  value,
  colors,
  onChange,
}: {
  /** Distinto en cada barra de la pantalla: lo usa el degradado. */
  id: string;
  label: string;
  value: number;
  colors: string[];
  onChange: (value: number) => void;
}) {
  const c = useTheme();
  const [width, setWidth] = useState(0);
  const room = Math.max(1, width - THUMB);
  const inside = (n: number) => Math.min(1, Math.max(0, n));
  const move = (x: number) => onChange(inside((x - THUMB / 2) / room));
  return (
    <View style={{ gap: 2 }}>
      <Txt variant="small" muted>
        {label}
      </Txt>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          onChange(inside(value + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP)))
        }
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => move(e.nativeEvent.locationX)}
        onResponderMove={(e) => move(e.nativeEvent.locationX)}
        style={{ height: 48, justifyContent: 'center' }}>
        {width > 0 ? (
          <View pointerEvents="none">
            <Svg width={width} height={14}>
              <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                  {colors.map((color, i) => (
                    <Stop key={i} offset={i / (colors.length - 1)} stopColor={color} />
                  ))}
                </LinearGradient>
              </Defs>
              <Rect width={width} height={14} rx={7} fill={`url(#${id})`} />
            </Svg>
            <View
              style={{
                position: 'absolute',
                top: 7 - THUMB / 2,
                left: inside(value) * room,
                width: THUMB,
                height: THUMB,
                borderRadius: THUMB / 2,
                backgroundColor: c.text,
                borderWidth: 3,
                borderColor: c.background,
              }}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}
