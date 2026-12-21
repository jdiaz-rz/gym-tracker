// Piezas de la pantalla Editar día: el editor de cada ejercicio y la elección del día de la semana.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { REST_STEP_SEC, clampRest, restFor } from '@/domain/rest';
import {
  EFFORT_CHOICES,
  type ScheduledExercise,
  WEEKDAYS,
  type Weekday,
  formatEffort,
  formatReps,
  formatRestOf,
  sameEffort,
} from '@/domain/routine';
import { space } from '@/theme';
import { Chip, Txt } from '@/ui/primitives';
import { SmallButton, Stepper } from '@/ui/today-editor';

type Patch = Partial<Omit<ScheduledExercise, 'id'>>;

export function WeekdayPicker({ value, onChange }: { value: Weekday | null; onChange: (w: Weekday) => void }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {WEEKDAYS.map((w) => (
        <Chip key={w} label={t.common.weekdaysShort[w]} selected={value === w} onPress={() => onChange(w)} />
      ))}
    </View>
  );
}

export function DraftExerciseEditor({
  ex,
  onChange,
  onReplace,
  onRemove,
}: {
  ex: ScheduledExercise;
  onChange: (patch: Patch) => void;
  onReplace: () => void;
  onRemove: () => void;
}) {
  const t = useT();
  const name = ex.options.map((o) => o.exerciseName).join(t.week.editDay.or);
  const shiftReps = (d: number) => {
    if (ex.repsMin + d >= 1) onChange({ repsMin: ex.repsMin + d, repsMax: ex.repsMax + d });
  };
  const stepRest = (d: number) => onChange({ restSec: clampRest(restFor(ex) + d * REST_STEP_SEC) });

  return (
    <View style={{ gap: space.sm }}>
      <Txt style={{ fontWeight: '700' }}>{name}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <Stepper
          label={t.today.change.sets}
          value={String(ex.sets)}
          onMinus={() => ex.sets > 1 && onChange({ sets: ex.sets - 1 })}
          onPlus={() => onChange({ sets: ex.sets + 1 })}
        />
        <Stepper
          label={t.today.change.reps}
          value={formatReps(ex.repsMin, ex.repsMax)}
          onMinus={() => shiftReps(-1)}
          onPlus={() => shiftReps(1)}
        />
        <Stepper
          label={t.week.editDay.rest}
          value={formatRestOf(ex, t)}
          onMinus={() => stepRest(-1)}
          onPlus={() => stepRest(1)}
        />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {EFFORT_CHOICES.map((e) => (
          <Chip
            key={formatEffort(e, t)}
            label={formatEffort(e, t)}
            selected={sameEffort(e, ex.effort)}
            onPress={() => onChange({ effort: e })}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton title={t.today.edit.replaceButton} onPress={onReplace} />
        <SmallButton title={t.today.edit.remove} onPress={onRemove} />
      </View>
    </View>
  );
}
