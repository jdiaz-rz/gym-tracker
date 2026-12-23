import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { getExercise } from '@/db/catalog';
import { listBodyWeights } from '@/db/profile';
import { type GoalView, getVariantSets, listGoals } from '@/db/progress';
import { variantWarmups } from '@/db/warmup';
import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { loadText, shortDate, summarizeSets } from '@/domain/logging';
import type { WarmupSet } from '@/domain/warmup';
import { type BodyWeight, movesWholeBody } from '@/domain/profile';
import { type HistSet, type SessionPoint, recordIds, ruleFor, sessionsOf, topSet } from '@/domain/records';
import { useT } from '@/i18n';
import { contentWidth, space, useTheme } from '@/theme';
import { GoalBar } from '@/ui/goal-bar';
import { type ChartPoint, LineChart } from '@/ui/line-chart';
import { usePlates } from '@/ui/plates';
import { Button, Card, Chip, SectionLabel, Txt, ScreenTitle } from '@/ui/primitives';
import { REST_BAR_SPACE } from '@/ui/rest-bar';
import { useBodyScope } from '@/ui/use-body-scope';
import { useToday } from '@/ui/use-today';
import { Icon } from '@/ui/icon';

type Mode = 'fuerza' | 'peso';

// Progreso de un ejercicio: elegir la variante, gráfica (fuerza estimada o peso de trabajo) e historial.
export default function ExerciseProgressScreen() {
  const { id, variante } = useLocalSearchParams<{ id: string; variante?: string }>();
  const db = useSQLiteContext();
  const c = useTheme();
  const t = useT();
  const k = t.progress.exercise;
  const today = useToday();
  const [setup] = usePlates();
  const [data, setData] = useState<{
    exercise: Exercise;
    variants: { variant: Variant; sets: HistSet[]; warmups: WarmupSet[] }[];
    goals: GoalView[];
    weights: BodyWeight[];
  } | null>(null);
  const [variantId, setVariantId] = useState<string | undefined>(variante);
  const [mode, setMode] = useState<Mode>('peso');
  const [scope, setScope] = useBodyScope();
  const [selected, setSelected] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const found = await getExercise(db, id, true);
        if (!found) return;
        const variants = await Promise.all(
          found.variants.map(async (v) => ({
            variant: v,
            sets: await getVariantSets(db, v.id),
            warmups: await variantWarmups(db, v.id),
          })),
        );
        const goals = (await listGoals(db)).filter((g) => g.exercise.id === id);
        const weights = await listBodyWeights(db);
        if (alive) setData({ exercise: found.exercise, variants, goals, weights });
      })();
      return () => {
        alive = false;
      };
    }, [db, id]),
  );

  if (!data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, padding: space.lg }}>
        <Txt muted>{t.today.screen.loading}</Txt>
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
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;

  // Máquina asistida: la carga es ayuda; se grafica y se compara la menor.
  const assisted = isAssisted(variant);
  const a = t.assisted;
  const rule = ruleFor(variant, data.exercise.id, data.weights);
  const sessions = sessionsOf(sets, rule);
  const records = recordIds(sets, rule);
  const weighted = sessions.some((s) => s.estimateKg !== null);
  // Dominadas y fondos con el propio peso: se puede ver todo contando el cuerpo o solo el lastre.
  const wholeBody = movesWholeBody(data.exercise.id, variant.equipment);
  const withBody = wholeBody && data.weights.length > 0;
  const total = withBody && scope === 'total';
  const estimateOf = (s: SessionPoint) => s.estimateKg! - (withBody && !total ? s.bodyKg! : 0);
  const workingOf = (s: SessionPoint) => s.workingKg + (total ? s.bodyKg! : 0);
  const effectiveMode: Mode = weighted ? mode : 'peso';
  const chartSessions = sessions.filter((s) => effectiveMode === 'peso' || s.estimateKg !== null);
  // Sin carga ni ayuda en ninguna serie, lo que mejora son las repeticiones.
  const hasLoad = assisted || sets.some((s) => s.weightKg > 0);
  const inReps = effectiveMode === 'peso' && !hasLoad;
  const valueOf = (s: SessionPoint) =>
    inReps ? Math.max(...s.sets.map((x) => x.reps)) : effectiveMode === 'fuerza' ? estimateOf(s) : workingOf(s);
  const points: ChartPoint[] = chartSessions.map((s) => ({ value: valueOf(s), label: shortDate(s.date, t) }));
  const pick = selected !== null && selected < chartSessions.length ? selected : chartSessions.length - 1;
  const picked = chartSessions[pick];

  const bestSession = sessions
    .filter((s) => s.estimateKg !== null)
    .reduce<SessionPoint | null>((a, b) => (!a || estimateOf(b) > estimateOf(a) ? b : a), null);
  // La serie más pesada o con menos ayuda (con más repeticiones si hay empate), la primera vez que se logró.
  const heaviestSet = topSet(sets, assisted);
  const heaviestBody = total ? sessions.find((s) => s.date === heaviestSet?.date)!.bodyKg! : 0;
  const goal = data.goals.find((g) => g.variant.id === variant.id);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        contentWidth,
        { padding: space.xl, paddingTop: space.xs, paddingBottom: space.xxl + REST_BAR_SPACE },
      ]}>
      <Stack.Screen options={{ title: data.exercise.name }} />
      <ScreenTitle>{data.exercise.name}</ScreenTitle>

      {shown.length > 1 ? (
        <>
          <SectionLabel>{k.variant}</SectionLabel>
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
          {k.noSets}
        </Txt>
      ) : (
        <>
          {withBody ? (
            <>
              <SectionLabel>{t.added.measure}</SectionLabel>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {(['total', 'lastre'] as const).map((s) => (
                  <Chip key={s} label={t.added.scopes[s]} selected={scope === s} onPress={() => setScope(s)} />
                ))}
              </View>
              <Txt variant="small" style={{ color: c.textFaint, marginTop: space.sm }}>
                {total ? t.added.totalNote : t.added.addedNote}
              </Txt>
            </>
          ) : wholeBody ? (
            <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
              <Txt variant="small" muted>
                {t.added.needsWeight}
              </Txt>
              <Button
                kind="secondary"
                title={t.added.addWeight}
                onPress={() => router.push({ pathname: '/ajuste/[seccion]', params: { seccion: 'perfil' } })}
              />
            </Card>
          ) : null}
          <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.lg }}>
            <Card style={{ flex: 1, padding: space.lg, gap: space.xs }}>
              <Txt variant="label" muted>
                {assisted ? a.least : k.maxLoad}
              </Txt>
              <Txt style={{ fontWeight: '600' }}>
                {heaviestSet ? `${w(heaviestSet.weightKg + heaviestBody)} × ${heaviestSet.reps}` : '—'}
              </Txt>
              <Txt variant="small" style={{ color: c.textFaint }}>
                {heaviestSet ? (assisted ? a.leastOn : k.heaviestOn)(shortDate(heaviestSet.date, t)) : ''}
              </Txt>
            </Card>
            <Card style={{ flex: 1, padding: space.lg, gap: space.xs }}>
              <Txt variant="label" muted>
                {bestSession ? k.estimate : k.mostReps}
              </Txt>
              <Txt style={{ fontWeight: '600' }}>
                {bestSession
                  ? w(estimateOf(bestSession))
                  : t.progress.screen.reps(Math.max(...sets.map((s) => s.reps)))}
              </Txt>
              <Txt variant="small" style={{ color: c.textFaint }}>
                {bestSession ? k.recordOn(shortDate(bestSession.date, t)) : k.inOneSet}
              </Txt>
            </Card>
          </View>

          <Card style={{ marginTop: space.lg, padding: space.lg, gap: space.md }}>
            {weighted ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                <Chip
                  label={hasLoad ? k.working : k.maxReps}
                  selected={mode === 'peso'}
                  onPress={() => setMode('peso')}
                />
                <Chip label={k.estimate} selected={mode === 'fuerza'} onPress={() => setMode('fuerza')} />
              </View>
            ) : (
              <Txt variant="label" muted>
                {assisted ? a.chart : hasLoad ? k.working : k.maxReps}
              </Txt>
            )}
            {points.length > 0 ? (
              <LineChart
                points={points}
                selected={pick}
                onSelect={setSelected}
                format={(v) => (inReps ? t.progress.screen.reps(Math.round(v)) : w(v))}
              />
            ) : null}
            <Txt variant="small" style={{ color: c.textFaint }}>
              {assisted
                ? a.chartNote
                : inReps
                  ? k.noLoadNote
                  : effectiveMode === 'fuerza'
                    ? k.estimateNote
                    : k.workingNote}
            </Txt>
            {picked ? (
              <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: space.md, gap: space.xs }}>
                <Txt variant="label" muted>
                  {shortDate(picked.date, t)}
                </Txt>
                <Txt style={{ fontWeight: '600' }}>{summarizeSets(picked.sets, unit, t)}</Txt>
                {!inReps ? (
                  <Txt variant="small" muted>
                    {assisted
                      ? a.chartValue(w(picked.workingKg))
                      : (effectiveMode === 'fuerza' ? k.estimateValue : k.workingValue)(w(valueOf(picked)))}
                  </Txt>
                ) : null}
              </View>
            ) : null}
          </Card>

          <SectionLabel>{k.goal}</SectionLabel>
          {goal ? (
            <GoalBar
              first
              view={goal}
              setup={setup}
              today={today}
              onPress={() => router.push({ pathname: '/meta', params: { id: goal.goal.id } })}
            />
          ) : (
            <Button
              kind="secondary"
              title={k.addGoal}
              onPress={() => router.push({ pathname: '/meta', params: { variante: variant.id } })}
            />
          )}

          <SectionLabel>{k.history}</SectionLabel>
          <Card>
            {[...sessions].reverse().map((s, i) => {
              const record = s.sets.some((x) => records.has(x.id));
              const warm = current.warmups.filter((w) => w.date === s.date);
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
                    {shortDate(s.date, t)}
                  </Txt>
                  <View style={{ flex: 1 }}>
                    <Txt variant="small" style={{ fontWeight: '600' }}>
                      {summarizeSets(s.sets, unit, t)}
                    </Txt>
                    {warm.length ? (
                      <Txt variant="small" muted>
                        {t.progress.day.warmup}: {summarizeSets(warm, unit, t)}
                      </Txt>
                    ) : null}
                  </View>
                  {record ? <Icon name="trophy" size={16} color={c.warning} accessibilityLabel={k.record} /> : null}
                </View>
              );
            })}
          </Card>
          {records.size > 0 ? (
            <Txt variant="small" style={{ color: c.textFaint, marginTop: space.sm }}>
              {k.trophyDays}
            </Txt>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
