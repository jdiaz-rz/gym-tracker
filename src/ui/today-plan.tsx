// En la hoja de un ejercicio: lo que toca hoy (series × repeticiones · esfuerzo) y cambiarlo solo para hoy.
import { useState } from 'react';
import { View } from 'react-native';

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
import { space, useTheme } from '@/theme';
import { Card, Chip, Txt } from '@/ui/primitives';
import { SmallButton, Stepper } from '@/ui/today-editor';

type Patch = Partial<Omit<TodayItem, 'id'>>;

export function planText(ex: Pick<ScheduledExercise, 'sets' | 'repsMin' | 'repsMax' | 'effort'>): string {
  return `${formatSetsReps(ex)} · ${formatEffort(ex.effort)}`;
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
  const routineText = routineEx ? `${planText(routineEx)} · descanso ${formatRestOf(routineEx)}` : null;
  const todayText = `${planText(ex)} · descanso ${formatRestOf(ex)}`;
  const changed = routineText !== null && routineText !== todayText;

  const setSets = (d: number) => {
    const sets = Math.max(1, done, ex.sets + d);
    if (sets !== ex.sets) onChange({ sets }, `${name}: ${sets} series hoy.`);
  };
  const shiftReps = (d: number) => {
    if (ex.repsMin + d < 1) return;
    onChange(
      { repsMin: ex.repsMin + d, repsMax: ex.repsMax + d },
      `${name}: ${formatReps(ex.repsMin + d, ex.repsMax + d)} repeticiones hoy.`,
    );
  };
  const setEffort = (e: Effort) => {
    if (!sameEffort(e, ex.effort)) onChange({ effort: e }, `${name}: ${formatEffort(e).toLowerCase()} hoy.`);
  };

  return (
    <Card style={{ marginTop: space.md, padding: space.md, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Txt variant="label" muted>
            Hoy
          </Txt>
          <Txt style={{ fontWeight: '700' }}>{planText(ex)}</Txt>
        </View>
        <SmallButton title={open ? 'Listo' : 'Cambiar'} onPress={() => setOpen((v) => !v)} />
      </View>
      {changed ? (
        <Txt variant="small" style={{ color: c.textFaint }}>
          Cambiado solo hoy. Tu rutina: {routineText}.
        </Txt>
      ) : null}
      {open ? (
        <View style={{ gap: space.md, marginTop: space.xs }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            <Stepper label="Series" value={String(ex.sets)} onMinus={() => setSets(-1)} onPlus={() => setSets(1)} />
            <Stepper
              label="Repeticiones"
              value={formatReps(ex.repsMin, ex.repsMax)}
              onMinus={() => shiftReps(-1)}
              onPlus={() => shiftReps(1)}
            />
          </View>
          <View style={{ gap: 4 }}>
            <Txt variant="small" muted>
              Esfuerzo
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {EFFORT_CHOICES.map((e) => (
                <Chip
                  key={formatEffort(e)}
                  label={formatEffort(e)}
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
