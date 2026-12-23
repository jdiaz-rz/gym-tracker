// Tarjeta de un músculo en Progreso: sus series, si va más fuerte y el récord del ejercicio que más se hace.
import { View } from 'react-native';

import { useT } from '@/i18n';
import type { MuscleWork } from '@/db/muscle-work';
import type { ExerciseRecord } from '@/db/progress';
import type { Muscle } from '@/domain/anatomy';
import { trendOf } from '@/domain/muscle-work';
import { space } from '@/theme';
import { Button, Card, Txt } from '@/ui/primitives';
import { bestText } from '@/ui/record-text';

export function MuscleCard({
  muscle,
  work,
  records,
  onExercises,
}: {
  muscle: Muscle;
  work: MuscleWork;
  records: ExerciseRecord[];
  onExercises: () => void;
}) {
  const t = useT();
  const k = t.body3d;
  const main = records
    .filter((r) => r.exercise.primaryMuscle === muscle)
    .sort((a, b) => b.sessions - a.sessions || b.lastDate.localeCompare(a.lastDate))[0];
  const change =
    work.change === null ? k.noChange : k.trend[trendOf(work.change)](Math.round(Math.abs(work.change) * 100));
  return (
    <Card>
      <View style={{ padding: space.lg, gap: space.md }}>
        <Txt variant="heading">{t.labels.muscles[muscle]}</Txt>
        <Line label={k.lastDays} value={k.sets(work.direct, work.support)} />
        <Line label={k.strength} value={change} />
        {main ? <Line label={k.mostDone} value={`${main.exercise.name} · ${bestText(main, t)}`} /> : null}
        <Button kind="secondary" title={k.exercises} onPress={onExercises} />
      </View>
    </Card>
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
