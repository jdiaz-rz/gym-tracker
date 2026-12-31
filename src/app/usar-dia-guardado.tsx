import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useT } from '@/i18n';
import { listSavedDays, placeSavedDay } from '@/db/saved-days';
import type { RoutineDay } from '@/domain/routine';
import { dayOn, relativeDay } from '@/domain/week';
import { contentWidth, space, useTheme } from '@/theme';
import { musclesOf, useMuscleOf } from '@/ui/body-mini';
import { daySummary } from '@/ui/day-plan';
import { DayPick } from '@/ui/pieces';
import { Button, Card, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { RowsCard } from '@/ui/setting-rows';
import { useBusy } from '@/ui/use-busy';
import { useWeek } from '@/ui/use-week';
import { useFail } from '@/ui/use-fail';

// Elegir un día guardado para hacerlo en una fecha de esta semana, en lugar del día que tocaba. Solo esta semana.
export default function UseSavedDayScreen() {
  const c = useTheme();
  const t = useT();
  const u = t.week.useSaved;
  const db = useSQLiteContext();
  const { fecha } = useLocalSearchParams<{ fecha: string }>();
  const { state } = useWeek();
  const [saved, setSaved] = useState<RoutineDay[] | undefined>(undefined);
  const [busy, setBusy] = useBusy();
  const muscleOf = useMuscleOf();

  const fail = useFail();
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      listSavedDays(db)
        .then((d) => alive && setSaved(d))
        .catch(fail);
      return () => {
        alive = false;
      };
    }, [db, fail]),
  );

  if (!state || !saved) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.xl }}>
        <Txt muted>{state === null ? t.today.screen.noRoutine : t.today.screen.loading}</Txt>
      </View>
    );
  }

  const { routine, week } = state;
  const current = dayOn(week.plan, fecha);
  const currentName = routine.days.find((d) => d.id === current?.dayId)?.name;
  const when = relativeDay(fecha, week.today, t);
  const usable = saved.filter((d) => d.exercises.length > 0);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, gap: space.md, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <ScreenTitle>{t.titles.useSavedDay}</ScreenTitle>
      <Txt muted>
        {currentName ? u.instead(when, currentName) : u.pick(when)} {u.onlyThisWeek}
      </Txt>
      {usable.length === 0 ? (
        <Card style={{ padding: space.lg, gap: space.md }}>
          <Txt muted>{u.none}</Txt>
          <Button title={u.goToRoutines} kind="secondary" onPress={() => router.replace('/rutinas')} />
        </Card>
      ) : (
        <RowsCard style={{ marginTop: 10 }}>
          {usable.map((d) => (
            <DayPick
              key={d.id}
              name={d.name}
              detail={daySummary(d, t)}
              lit={musclesOf(d, muscleOf)}
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                await placeSavedDay(db, week, d.id, fecha);
                router.back();
              }}
            />
          ))}
        </RowsCard>
      )}
    </ScrollView>
  );
}
