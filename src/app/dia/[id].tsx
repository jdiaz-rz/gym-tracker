import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import { useT } from '@/i18n';
import { dayAsPlanned, todayChanged } from '@/db/week';
import { isSavedDay } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { TitleWithBody, musclesOf, useMuscleOf } from '@/ui/body-mini';
import { DayPlan, daySummary } from '@/ui/day-plan';
import { DayActions } from '@/ui/day-actions';
import { DragScroll } from '@/ui/drag-scroll';
import { editDayFrom, editTodayFrom } from '@/ui/edit-from';
import { IconButton, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useWeek } from '@/ui/use-week';

// Detalle de un día de rutina (desde la pestaña Semana o desde el aviso de descanso).
export default function RoutineDayScreen() {
  const c = useTheme();
  const t = useT();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useWeek();
  const muscleOf = useMuscleOf();
  const base = state?.routine.days.find((d) => d.id === id);
  // Igual que en Hoy y en Semana: con los cambios de hoy o con la descarga.
  const day = state && base && dayAsPlanned(state.week, base);
  const changed = !!(state && base && state.week.todayDay?.id === id && todayChanged(state.week, base));
  /** Se sostuvo un ejercicio. Si lo que se ve es la lista de hoy, se edita hoy; si no, el día de la rutina. */
  const editFrom = (from: number, to: number) =>
    changed ? editTodayFrom(db, state!.week, from, to) : editDayFrom(day!, from, to);

  return (
    <DragScroll
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen
        options={{
          title: day?.name ?? '',
          headerRight: base
            ? () => (
                <IconButton
                  square
                  icon="edit"
                  label={isSavedDay(base.id) ? t.today.dayActions.editSaved : t.today.dayActions.edit}
                  onPress={() => router.push({ pathname: '/editar-dia/[id]', params: { id: base.id } })}
                />
              )
            : undefined,
        }}
      />
      {day ? (
        <>
          <TitleWithBody
            title={day.name}
            text={`${day.weekday ? `${t.common.weekdays[day.weekday]}, ` : ''}${daySummary(day, t)}`}
            lit={musclesOf(day, muscleOf)}
            style={{ marginBottom: 10 }}
          />
          {changed ? (
            <Txt variant="small" muted style={{ marginBottom: space.sm }}>
              {t.week.day.changedToday}
            </Txt>
          ) : null}
          <DayPlan day={day} source={state} onDrag={base && state ? editFrom : undefined} />
          {base && state ? <DayActions day={base} week={state.week} /> : null}
        </>
      ) : (
        <Txt muted>{state === undefined ? t.today.screen.loading : t.week.day.missing}</Txt>
      )}
    </DragScroll>
  );
}
