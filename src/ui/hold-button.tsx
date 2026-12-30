// Botón que hay que dejar presionado: se llena mientras tanto, para no terminar algo con un roce.
import { useEffect, useRef, useState } from 'react';
import { type LayoutChangeEvent, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme';
import { Icon, type IconName } from '@/ui/icon';
import { BIG_BUTTON } from '@/ui/big-button';
import { Txt } from '@/ui/primitives';

const HOLD_MS = 900;

/** Dejar presionado: `fill` es lo que se va llenando mientras tanto; va dentro de lo que se toca. */
export function useHold(ms: number, color: string, onDone: () => void) {
  const [width, setWidth] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const filled = useSharedValue(0);
  const shape = useAnimatedStyle(() => ({ width: `${filled.get() * 100}%` }));
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    filled.set(withTiming(0, { duration: 150 }));
  };
  const begin = () => {
    filled.set(withTiming(1, { duration: ms }));
    timer.current = setTimeout(() => {
      stop();
      onDone();
    }, ms);
  };
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return {
    touch: {
      // Con el lector de pantalla basta con activarlo.
      accessibilityActions: [{ name: 'activate' }],
      onAccessibilityAction: onDone,
      onPressIn: begin,
      onPressOut: stop,
      onLayout: (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width),
    },
    fill: (
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' }, shape]}>
        <View style={{ width, height: '100%', backgroundColor: color }} />
      </Animated.View>
    ),
  };
}

export function HoldButton({
  title,
  icon,
  hint,
  disabled,
  onDone,
}: {
  title: string;
  icon: IconName;
  /** Qué hacer, para el lector de pantalla. */
  hint: string;
  disabled?: boolean;
  onDone: () => void;
}) {
  const c = useTheme();
  const hold = useHold(HOLD_MS, '#C42A2A', onDone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      {...hold.touch}
      style={[BIG_BUTTON, { backgroundColor: c.accent, opacity: disabled ? 0.5 : 1 }]}>
      {hold.fill}
      <Icon name={icon} size={28} color={c.onAccent} />
      <Txt variant="heading" style={{ fontSize: 19, letterSpacing: 0, color: c.onAccent }}>
        {title}
      </Txt>
    </Pressable>
  );
}
