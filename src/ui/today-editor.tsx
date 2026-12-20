// Piezas de la pantalla Editar hoy: el editor de cada ejercicio y botones pequeños.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

import type { DayProgress } from '@/db/session';
import type { CommitWhat } from '@/db/today';
import { type Routine, type ScheduledExercise, formatReps } from '@/domain/routine';
import { type TodayItem, removeItem, updateItem } from '@/domain/today';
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
}) {
  const done = progress?.[ex.id]?.done ?? 0;
  const name = ex.options.map((o) => o.exerciseName).join(' / ');
  const own = isOwn(item, dayIds);
  const what: CommitWhat | undefined = own ? { kind: 'item', itemId: item.id } : undefined;
  const origin = ex.adhoc
    ? 'Agregado hoy'
    : !own
      ? `Sumado de ${routine.days.find((d) => d.exercises.some((e) => e.id === item.scheduledId))?.name ?? 'otro día'}`
      : item.exerciseId || item.sets !== null || item.repsMin !== null
        ? 'Cambiado hoy'
        : null;

  const setSets = (d: number) => {
    const sets = Math.max(1, done, ex.sets + d);
    if (sets !== ex.sets) onChange(updateItem(items, item.id, { sets }), `${name}: ${sets} series hoy.`, what);
  };
  const shiftReps = (d: number) => {
    if (ex.repsMin + d < 1) return;
    const repsMin = ex.repsMin + d;
    const repsMax = ex.repsMax + d;
    onChange(
      updateItem(items, item.id, { repsMin, repsMax }),
      `${name}: ${formatReps(repsMin, repsMax)} repeticiones hoy.`,
      what,
    );
  };

  return (
    <View style={{ gap: space.sm }}>
      <View>
        <Txt style={{ fontWeight: '700' }}>{name}</Txt>
        <Txt variant="small" muted>
          {[origin, done ? `${done} ${done === 1 ? 'serie anotada' : 'series anotadas'}` : null]
            .filter(Boolean)
            .join(' · ') || ' '}
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
        <Stepper label="Series" value={String(ex.sets)} onMinus={() => setSets(-1)} onPlus={() => setSets(1)} />
        <Stepper
          label="Repeticiones"
          value={formatReps(ex.repsMin, ex.repsMax)}
          onMinus={() => shiftReps(-1)}
          onPlus={() => shiftReps(1)}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <SmallButton title="Cambiar por otro" disabled={done > 0} onPress={() => onReplace(item, name)} />
        <SmallButton
          title="Quitar"
          disabled={done > 0 || !canRemove}
          onPress={() =>
            onChange(
              removeItem(items, item.id),
              `${name} quitado hoy.`,
              own && item.scheduledId ? { kind: 'remove', scheduledId: item.scheduledId } : undefined,
            )
          }
        />
      </View>
    </View>
  );
}

function Stepper({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={{ gap: 4 }}>
      <Txt variant="small" muted>
        {label}
      </Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconButton icon="remove" label={`Menos ${label.toLowerCase()}`} onPress={onMinus} boxed />
        <Txt style={{ fontWeight: '800', minWidth: 52, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
          {value}
        </Txt>
        <IconButton icon="add" label={`Más ${label.toLowerCase()}`} onPress={onPlus} boxed />
      </View>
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
  onPress,
  disabled,
  accent,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  accent?: boolean;
}) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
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
