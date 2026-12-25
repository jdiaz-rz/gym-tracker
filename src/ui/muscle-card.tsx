// Tarjeta de un músculo en Progreso: su rango y lo que falta para subir, su récord, su meta y las series de la semana.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { MuscleExercise } from '@/db/muscle-work';
import type { ExerciseRecord, GoalView } from '@/db/progress';
import type { Ranks } from '@/db/ranks';
import type { Muscle } from '@/domain/anatomy';
import { isAssisted } from '@/domain/catalog';
import { loadText } from '@/domain/logging';
import type { Work } from '@/domain/muscle-work';
import { MACHINE_ONLY, rankSource } from '@/domain/rank-lifts';
import { BEATS, type MuscleRank, RANKS, atTop, beatsOf, nextStep } from '@/domain/ranks';
import { fromKg, toKg } from '@/domain/units';
import { useT } from '@/i18n';
import { space, useTheme } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { RANK_TONES, useRankColors } from '@/ui/rank-colors';
import { RankEmblem } from '@/ui/rank-emblem';
import { RankHistory } from '@/ui/rank-history';
import { bestText } from '@/ui/record-text';

type Props = {
  muscle: Muscle;
  records: ExerciseRecord[];
  goals: GoalView[];
  ranks: Ranks;
  today: string;
  onExercises: () => void;
};

export function RankCard({ muscle, records, goals, ranks, today, onExercises }: Props) {
  const t = useT();
  const k = t.ranks;
  const goal = goals.find((g) => g.exercise.primaryMuscle === muscle);
  const isGoal = (r: ExerciseRecord) => (r.exercise.id === goal?.exercise.id ? 1 : 0);
  // El del ejercicio de la meta; sin meta, el del que más se hace.
  const main = records
    .filter((r) => r.exercise.primaryMuscle === muscle)
    .sort((a, b) => isGoal(b) - isGoal(a) || b.sessions - a.sessions || b.lastDate.localeCompare(a.lastDate))[0];
  // La lista trae la variante que más se hace; si la meta es con otra, se dice lo más pesado con esa.
  const other =
    goal && main?.variant.id !== goal.variant.id && goal.currentKg > 0 && !isAssisted(goal.variant) ? goal : null;
  return (
    <Panel>
      <RankPart muscle={muscle} ranks={ranks} today={today} />
      {other ? (
        <Line
          label={k.record}
          name={other.exercise.name}
          detail={other.variant.name}
          value={`${loadText(other.currentKg, other.variant.unit, t)} ${other.variant.unit}`}
        />
      ) : main ? (
        <Line
          label={k.record}
          name={main.exercise.name}
          detail={main.variant.name}
          value={`${bestText(main, t)}${main.heaviestKg > 0 ? ` × ${main.heaviestReps}` : ''}`}
        />
      ) : null}
      {goal ? <GoalLine view={goal} /> : null}
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.xs }}>
        {goal ? null : (
          <Half
            title={k.setGoal}
            onPress={() => router.push(main ? { pathname: '/meta', params: { variante: main.variant.id } } : '/meta')}
          />
        )}
        <Half title={t.body3d.exercises} label={t.body3d.exercisesLabel} onPress={onExercises} />
      </View>
    </Panel>
  );
}

/** En «Esta semana»: con qué se trabajó el músculo los últimos 7 días. */
export function WorkCard({
  muscle,
  work,
  exercises,
  onExercises,
}: {
  muscle: Muscle;
  work: Work;
  exercises: MuscleExercise[];
  onExercises: () => void;
}) {
  const c = useTheme();
  const t = useT();
  return (
    <Panel>
      <View style={{ gap: 2 }}>
        <Txt variant="heading">{t.labels.muscles[muscle]}</Txt>
        <Txt variant="small" muted>
          {t.body3d.sets(work.direct, work.support)}
        </Txt>
      </View>
      <View>
        {exercises.map((e) => (
          <View
            key={e.name}
            style={{
              minHeight: 54,
              paddingVertical: space.sm,
              borderTopWidth: 1,
              borderTopColor: c.border,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
            }}>
            <Txt style={{ flex: 1 }}>{e.name}</Txt>
            <Txt muted>{t.body3d.sets(e.sets, 0)}</Txt>
          </View>
        ))}
        <Txt variant="small" muted style={{ marginTop: space.xs }}>
          {t.body3d.lastDays}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Half title={t.body3d.exercises} label={t.body3d.exercisesLabel} onPress={onExercises} />
      </View>
    </Panel>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <Card style={{ marginTop: space.sm, paddingHorizontal: space.lg, paddingVertical: 18, gap: 14 }}>{children}</Card>
  );
}

function Half({ title, label, onPress }: { title: string; label?: string; onPress: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Button kind="filled" title={title} accessibilityLabel={label} onPress={onPress} />
    </View>
  );
}

