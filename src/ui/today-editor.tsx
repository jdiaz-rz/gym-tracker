// Lo que se puede cambiar de un ejercicio en Editar hoy, y lo que se lee de él sin abrirlo.
import { View } from 'react-native';

import type { DayProgress } from '@/db/session';
import type { CommitWhat } from '@/db/today';
import { type RepRange, type Routine, type ScheduledExercise, formatReps } from '@/domain/routine';
import { type TodayItem, hasChanges, removeItem, updateItem } from '@/domain/today';
import { useT } from '@/i18n';
import type { Dict } from '@/i18n/es';
import { space } from '@/theme';
import { EditTiles } from '@/ui/edit-block';
import { RepsSteppers, Stepper } from '@/ui/stepper';

/** "3 series, 6–10 reps", más de dónde salió si no viene igual de la rutina y cuántas series lleva. */
export function todayDetail(
  ex: ScheduledExercise,
  item: TodayItem | undefined,
  routine: Routine,
  dayIds: string[],
  progress: DayProgress | undefined,
  t: Dict,
): string {
  const k = t.today.edit;
  const done = progress?.[ex.id]?.done ?? 0;
  const origin = ex.adhoc
    ? k.addedToday
    : item && !isOwn(item, dayIds)
      ? k.borrowedFrom(routine.days.find((d) => d.exercises.some((e) => e.id === item.scheduledId))?.name ?? k.otherDay)
      : item && hasChanges(item)
        ? k.changedToday
        : null;
  return [setsRepsText(ex, t), origin?.toLowerCase(), done ? k.logged(done) : null].filter(Boolean).join(', ');
}

export function setsRepsText(ex: Pick<ScheduledExercise, 'sets' | 'repsMin' | 'repsMax'>, t: Dict): string {
  return `${t.common.sets(ex.sets)}, ${t.common.reps(formatReps(ex.repsMin, ex.repsMax))}`;
}

export function ExerciseEditor({
  ex,
  item,
  items,
  dayIds,
  progress,
  canRemove,
  onChange,
  onReplace,
  onPair,
}: {
  ex: ScheduledExercise;
  item: TodayItem;
  items: TodayItem[];
  dayIds: string[];
  progress: DayProgress | undefined;
  canRemove: boolean;
  onChange: (next: TodayItem[], text: string, what?: CommitWhat) => void;
  onReplace: (item: TodayItem, name: string) => void;
  /** Buscarle pareja; no hay si ya va en biserie. */
  onPair?: () => void;
}) {
  const t = useT();
  const k = t.today.edit;
  const done = progress?.[ex.id]?.done ?? 0;
  const name = ex.options.map((o) => o.exerciseName).join(' / ');
  const own = isOwn(item, dayIds);
  const what: CommitWhat | undefined = own ? { kind: 'item', itemId: item.id } : undefined;

  const setSets = (d: number) => {
    const sets = Math.max(1, done, ex.sets + d);
    if (sets !== ex.sets) onChange(updateItem(items, item.id, { sets }), t.today.change.setsToday(name, sets), what);
  };
  const setReps = (range: RepRange) =>
    onChange(
      updateItem(items, item.id, range),
      t.today.change.repsToday(name, formatReps(range.repsMin, range.repsMax)),
      what,
    );

  return (
    <>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Stepper
          layout="tall"
          label={t.today.change.sets}
          value={String(ex.sets)}
          onMinus={() => setSets(-1)}
          onPlus={() => setSets(1)}
        />
        <RepsSteppers layout="tall" range={ex} onChange={setReps} />
      </View>
      <EditTiles
        onPair={onPair}
        pairOff={done >= ex.sets}
        onReplace={() => onReplace(item, name)}
        replaceOff={done > 0}
        onRemove={() =>
          onChange(
            removeItem(items, item.id),
            k.removed(name),
            own && item.scheduledId ? { kind: 'remove', scheduledId: item.scheduledId } : undefined,
          )
        }
        removeOff={done > 0 || !canRemove}
      />
    </>
  );
}

/** ¿La partida es del día de hoy en la rutina (o agregada hoy)? Las sumadas de otro día no pasan a la rutina. */
export function isOwn(item: TodayItem, dayIds: string[]): boolean {
  return item.scheduledId === null || dayIds.includes(item.scheduledId);
}
