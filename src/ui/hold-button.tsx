// Botón que hay que dejar presionado: se llena mientras tanto, para no terminar algo con un roce.
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const HOLD_MS = 900;

export function HoldButton({
  title,
  hint,
  disabled,
  onDone,
}: {
  title: string;
  /** Qué hacer, para el lector de pantalla. */
  hint: string;
  disabled?: boolean;
  onDone: () => void;
}) {
  const c = useTheme();
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filled = useSharedValue(0);
  const fill = useAnimatedStyle(() => ({ width: `${filled.get() * 100}%` }));
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    filled.set(withTiming(0, { duration: 150 }));
  };
  const begin = () => {
    filled.set(withTiming(1, { duration: HOLD_MS }));
    timer.current = setTimeout(() => {
      stop();
      onDone();
    }, HOLD_MS);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      // Con el lector de pantalla basta con activarlo.
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={onDone}
      disabled={disabled}
      onPressIn={begin}
      onPressOut={stop}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flex: 1,
        minHeight: 58,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: c.accent,
        justifyContent: 'center',
        opacity: disabled ? 0.5 : 1,
      }}>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' }, fill]}>
        <View style={{ width, height: '100%', backgroundColor: c.accentBright }} />
      </Animated.View>
      <Txt variant="subheading" style={{ color: c.onAccent, textAlign: 'center' }}>
        {title}
      </Txt>
    </Pressable>
  );
}
