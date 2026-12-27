// «Esta semana» en el cuerpo de Progreso: la tarjeta de un músculo con sus últimas semanas en barras, y la lista de
// todos con cómo van.
import { Pressable, View } from 'react-native';

import { MUSCLES, type Muscle } from '@/domain/anatomy';
import { dayMonth } from '@/domain/logging';
import { type MuscleWeek, SHOWN_WEEKS, type Works, fewSets, levelOf, readingOf, totalOf } from '@/domain/muscle-work';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Half, Panel } from '@/ui/muscle-card';
import { Txt } from '@/ui/primitives';
import { WorkSquare } from '@/ui/rank-list';
import { Fold } from '@/ui/rows';
import { WeekBars } from '@/ui/week-bars';

/** Series contadas, con las de apoyo a la mitad (9,5). El promedio va sin decimales. */
const count = (n: number, t: Dict) => String(Math.round(n * 2) / 2).replace('.', t.common.decimal);

export const weekName = (weeks: MuscleWeek[], at: number, t: Dict) =>
  at === weeks.length - 1 ? t.sports.log.week : t.sports.progress.weekOf(dayMonth(weeks[at].monday, t));

type Props = {
  weeks: MuscleWeek[];
  /** La semana que se ve. */
  at: number;
  /** Lo que pide la rutina esta semana. */
  planned: Works | null;
};

export function WorkCard({
  weeks,
  at,
  planned,
  muscle,
  hurt,
  onWeek,
  onExercises,
}: Props & {
  muscle: Muscle;
  /** Hay una molestia o indicación: no se sugiere hacer más. */
  hurt: boolean;
  onWeek: (monday: string) => void;
  onExercises: () => void;
}) {
  const c = useTheme();
  const t = useT();
  const k = t.body3d;
  const week = weeks[at];
  const { direct, support } = week.work[muscle];
  const exercises = week.exercises[muscle] ?? [];
  const reading = readingOf(weeks, at, muscle, planned);
  const phrase =
    reading === null
      ? null
      : reading.kind === 'rutina'
        ? reading.done >= reading.of
          ? k.planDone(count(reading.of, t))
          : k.planLeft(count(reading.done, t), count(reading.of, t))
        : reading.kind === 'curso'
          ? k.usual(Math.round(reading.usual))
          : reading.kind === 'cerrada'
            ? `${k.than[reading.than]} ${k.usual(Math.round(reading.usual))}`
            : k[reading.kind];
  const shown = weeks.slice(-SHOWN_WEEKS);
  const skipped = weeks.length - shown.length;
  return (
    <Panel>
      <View style={{ gap: 2 }}>
        <Txt variant="small" muted>
          {weekName(weeks, at, t)}
        </Txt>
        <Txt variant="heading">{t.labels.muscles[muscle]}</Txt>
        <Txt variant="small" muted>
          {support ? k.countAs(k.sets(direct, support), count(direct + support / 2, t)) : k.sets(direct, support)}
        </Txt>
        {phrase ? <Txt style={{ marginTop: space.xs, color: c.textSoft }}>{phrase}</Txt> : null}
        {fewSets(week, muscle) && !hurt ? (
          <Txt variant="small" muted style={{ marginTop: space.xs }}>
            {k.few}
          </Txt>
        ) : null}
      </View>
      <WeekBars
        bars={shown.map((w, i) => ({
          value: totalOf(w.work[muscle]),
          label: `${weekName(weeks, skipped + i, t)}: ${k.sets(w.work[muscle].direct, w.work[muscle].support)}`,
        }))}
        selected={at - skipped}
        onSelect={(i) => onWeek(shown[i].monday)}
        format={(v) => count(v, t)}
        from={dayMonth(shown[0].monday, t)}
        to={dayMonth(shown[shown.length - 1].monday, t)}
      />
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
            <Txt muted>{k.sets(e.sets, 0)}</Txt>
          </View>
        ))}
        <Txt variant="small" muted style={{ marginTop: exercises.length ? space.xs : 0 }}>
          {k.howCounted}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row' }}>
        <Half title={k.exercises} label={k.exercisesLabel} onPress={onExercises} />
      </View>
    </Panel>
  );
}

/** Todos los músculos, del que más series tuvo al que menos, con lo que piden o cómo van contra lo normal. */
export function WorkList({ weeks, at, planned, onSelect }: Props & { onSelect: (muscle: Muscle) => void }) {
  const t = useT();
  const k = t.body3d;
  const { work } = weeks[at];
  const side = (m: Muscle) => {
    const reading = readingOf(weeks, at, m, planned);
    if (reading?.kind === 'rutina') return k.ofPlan(count(reading.done, t), count(reading.of, t));
    return reading?.kind === 'cerrada' ? k.thanShort[reading.than] : '';
  };
  return (
    <Fold title={t.ranks.all}>
      {[...MUSCLES]
        .sort((a, b) => totalOf(work[b]) - totalOf(work[a]))
        .map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            onPress={() => onSelect(m)}
            style={({ pressed }) => ({
              minHeight: 54,
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              opacity: pressed ? 0.6 : 1,
            })}>
            <WorkSquare level={levelOf(work[m])} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontWeight: '600' }}>{t.labels.muscles[m]}</Txt>
              <Txt variant="small" muted>
                {k.sets(work[m].direct, work[m].support)}
              </Txt>
            </View>
            <Txt variant="small" style={{ fontWeight: '500' }}>
              {side(m)}
            </Txt>
          </Pressable>
        ))}
    </Fold>
  );
}
