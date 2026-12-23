import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type ExerciseRecord, type GoalView, listGoals, listRecords } from '@/db/progress';
import { groupByZone } from '@/domain/catalog';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { BodySection } from '@/ui/body-3d';
import { BodyWeightChart } from '@/ui/body-weight-chart';
import { MonthCalendar } from '@/ui/calendar';
import { GoalBar, drawingOf } from '@/ui/goal-bar';
import { usePlates } from '@/ui/plates';
import { Button, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { bestText } from '@/ui/record-text';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';
import { Icon } from '@/ui/icon';

// Pantalla "Progreso": el cuerpo en 3D arriba, calendario de entrenamientos, metas y récords por zona; cada ejercicio abre su gráfica e historial.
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
  const initial =
    mes && /^\d{4}-\d{2}$/.test(mes) ? { year: Number(mes.slice(0, 4)), month: Number(mes.slice(5)) } : undefined;

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([listGoals(db), listRecords(db)]).then(([goals, records]) => alive && setData({ goals, records }));
      return () => {
        alive = false;
      };
    }, [db]),
  );

  const groups = data ? groupByZone(data.records.map((r) => ({ ...r, ...r.exercise }))) : [];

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
          <View style={{ marginTop: space.lg }}>
            <Button kind="secondary" icon="add" title={k.newGoal} onPress={() => router.push('/meta')} />
          </View>

          <BodyWeightChart />

          <SectionLabel>{k.records}</SectionLabel>
          <Txt muted>{groups.length === 0 ? k.noRecords : k.recordsNote}</Txt>
          {groups.map((g) => (
            <View key={g.zone} style={{ marginTop: space.xl }}>
              <Txt variant="subheading" style={{ marginBottom: space.xs }}>
                {t.labels.zones[g.zone]}
              </Txt>
              {g.items.map((r) => (
                <RecordRow key={r.exercise.id} record={r} />
              ))}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

function RecordRow({ record: r }: { record: ExerciseRecord }) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.screen;
  const best = bestText(r, t);
  const sessions = k.sessions(r.sessions);
  const others = r.otherVariants > 0 ? k.otherVariants(r.otherVariants) : '';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/progreso/[id]', params: { id: r.exercise.id, variante: r.variant.id } })}
      style={({ pressed }) => ({
        minHeight: touch,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingVertical: space.md,
        borderTopWidth: 1,
        borderTopColor: c.line,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '600' }}>{r.exercise.name}</Txt>
        <Txt variant="small" muted>
          {r.variant.name}, {sessions}
          {others}
        </Txt>
      </View>
      <Txt variant="subheading">{best}</Txt>
      <Icon name="forward" size={20} color={c.textFaint} />
    </Pressable>
  );
}
