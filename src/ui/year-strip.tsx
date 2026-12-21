// Vista "Años": cada año en una tira de puntitos (columnas de semanas, lunes arriba), del más nuevo al más viejo.
import { Pressable, View } from 'react-native';

import type { CalendarMark } from '@/domain/calendar';
import { MARK_LABEL, yearWeeks } from '@/domain/calendar';
import { space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

const SHORT_MONTH = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Colores de los puntitos: a este tamaño no caben la rayita ni el medio cuadro. */
function useDotColors(): Record<CalendarMark, string> {
  const c = useTheme();
  return {
    completo: c.accent,
    en_parte: `${c.accent}80`,
    saltado: '#3A3A3A',
    descanso: c.surfaceRaised,
    vacio: c.surface,
  };
}

export function DotLegend() {
  const c = useTheme();
  const colors = useDotColors();
  const items: CalendarMark[] = ['completo', 'en_parte', 'saltado', 'descanso'];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      {items.map((m) => (
        <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors[m] }} />
          <Txt variant="small" style={{ color: c.textMuted }}>
            {MARK_LABEL[m]}
          </Txt>
        </View>
      ))}
    </View>
  );
}

export function YearStrip({
  year,
  marks,
  today,
  onPress,
}: {
  year: number;
  marks: Record<string, CalendarMark>;
  today: string;
  onPress: () => void;
}) {
  const c = useTheme();
  const colors = useDotColors();
  const { weeks, monthStarts } = yearWeeks(year);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver ${year} por meses`}
      onPress={onPress}
      style={({ pressed }) => ({ gap: space.xs, opacity: pressed ? 0.7 : 1 })}>
      <Txt variant="heading">{year}</Txt>
      <View style={{ height: 16 }}>
        {monthStarts.map((col, i) => (
          <Txt
            key={i}
            variant="small"
            style={{ position: 'absolute', left: `${(col / weeks.length) * 100}%`, fontSize: 10, color: c.textMuted }}>
            {SHORT_MONTH[i]}
          </Txt>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 1 }}>
        {weeks.map((week, wi) => (
          <View key={wi} style={{ flex: 1, gap: 1 }}>
            {week.map((d, di) => (
              <View
                key={di}
                style={{
                  width: '100%',
                  aspectRatio: 1,
                  borderRadius: 99,
                  backgroundColor: d ? colors[marks[d] ?? 'vacio'] : 'transparent',
                  borderWidth: d === today ? 1 : 0,
                  borderColor: c.text,
                }}
              />
            ))}
          </View>
        ))}
      </View>
    </Pressable>
  );
}
