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
import { formatClock } from '@/domain/rest';
import { formatSeconds } from '@/domain/timed';
import type { WarmupSet } from '@/domain/warmup';
import { otherUnit } from '@/domain/units';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { ExerciseHistory } from '@/ui/exercise-history';
import { GoalBar } from '@/ui/goal-bar';
import { Icon } from '@/ui/icon';
import { type ChartPoint, LineChart } from '@/ui/line-chart';
import { BodyShare, HelpChart, StartPoint, StatBox } from '@/ui/progress-cases';
import { PlateauActions } from '@/ui/plateau';
import { usePlates } from '@/ui/plates';
import { Button, Card, CARD_BLEED, SectionLabel, Segments, Txt } from '@/ui/primitives';
import { adviceText } from '@/ui/suggestion-card';
import { useBodyScope } from '@/ui/use-body-scope';
import { useToday } from '@/ui/use-today';

type Mode = 'fuerza' | 'peso' | 'tiempo';

const DETAIL = { fontSize: 17, lineHeight: 23, letterSpacing: 0 };

export function ExerciseProgress({
  exercise,
  variant,
  sets,
  warmups,
  goal,
  weights,
  deloads,
  advice,
  slot,
  onPlateau,
}: {
  exercise: Exercise;
  variant: Variant;
  sets: HistSet[];
  warmups: WarmupSet[];
  goal: GoalView | undefined;
  weights: BodyWeight[];
  /** Fechas de descarga: están en la gráfica, pero no cuentan para «Subiste…». */
  deloads: Set<string>;
  /** Lo que toca la próxima vez, si está en la rutina, y dónde está. */
  advice: Advice | null;
  slot: { dayId: string; exId: string } | null;
  /** Se respondió al aviso de estancado. */
  onPlateau: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.progress.exercise;
  const today = useToday();
  const [setup] = usePlates();
  const [mode, setMode] = useState<Mode | null>(null);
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
  // Con una sola sesión no hay nada que comparar todavía.
  const start = sessions.length === 1;
  const timed = variant.timed === true;
  // Sin carga ni ayuda en ninguna serie, lo que mejora son las repeticiones (o el tiempo).
  const hasLoad = assisted || sets.some((s) => s.weightKg > 0);
  const effectiveMode: Mode = timed
    ? hasLoad && !start && mode === 'peso'
      ? 'peso'
      : 'tiempo'
    : weighted && !start && mode === 'fuerza'
      ? 'fuerza'
      : 'peso';
  const chartSessions = sessions.filter((s) => effectiveMode !== 'fuerza' || s.estimateKg !== null);
  const inReps = effectiveMode === 'tiempo' || (effectiveMode === 'peso' && !hasLoad);
  const amount = (n: number) => (timed ? formatClock(n) : t.progress.screen.reps(n));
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
    const text = !inReps ? w(size) : timed ? formatSeconds(size) : amount(size);
    if (assisted) return (by < 0 ? k.lessHelp : k.moreHelp)(text);
    return (by > 0 ? k.up : k.down)(text);
  };
  // Las dos marcas de abajo. Sin nada de peso cuentan las repeticiones: en una serie y en todo un día.
  const maxReps = Math.max(...sets.map((s) => s.reps));
  const repsOf = (s: SessionPoint) => s.sets.reduce((n, x) => n + x.reps, 0);
  const biggestDay = sessions.reduce((x, y) => (repsOf(y) > repsOf(x) ? y : x));
  const bareReps = !hasLoad && !total;
  const heaviestKg = (heaviestSet?.weightKg ?? 0) + heaviestBody;
  const onDate = (date: string, text: (date: string) => string) => (start ? k.toBeat : text(shortDate(date, t)));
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
        {start ? (
          <View style={{ gap: space.xs }}>
            <Txt accessibilityRole="header" variant="heading" style={{ fontSize: 24, lineHeight: 30 }}>
              {k.startTitle}
            </Txt>
            <Txt variant="small" muted style={{ marginBottom: space.md }}>
              {k.startText}
            </Txt>
            <StartPoint value={inReps ? amount(maxReps) : w(valueOf(picked))} date={points[0].label} />
          </View>
        ) : change ? (
          <View style={{ gap: space.xs, marginBottom: space.xs }}>
            <Txt accessibilityRole="header" variant="heading" style={{ fontSize: 24, lineHeight: 30 }}>
              {changeTitle(change.by)}
            </Txt>
            <Txt variant="small" muted>
              {k.span(change.days)}
              {assisted
                ? k.ofHelp
                : inReps
                  ? timed
                    ? k.ofTime
                    : k.ofReps
                  : effectiveMode === 'fuerza'
                    ? k.ofEstimate
                    : k.ofWorking}
            </Txt>
          </View>
        ) : null}
        {start ? null : timed && hasLoad ? (
          <Segments
            options={[
              { value: 'tiempo', label: k.maxTime },
              { value: 'peso', label: k.working },
            ]}
            value={effectiveMode}
            onChange={setMode}
          />
        ) : weighted ? (
          <Segments
            options={[
              { value: 'peso', label: hasLoad ? k.working : k.maxReps },
              { value: 'fuerza', label: k.estimate },
            ]}
            value={effectiveMode}
            onChange={setMode}
          />
        ) : null}
        {start ? null : assisted ? (
          <HelpChart
            points={points}
            selected={pick}
            onSelect={(at) => setSelected({ variantId: variant.id, at })}
            format={w}
          />
        ) : points.length > 0 ? (
          <LineChart
            points={points}
            selected={pick}
            onSelect={(at) => setSelected({ variantId: variant.id, at })}
            format={(v) => (inReps ? amount(Math.round(v)) : w(v))}
          />
        ) : null}
        {change || start ? null : (
          <Txt variant="small" muted>
            {assisted
              ? a.chartNote
              : inReps
                ? timed
                  ? k.timeNote
                  : k.noLoadNote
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
                {summarizeSets(picked.sets, unit, t, timed)}
              </Txt>
              {picked.sets.some((s) => s.weightKg > 0) ? (
                <Txt variant="small" style={{ color: c.textSoft }}>
                  {summarizeSets(picked.sets, other, t, timed)}
                </Txt>
              ) : null}
            </View>
            {inReps && !total ? (
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="small" muted>
                  {k.inTotal}
                </Txt>
                <Txt variant="heading" style={DETAIL}>
                  {amount(repsOf(picked))}
                </Txt>
              </View>
            ) : inReps ? null : (
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="small" muted>
                  {assisted
                    ? a.chart
                    : effectiveMode === 'fuerza'
                      ? k.estimate
                      : total
                        ? t.added.scopes.total
                        : wholeBody
                          ? t.added.added
                          : k.working}
                </Txt>
                <Txt variant="heading" style={DETAIL}>
                  {w(valueOf(picked))}
                </Txt>
                {valueOf(picked) > 0 && !(total && effectiveMode === 'peso') ? (
                  <Txt variant="small" style={{ color: c.textSoft }}>
                    {inOther(valueOf(picked))}
                  </Txt>
                ) : null}
              </View>
            )}
          </View>
        ) : null}
        {picked && total && hasLoad && effectiveMode === 'peso' ? (
          <BodyShare bodyKg={picked.bodyKg!} addedKg={picked.workingKg} format={w} />
        ) : null}
      </Card>

      {next ? (
        <Card style={{ marginTop: space.sm, padding: space.lg }}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Icon name="suggested" size={30} />
            <View style={{ flex: 1, gap: 3 }}>
              <Txt variant="small" muted>
                {k.nextTime}
              </Txt>
              <Txt accessibilityRole="header" variant="heading">
                {next.title}
              </Txt>
              {next.body ? (
                <Txt variant="small" muted>
                  {next.body}
                </Txt>
              ) : null}
            </View>
          </View>
          <PlateauActions
            key={variant.id}
            advice={advice!}
            variantId={variant.id}
            slot={slot}
            onChanged={() => onPlateau()}
          />
        </Card>
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm, marginHorizontal: -CARD_BLEED }}>
        {bareReps ? (
          <>
            <StatBox
              label={timed ? k.mostTime : k.mostReps}
              value={amount(maxReps)}
              note={onDate(sets.find((x) => x.reps === maxReps)!.date, k.inOneSetOn)}
            />
            <StatBox
              label={k.mostInDay}
              value={amount(repsOf(biggestDay))}
              note={onDate(biggestDay.date, (d) => k.inSetsOn(biggestDay.sets.length, d))}
            />
          </>
        ) : (
          <>
            <StatBox
              label={assisted ? a.least : k.maxLoad}
              value={
                heaviestSet ? `${w(heaviestKg)} × ${timed ? formatClock(heaviestSet.reps) : heaviestSet.reps}` : '—'
              }
              soft={
                heaviestKg <= 0
                  ? undefined
                  : total
                    ? heaviestSet!.weightKg > 0
                      ? t.added.withAdded(w(heaviestSet!.weightKg))
                      : t.added.none
                    : `${inOther(heaviestKg)} × ${timed ? formatClock(heaviestSet!.reps) : heaviestSet!.reps}`
              }
              note={heaviestSet ? onDate(heaviestSet.date, assisted ? a.leastOn : k.heaviestOn) : ''}
            />
            {bestSession ? (
              <StatBox
                label={k.estimate}
                value={w(estimateOf(bestSession))}
                soft={inOther(estimateOf(bestSession))}
                note={onDate(bestSession.date, k.recordOn)}
              />
            ) : (
              <StatBox
                label={timed ? k.mostTime : k.mostReps}
                value={amount(maxReps)}
                note={start ? k.toBeat : k.inOneSet}
              />
            )}
          </>
        )}
      </View>

      {/* Las metas son de peso: sin peso y por tiempo no hay cuál poner. */}
      {goal || !timed || hasLoad ? <SectionLabel>{k.goal}</SectionLabel> : null}
      {goal ? (
        <GoalBar
          first
          view={goal}
          setup={setup}
          today={today}
          onPress={() => router.push({ pathname: '/meta', params: { id: goal.goal.id } })}
        />
      ) : timed && !hasLoad ? null : (
        <Button
          kind="secondary"
          icon="goal"
          title={k.addGoal}
          onPress={() => router.push({ pathname: '/meta', params: { variante: variant.id } })}
        />
      )}

      <ExerciseHistory sessions={sessions} records={records} warmups={warmups} unit={unit} timed={timed} />
    </>
  );
}
