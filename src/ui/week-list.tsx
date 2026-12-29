// La semana con días fijos: una línea por fecha. Un día se pasa a otra fecha sosteniéndolo y soltándolo encima; el que
// estaba ahí toma la suya.
import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useState } from 'react';
import type { AccessibilityActionEvent } from 'react-native';

import { type Week, dayAsPlanned, saveWeek, todayChanged } from '@/db/week';
import { type Routine, isSavedDay } from '@/domain/routine';
import { waitsForMonday } from '@/domain/first-week';
import { type PlannedDay, canSwapTo, shownStatus, swapDates, weekDates, weekdayOfDate } from '@/domain/week';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { DayLine, DayLines } from '@/ui/day-line';
import { daySummary } from '@/ui/day-plan';
import { DragHandle, DragList } from '@/ui/drag-list';
import { Txt } from '@/ui/primitives';

/** Una fecha con su día, una libre, o un día que se quedó sin fecha. */
type Row = { key: string; date: string | null; planned: PlannedDay | null };

export function WeekList({
  routine,
  week,
  children,
  onChanged,
}: {
  routine: Routine;
  week: Week;
  children?: ReactNode;
  onChanged: () => void;
}) {
  const db = useSQLiteContext();
  const t = useT();
  const s = t.week.screen;
  const muscleOf = useMuscleOf();
  // Lo recién soltado, mientras se guarda y se vuelve a leer.
  const [moved, setMoved] = useState<{ was: Week; plan: PlannedDay[] } | null>(null);
  const plan = moved?.was === week ? moved.plan : week.plan;
  const { today, done } = week;

  const rows: Row[] = [
    ...weekDates(week.weekStart).flatMap((date): Row[] => {
      const days = plan.filter((p) => p.date === date);
      return days.length
        ? days.map((planned, i) => ({ key: `${date} ${i}`, date, planned }))
        : [{ key: `${date} 0`, date, planned: null }];
    }),
    ...plan.filter((p) => p.date === null).map((planned): Row => ({ key: planned.dayId, date: null, planned })),
  ];
  const canGo = (row: Row, date: string | null) =>
    row.planned !== null &&
    date !== null &&
    canSwapTo(plan, row.planned.dayId, date, { done, today, locked: week.hasSetsToday });
  const onto = rows.map((row) => rows.flatMap((other, j) => (canGo(row, other.date) ? [j] : [])));

  const move = async (row: Row, date: string) => {
    const next = swapDates(plan, row.planned!.dayId, date);
    setMoved({ was: week, plan: next });
    await saveWeek(db, week.weekStart, next);
    onChanged();
  };

  // A quien empieza a mitad de semana no se le saltó nada: lo que no cupo le toca la otra.
  const late = week.first;
  const waits = waitsForMonday(week);
  const labelOf = ({ date }: Row) =>
    date === null
      ? late
        ? s.startsNext
        : s.didNotFit
      : `${t.common.weekdays[weekdayOfDate(date)]}${date === today ? s.isToday : ''}`;

  const line = (row: Row, i: number, slot: number) => {
    const { date, planned } = row;
    const isToday = date === today;
    const base = {
      // Mientras se lleva, cada uno dice a qué día pasaría.
      label: labelOf(rows[slot]),
      today: isToday,
      // Ni la última lleva raya, ni la que queda pegada al renglón rojo de hoy.
      line: i < rows.length - 1 && rows[i + 1].date !== today,
    };
    if (!planned) {
      const open = date !== null && date >= today;
      return (
        <DayLine
          {...base}
          name={s.rest}
          detail={open ? s.tapForSaved : undefined}
          icon={open ? 'savedDay' : undefined}
          rest
          onPress={open ? () => router.push({ pathname: '/usar-dia-guardado', params: { fecha: date } }) : undefined}
        />
      );
    }
    const day = routine.days.find((d) => d.id === planned.dayId);
    if (!day) return null;
    const shown = dayAsPlanned(week, day);
    // Si la fecha de esta semana no es la que le da la rutina, se avisa de dónde venía.
    const shifted = date !== null && day.weekday !== null && weekdayOfDate(date) !== day.weekday;
    const notes = [
      isToday && week.todayDay?.id === day.id && todayChanged(week, day) ? s.changedToday : null,
      shifted && day.weekday ? s.movedFrom(t.common.weekdays[day.weekday]) : null,
      isSavedDay(day.id) ? s.savedOnly : null,
    ].filter(Boolean);
    const dates = [...new Set(onto[i].map((j) => rows[j].date!))];
    return (
      <DragHandle>
        <DayLine
          {...base}
          name={day.name}
          detail={[daySummary(shown, t), ...notes].join(', ')}
          rest={waits}
          status={waits || (late && date === null) ? undefined : shownStatus(planned, week)}
          lit={musclesOf(shown, muscleOf)}
          moves={{
            accessibilityActions: dates.map((d) => ({ name: d, label: s.moveTo(t.common.weekdays[weekdayOfDate(d)]) })),
            onAccessibilityAction: (e: AccessibilityActionEvent) => move(row, e.nativeEvent.actionName),
          }}
          onPress={() => router.push({ pathname: '/dia/[id]', params: { id: day.id } })}
        />
      </DragHandle>
    );
  };

  return (
    <>
      <Txt muted style={{ marginTop: space.sm }}>
        {routine.name}
      </Txt>
      {children}
      {waits ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {s.waits}
        </Txt>
      ) : onto.some((to) => to.length > 0) ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {s.hold}
        </Txt>
      ) : null}
      <DayLines>
        <DragList
          items={rows}
          keyOf={(row) => row.key}
          onto={onto}
          onDrop={(from, to) => {
            if (from !== to) move(rows[from], rows[to].date!);
          }}>
          {line}
        </DragList>
      </DayLines>
    </>
  );
}
