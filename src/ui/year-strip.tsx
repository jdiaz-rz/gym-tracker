// Vista "Años": cada año en dos tiras de cuadritos, una por semestre (columnas de semanas, lunes arriba).
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { type CalendarMark, halfYearWeeks } from '@/domain/calendar';
import { space, useTheme } from '@/theme';
import { BIG, useFlatColors } from '@/ui/calendar';
import { Txt } from '@/ui/primitives';

type Props = { year: number; marks: Record<string, CalendarMark>; today: string };

export function YearStrip({ onPress, ...rest }: Props & { onPress: () => void }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.progress.calendar.seeYearMonths(rest.year)}
      onPress={onPress}
      style={({ pressed }) => ({ marginTop: space.lg, opacity: pressed ? 0.7 : 1 })}>
      <Txt variant="number" style={BIG}>
        {rest.year}
      </Txt>
      <View style={{ gap: 22, marginTop: 14 }}>
        <HalfYear half={0} {...rest} />
        <HalfYear half={1} {...rest} />
      </View>
    </Pressable>
  );
}

function HalfYear({ year, half, marks, today }: Props & { half: 0 | 1 }) {
  const c = useTheme();
  const t = useT();
  const colors = useFlatColors();
  const { weeks, monthStarts } = halfYearWeeks(year, half);
  return (
    <View>
      <View style={{ height: 20 }}>
        {monthStarts.map((col, i) => (
          <Txt
            key={i}
            variant="small"
            muted
            style={{ position: 'absolute', left: `${(col / weeks.length) * 100}%`, fontSize: 13 }}>
            {t.common.monthsShort[half * 6 + i]}
          </Txt>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {weeks.map((week, wi) => (
          <View key={wi} style={{ flex: 1, gap: 3 }}>
            {week.map((d, di) => (
              <View
                key={di}
                style={{
                  height: 10,
                  borderRadius: 3,
                  backgroundColor: d ? colors[marks[d] ?? 'vacio'] : 'transparent',
                  borderWidth: d === today ? 1.5 : 0,
                  borderColor: c.text,
                }}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
