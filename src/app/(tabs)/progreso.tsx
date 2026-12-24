import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type ExerciseRecord, type GoalView, listGoals, listRecords } from '@/db/progress';
import { readMonth } from '@/domain/calendar';
import { contentWidth, space, useTheme } from '@/theme';
import { BodySection } from '@/ui/body-3d';
import { BodyWeightChart } from '@/ui/body-weight-chart';
import { MonthCalendar } from '@/ui/calendar';
import { GoalBar, drawingOf } from '@/ui/goal-bar';
import { usePlates } from '@/ui/plates';
import { Wide } from '@/ui/pieces';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { YourExercises } from '@/ui/your-exercises';

// Pantalla "Progreso": el cuerpo en 3D arriba, calendario de entrenamientos, metas y cuánto cambió cada ejercicio, que abre su gráfica e historial.
export default function ProgressScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const t = useT();
  const k = t.progress.screen;
  const [data, setData] = useState<{ goals: GoalView[]; records: ExerciseRecord[] } | null>(null);
  const today = useToday();
  const [setup] = usePlates();
  // Al tocar un mes en la vista del año, el calendario abre ese mes (AAAA-MM).
  const { mes } = useLocalSearchParams<{ mes?: string }>();
  const initial = readMonth(mes) ?? undefined;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([listGoals(db), listRecords(db)]).then(([goals, records]) => alive && setData({ goals, records }));
      return () => {
        alive = false;
      };
    }, [db]),
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { paddingTop: insets.top + space.md, paddingHorizontal: space.xl, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar />
      <ScreenTitle style={{ marginTop: space.lg }}>{k.title}</ScreenTitle>

      <SectionLabel>{t.body3d.title}</SectionLabel>
      <BodySection records={data?.records ?? []} goals={data?.goals ?? []} today={today} />

      <SectionLabel>{k.calendar}</SectionLabel>
      <MonthCalendar key={mes ?? 'hoy'} initial={initial} />

      {!data ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <>
          <SectionLabel>{k.goals}</SectionLabel>
          {data.goals.map((g, i) => (
            <GoalBar
              key={g.goal.id}
              first={i === 0}
              view={g}
              today={today}
              setup={setup}
              onPress={() => router.push({ pathname: '/meta', params: { id: g.goal.id } })}
            />
          ))}
          {data.goals.some((g) => g.goal.deadline && g.currentKg < g.goal.targetKg && !drawingOf(g, setup)) ? (
            <Txt variant="small" muted>
              {k.paceMark}
            </Txt>
          ) : null}
          {data.goals.length === 0 ? <Txt muted>{k.noGoals}</Txt> : null}
          {data.goals.length ? (
            <View style={{ marginTop: space.xs }}>
              <Button kind="secondary" icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
            </View>
          ) : (
            <Wide style={{ marginTop: 14 }}>
              <Button icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
            </Wide>
          )}

          <BodyWeightChart />

          <SectionLabel>{t.progress.yours.title}</SectionLabel>
          <YourExercises records={data.records} today={today} />
        </>
      )}
    </ScrollView>
  );
}
