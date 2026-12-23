import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { useT } from '@/i18n';
import { todayChanged } from '@/db/week';
import { contentWidth, space, useTheme } from '@/theme';
import { DayPlan, daySummary } from '@/ui/day-plan';
import { DayActions } from '@/ui/day-actions';
import { Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useWeek } from '@/ui/use-week';

// Detalle de un día de rutina (desde la pestaña Semana o desde el aviso de descanso).
export default function RoutineDayScreen() {
  const c = useTheme();
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useWeek();
  const base = state?.routine.days.find((d) => d.id === id);
  // Si es el día de hoy se ve con los cambios de hoy, igual que en Hoy.
  const todays = state && base && state.week.todayDay?.id === id ? state.week.todayDay : null;
  const day = todays ?? base;
  const changed = !!(state && base && todays && todayChanged(state.week, base));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: day?.name ?? '' }} />
      <ScreenTitle>{day?.name ?? ''}</ScreenTitle>
      {day ? (
        <>
          <Txt muted style={{ marginTop: space.sm, marginBottom: space.lg }}>
            {day.weekday ? `${t.common.weekdays[day.weekday]}, ` : ''}
            {daySummary(day, t)}
          </Txt>
          {changed ? (
            <Txt variant="small" muted style={{ marginTop: -space.md, marginBottom: space.lg }}>
              {t.week.day.changedToday}
            </Txt>
          ) : null}
          <DayPlan day={day} />
          {base && state ? <DayActions day={base} week={state.week} /> : null}
        </>
      ) : (
        <Txt muted>{state === undefined ? t.today.screen.loading : t.week.day.missing}</Txt>
      )}
    </ScrollView>
  );
}
