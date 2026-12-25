// Las páginas de una pantalla («Ficha | Progreso»), de lado a lado con la elegida subrayada en rojo.
import { Pressable, View } from 'react-native';

import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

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
  return (
    <View
      accessibilityRole="tablist"
      style={{
        marginTop: 18,
        marginHorizontal: -space.xl,
        paddingHorizontal: space.xl,
        flexDirection: 'row',
        gap: tight ? 18 : 28,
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
            style={{
              flexShrink: 1,
              minHeight: 48,
              paddingHorizontal: 2,
              justifyContent: 'center',
              marginBottom: -1,
              borderBottomWidth: 3,
              borderBottomColor: on ? c.accentBright : 'transparent',
            }}>
            <Txt variant="heading" muted={!on} numberOfLines={1} style={{ fontSize: tight ? 17 : 18, lineHeight: 24 }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
