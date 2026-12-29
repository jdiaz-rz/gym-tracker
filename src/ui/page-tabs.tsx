// Las páginas de una pantalla («Ficha | Progreso»), de lado a lado; una raya roja se desliza hasta la elegida.
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { space, useTheme } from '@/theme';
import { PAGE_MS } from '@/ui/pages';
import { Txt } from '@/ui/primitives';

type Spot = { x: number; width: number };

export function PageTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const c = useTheme();
  // Con tres, más juntas para que quepan en un celular angosto.
  const tight = options.length > 2;
  const [spots, setSpots] = useState<Partial<Record<T, Spot>>>({});
  const spot = spots[value];
  return (
    <View
      accessibilityRole="tablist"
      style={{
        marginTop: 18,
        marginHorizontal: -space.xl,
        paddingHorizontal: space.xl,
        flexDirection: 'row',
        gap: tight ? 16 : 28,
        borderBottomWidth: 1,
        borderBottomColor: c.border,
      }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            onLayout={({ nativeEvent: { layout } }) =>
              setSpots((all) => ({ ...all, [o.value]: { x: layout.x, width: layout.width } }))
            }
            style={{ flexShrink: 1, minHeight: 48, paddingHorizontal: 2, justifyContent: 'center' }}>
            <Txt
              variant="heading"
              muted={!on}
              numberOfLines={1}
              maxFontSizeMultiplier={tight ? 1.08 : 1.2}
              style={{ fontSize: tight ? 17 : 18, lineHeight: 24 }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
      {spot ? <Underline {...spot} /> : null}
    </View>
  );
}

function Underline({ x, width }: Spot) {
  const c = useTheme();
  const left = useSharedValue(x);
  const wide = useSharedValue(width);
  useEffect(() => {
    left.set(withTiming(x, { duration: PAGE_MS }));
    wide.set(withTiming(width, { duration: PAGE_MS }));
  }, [x, width, left, wide]);
  const place = useAnimatedStyle(() => ({ width: wide.get(), transform: [{ translateX: left.get() }] }));
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          bottom: -1,
          height: 3,
          pointerEvents: 'none',
          backgroundColor: c.accentBright,
        },
        place,
      ]}
    />
  );
}
