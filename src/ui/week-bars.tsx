// Barras por semana, desde cero. Tocar la columna de una semana la elige; su dato exacto se lee arriba de la gráfica.
import { Pressable, View } from 'react-native';

import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const HEIGHT = 140;
/** Columna izquierda con el valor más alto y el cero. */
const GUTTER = 56;
const MAX_BAR = 20;

export type Bar = { value: number; /** Semana y valor, para el lector de pantalla. */ label: string };

export function WeekBars({
  bars,
  selected,
  onSelect,
  format,
  from,
  to,
}: {
  bars: Bar[];
  selected: number;
  onSelect: (index: number) => void;
  /** Texto de un valor del eje (p. ej. "24 km"). */
  format: (value: number) => string;
  /** Qué semanas son la primera y la última. */
  from: string;
  to: string;
}) {
  const c = useTheme();
  const max = Math.max(...bars.map((b) => b.value));
  const axis = (value: number, top: number) => (
    <Txt
      variant="small"
      numberOfLines={1}
      style={{ position: 'absolute', left: 0, right: space.xs, top, color: c.textFaint }}>
      {format(value)}
    </Txt>
  );
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ width: GUTTER, height: HEIGHT }}>
          {max > 0 ? axis(max, -9) : null}
          {axis(0, HEIGHT - 9)}
        </View>
        <View
          style={{
            flex: 1,
            height: HEIGHT,
            flexDirection: 'row',
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: c.border,
          }}>
          {bars.map((b, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={b.label}
              accessibilityState={{ selected: i === selected }}
              onPress={() => onSelect(i)}
              style={{
                flex: 1,
                height: '100%',
                justifyContent: 'flex-end',
                alignItems: 'center',
                paddingHorizontal: 1,
              }}>
              <View
                style={{
                  width: '100%',
                  maxWidth: MAX_BAR,
                  // Una semana con poco se ve igual; una en cero deja solo una rayita si está elegida.
                  height: b.value > 0 ? `${Math.max(3, (b.value / max) * 100)}%` : i === selected ? 2 : 0,
                  borderTopLeftRadius: 4,
                  borderTopRightRadius: 4,
                  backgroundColor: i === selected ? c.accentBright : '#5A5A5A',
                }}
              />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xs, marginLeft: GUTTER }}>
        {[from, to].map((label, i) => (
          <Txt key={i} variant="small" style={{ color: c.textFaint }}>
            {label}
          </Txt>
        ))}
      </View>
    </View>
  );
}
