// Para escoger: una barra con pocas opciones y siempre una elegida, y fichas sueltas que se prenden y se apagan.
import { Pressable, View } from 'react-native';

import type { WeightUnit } from '@/domain/units';
import { radius, space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        CHIP,
        {
          backgroundColor: selected ? c.text : 'transparent',
          borderColor: selected ? c.text : c.border,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      <Txt variant="small" style={{ color: selected ? c.background : c.text, fontWeight: '600' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Pocas opciones cortas y siempre una elegida, en una sola barra. */
export function Segments<T extends string>({
  options,
  value,
  onChange,
}: {
  /** `name`: lo que lee el lector de pantalla, si la etiqueta es una abreviatura. */
  options: readonly { value: T; label: string; name?: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const c = useTheme();
  // Los siete días de la semana solo caben en un celular repartidos por igual y sin aire a los lados.
  const tight = options.length > 5;
  return (
    <View style={{ flexDirection: 'row', padding: 4, borderRadius: radius.md, backgroundColor: c.surfaceRaised }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityLabel={o.name}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: tight ? 0 : 'auto',
              minWidth: tight ? 0 : 46,
              minHeight: 44,
              paddingHorizontal: tight ? 0 : space.sm,
              borderRadius: radius.sm,
              backgroundColor: on ? c.text : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}>
            <Txt
              variant="small"
              maxFontSizeMultiplier={1.15}
              style={{ color: on ? c.background : c.textSoft, fontWeight: '600', textAlign: 'center' }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** kg o lb. Con ancho fijo: suelto en una fila, Android lo estira y tapa lo de al lado. */
export function UnitSegments({ value, onChange }: { value: WeightUnit; onChange: (unit: WeightUnit) => void }) {
  return (
    <View style={{ width: 96 }}>
      <Segments options={UNITS} value={value} onChange={onChange} />
    </View>
  );
}

const UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
] as const;

const CHIP = {
  minHeight: 44,
  paddingHorizontal: space.lg,
  borderRadius: radius.pill,
  borderWidth: 1,
  alignItems: 'center',
  justifyContent: 'center',
} as const;
