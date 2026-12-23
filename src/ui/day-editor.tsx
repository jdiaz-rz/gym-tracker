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
  formatRestOf,
  sameEffort,
} from '@/domain/routine';
import { space } from '@/theme';
import { Chip, Txt } from '@/ui/primitives';
import { RepsStepper, SmallButton, Stepper } from '@/ui/today-editor';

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
  inPair,
  onChange,
  onReplace,
  onPair,
  onRemove,
}: {
  ex: ScheduledExercise;
  /** Lugar en la biserie, si va en una: el descanso es uno solo y se pone en el segundo. */
  inPair?: 'primero' | 'segundo';
  onChange: (patch: Patch) => void;
  onReplace: () => void;
  /** Buscarle pareja; solo si no va ya en biserie. */
  onPair: () => void;
  onRemove: () => void;
}) {
  const t = useT();
  const name = ex.options.map((o) => o.exerciseName).join(t.week.editDay.or);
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
        <RepsStepper range={ex} onChange={onChange} />
        {inPair === 'primero' ? null : (
          <Stepper
            label={inPair ? t.week.editDay.pairRest : t.week.editDay.rest}
            value={formatRestOf(ex, t)}
            onMinus={() => stepRest(-1)}
            onPlus={() => stepRest(1)}
          />
        )}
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
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {inPair ? null : <SmallButton title={t.today.edit.pair} onPress={onPair} />}
        <SmallButton title={t.today.edit.replaceButton} onPress={onReplace} />
        <SmallButton title={t.today.edit.remove} onPress={onRemove} />
      </View>
    </View>
  );
}
