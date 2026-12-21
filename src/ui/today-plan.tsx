// En la hoja de un ejercicio: lo que toca hoy (series × repeticiones · esfuerzo) y cambiarlo solo para hoy.
import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import {
  EFFORT_CHOICES,
  type Effort,
  type ScheduledExercise,
  formatEffort,
  formatReps,
  formatRestOf,
  formatSetsReps,
  sameEffort,
} from '@/domain/routine';
import type { TodayItem } from '@/domain/today';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { Card, Chip, Txt } from '@/ui/primitives';
import { SmallButton, Stepper } from '@/ui/today-editor';

type Patch = Partial<Omit<TodayItem, 'id'>>;

export function planText(ex: Pick<ScheduledExercise, 'sets' | 'repsMin' | 'repsMax' | 'effort'>, t: Dict): string {
  return `${formatSetsReps(ex)} · ${formatEffort(ex.effort, t)}`;
}

export function TodayPlanCard({
  ex,
  name,
  routineEx,
  done,
  onChange,
}: {
  ex: ScheduledExercise;
  name: string;
  /** El mismo ejercicio como está en la rutina (para mostrar qué cambió hoy); undefined si se agregó hoy. */
  routineEx: ScheduledExercise | undefined;
  /** Series ya anotadas hoy: no se puede bajar de ahí. */
  done: number;
  onChange: (patch: Patch, text: string) => void;
}) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const t = useT();
  const k = t.today.change;
  const routineText = routineEx ? `${planText(routineEx, t)} · ${k.rest(formatRestOf(routineEx, t))}` : null;
  const todayText = `${planText(ex, t)} · ${k.rest(formatRestOf(ex, t))}`;
  const changed = routineText !== null && routineText !== todayText;

  const setSets = (d: number) => {
    const sets = Math.max(1, done, ex.sets + d);
    if (sets !== ex.sets) onChange({ sets }, k.setsToday(name, sets));
  };
  const shiftReps = (d: number) => {
    if (ex.repsMin + d < 1) return;
    onChange(
      { repsMin: ex.repsMin + d, repsMax: ex.repsMax + d },
      k.repsToday(name, formatReps(ex.repsMin + d, ex.repsMax + d)),
    );
  };
  const setEffort = (e: Effort) => {
    if (!sameEffort(e, ex.effort)) onChange({ effort: e }, k.effortToday(name, formatEffort(e, t)));
  };

  return (
    <Card style={{ marginTop: space.md, padding: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Txt variant="label" muted>
            {k.today}
          </Txt>
          <Txt style={{ fontWeight: '700' }}>{planText(ex, t)}</Txt>
        </View>
        <SmallButton title={open ? t.common.done : k.change} onPress={() => setOpen((v) => !v)} />
      </View>
      {changed ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          {k.changedOnly(routineText ?? '')}
        </Txt>
      ) : null}
      {open ? (
        <View style={{ gap: space.md, marginTop: space.xs }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            <Stepper label={k.sets} value={String(ex.sets)} onMinus={() => setSets(-1)} onPlus={() => setSets(1)} />
            <Stepper
              label={k.reps}
              value={formatReps(ex.repsMin, ex.repsMax)}
              onMinus={() => shiftReps(-1)}
              onPlus={() => shiftReps(1)}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Txt variant="small" muted>
              {k.effort}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {EFFORT_CHOICES.map((e) => (
                <Chip
                  key={formatEffort(e, t)}
                  label={formatEffort(e, t)}
                  selected={sameEffort(e, ex.effort)}
                  onPress={() => setEffort(e)}
                />
              ))}
            </View>
          </View>
        </View>
      ) : null}
    </Card>
  );
}
