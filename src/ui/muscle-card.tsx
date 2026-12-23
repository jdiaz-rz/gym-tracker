// Tarjeta de un músculo en Progreso: su rango y lo que falta para subir, su récord, su meta y las series de la semana.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { View } from 'react-native';

import type { ExerciseRecord, GoalView } from '@/db/progress';
import type { Ranks } from '@/db/ranks';
import type { Muscle } from '@/domain/anatomy';
import { isAssisted } from '@/domain/catalog';
import { loadText } from '@/domain/logging';
import type { Work } from '@/domain/muscle-work';
import { RANK_LIFTS, rankSource } from '@/domain/rank-lifts';
import { type MuscleRank, RANKS, nextStep } from '@/domain/ranks';
import { fromKg, toKg } from '@/domain/units';
import { useT } from '@/i18n';
import { radius, space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { RANK_COLORS } from '@/ui/rank-colors';
import { bestText } from '@/ui/record-text';

/** A cuántos de cada 100 supera cada rango (hierro, a nadie en particular). */
const BEATS = [0, 10, 25, 50, 75, 90, 99];

type Props = {
  muscle: Muscle;
  work: Work;
  records: ExerciseRecord[];
  goals: GoalView[];
  ranks: Ranks;
  today: string;
  onExercises: () => void;
};

export function MuscleCard({ muscle, work, records, goals, ranks, today, onExercises }: Props) {
  const t = useT();
  const k = t.ranks;
  const main = records
    .filter((r) => r.exercise.primaryMuscle === muscle)
    .sort((a, b) => b.sessions - a.sessions || b.lastDate.localeCompare(a.lastDate))[0];
  const goal = goals.find((g) => g.exercise.primaryMuscle === muscle);
  return (
    <Card>
      <View style={{ padding: space.lg, gap: space.md }}>
        <RankPart muscle={muscle} ranks={ranks} today={today} />
        <Line
          label={k.record}
          value={
            main
              ? `${main.exercise.name} · ${main.variant.name} · ${bestText(main, t)}${main.heaviestKg > 0 ? ` × ${main.heaviestReps}` : ''}`
              : k.noRecord
          }
        />
        {goal ? <GoalLine view={goal} /> : null}
        <Line label={t.body3d.lastDays} value={t.body3d.sets(work.direct, work.support)} />
        {goal ? null : (
          <Button
            kind="secondary"
            title={k.setGoal}
            onPress={() => router.push(main ? { pathname: '/meta', params: { variante: main.variant.id } } : '/meta')}
          />
        )}
        <Button kind="secondary" title={t.body3d.exercises} onPress={onExercises} />
      </View>
    </Card>
  );
}

function RankPart({ muscle, ranks, today }: Pick<Props, 'muscle' | 'ranks' | 'today'>) {
  const c = useTheme();
  const t = useT();
  const k = t.ranks;
  const source = rankSource(muscle);
  const now = ranks.muscles?.[muscle] ?? null;
  const color = now ? RANK_COLORS[now.rank] : c.textFaint;
  const level = now ? RANKS.indexOf(now.rank) : 0;
  const notes: string[] = [];
  if (source !== muscle) notes.push(k.joined(t.labels.muscles[source].toLowerCase()));
  if (ranks.person && !now) notes.push(k.noRank(k.examples[source] ?? ''));
  const from = now && RANK_LIFTS[now.best.variantId].source;
  if (from === 'estimado') notes.push(k.estimated);
  if (from === 'maquina') notes.push(k.machine(k.examples[source] ?? ''));
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Ionicons name={level >= 4 ? 'diamond' : 'shield'} size={30} color={color} />
        <View style={{ flex: 1 }}>
          <Txt variant="heading">{t.labels.muscles[muscle]}</Txt>
          <Txt variant="small" muted>
            {now ? (level === 0 ? k.start : k.beats(BEATS[level])) : null}
          </Txt>
        </View>
        <Txt style={{ fontWeight: '800', color }}>{now ? k.names[now.rank] : k.none}</Txt>
      </View>
      {now && ranks.person ? (
        <>
          <View style={{ height: 10, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.round((level === RANKS.length - 1 ? 1 : now.score - level) * 100)}%`,
                height: '100%',
                borderRadius: radius.pill,
                backgroundColor: color,
              }}
            />
          </View>
          <NextLine now={now} ranks={ranks} today={today} />
        </>
      ) : null}
      {notes.map((n) => (
        <Txt key={n} variant="small" style={{ color: c.textFaint }}>
          {n}
        </Txt>
      ))}
    </View>
  );
}

type NextProps = { now: MuscleRank; ranks: Extract<Ranks, { muscles: object }>; today: string };

function NextLine({ now, ranks, today }: NextProps) {
  const t = useT();
  const k = t.ranks;
  const step = nextStep(now, ranks.person, today);
  if (!step) return <Txt variant="small">{k.top}</Txt>;
  const { exerciseName, variantName, unit, increment } = ranks.lifts[step.variantId];
  const name = `${exerciseName} · ${variantName}`;
  // Hacia arriba, a una carga que se pueda poner de verdad.
  const load = Math.ceil(fromKg(step.weightKg, unit) / increment - 1e-6) * increment;
  return (
    <Line
      label={k.next(k.names[step.rank])}
      value={
        step.weightKg === 0
          ? k.targetReps(name, step.reps)
          : k.target(name, `${loadText(toKg(load, unit), unit, t)} ${unit}`, step.reps)
      }
    />
  );
}

function GoalLine({ view }: { view: GoalView }) {
  const t = useT();
  const { goal, variant, exercise, currentKg, reachedOn } = view;
  const w = (kg: number) => `${loadText(kg, variant.unit, t)} ${variant.unit}`;
  const target = `${exercise.name} · ${variant.name} · ${isAssisted(variant) ? t.assisted.help(w(goal.targetKg)) : w(goal.targetKg)}`;
  return (
    <Line label={t.ranks.goal} value={reachedOn ? t.ranks.goalDone(target) : t.ranks.goalOf(target, w(currentKg))} />
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Txt variant="small" muted>
        {label}
      </Txt>
      <Txt style={{ fontWeight: '700' }}>{value}</Txt>
    </View>
  );
}
