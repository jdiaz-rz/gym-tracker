// En la hoja de un ejercicio: lo que toca hoy (series × repeticiones · esfuerzo) y cambiarlo solo para hoy.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import {
  EFFORT_CHOICES,
  type Effort,
  type RepRange,
  type ScheduledExercise,
  formatEffort,
  formatReps,
  formatRestOf,
  formatSetsReps,
  sameEffort,
} from '@/domain/routine';
import type { TodayItem } from '@/domain/today';
import type { Dict } from '@/i18n/es';
import { space } from '@/theme';
import { Icon } from '@/ui/icon';
import { Card, Chip, Txt } from '@/ui/primitives';
import { RepsStepper, Stepper } from '@/ui/today-editor';

type Patch = Partial<Omit<TodayItem, 'id'>>;

export function planText(ex: Pick<ScheduledExercise, 'sets' | 'repsMin' | 'repsMax' | 'effort'>, t: Dict): string {
  return `${formatSetsReps(ex)} · ${formatEffort(ex.effort, t)}`;
}

export function TodayPlanLine({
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
  const setReps = (range: RepRange) => onChange(range, k.repsToday(name, formatReps(range.repsMin, range.repsMax)));
  const setEffort = (e: Effort) => {
    if (!sameEffort(e, ex.effort)) onChange({ effort: e }, k.effortToday(name, formatEffort(e, t)));
  };

  return (
    <View style={{ marginTop: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Txt variant="subheading" style={{ flex: 1 }}>
          {formatSetsReps(ex)}
          <Txt variant="subheading" muted style={{ fontWeight: '400' }}>
            , {lowerFirst(formatEffort(ex.effort, t))}
          </Txt>
        </Txt>
        <Pressable
          accessibilityRole="button"
          onPress={() => setOpen((v) => !v)}
          style={({ pressed }) => ({
            minHeight: 44,
            marginRight: -space.md,
            paddingHorizontal: space.md,
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            opacity: pressed ? 0.6 : 1,
          })}>
          <Icon name={open ? 'check' : 'edit'} size={20} />
          <Txt style={{ fontWeight: '600' }}>{open ? t.common.done : k.change}</Txt>
        </Pressable>
      </View>
      {changed ? (
        <Txt variant="small" muted>
          {k.changedOnly(routineText ?? '')}
        </Txt>
      ) : null}
      {open ? (
        <Card style={{ gap: space.md, marginTop: space.md, padding: space.lg }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            <Stepper label={k.sets} value={String(ex.sets)} onMinus={() => setSets(-1)} onPlus={() => setSets(1)} />
            <RepsStepper range={ex} onChange={setReps} />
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
        </Card>
      ) : null}
    </View>
  );
}

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
