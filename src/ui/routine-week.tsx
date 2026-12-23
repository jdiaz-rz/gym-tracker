// Los días de una rutina con los músculos de cada uno: la semana entera en la activa y solo los de entreno en las demás.
import { View } from 'react-native';

import { type Routine, WEEKDAYS } from '@/domain/routine';
import { weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { BodyPair, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { Txt } from '@/ui/primitives';

const COLUMNS = 7;
/** Con menos días, los cuadros no se estiran más que esto. */
const MIN_COLUMNS = 3;

export function RoutineWeek({
  routine,
  today,
}: {
  routine: Routine;
  /** Si es la activa: marca el día de hoy. */ today: string | null;
}) {
  const c = useTheme();
  const t = useT();
  const muscleOf = useMuscleOf();
  if (!routine.days.length) return <View style={{ height: space.lg }} />;
  const active = today !== null;
  const cycle = routine.mode === 'ciclo';
  const cells = cycle
    ? routine.days.map((day, i) => ({ key: day.id, label: String(i + 1), day, isToday: false }))
    : WEEKDAYS.map((w) => ({
        key: String(w),
        label: t.common.weekdaysShort[w],
        day: routine.days.find((d) => d.weekday === w),
        isToday: active && weekdayOfDate(today) === w,
      })).filter((cell) => active || cell.day);
  const columns = active ? COLUMNS : Math.min(COLUMNS, Math.max(MIN_COLUMNS, cells.length));
  // Los dos cuerpos van juntos: con más días caben más pequeños.
  const width = columns <= 5 ? 22 : columns === 6 ? 19 : 16;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        rowGap: space.xs,
        marginVertical: active ? 20 : 14,
        marginHorizontal: -2,
      }}>
      {cells.map(({ key, label, day, isToday }) => (
        <View key={key} style={{ width: `${100 / columns}%`, paddingHorizontal: 2 }}>
          <View
            style={{
              paddingTop: active ? 10 : 9,
              paddingBottom: active ? space.md : 11,
              borderRadius: radius.sm + 2,
              backgroundColor: day ? c.surfaceRaised : 'transparent',
              alignItems: 'center',
              gap: active ? 10 : space.sm,
            }}>
            <Txt muted={!isToday} style={{ fontSize: 13, lineHeight: 17, fontWeight: isToday ? '600' : '400' }}>
              {label}
            </Txt>
            <BodyPair
              stacked={active}
              gap={active ? undefined : 3}
              width={active ? undefined : width}
              lit={day ? musclesOf(day, muscleOf) : new Set()}
              tone={!day?.exercises.length ? 'rest' : active ? 'normal' : 'quiet'}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
