// Lista de ejercicios programados de un día de rutina, agrupando las biseries.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { getActiveRoutine } from '@/db/routine';
import {
  type Block,
  type Routine,
  type RoutineDay,
  type ScheduledExercise,
  formatEffort,
  formatRest,
  formatSetsReps,
  proposedOption,
  toBlocks,
} from '@/domain/routine';
import { radius, space, touch, useTheme } from '@/theme';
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

export function daySummary(day: RoutineDay): string {
  const sets = day.exercises.reduce((n, e) => n + e.sets, 0);
  return `${day.exercises.length} ejercicios · ${sets} series`;
}

export function DayPlan({ day }: { day: RoutineDay }) {
  const blocks = toBlocks(day.exercises);
  // Número del primer ejercicio de cada bloque (la numeración sigue a través de las biseries).
  const starts = blocks.map((_, i) => 1 + blocks.slice(0, i).reduce((sum, b) => sum + b.items.length, 0));
  return (
    <View style={{ gap: space.md }}>
      {blocks.map((b, i) => (
        <BlockCard key={b.items[0].id} block={b} start={starts[i]} />
      ))}
    </View>
  );
}

function BlockCard({ block, start }: { block: Block; start: number }) {
  const last = block.items[block.items.length - 1];
  const biserie = block.kind === 'biserie';
  return (
    <Card style={{ paddingVertical: space.sm }}>
      {biserie ? (
        <Txt variant="label" muted style={{ paddingHorizontal: space.lg, paddingTop: space.sm }}>
          Biserie · sin descanso entre ambos
        </Txt>
      ) : null}
      {block.items.map((ex, i) => (
        <ExerciseRow key={ex.id} ex={ex} number={start + i} showRest={!biserie} />
      ))}
      {biserie ? (
        <Txt variant="small" muted style={{ paddingHorizontal: space.lg, paddingBottom: space.sm }}>
          Descanso tras la biserie: {formatRest(last.restMinSec, last.restMaxSec)}
        </Txt>
      ) : null}
    </Card>
  );
}

function ExerciseRow({ ex, number, showRest }: { ex: ScheduledExercise; number: number; showRest: boolean }) {
  const c = useTheme();
  const proposed = proposedOption(ex);
  const others = ex.options.filter((o) => o !== proposed).map((o) => o.exerciseName);
  const title = ex.optionMode === 'elegir' ? ex.options.map((o) => o.exerciseName).join(' o ') : proposed.exerciseName;
  const details = [formatSetsReps(ex), formatEffort(ex.effort)];
  if (showRest) details.push(`Descanso ${formatRest(ex.restMinSec, ex.restMaxSec)}`);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/ejercicio/[id]', params: { id: proposed.exerciseId } })}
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
          borderColor: c.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Txt variant="small" muted style={{ fontWeight: '700' }}>
          {number}
        </Txt>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt style={{ fontWeight: '700' }}>{title}</Txt>
        <Txt variant="small" muted>
          {details.join(' · ')}
        </Txt>
        {ex.optionMode === 'alternar' && others.length > 0 ? (
          <Txt variant="small" style={{ color: c.textFaint }}>
            Alterna con {others.join(', ')}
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
