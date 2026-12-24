// Barras por semana, desde cero. Tocar la columna de una semana la elige; su dato exacto se lee arriba de la gráfica.
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const HEIGHT = 150;
/** Columna izquierda con el valor más alto y el cero. */
const GUTTER = 48;
const MAX_BAR = 26;

export type Bar = { value: number; /** Semana y valor, para el lector de pantalla. */ label: string };

export function WeekBars({
  bars,
  selected,
  onSelect,
  format,
  from,
  to,
  goal = null,
}: {
  bars: Bar[];
  selected: number;
  onSelect: (index: number) => void;
  /** Texto de un valor del eje (p. ej. "24 km"). */
  format: (value: number) => string;
  /** Qué semanas son la primera y la última. */
  from: string;
  to: string;
  /** Se marca con una línea. */
  goal?: number | null;
}) {
  const c = useTheme();
  const max = Math.max(...bars.map((b) => b.value), goal ?? 0);
  const axis = (value: number, top: number) => (
    <Txt
      variant="small"
      numberOfLines={1}
      style={{ position: 'absolute', left: 0, right: 0, top, fontSize: 13, color: c.textMuted }}>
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
            borderTopColor: c.border,
            borderBottomColor: '#4A4A4A',
            gap: 5,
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
              }}>
              <View
                style={{
                  width: '100%',
                  maxWidth: MAX_BAR,
                  // Una semana en cero deja una rayita.
                  height: b.value > 0 ? `${Math.max(4, (b.value / max) * 100)}%` : 3,
                  borderTopLeftRadius: 5,
                  borderTopRightRadius: 5,
                  backgroundColor: i === selected ? c.accentBright : '#5A5A5A',
                }}
              />
            </Pressable>
          ))}
          {goal === null || max === 0 ? null : (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: `${(goal / max) * 100}%`,
                height: 2,
                marginBottom: -1,
                backgroundColor: c.text,
              }}
            />
          )}
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6, marginLeft: GUTTER }}>
        {[from, to].map((label, i) => (
          <Txt key={i} variant="small" muted style={{ fontSize: 13 }}>
            {label}
          </Txt>
        ))}
      </View>
    </View>
  );
}