function RankPart({ muscle, ranks, today }: Pick<Props, 'muscle' | 'ranks' | 'today'>) {
  const c = useTheme();
  const ranked = useRankColors();
  const t = useT();
  const k = t.ranks;
  const source = rankSource(muscle);
  const now = ranks.muscles?.[muscle] ?? null;
  const level = now ? RANKS.indexOf(now.rank) : 0;
  const next = now && !atTop(now) ? RANKS[level + 1] : null;
  const from = now?.source;
  const phrase =
    now &&
    (next
      ? [k.beats(beatsOf(now.score)), k.missing(BEATS[level + 1] - beatsOf(now.score), k.names[next])]
      : from === 'maquina' && !MACHINE_ONLY.includes(source)
        ? [k.machineTop(k.names[now.rank])]
        : [k.beats(beatsOf(now.score)), k.top]);
  const notes: string[] = [];
  if (source !== muscle) notes.push(k.joined(t.labels.muscles[source].toLowerCase()));
  const only = MACHINE_ONLY.includes(source);
  const examples = k.examples[source] ?? '';
  if (ranks.person && !now) notes.push(only ? k.noRankMachine(examples) : k.noRank(examples));
  if (from === 'estimado') notes.push(k.estimated);
  if (from === 'medida') notes.push(k.measured);
  if (from === 'maquina') notes.push(only ? k.machineOnly : k.machine(examples));
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <RankEmblem rank={now?.rank ?? null} size={72} />
        <View style={{ flex: 1 }}>
          <Txt variant="small" muted>
            {t.labels.muscles[muscle]}
          </Txt>
          <Txt
            variant="number"
            style={{ fontSize: 28, lineHeight: 32, letterSpacing: -0.5, color: now ? ranked.text[now.rank] : c.text }}>
            {now ? k.names[now.rank] : k.none}
          </Txt>
          {phrase ? (
            <Txt variant="small" style={{ color: c.textSoft, marginTop: 2 }}>
              {phrase.join(' ')}
            </Txt>
          ) : null}
        </View>
      </View>
      {now && ranks.person ? (
        <View>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: c.border, overflow: 'hidden' }}>
            <View
              style={{
                width: `${next ? Math.max(4, Math.round((now.score - level) * 100)) : 100}%`,
                height: '100%',
                borderRadius: 5,
                backgroundColor: RANK_TONES[now.rank].base,
              }}
            />
          </View>
          {next ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
              <Txt variant="small" muted style={{ fontSize: 13 }}>
                {k.names[now.rank]}
              </Txt>
              <Txt variant="small" muted style={{ fontSize: 13 }}>
                {k.names[next]}
              </Txt>
            </View>
          ) : null}
        </View>
      ) : null}
      {notes.map((n) => (
        <Txt key={n} variant="small" muted>
          {n}
        </Txt>
      ))}
      {now && ranks.person ? <NextLine now={now} ranks={ranks} today={today} /> : null}
      {now && ranks.person ? (
        <RankHistory key={muscle} reached={now.reached} lifts={ranks.lifts} today={today} />
      ) : null}
    </View>
  );
}

type NextProps = { now: MuscleRank; ranks: Extract<Ranks, { muscles: object }>; today: string };

function NextLine({ now, ranks, today }: NextProps) {
  const t = useT();
  const k = t.ranks;
  const step = nextStep(now, ranks.person, today);
  if (!step) return null;
  const { exerciseName, variantName, unit, increment } = ranks.lifts[step.variantId];
  // Hacia arriba, a una carga que se pueda poner de verdad.
  const load = Math.ceil(fromKg(step.weightKg, unit) / increment - 1e-6) * increment;
  return (
    <Line
      label={k.next(k.names[step.rank])}
      name={exerciseName}
      detail={variantName}
      value={
        step.weightKg === 0 ? k.targetReps(step.reps) : `${loadText(toKg(load, unit), unit, t)} ${unit} × ${step.reps}`
      }
    />
  );
}

function GoalLine({ view }: { view: GoalView }) {
  const t = useT();
  const { goal, variant, exercise, currentKg, reachedOn } = view;
  const w = (kg: number) => `${loadText(kg, variant.unit, t)} ${variant.unit}`;
  const target = isAssisted(variant) ? t.assisted.help(w(goal.targetKg)) : w(goal.targetKg);
  return (
    <Line
      label={t.ranks.goal}
      name={exercise.name}
      detail={reachedOn ? t.ranks.goalDone(variant.name) : t.ranks.goalOf(variant.name, w(currentKg))}
      value={target}
    />
  );
}

/** Qué es, con qué ejercicio, y el dato a la derecha. */
function Line({ label, name, detail, value }: { label: string; name: string; detail: string; value: string }) {
  const c = useTheme();
  return (
    <View
      style={{
        paddingTop: space.md,
        borderTopWidth: 1,
        borderTopColor: c.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
      }}>
      <View style={{ flex: 1 }}>
        <Txt variant="small" muted>
          {label}
        </Txt>
        <Txt style={{ fontWeight: '600' }}>{name}</Txt>
        <Txt variant="small" muted>
          {detail}
        </Txt>
      </View>
      <Txt variant="subheading" style={{ maxWidth: '45%', textAlign: 'right' }}>
        {value}
      </Txt>
    </View>
  );
}
