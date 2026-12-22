// Lista de ejercicios programados de un día de rutina, agrupando las biseries.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { getActiveRoutine } from '@/db/routine';
import { type DayProgress, getDayProgress } from '@/db/session';
import { localDate } from '@/domain/logging';
import {
  type Block,
  type Routine,
  type RoutineDay,
  type ScheduledExercise,
  formatEffort,
  formatRestOf,
  formatSetsReps,
  proposedOption,
  toBlocks,
} from '@/domain/routine';
import type { ExerciseFlag } from '@/domain/discomfort';
import type { Dict } from '@/i18n/es';
import { radius, space, touch, useTheme } from '@/theme';
import { flagLine } from '@/ui/discomfort-ui';
import { Card, Txt } from '@/ui/primitives';

/** Rutina activa, recargada cada vez que la pantalla gana el foco. `undefined` mientras carga. */
export function useActiveRoutine(): Routine | null | undefined {
  const db = useSQLiteContext();
  const [routine, setRoutine] = useState<Routine | null | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      getActiveRoutine(db).then(setRoutine);
    }, [db]),
  );
  return routine;
}

/** Progreso de hoy en ese día de rutina, recargado al volver a la pantalla. */
export function useDayProgress(day: RoutineDay | null): DayProgress | undefined {
  const db = useSQLiteContext();
  const [progress, setProgress] = useState<DayProgress | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      if (!day) return;
      let alive = true;
      getDayProgress(db, day, localDate(new Date())).then((p) => alive && setProgress(p));
      return () => {
        alive = false;
      };
    }, [db, day]),
  );
  return progress;
}

export function daySummary(day: RoutineDay, t: Dict): string {
  const sets = day.exercises.reduce((n, e) => n + e.sets, 0);
  return `${t.common.exercises(day.exercises.length)} · ${t.common.sets(sets)}`;
}

type Open = (ex: ScheduledExercise, exerciseId: string) => void;

const openCatalog: Open = (_, exerciseId) => router.push({ pathname: '/ejercicio/[id]', params: { id: exerciseId } });

/**
 * Lista de un día. Con `progress` (pantalla Hoy) muestra las series hechas y el ejercicio elegido;
 * `onOpen` decide qué abre cada fila (por defecto, la ficha del ejercicio).
 */
export function DayPlan({
  day,
  progress,
  flags,
  below,
  onOpen = openCatalog,
}: {
  day: RoutineDay;
  progress?: DayProgress;
  /** Avisos por molestias o indicaciones, por ejercicio. */
  flags?: Record<string, ExerciseFlag>;
  /** Lo que va debajo de un ejercicio (p. ej. series sin guardar). */
  below?: (ex: ScheduledExercise) => ReactNode;
  onOpen?: Open;
}) {
  const blocks = toBlocks(day.exercises);
  // Número del primer ejercicio de cada bloque (la numeración sigue a través de las biseries).
  const starts = blocks.map((_, i) => 1 + blocks.slice(0, i).reduce((sum, b) => sum + b.items.length, 0));
  return (
    <View style={{ gap: space.md }}>
      {blocks.map((b, i) => (
        <BlockCard
          key={b.items[0].id}
          block={b}
          start={starts[i]}
          progress={progress}
          flags={flags}
          below={below}
          onOpen={onOpen}
        />
      ))}
    </View>
  );
}

function BlockCard({
  block,
  start,
  progress,
  flags,
  below,
  onOpen,
}: {
  block: Block;
  start: number;
  progress?: DayProgress;
  flags?: Record<string, ExerciseFlag>;
  below?: (ex: ScheduledExercise) => ReactNode;
  onOpen: Open;
}) {
  const t = useT();
  const last = block.items[block.items.length - 1];
  const biserie = block.kind === 'biserie';
  return (
    <Card style={{ paddingVertical: space.sm }}>
      {biserie ? (
        <Txt variant="label" muted style={{ paddingHorizontal: space.lg, paddingTop: space.sm }}>
          {t.today.plan.biserie}
        </Txt>
      ) : null}
      {block.items.map((ex, i) => (
        <View key={ex.id}>
          <ExerciseRow
            ex={ex}
            number={start + i}
            showRest={!biserie}
            progress={progress?.[ex.id]}
            flags={flags}
            onOpen={onOpen}
          />
          {below?.(ex)}
        </View>
      ))}
      {biserie ? (
        <Txt variant="small" muted style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
          {t.today.plan.restAfterBiserie(formatRestOf(last, t))}
        </Txt>
      ) : null}
    </Card>
  );
}

function ExerciseRow({
  ex,
  number,
  showRest,
  progress,
  flags,
  onOpen,
}: {
  ex: ScheduledExercise;
  number: number;
  showRest: boolean;
  progress?: { done: number; exerciseId: string };
  flags?: Record<string, ExerciseFlag>;
  onOpen: Open;
}) {
  const c = useTheme();
  const t = useT();
  const p = t.today.plan;
  const current = ex.options.find((o) => o.exerciseId === progress?.exerciseId) ?? proposedOption(ex);
  const flag = flags?.[current.exerciseId];
  const others = ex.options.filter((o) => o !== current).map((o) => o.exerciseName);
  const started = (progress?.done ?? 0) > 0;
  const complete = (progress?.done ?? 0) >= ex.sets;
  const title =
    ex.optionMode === 'elegir' && !started ? ex.options.map((o) => o.exerciseName).join(p.or) : current.exerciseName;
  const details = [started ? p.doneOf(progress?.done ?? 0, ex.sets) : formatSetsReps(ex), formatEffort(ex.effort, t)];
  if (showRest) details.push(p.rest(formatRestOf(ex, t)));

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpen(ex, current.exerciseId)}
      style={({ pressed }) => ({
        minHeight: touch,
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}>
      <View
        style={{
          width: 28,
          height: 28,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: started ? c.text : c.border,
          backgroundColor: complete ? c.text : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {complete ? (
          <Ionicons name="checkmark" size={16} color={c.background} />
        ) : (
          <Txt variant="small" muted style={{ fontWeight: '700' }}>
            {number}
          </Txt>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '700', color: complete ? c.textMuted : c.text }}>{title}</Txt>
        <Txt variant="small" muted>
          {details.join(' · ')}
        </Txt>
        {flag ? (
          <Txt variant="small" style={{ color: c.warning }}>
            {flagLine(flag, t)}
          </Txt>
        ) : null}
        {ex.optionMode === 'alternar' && others.length > 0 ? (
          <Txt variant="small" style={{ color: c.textFaint }}>
            {p.alternates(others.join(', '))}
          </Txt>
        ) : null}
        {ex.note ? (
          <Txt variant="small" style={{ color: c.textFaint }}>
            {ex.note}
          </Txt>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
    </Pressable>
  );
}
