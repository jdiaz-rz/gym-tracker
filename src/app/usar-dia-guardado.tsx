import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { listSavedDays, placeSavedDay } from '@/db/saved-days';
import type { RoutineDay } from '@/domain/routine';
import { dayOn, relativeDay } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { daySummary } from '@/ui/day-plan';
import { Button, Card, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useWeek } from '@/ui/use-week';

// Elegir un día guardado para hacerlo en una fecha de esta semana, en lugar del día que tocaba. Solo esta semana.
export default function UseSavedDayScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const { fecha } = useLocalSearchParams<{ fecha: string }>();
  const { state } = useWeek();
  const [saved, setSaved] = useState<RoutineDay[] | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listSavedDays(db).then((d) => alive && setSaved(d));
      return () => {
        alive = false;
      };
    }, [db]),
  );

  if (!state || !saved) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{state === null ? 'No hay una rutina activa.' : 'Cargando…'}</Txt>
      </View>
    );
  }

  const { routine, week } = state;
  const current = dayOn(week.plan, fecha);
  const currentName = routine.days.find((d) => d.id === current?.dayId)?.name;
  const when = relativeDay(fecha, week.today);
  const usable = saved.filter((d) => d.exercises.length > 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.lg, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Txt muted>
        {currentName
          ? `Elige qué hacer ${when} en lugar de ${currentName}. ${currentName} queda saltado esta semana.`
          : `Elige qué hacer ${when}.`}{' '}
        Solo esta semana: tu rutina no cambia.
      </Txt>
      {usable.length === 0 ? (
        <Card style={{ padding: space.lg, gap: space.md }}>
          <Txt muted>
            Todavía no tienes días guardados con ejercicios. Créalos en Mis rutinas, o con «Guardar como día» en
            cualquier día de una rutina.
          </Txt>
          <Button title="Ir a Mis rutinas" kind="secondary" onPress={() => router.replace('/mis-rutinas')} />
        </Card>
      ) : (
        usable.map((d) => (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              await placeSavedDay(db, week, d.id, fecha);
              router.back();
            }}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
            <Card style={{ padding: space.lg, gap: space.xs }}>
              <Txt style={{ fontWeight: '700' }}>{d.name}</Txt>
              <Txt variant="small" muted>
                {daySummary(d)}
              </Txt>
            </Card>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}
