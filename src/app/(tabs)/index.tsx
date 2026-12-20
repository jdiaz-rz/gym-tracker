import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayForDate, nextTrainingDay } from '@/domain/routine';
import { contentWidth, space, useTheme } from '@/theme';
import { DayPlan, daySummary, useActiveRoutine } from '@/ui/day-plan';
import { AccentBar, Button, Card, Txt } from '@/ui/primitives';

// Pantalla "Hoy": el día de rutina que corresponde a la fecha, o el descanso y lo que sigue.
export default function TodayScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const routine = useActiveRoutine();
  const now = new Date();
  const dateLabel = now.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  const day = routine ? dayForDate(routine, now) : null;
  const next = routine && !day ? nextTrainingDay(routine, now) : null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl },
      ]}>
      <Txt variant="label" muted>
        {dateLabel}
      </Txt>
      <Txt variant="title" style={{ marginTop: space.xs }}>
        {day ? day.name : 'Hoy'}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>

      {routine === undefined ? (
        <Txt muted style={{ marginTop: space.xl }}>
          Cargando…
        </Txt>
      ) : routine === null ? (
        <Card style={{ marginTop: space.xl, padding: space.lg }}>
          <Txt muted>No hay una rutina activa.</Txt>
        </Card>
      ) : day ? (
        <>
          <Txt muted style={{ marginTop: space.md, marginBottom: space.lg }}>
            {daySummary(day)}
          </Txt>
          <DayPlan day={day} />
        </>
      ) : (
        <Card style={{ marginTop: space.xl, padding: space.lg, gap: space.md }}>
          <Txt variant="heading">Día de descanso</Txt>
          {next ? (
            <>
              <Txt muted>
                {next.inDays === 1 ? 'Mañana' : `En ${next.inDays} días`}: {next.day.name}
              </Txt>
              <Button
                kind="secondary"
                title="Ver lo que sigue"
                onPress={() => router.push({ pathname: '/dia/[id]', params: { id: next.day.id } })}
              />
            </>
          ) : null}
        </Card>
      )}
    </ScrollView>
  );
}
