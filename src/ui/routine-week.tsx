// Los días de una rutina con los músculos de cada uno: la semana entera en la activa y solo los de entreno en las demás.
import { View } from 'react-native';

import { type Routine, WEEKDAYS } from '@/domain/routine';
import type { CycleToday } from '@/domain/cycle';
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
  cycle = null,
}: {
  routine: Routine;
  /** Si es la activa: marca el día de hoy. */
  today: string | null;
  /** Por dónde va hoy, si va en orden. */
  cycle?: CycleToday | null;
}) {
  const c = useTheme();
  const t = useT();
  const muscleOf = useMuscleOf();
  if (!routine.days.length) return <View style={{ height: space.lg }} />;
  const active = today !== null;
  if (active && routine.mode === 'ciclo') return <CycleColumns routine={routine} now={cycle} />;
  const cells =
    routine.mode === 'ciclo'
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

/** Una rutina en orden: sus días numerados, los descansos entre ellos y por dónde va hoy. */
function CycleColumns({ routine, now }: { routine: Routine; now: CycleToday | null }) {
  const c = useTheme();
  const t = useT();
  const y = t.routines.cycle;
  const muscleOf = useMuscleOf();
  const { days } = routine;
  const place = (id: string) => days.findIndex((d) => d.id === id) + 1;
  const resting = now?.kind === 'descanso' ? place(now.nextDayId) : null;
  const cells = days.flatMap((day, i) => [
    { key: day.id, n: i + 1, day, rest: 0 },
    ...(day.restAfter ? [{ key: `${day.id}.descanso`, n: i + 1, day: null, rest: day.restAfter }] : []),
  ]);
  const columns = Math.min(COLUMNS, Math.max(MIN_COLUMNS, cells.length));
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.xs, marginTop: 20, marginHorizontal: -2 }}>
        {cells.map(({ key, n, day, rest }) => {
          const on = day ? now?.kind === 'dia' && now.dayId === day.id : resting === (n % days.length) + 1;
          return (
            <View key={key} style={{ width: `${100 / columns}%`, paddingHorizontal: 2 }}>
              {day ? (
                <View
                  style={{
                    paddingTop: 10,
                    paddingBottom: space.md,
                    borderRadius: radius.sm + 2,
                    backgroundColor: on ? c.accent : c.surfaceRaised,
                    alignItems: 'center',
                    gap: 10,
                  }}>
                  <Txt
                    style={{
                      fontSize: 13,
                      lineHeight: 17,
                      fontWeight: on ? '600' : '400',
                      color: on ? c.onAccent : c.textMuted,
                    }}>
                    {on ? y.today : n}
                  </Txt>
                  <BodyPair stacked tone={on ? 'onRed' : 'normal'} lit={musclesOf(day, muscleOf)} />
                </View>
              ) : (
                <View
                  style={{
                    flex: 1,
                    minHeight: 120,
                    borderWidth: 1,
                    borderStyle: 'dashed',
                    borderColor: on ? c.accentBright : c.tone('#3D3D3D'),
                    borderRadius: radius.sm + 2,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <View style={{ width: 110, transform: [{ rotate: '-90deg' }] }}>
                    <Txt
                      numberOfLines={1}
                      style={{
                        fontSize: 13,
                        lineHeight: 17,
                        textAlign: 'center',
                        color: on ? c.text : c.textMuted,
                      }}>
                      {y.rests(rest)}
                    </Txt>
                  </View>
                </View>
              )}
            </View>
          );
        })}
      </View>
      <Txt variant="small" muted style={{ marginTop: space.md, marginBottom: space.lg }}>
        {now?.kind === 'dia' && place(now.dayId)
          ? y.youAreIn(place(now.dayId), days.length)
          : resting
            ? y.youRest(resting, days.length)
            : ''}
      </Txt>
    </>
  );
}
