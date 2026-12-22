import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useT } from '@/i18n';
import { type ExerciseRecord, type GoalView, listGoals, listRecords } from '@/db/progress';
import { groupByZone } from '@/domain/catalog';
import { loadText } from '@/domain/logging';
import { contentWidth, space, touch, useTheme } from '@/theme';
import { BodyWeightChart } from '@/ui/body-weight-chart';
import { MonthCalendar } from '@/ui/calendar';
import { GoalBar } from '@/ui/goal-bar';
import { AccentBar, Button, Card, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { TopBar } from '@/ui/top-bar';
import { useToday } from '@/ui/use-today';

// Pantalla "Progreso": calendario de entrenamientos arriba, metas y récords por zona; cada ejercicio abre su gráfica e historial.
export default function ProgressScreen() {
  const c = useTheme();
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const t = useT();
  const k = t.progress.screen;
  const [data, setData] = useState<{ goals: GoalView[]; records: ExerciseRecord[] } | null>(null);
  const today = useToday();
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
        { paddingTop: insets.top + space.lg, paddingHorizontal: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <TopBar />
      <Txt variant="title" style={{ marginTop: space.xs }}>
        {k.title}
      </Txt>
      <View style={{ marginTop: space.sm }}>
        <AccentBar />
      </View>

      <SectionLabel>{k.calendar}</SectionLabel>
      <MonthCalendar key={mes ?? 'hoy'} initial={initial} />

      {!data ? (
        <Txt muted style={{ marginTop: space.xl }}>
          {t.today.screen.loading}
        </Txt>
      ) : (
        <>
          <SectionLabel>{k.goals}</SectionLabel>
          <View style={{ gap: space.md }}>
            {data.goals.map((g) => (
              <GoalBar
                key={g.goal.id}
                view={g}
                today={today}
                onPress={() => router.push({ pathname: '/meta', params: { id: g.goal.id } })}
              />
            ))}
            {data.goals.some((g) => g.goal.deadline !== null && g.currentKg < g.goal.targetKg) ? (
              <Txt variant="small" style={{ color: c.textFaint }}>
                {k.paceMark}
              </Txt>
            ) : null}
            {data.goals.length === 0 ? (
              <Txt variant="small" muted>
                {k.noGoals}
              </Txt>
            ) : null}
            <Button kind="secondary" title={k.newGoal} onPress={() => router.push('/meta')} />
          </View>

          <BodyWeightChart />

          <SectionLabel>{k.records}</SectionLabel>
          {groups.length === 0 ? (
            <Txt variant="small" muted>
              {k.noRecords}
            </Txt>
          ) : (
            <Txt variant="small" style={{ color: c.textFaint, marginBottom: space.md }}>
              {k.recordsNote}
            </Txt>
          )}
          <View style={{ gap: space.lg }}>
            {groups.map((g) => (
              <View key={g.zone}>
                <Txt variant="label" muted style={{ marginBottom: space.sm }}>
                  {t.labels.zones[g.zone]}
                </Txt>
                <Card>
                  {g.items.map((r, i) => (
                    <RecordRow key={r.exercise.id} record={r} first={i === 0} />
                  ))}
                </Card>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

function RecordRow({ record: r, first }: { record: ExerciseRecord; first: boolean }) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.screen;
  const unit = r.variant.unit;
  // Primero la carga más alta que ha levantado; la fuerza estimada se ve al abrir el ejercicio.
  const load = `${loadText(r.heaviestKg, unit, t)} ${unit}`;
  const best = r.assisted
    ? t.assisted.help(load)
    : r.heaviestKg > 0
      ? r.added
        ? t.added.onlyAdded(load)
        : load
      : k.reps(r.maxReps);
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
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: c.border,
        opacity: pressed ? 0.75 : 1,
      })}>
      <View style={{ flex: 1 }}>
        <Txt style={{ fontWeight: '700' }}>{r.exercise.name}</Txt>
        <Txt variant="small" muted>
          {r.variant.name} · {sessions}
          {others}
        </Txt>
      </View>
      <Txt style={{ fontWeight: '700' }}>{best}</Txt>
      <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
    </Pressable>
  );
}
