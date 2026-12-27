// Piezas de la pantalla Editar día: el editor de cada ejercicio y la elección del día de la semana.
import { View } from 'react-native';

import { useT } from '@/i18n';
import { REST_STEP_SEC, clampRest, formatClock, restFor } from '@/domain/rest';
import { type ScheduledExercise, WEEKDAYS, type Weekday, endsDropping, isTimed } from '@/domain/routine';
import { space } from '@/theme';
import { EditTiles } from '@/ui/edit-block';
import { Segments } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';
import { EffortPicker, RepsSteppers, Stepper } from '@/ui/stepper';

type Patch = Partial<Omit<ScheduledExercise, 'id'>>;

export function WeekdayPicker({ value, onChange }: { value: Weekday | null; onChange: (w: Weekday) => void }) {
  const t = useT();
  return (
    <Segments
      options={WEEKDAYS.map((w) => ({ value: String(w), label: t.common.weekdaysShort[w] }))}
      value={value === null ? null : String(value)}
      onChange={(w) => onChange(Number(w) as Weekday)}
    />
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
  const stepRest = (d: number) => onChange({ restSec: clampRest(restFor(ex) + d * REST_STEP_SEC) });
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, rowGap: 16 }}>
        <Stepper
          layout="half"
          label={t.today.change.sets}
          value={String(ex.sets)}
          onMinus={() => ex.sets > 1 && onChange({ sets: ex.sets - 1 })}
          onPlus={() => onChange({ sets: ex.sets + 1 })}
        />
        <RepsSteppers layout="half" range={ex} timed={isTimed(ex)} onChange={onChange} />
        {inPair === 'primero' ? null : (
          <Stepper
            layout="half"
            label={inPair ? t.week.editDay.pairRest : t.week.editDay.rest}
            value={formatClock(restFor(ex))}
            onMinus={() => stepRest(-1)}
            onPlus={() => stepRest(1)}
          />
        )}
      </View>
      {isTimed(ex) ? null : (
        <>
          <EffortPicker value={ex.effort} onChange={(effort) => onChange({ effort })} />
          <SwitchRow
            title={t.drops.toggle}
            detail={t.drops.toggleNote}
            value={endsDropping(ex)}
            onChange={(on) => onChange({ dropLast: on || undefined })}
          />
        </>
      )}
      <EditTiles onPair={inPair ? undefined : onPair} onReplace={onReplace} onRemove={onRemove} />
    </>
  );
}
