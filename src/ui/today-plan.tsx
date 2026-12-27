// En la hoja de un ejercicio: lo que toca hoy (series × repeticiones · esfuerzo) y cambiarlo solo para hoy.
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import {
  type Effort,
  type RepRange,
  type ScheduledExercise,
  effortLine,
  endsDropping,
  formatEffort,
  formatRestOf,
  formatSetsReps,
  isTimed,
  rangeToday,
  sameEffort,
} from '@/domain/routine';
import type { TodayItem } from '@/domain/today';
import type { Dict } from '@/i18n/es';
import { space, useTheme } from '@/theme';
import { FocusBox, FocusPanel } from '@/ui/focus';
import { Icon } from '@/ui/icon';
import { CARD_BLEED, Txt } from '@/ui/primitives';
import { SwitchRow } from '@/ui/rows';
import { EffortPicker, RepsSteppers, Stepper } from '@/ui/stepper';

type Patch = Partial<Omit<TodayItem, 'id'>>;

export function planText(ex: ScheduledExercise, t: Dict): string {
  return [formatSetsReps(ex), effortLine(ex, t), endsDropping(ex) && t.drops.line].filter(Boolean).join(', ');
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
  const c = useTheme();
  const t = useT();
  const k = t.today.change;
  const routineText = routineEx ? `${planText(routineEx, t)}, ${k.rest(formatRestOf(routineEx, t))}` : null;
  const todayText = `${planText(ex, t)}, ${k.rest(formatRestOf(ex, t))}`;
  const changed = routineText !== null && routineText !== todayText;

  const setSets = (d: number) => {
    const sets = Math.max(1, done, ex.sets + d);
    if (sets !== ex.sets) onChange({ sets }, k.setsToday(name, sets));
  };
  const setReps = (range: RepRange) => onChange(range, rangeToday(name, range, isTimed(ex), t));
  const setEffort = (e: Effort) => {
    if (!sameEffort(e, ex.effort)) onChange({ effort: e }, k.effortToday(name, formatEffort(e, t)));
  };

  const head = (
    <View
      style={[
        { flexDirection: 'row', alignItems: 'center', gap: space.sm },
        open ? { paddingVertical: 6, paddingLeft: space.lg, paddingRight: 6 } : null,
      ]}>
      <Txt variant="subheading" style={{ flex: 1, color: open ? c.onAccent : c.text }}>
        {formatSetsReps(ex)}
        <Txt variant="subheading" style={{ fontWeight: '400', color: open ? c.onAccentMuted : c.textMuted }}>
          {effortLine(ex, t) ? `, ${effortLine(ex, t)}` : ''}
          {endsDropping(ex) ? `, ${t.drops.line}` : ''}
        </Txt>
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((v) => !v)}
        style={({ pressed }) => ({
          minHeight: open ? 48 : 44,
          marginRight: open ? 0 : -space.md,
          paddingHorizontal: open ? 14 : space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.sm,
          opacity: pressed ? 0.6 : 1,
        })}>
        <Icon name={open ? 'check' : 'edit'} size={20} color={open ? c.onAccent : undefined} mono={open} />
        <Txt style={{ fontWeight: '600', color: open ? c.onAccent : c.text }}>{open ? t.common.done : k.change}</Txt>
      </Pressable>
    </View>
  );
  const note = changed ? (
    <Txt variant="small" muted>
      {k.changedOnly(routineText ?? '')}
    </Txt>
  ) : null;

  if (!open) {
    return (
      <View style={{ marginTop: space.sm }}>
        {head}
        {note}
      </View>
    );
  }
  return (
    <View style={{ marginTop: 14, gap: space.sm }}>
      <View style={{ marginHorizontal: -CARD_BLEED }}>
        <FocusBox on alone>
          {head}
          <FocusPanel alone gap={18}>
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Stepper
                layout="tall"
                label={k.sets}
                value={String(ex.sets)}
                onMinus={() => setSets(-1)}
                onPlus={() => setSets(1)}
              />
              <RepsSteppers layout="tall" range={ex} timed={isTimed(ex)} onChange={setReps} />
            </View>
            {isTimed(ex) ? null : (
              <>
                <EffortPicker value={ex.effort} onChange={setEffort} />
                <SwitchRow
                  title={t.drops.toggle}
                  detail={t.drops.toggleNote}
                  value={endsDropping(ex)}
                  onChange={(on) => onChange({ dropLast: on }, (on ? t.drops.onToday : t.drops.offToday)(name))}
                />
              </>
            )}
          </FocusPanel>
        </FocusBox>
      </View>
      {note}
    </View>
  );
}
