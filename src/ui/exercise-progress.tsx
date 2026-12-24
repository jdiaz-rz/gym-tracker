// La página «Progreso» de la ficha de un ejercicio: cuánto cambió, la gráfica, lo que toca, la meta y el historial.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { GoalView } from '@/db/progress';
import type { Advice } from '@/domain/advice';
import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { loadText, shortDate, summarizeSets } from '@/domain/logging';
import { type BodyWeight, movesWholeBody } from '@/domain/profile';
import {
  type HistSet,
  SAME,
  type SessionPoint,
  recentChange,
  recordIds,
  ruleFor,
  sessionsOf,
  topSet,
} from '@/domain/records';
import type { WarmupSet } from '@/domain/warmup';
import { otherUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { GoalBar } from '@/ui/goal-bar';
import { Icon } from '@/ui/icon';
import { type ChartPoint, LineChart } from '@/ui/line-chart';
import { usePlates } from '@/ui/plates';
import { Button, Card, CARD_BLEED, SectionLabel, Segments, Txt } from '@/ui/primitives';
import { adviceText } from '@/ui/suggestion-card';
import { useBodyScope } from '@/ui/use-body-scope';
import { useToday } from '@/ui/use-today';

type Mode = 'fuerza' | 'peso';

const DETAIL = { fontSize: 17, lineHeight: 23, letterSpacing: 0 };
const STAT = { fontSize: 22, lineHeight: 27 };

export function ExerciseProgress({
  exercise,
  variant,
  sets,
  warmups,
  goal,
  weights,
  deloads,
  advice,
}: {
  exercise: Exercise;
  variant: Variant;
  sets: HistSet[];
  warmups: WarmupSet[];
  goal: GoalView | undefined;
  weights: BodyWeight[];
  /** Fechas de descarga: están en la gráfica, pero no cuentan para «Subiste…». */
  deloads: Set<string>;
  /** Lo que toca la próxima vez, si está en la rutina. */
  advice: Advice | null;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.exercise;
  const today = useToday();
  const [setup] = usePlates();
  const [mode, setMode] = useState<Mode>('peso');
  const [scope, setScope] = useBodyScope();
  const [selected, setSelected] = useState<{ variantId: string; at: number } | null>(null);

  if (sets.length === 0) return <Txt muted>{t.catalog.sheet.noSets}</Txt>;

  const unit = variant.unit;
  const w = (kg: number) => `${loadText(kg, unit, t)} ${unit}`;
  // Lo mismo en la otra unidad (kg o lb), para no hacer la cuenta en otra máquina.
  const other = otherUnit(unit);
  const inOther = (kg: number) => `${loadText(kg, other, t)} ${other}`;

  // Máquina asistida: la carga es ayuda; se grafica y se compara la menor.
  const assisted = isAssisted(variant);
  const a = t.assisted;
  const rule = ruleFor(variant, exercise.id, weights);
  const sessions = sessionsOf(sets, rule);
  const records = recordIds(sets, rule);
  const weighted = sessions.some((s) => s.estimateKg !== null);
  // Dominadas y fondos con el propio peso: se puede ver todo contando el cuerpo o solo el lastre.
  const wholeBody = movesWholeBody(exercise.id, variant.equipment);
  const withBody = wholeBody && weights.length > 0;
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
  const last = chartSessions.length - 1;
  const pick = selected?.variantId === variant.id ? Math.min(selected.at, last) : last;
  const picked = chartSessions[pick];

  const bestSession = sessions
    .filter((s) => s.estimateKg !== null)
    .reduce<SessionPoint | null>((a, b) => (!a || estimateOf(b) > estimateOf(a) ? b : a), null);
  // La serie más pesada o con menos ayuda (con más repeticiones si hay empate), la primera vez que se logró.
  const heaviestSet = topSet(sets, assisted);
  const heaviestBody = total ? sessions.find((s) => s.date === heaviestSet?.date)!.bodyKg! : 0;

  const change = recentChange(
    chartSessions.filter((s) => !deloads.has(s.date)).map((s) => ({ date: s.date, value: valueOf(s) })),
    today,
  );
  const changeTitle = (by: number) => {
    const size = Math.abs(by);
    if (size < SAME) return k.same;
    const text = inReps ? t.progress.screen.reps(size) : w(size);
    if (assisted) return (by < 0 ? k.lessHelp : k.moreHelp)(text);
    return (by > 0 ? k.up : k.down)(text);
  };
  const next = advice ? adviceText(advice, t) : null;

  return (
    <>
      {withBody ? (
        <>
          <SectionLabel>{t.added.measure}</SectionLabel>
          <Segments
            options={(['total', 'lastre'] as const).map((s) => ({ value: s, label: t.added.scopes[s] }))}
            value={scope}
            onChange={setScope}
          />
          <Txt variant="small" muted style={{ marginTop: space.md }}>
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
      <Card style={{ marginTop: wholeBody ? space.lg : 0, padding: space.lg, gap: space.md }}>
        {change ? (
          <View style={{ gap: space.xs, marginBottom: space.xs }}>
            <Txt accessibilityRole="header" variant="heading" style={{ fontSize: 24, lineHeight: 30 }}>
              {changeTitle(change.by)}
            </Txt>
            <Txt variant="small" muted>
              {k.span(change.days)}
              {assisted ? k.ofHelp : inReps ? k.ofReps : effectiveMode === 'fuerza' ? k.ofEstimate : k.ofWorking}
            </Txt>
          </View>
        ) : null}
        {weighted ? (
          <Segments
            options={[
              { value: 'peso', label: hasLoad ? k.working : k.maxReps },
              { value: 'fuerza', label: k.estimate },
            ]}
            value={mode}
            onChange={setMode}
          />
        ) : (
          <Txt variant="label" muted>
            {assisted ? a.chart : hasLoad ? k.working : k.maxReps}
          </Txt>
        )}
        {points.length > 0 ? (
          <LineChart
            points={points}
            selected={pick}
            onSelect={(at) => setSelected({ variantId: variant.id, at })}
            format={(v) => (inReps ? t.progress.screen.reps(Math.round(v)) : w(v))}
          />
        ) : null}
        {change && !assisted ? null : (
          <Txt variant="small" muted>
            {assisted
              ? a.chartNote
              : inReps
                ? k.noLoadNote
                : effectiveMode === 'fuerza'
                  ? k.estimateNote
                  : k.workingNote}
          </Txt>
        )}
        {picked ? (
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: c.border,
              paddingTop: 14,
              flexDirection: 'row',
              gap: space.md,
            }}>
            <View style={{ flex: 1 }}>
              <Txt variant="small" muted>
                {shortDate(picked.date, t)}
              </Txt>
              <Txt variant="heading" style={DETAIL}>
                {summarizeSets(picked.sets, unit, t)}
              </Txt>
              {picked.sets.some((s) => s.weightKg > 0) ? (
                <Txt variant="small" style={{ color: c.textSoft }}>
                  {summarizeSets(picked.sets, other, t)}
                </Txt>
              ) : null}
            </View>
            {inReps ? null : (
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="small" muted>
                  {assisted ? a.chart : effectiveMode === 'fuerza' ? k.estimate : k.working}
                </Txt>
                <Txt variant="heading" style={DETAIL}>
                  {w(valueOf(picked))}
                </Txt>
                {valueOf(picked) > 0 ? (
                  <Txt variant="small" style={{ color: c.textSoft }}>
                    {inOther(valueOf(picked))}
                  </Txt>
                ) : null}
              </View>
            )}
          </View>
        ) : null}
      </Card>

      {next ? (
        <Card style={{ marginTop: space.sm, padding: space.lg, flexDirection: 'row', gap: 14 }}>
          <Icon name="suggested" size={30} />
          <View style={{ flex: 1, gap: 3 }}>
            <Txt variant="small" muted>
              {k.nextTime}
            </Txt>
            <Txt accessibilityRole="header" variant="heading">
              {next.title}
            </Txt>
            <Txt variant="small" muted>
              {next.body}
            </Txt>
          </View>
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm, marginHorizontal: -CARD_BLEED }}>
        <Card inset style={{ flex: 1, padding: space.lg, gap: space.xs }}>
          <Txt variant="label" muted>
            {assisted ? a.least : k.maxLoad}
          </Txt>
          <Txt variant="heading" style={STAT}>
            {heaviestSet ? `${w(heaviestSet.weightKg + heaviestBody)} × ${heaviestSet.reps}` : '—'}
          </Txt>
          {heaviestSet && heaviestSet.weightKg + heaviestBody > 0 ? (
            <Txt variant="small" style={{ color: c.textSoft }}>
              {`${inOther(heaviestSet.weightKg + heaviestBody)} × ${heaviestSet.reps}`}
            </Txt>
          ) : null}
          <Txt variant="small" muted>
            {heaviestSet ? (assisted ? a.leastOn : k.heaviestOn)(shortDate(heaviestSet.date, t)) : ''}
          </Txt>
        </Card>
        <Card inset style={{ flex: 1, padding: space.lg, gap: space.xs }}>
          <Txt variant="label" muted>
            {bestSession ? k.estimate : k.mostReps}
          </Txt>
          <Txt variant="heading" style={STAT}>
            {bestSession ? w(estimateOf(bestSession)) : t.progress.screen.reps(Math.max(...sets.map((s) => s.reps)))}
          </Txt>
          {bestSession ? (
            <Txt variant="small" style={{ color: c.textSoft }}>
              {inOther(estimateOf(bestSession))}
            </Txt>
          ) : null}
          <Txt variant="small" muted>
            {bestSession ? k.recordOn(shortDate(bestSession.date, t)) : k.inOneSet}
          </Txt>
        </Card>
      </View>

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
          icon="goal"
          title={k.addGoal}
          onPress={() => router.push({ pathname: '/meta', params: { variante: variant.id } })}
        />
      )}

      <SectionLabel>{k.history}</SectionLabel>
      <Card style={{ paddingHorizontal: space.lg }}>
        {[...sessions].reverse().map((s, i) => {
          const record = s.sets.some((x) => records.has(x.id));
          const warm = warmups.filter((w) => w.date === s.date);
          return (
            <View
              key={s.date}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: 52,
                paddingVertical: space.sm,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: c.border,
              }}>
              <Txt variant="small" muted style={{ width: 100 }}>
                {shortDate(s.date, t)}
              </Txt>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontWeight: '600' }}>{summarizeSets(s.sets, unit, t)}</Txt>
                {warm.length ? (
                  <Txt variant="small" muted>
                    {t.progress.day.warmup}: {summarizeSets(warm, unit, t)}
                  </Txt>
                ) : null}
              </View>
              {record ? <Icon name="cup" size={24} color={c.warning} accessibilityLabel={k.record} /> : null}
            </View>
          );
        })}
      </Card>
      {records.size > 0 ? (
        <Txt variant="small" muted style={{ marginTop: space.md }}>
          {k.trophyDays}
        </Txt>
      ) : null}
    </>
  );
}
