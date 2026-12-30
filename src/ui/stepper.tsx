// Números que se suben y bajan de a uno (series, repeticiones, descanso) y la elección del esfuerzo.
import type { ReactNode } from 'react';
import { View } from 'react-native';

import {
  EFFORT_CHOICES,
  type Effort,
  type RepRange,
  formatReps,
  sameEffort,
  withRepsMax,
  withRepsMin,
} from '@/domain/routine';
import { formatClock } from '@/domain/rest';
import { TIME_STEP } from '@/domain/timed';
import { useT } from '@/i18n';
import { space } from '@/theme';
import { IconButton, Txt } from '@/ui/primitives';
import { Segments } from '@/ui/segments';

/** `row`: solo, tan ancho como lo que lo contiene. `half`: dos por fila. `tall`: tres por fila, con los botones debajo. `big`: el número grande bajo su nombre. */
type Layout = 'row' | 'half' | 'tall' | 'big';

export function Stepper({
  label,
  value,
  layout = 'row',
  faint,
  unit,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  layout?: Layout;
  /** Con `big`: todavía no es un valor, como «Sin este tramo». */
  faint?: boolean;
  /** Con `big`: en qué se mide, junto a los botones. */
  unit?: ReactNode;
  onMinus: () => void;
  onPlus: () => void;
}) {
  const k = useT().today.edit;
  const tall = layout === 'tall';
  // Un tiempo («2:00», «10:00») ocupa más que un número: se achica para que quepa junto a sus botones.
  const size = value.length > 4 ? 17 : value.length > 2 ? 20 : 22;
  const buttons = (
    <View style={{ flexDirection: 'row', gap: space.xs }}>
      <IconButton icon="remove" label={k.less(label)} onPress={onMinus} filled size={20} grow={tall} />
      <IconButton icon="add" label={k.more(label)} onPress={onPlus} filled size={20} grow={tall} />
    </View>
  );
  if (layout === 'big') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Txt variant="small" muted>
            {label}
          </Txt>
          {faint ? (
            <Txt variant="subheading" muted style={{ lineHeight: 30, fontWeight: '400' }}>
              {value}
            </Txt>
          ) : (
            <Txt variant="number" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 24, lineHeight: 30 }}>
              {value}
            </Txt>
          )}
        </View>
        {unit}
        {buttons}
      </View>
    );
  }
  return (
    <View style={layout === 'half' ? { flexBasis: '45%', flexGrow: 1, maxWidth: '48.6%' } : tall ? { flex: 1 } : null}>
      <Txt variant="small" muted>
        {label}
      </Txt>
      {tall ? (
        <>
          <Txt variant="number" style={{ marginTop: 2, marginBottom: space.sm }}>
            {value}
          </Txt>
          {buttons}
        </>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt
            variant="heading"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontSize: size, lineHeight: 28, flexShrink: 1 }}>
            {value}
          </Txt>
          {buttons}
        </View>
      )}
    </View>
  );
}

/** El rango de repeticiones (o de tiempo), cada lado por aparte. Al mover el izquierdo, el derecho se acomoda solo. */
export function RepsSteppers({
  range,
  layout,
  timed = false,
  onChange,
}: {
  range: RepRange;
  /** El rango es un tiempo en segundos. */
  timed?: boolean;
  layout: Layout;
  onChange: (next: RepRange) => void;
}) {
  const k = useT().today.change;
  const change = (next: RepRange) => {
    if (next.repsMin !== range.repsMin || next.repsMax !== range.repsMax) onChange(next);
  };
  const step = timed ? TIME_STEP : 1;
  const shown = (n: number) => (timed ? formatClock(n) : `${n}`);
  const from = (d: number) => change(withRepsMin(range, range.repsMin + d * step, timed));
  const to = (d: number) => change(withRepsMax(range, range.repsMax + d * step));
  return (
    <>
      <Stepper
        layout={layout}
        label={timed ? k.timeFrom : k.repsFrom}
        value={shown(range.repsMin)}
        onMinus={() => from(-1)}
        onPlus={() => from(1)}
      />
      <Stepper
        layout={layout}
        label={timed ? k.timeTo : k.repsTo}
        value={shown(range.repsMax)}
        onMinus={() => to(-1)}
        onPlus={() => to(1)}
      />
    </>
  );
}

/** Hasta dónde llega cada serie: al fallo o cuántas repeticiones quedan sin hacer. */
export function EffortPicker({ value, onChange }: { value: Effort; onChange: (effort: Effort) => void }) {
  const t = useT();
  const options = EFFORT_CHOICES.map((e, i) => ({
    value: String(i),
    label: e.kind === 'fallo' ? t.common.failure : formatReps(e.min, e.max),
  }));
  const chosen = EFFORT_CHOICES.findIndex((e) => sameEffort(e, value));
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="small" muted>
        {t.today.change.effort}
      </Txt>
      <Segments
        options={options}
        value={chosen < 0 ? null : String(chosen)}
        onChange={(i) => onChange(EFFORT_CHOICES[Number(i)])}
      />
    </View>
  );
}
