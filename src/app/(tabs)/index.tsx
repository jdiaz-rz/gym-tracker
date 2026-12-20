import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { dayForDate, nextTrainingDay } from '@/domain/routine';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { DayPlan, daySummary, useActiveRoutine, useDayProgress } from '@/ui/day-plan';
import { AccentBar, Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

// Pantalla "Hoy": el día de rutina que corresponde a la fecha, o el descanso y lo que sigue.
export default function TodayScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const routine = useActiveRoutine();
  const now = new Date();
  const dateLabel = now.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  const day = routine ? dayForDate(routine, now) : null;
  const next = routine && !day ? nextTrainingDay(routine, now) : null;
  const progress = useDayProgress(day);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Txt variant="label" muted>
          {dateLabel}
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ajustes"
          onPress={() => router.push('/ajustes')}
          hitSlop={8}
          style={({ pressed }) => ({
            width: touch,
            height: touch,
            marginVertical: -space.md,
            marginRight: -space.md,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.6 : 1,
          })}>
          <Ionicons name="settings-outline" size={22} color={c.textMuted} />
        </Pressable>
      </View>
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
          <DayPlan
            day={day}
            progress={progress}
            onOpen={(ex) => router.push({ pathname: '/sesion/[id]', params: { id: ex.id } })}
          />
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
