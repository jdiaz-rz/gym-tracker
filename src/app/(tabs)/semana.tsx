import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type Week, todayChanged } from '@/db/week';
import { type Routine, isSavedDay } from '@/domain/routine';
import { type PlannedDay, statusOf, weekDates, weekdayOfDate } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { DayLine, DayLines } from '@/ui/day-line';
import { daySummary } from '@/ui/day-plan';
import { Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RotationStatus, useRotation } from '@/ui/rotation-status';
import { CycleWeek } from '@/ui/cycle-week';
import { DeloadBanner, StartDeload } from '@/ui/deload-ui';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { useWeek } from '@/ui/use-week';

// Pantalla "Semana": qué día de rutina cae en cada fecha de la semana en curso y cómo va cada uno.
export default function WeekScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { state, reload } = useWeek(useToday());
  const turn = useRotation();
  const t = useT();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        {
          paddingTop: insets.top + space.md,
          paddingHorizontal: space.xl,
          paddingBottom: space.xxl + REST_BAR_SPACE,
        },
      ]}>
      <TopBar />
      <ScreenTitle style={{ marginTop: space.lg }}>{t.week.screen.title}</ScreenTitle>
      {state === undefined ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : state === null ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.noRoutine}
        </Txt>
      ) : (
        <>
          <Shown routine={state.routine} week={state.week}>
            <DeloadBanner week={state.week} onChanged={reload} />
            {turn.rotation ? (
              <View style={{ marginTop: space.md }}>
                <RotationStatus
                  rotation={turn.rotation}
                  names={turn.names}
                  today={state.week.today}
                  showNow={false}
                  onChanged={() => {
                    turn.reload();
                    reload();
                  }}
                />
              </View>
            ) : null}
          </Shown>
          <StartDeload routine={state.routine} week={state.week} onChanged={reload} />
        </>
      )}
    </ScrollView>
  );
}

// La semana con días fijos (semanal) o en orden (ciclo).
function Shown(props: { routine: Routine; week: Week; children?: ReactNode }) {
  return props.routine.mode === 'ciclo' ? <CycleWeek {...props} /> : <WeekList {...props} />;
}

function WeekList({ routine, week, children }: { routine: Routine; week: Week; children?: ReactNode }) {
  const t = useT();
  const s = t.week.screen;
  const muscleOf = useMuscleOf();
  const undated = week.plan.filter((p) => p.date === null);
  const dates = weekDates(week.weekStart);

  const dayLine = (p: PlannedDay, label: string, line: boolean) => {
    const day = routine.days.find((d) => d.id === p.dayId);
    if (!day) return null;
    // El día de hoy se muestra con los cambios de hoy (series, repeticiones, ejercicios), no como la rutina.
    const isTodays = p.date === week.today && week.todayDay?.id === day.id;
    const shown = isTodays && week.todayDay ? week.todayDay : day;
    // Si la fecha de esta semana no es la que le da la rutina, se avisa de dónde venía.
    const moved = p.date !== null && day.weekday !== null && weekdayOfDate(p.date) !== day.weekday;
    const notes = [
      isTodays && todayChanged(week, day) ? s.changedToday : null,
      moved && day.weekday ? s.movedFrom(t.common.weekdays[day.weekday]) : null,
      isSavedDay(day.id) ? s.savedOnly : null,
    ].filter(Boolean);
    return (
      <DayLine
        key={p.dayId}
        label={label}
        name={day.name}
        detail={[daySummary(shown, t), ...notes].join(', ')}
        status={statusOf(p, week.done, week.today)}
        lit={musclesOf(shown, muscleOf)}
        today={p.date === week.today}
        line={line}
        onPress={() => router.push({ pathname: '/dia/[id]', params: { id: day.id } })}
      />
    );
  };

  return (
    <>
      <Txt muted style={{ marginTop: space.sm }}>
        {routine.name}
      </Txt>
      {children}
      <DayLines>
        {dates.map((date, i) => {
          const days = week.plan.filter((p) => p.date === date);
          const isToday = date === week.today;
          const label = `${t.common.weekdays[weekdayOfDate(date)]}${isToday ? s.isToday : ''}`;
          // Ni la última lleva raya, ni la que queda pegada al renglón rojo de hoy.
          const line = i < dates.length - 1 && dates[i + 1] !== week.today;
          const open = date >= week.today;
          if (days.length) return days.map((p, j) => dayLine(p, label, line || j < days.length - 1));
          return (
            <DayLine
              key={date}
              label={label}
              name={s.rest}
              detail={open ? s.tapForSaved : undefined}
              icon={open ? 'savedDay' : undefined}
              rest
              today={isToday}
              line={line}
              onPress={
                open ? () => router.push({ pathname: '/usar-dia-guardado', params: { fecha: date } }) : undefined
              }
            />
          );
        })}
        {undated.map((p) => dayLine(p, s.didNotFit, false))}
      </DayLines>
    </>
  );
}
