import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView } from 'react-native';

import { WEEKDAY_LABEL } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { DayPlan, daySummary, useActiveRoutine } from '@/ui/day-plan';
import { Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

// Detalle de un día de rutina (desde la pestaña Semana o desde el aviso de descanso).
export default function RoutineDayScreen() {
  const c = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const routine = useActiveRoutine();
  const day = routine?.days.find((d) => d.id === id);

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
          <DayPlan day={day} />
        </>
      ) : (
        <Txt muted>{routine === undefined ? 'Cargando…' : 'Este día no existe en la rutina activa.'}</Txt>
      )}
    </ScrollView>
  );
}
