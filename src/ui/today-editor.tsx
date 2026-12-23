// Piezas de la pantalla Editar hoy: el editor de cada ejercicio y botones pequeños.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import type { DayProgress } from '@/db/session';
import type { CommitWhat } from '@/db/today';
import {
  type RepRange,
  type Routine,
  type ScheduledExercise,
  formatReps,
  withRepsMax,
  withRepsMin,
} from '@/domain/routine';
import { type TodayItem, hasChanges, removeItem, updateItem } from '@/domain/today';
import { radius, space, useTheme } from '@/theme';
import { Txt } from '@/ui/primitives';

export function ExerciseEditor({
  ex,
  item,
  items,
  routine,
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
  routine: Routine;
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
  const origin = ex.adhoc
    ? k.addedToday
    : !own
      ? k.borrowedFrom(routine.days.find((d) => d.exercises.some((e) => e.id === item.scheduledId))?.name ?? k.otherDay)
      : hasChanges(item)
        ? k.changedToday
        : null;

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
    <View style={{ gap: space.sm }}>
      <View>
        <Txt style={{ fontWeight: '700' }}>{name}</Txt>
        <Txt variant="small" muted>
          {[origin, done ? k.logged(done) : null].filter(Boolean).join(' · ') || ' '}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <Stepper
          label={t.today.change.sets}
          value={String(ex.sets)}
          onMinus={() => setSets(-1)}
          onPlus={() => setSets(1)}
        />
        <RepsStepper range={ex} onChange={setReps} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {onPair ? <SmallButton title={k.pair} disabled={done >= ex.sets} onPress={onPair} /> : null}
        <SmallButton title={k.replaceButton} disabled={done > 0} onPress={() => onReplace(item, name)} />
        <SmallButton
          title={k.remove}
          disabled={done > 0 || !canRemove}
          onPress={() =>
            onChange(
              removeItem(items, item.id),
              k.removed(name),
              own && item.scheduledId ? { kind: 'remove', scheduledId: item.scheduledId } : undefined,
            )
          }
        />
      </View>
    </View>
  );
}

export function Stepper({
  label,
  value,
  compact,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  /** Para números cortos: ocupa menos y caben dos en una línea. */
  compact?: boolean;
  onMinus: () => void;
  onPlus: () => void;
}) {
  const k = useT().today.edit;
  return (
    <View style={{ gap: 4 }}>
      <Txt variant="small" muted>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconButton icon="remove" label={k.less(label)} onPress={onMinus} boxed />
        <Txt
          style={{
            fontWeight: '800',
            minWidth: compact ? 28 : 52,
            textAlign: 'center',
            fontVariant: ['tabular-nums'],
          }}>
          {value}
        </Txt>
        <IconButton icon="add" label={k.more(label)} onPress={onPlus} boxed />
      </View>
    </View>
  );
}

/** El rango de repeticiones, cada lado por aparte. Al mover el izquierdo, el derecho se acomoda solo. */
export function RepsStepper({ range, onChange }: { range: RepRange; onChange: (next: RepRange) => void }) {
  const k = useT().today.change;
  const change = (next: RepRange) => {
    if (next.repsMin !== range.repsMin || next.repsMax !== range.repsMax) onChange(next);
  };
  const from = (d: number) => change(withRepsMin(range, range.repsMin + d));
  const to = (d: number) => change(withRepsMax(range, range.repsMax + d));
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <Stepper compact label={k.repsFrom} value={`${range.repsMin}`} onMinus={() => from(-1)} onPlus={() => from(1)} />
      <Stepper compact label={k.repsTo} value={`${range.repsMax}`} onMinus={() => to(-1)} onPlus={() => to(1)} />
    </View>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  disabled,
  boxed,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  boxed?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: radius.md,
        borderWidth: boxed ? 1 : 0,
        borderColor: c.border,
        backgroundColor: boxed ? c.surfaceRaised : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.3 : pressed ? 0.6 : 1,
      })}>
      <Ionicons name={icon} size={20} color={c.text} />
    </Pressable>
  );
}

export function SmallButton({
  title,
  label,
  onPress,
  disabled,
  accent,
}: {
  title: string;
  /** Nombre completo para el lector de pantalla, si el título solo no alcanza. */
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  accent?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 40,
        paddingHorizontal: space.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: accent ? c.accent : c.border,
        backgroundColor: accent ? c.accent : 'transparent',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.7 : 1,
      })}>
      <Txt variant="small" style={{ fontWeight: '700', color: accent ? c.onAccent : c.text }}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** ¿La partida es del día de hoy en la rutina (o agregada hoy)? Las sumadas de otro día no pasan a la rutina. */
export function isOwn(item: TodayItem, dayIds: string[]): boolean {
  return item.scheduledId === null || dayIds.includes(item.scheduledId);
}
