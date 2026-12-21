import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { todayChanged } from '@/db/week';
import { WEEKDAY_LABEL } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { DayPlan, daySummary } from '@/ui/day-plan';
import { DayActions } from '@/ui/day-actions';
import { Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useWeek } from '@/ui/use-week';

// Detalle de un día de rutina (desde la pestaña Semana o desde el aviso de descanso).
export default function RoutineDayScreen() {
  const c = useTheme();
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
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}>
      <Stack.Screen options={{ title: day?.name ?? '' }} />
      {day ? (
        <>
          <Txt muted style={{ marginBottom: space.lg }}>
            {day.weekday ? `${WEEKDAY_LABEL[day.weekday]} · ` : ''}
            {daySummary(day)}
          </Txt>
          {changed ? (
            <Txt variant="small" style={{ color: c.textFaint, marginTop: -space.md, marginBottom: space.lg }}>
              Así quedó hoy con tus cambios. Tu rutina sigue igual.
            </Txt>
          ) : null}
          <DayPlan day={day} />
          {base && state ? <DayActions day={base} week={state.week} /> : null}
        </>
      ) : (
        <Txt muted>{state === undefined ? 'Cargando…' : 'Este día no existe en la rutina activa.'}</Txt>
      )}
    </ScrollView>
  );
}
