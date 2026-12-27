// El mes en cuadros con número: en rojo los días en que se hizo algo. Lo usan «Todo» y el resumen del mes.
import { Pressable, View } from 'react-native';

import { monthGrid } from '@/domain/calendar';
import { useT } from '@/i18n';
import { useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export function MonthDays({
  year,
  month,
  height,
  today,
  done,
  double,
  onDay,
}: {
  year: number;
  month: number;
  /** Alto de cada cuadro. */
  height: number;
  today: string;
  done: (date: string) => boolean;
  /** Los días con dos rayas. */
  double?: (date: string) => boolean;
  /** Para elegir un día; sin esto solo se mira. */
  onDay?: { chosen: string | null; label: (date: string) => string; choose: (date: string) => void };
}) {
  const c = useTheme();
  const t = useT();
  const day = (date: string) => {
    const on = done(date);
    const box = {
      height,
      borderRadius: height > 40 ? 12 : 10,
      borderWidth: onDay?.chosen === date ? 2 : 0,
      borderColor: c.text,
      backgroundColor: on ? c.accent : date > today ? 'transparent' : c.panel,
      alignItems: 'center',
      justifyContent: 'center',
    } as const;
    const inside = (
      <>
        <Txt
          style={{
            fontSize: height > 40 ? 15 : 14,
            fontWeight: '600',
            color: on ? c.onAccent : date === today ? c.text : c.tone('#8F8F8F'),
          }}>
          {Number(date.slice(8))}
        </Txt>
        {double?.(date) ? (
          <View style={{ position: 'absolute', bottom: 5, flexDirection: 'row', gap: 3 }}>
            <View style={{ width: 9, height: 3, borderRadius: 2, backgroundColor: c.onAccent }} />
            <View style={{ width: 9, height: 3, borderRadius: 2, backgroundColor: c.onAccent }} />
          </View>
        ) : null}
      </>
    );
    if (!onDay) return <View style={box}>{inside}</View>;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: onDay.chosen === date }}
        accessibilityLabel={onDay.label(date)}
        hitSlop={3}
        onPress={() => onDay.choose(date)}
        style={({ pressed }) => ({ ...box, opacity: pressed ? 0.6 : 1 })}>
        {inside}
      </Pressable>
    );
  };
  return (
    // En pantallas anchas los cuadros no crecen más de lo que se ve en un celular.
    <View style={{ gap: 6, width: '100%', maxWidth: 380, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {t.common.weekdayInitials.map((l, i) => (
          <Txt key={i} variant="small" muted style={{ flex: 1, textAlign: 'center', fontSize: 13 }}>
            {l}
          </Txt>
        ))}
      </View>
      {monthGrid(year, month).map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap: 6 }}>
          {week.map((date, i) => (
            <View key={date ?? `x${i}`} style={{ flex: 1 }}>
              {date ? day(date) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
