import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getExercise } from '@/db/catalog';
import { type GoalView, getVariantSets, listGoals } from '@/db/progress';
import type { Exercise, Variant } from '@/domain/catalog';
import { loadText, localDate, shortDate, summarizeSets } from '@/domain/logging';
import { type HistSet, recordIds, sessionsOf } from '@/domain/records';
import { contentWidth, space, useTheme } from '@/theme';
import { GoalBar } from '@/ui/goal-bar';
import { type ChartPoint, LineChart } from '@/ui/line-chart';
import { Button, Card, Chip, SectionLabel, Txt } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';

type Mode = 'fuerza' | 'peso';

// Progreso de un ejercicio: elegir la variante, gráfica (fuerza estimada o peso de trabajo) e historial.
export default function ExerciseProgressScreen() {
  const { id, variante } = useLocalSearchParams<{ id: string; variante?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const today = localDate(new Date());
  const [data, setData] = useState<{
    exercise: Exercise;
    variants: { variant: Variant; sets: HistSet[] }[];
    goals: GoalView[];
  } | null>(null);
  const [variantId, setVariantId] = useState<string | undefined>(variante);
  const [mode, setMode] = useState<Mode>('peso');
  const [selected, setSelected] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const found = await getExercise(db, id);
        if (!found) return;
        const variants = await Promise.all(
          found.variants.map(async (v) => ({ variant: v, sets: await getVariantSets(db, v.id) })),
        );
        const goals = (await listGoals(db)).filter((g) => g.exercise.id === id);
        if (alive) setData({ exercise: found.exercise, variants, goals });
      })();
      return () => {
        alive = false;
      };
    }, [db, id]),
  );

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>Cargando…</Txt>
      </View>
    );
  }

  // Solo las variantes con series; si ninguna tiene, la primera.
  const withSets = data.variants.filter((v) => v.sets.length > 0);
  const shown = withSets.length ? withSets : data.variants.slice(0, 1);
  const current = shown.find((v) => v.variant.id === variantId) ?? shown[0];
  if (!current) return null;
  const { variant, sets } = current;
  const unit = variant.unit;
  const w = (kg: number) => `${loadText(kg, unit)} ${unit}`;

  const sessions = sessionsOf(sets);
  const records = recordIds(sets);
  const weighted = sessions.some((s) => s.estimateKg !== null);
  const effectiveMode: Mode = weighted ? mode : 'peso';
  const chartSessions = sessions.filter((s) => effectiveMode === 'peso' || s.estimateKg !== null);
  const valueOf = (s: (typeof sessions)[number]) =>
    !weighted ? Math.max(...s.sets.map((x) => x.reps)) : effectiveMode === 'fuerza' ? s.estimateKg! : s.workingKg;
  const points: ChartPoint[] = chartSessions.map((s) => ({ value: valueOf(s), label: shortDate(s.date) }));
  const pick = selected !== null && selected < chartSessions.length ? selected : chartSessions.length - 1;
  const picked = chartSessions[pick];

  const bestSession = weighted ? sessions.reduce((a, b) => ((b.estimateKg ?? 0) > (a.estimateKg ?? 0) ? b : a)) : null;
  // La serie más pesada (con más repeticiones si hay empate), la primera vez que se logró.
  const heaviestSet = sets.reduce<HistSet | null>(
    (a, b) => (!a || b.weightKg > a.weightKg || (b.weightKg === a.weightKg && b.reps > a.reps) ? b : a),
    null,
  );
  const goal = data.goals.find((g) => g.variant.id === variant.id);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[contentWidth, { padding: space.lg, paddingBottom: space.xxl + REST_BAR_SPACE }]}>
      <Stack.Screen options={{ title: data.exercise.name }} />
      <Txt variant="title">{data.exercise.name}</Txt>

      {shown.length > 1 ? (
        <>
          <SectionLabel>Variante</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {shown.map((v) => (
              <Chip
                key={v.variant.id}
                label={v.variant.name}
                selected={v.variant.id === variant.id}
                onPress={() => {
                  setVariantId(v.variant.id);
                  setSelected(null);
                }}
              />
            ))}
          </View>
        </>
      ) : (
        <Txt muted style={{ marginTop: space.xs }}>
          {variant.name}
        </Txt>
      )}

      {sets.length === 0 ? (
        <Txt muted style={{ marginTop: space.xl }}>
          Todavía no hay series anotadas con este ejercicio.
        </Txt>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.lg }}>
            <Card style={{ flex: 1, padding: space.lg, gap: space.xs }}>
              <Txt variant="label" muted>
                Carga máxima
              </Txt>
              <Txt style={{ fontWeight: '700' }}>
                {heaviestSet ? `${w(heaviestSet.weightKg)} × ${heaviestSet.reps}` : '—'}
              </Txt>
              <Txt variant="small" style={{ color: c.textFaint }}>
                {heaviestSet ? `Lo más pesado · ${shortDate(heaviestSet.date)}` : ''}
              </Txt>
            </Card>
            <Card style={{ flex: 1, padding: space.lg, gap: space.xs }}>
              <Txt variant="label" muted>
                {bestSession ? 'Fuerza estimada' : 'Más repeticiones'}
              </Txt>
              <Txt style={{ fontWeight: '700' }}>
                {bestSession ? w(bestSession.estimateKg!) : `${Math.max(...sets.map((s) => s.reps))} reps`}
              </Txt>
              <Txt variant="small" style={{ color: c.textFaint }}>
                {bestSession ? `Tu récord · ${shortDate(bestSession.date)}` : 'En una serie'}
              </Txt>
            </Card>
          </View>

          <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
            {weighted ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                <Chip label="Peso de trabajo" selected={mode === 'peso'} onPress={() => setMode('peso')} />
                <Chip label="Fuerza estimada" selected={mode === 'fuerza'} onPress={() => setMode('fuerza')} />
              </View>
            ) : (
              <Txt variant="label" muted>
                Repeticiones máximas
              </Txt>
            )}
            {points.length > 0 ? (
              <LineChart
                points={points}
                selected={pick}
                onSelect={setSelected}
                format={(v) => (weighted ? w(v) : `${Math.round(v)} reps`)}
              />
            ) : null}
            <Txt variant="small" style={{ color: c.textFaint }}>
              {!weighted
                ? 'Sin carga: se grafican las repeticiones de tu mejor serie.'
                : mode === 'fuerza'
                  ? 'Lo máximo que podrías levantar una vez, calculado con tu mejor serie de cada día.'
                  : 'El peso más alto que usaste cada día.'}
            </Txt>
            {picked ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md, gap: space.xs }}>
                <Txt variant="label" muted>
                  {shortDate(picked.date)}
                </Txt>
                <Txt style={{ fontWeight: '700' }}>{summarizeSets(picked.sets, unit)}</Txt>
                {weighted ? (
                  <Txt variant="small" muted>
                    {mode === 'fuerza'
                      ? `Fuerza estimada ${w(valueOf(picked))}`
                      : `Peso de trabajo ${w(picked.workingKg)}`}
                  </Txt>
                ) : null}
              </View>
            ) : null}
          </Card>

          <SectionLabel>Meta</SectionLabel>
          {goal ? (
            <GoalBar
              view={goal}
              today={today}
              onPress={() => router.push({ pathname: '/meta', params: { id: goal.goal.id } })}
            />
          ) : (
            <Button
              kind="secondary"
              title="+ Poner una meta con esta variante"
              onPress={() => router.push({ pathname: '/meta', params: { variante: variant.id } })}
            />
          )}

          <SectionLabel>Historial</SectionLabel>
          <Card>
            {[...sessions].reverse().map((s, i) => {
              const record = s.sets.some((x) => records.has(x.id));
              return (
                <View
                  key={s.date}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.md,
                    paddingHorizontal: space.lg,
                    paddingVertical: space.md,
                    borderTopWidth: i === 0 ? 0 : 1,
                    borderTopColor: c.border,
                  }}>
                  <Txt variant="small" muted style={{ width: 92 }}>
                    {shortDate(s.date)}
                  </Txt>
                  <Txt variant="small" style={{ flex: 1, fontWeight: '700' }}>
                    {summarizeSets(s.sets, unit)}
                  </Txt>
                  {record ? <Ionicons name="trophy" size={16} color={c.warning} accessibilityLabel="Récord" /> : null}
                </View>
              );
            })}
          </Card>
          {records.size > 0 ? (
            <Txt variant="small" style={{ color: c.textFaint, marginTop: space.sm }}>
              El trofeo marca los días en que superaste tu récord.
            </Txt>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
