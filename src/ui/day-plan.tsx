// Lista de ejercicios programados de un día de rutina, agrupando las biseries.
import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/i18n';
import { getActiveRoutine } from '@/db/routine';
import type { Picture } from '@/db/pictures';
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
import { restsAfter } from '@/domain/rest';
import type { Dict } from '@/i18n/es';
import { space, touch, useTheme } from '@/theme';
import { flagLine } from '@/ui/discomfort-ui';
import { DragHandle, DragList, useHeld, useHold } from '@/ui/drag-list';
import { ExercisePicture, usePictures } from '@/ui/exercise-picture';
import { Warning } from '@/ui/pieces';
import { Card, CheckMark, Txt } from '@/ui/primitives';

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
  return `${t.common.exercises(day.exercises.length)}, ${t.common.sets(sets)}`;
}

/** El descanso, si es el mismo en todo el día: entonces se dice una sola vez arriba y no en cada ejercicio. */
export function commonRest(day: RoutineDay): number | null {
  const rests = new Set(
    day.exercises.filter((e) => restsAfter(e, day.exercises)).map((e) => e.restSec ?? e.normalRestSec),
  );
  return rests.size === 1 ? [...rests][0] : null;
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
  before,
  below,
  after,
  onOpen = openCatalog,
  source,
  onDrag,
}: {
  day: RoutineDay;
  progress?: DayProgress;
  /** Avisos por molestias o indicaciones, por ejercicio. */
  flags?: Record<string, ExerciseFlag>;
  /** Series que tenía cada ejercicio antes de la descarga. */
  before?: Record<string, number>;
  /** Lo que va debajo de un ejercicio (p. ej. series sin guardar): los dos quedan en un panel. */
  below?: (ex: ScheduledExercise) => ReactNode;
  /** Una línea debajo del ejercicio, sin panel. */
  after?: (ex: ScheduledExercise) => ReactNode;
  onOpen?: Open;
  /** Lo que se leyó para armar el día (ver `DragList`). */
  source?: unknown;
  /** Se sostuvo un bloque y se soltó en otro puesto, o en el mismo. Sin esto la lista no se arrastra. */
  onDrag?: (from: number, to: number) => void;
}) {
  const pictures = usePictures();
  const blocks = toBlocks(day.exercises);
  // Número del primer ejercicio de cada bloque (la numeración sigue a través de las biseries).
  const starts = blocks.map((_, i) => 1 + blocks.slice(0, i).reduce((sum, b) => sum + b.items.length, 0));
  const showRest = commonRest(day) === null;
  const card = (b: Block, i: number) => (
    <BlockCard
      key={b.items[0].id}
      block={b}
      start={starts[i]}
      showRest={showRest}
      progress={progress}
      pictures={pictures}
      flags={flags}
      before={before}
      below={below}
      after={after}
      onOpen={onOpen}
    />
  );
  if (!onDrag) return <View>{blocks.map(card)}</View>;
  return (
    <DragList items={blocks} keyOf={(b) => b.items[0].id} holdMs={HOLD_TO_EDIT_MS} source={source} onDrop={onDrag}>
      {card}
    </DragList>
  );
}

/** En Hoy se sostiene un poco más que en Editar hoy, porque además entra a editar. */
const HOLD_TO_EDIT_MS = 500;

/** Donde empieza el nombre: el número y su espacio. */
export const NAME_LEFT = 40;

function BlockCard({
  block,
  start,
  showRest,
  progress,
  pictures,
  flags,
  before,
  below,
  after,
  onOpen,
}: {
  block: Block;
  start: number;
  showRest: boolean;
  progress?: DayProgress;
  pictures: Map<string, Picture> | null;
  flags?: Record<string, ExerciseFlag>;
  before?: Record<string, number>;
  below?: (ex: ScheduledExercise) => ReactNode;
  after?: (ex: ScheduledExercise) => ReactNode;
  onOpen: Open;
}) {
  const c = useTheme();
  const t = useT();
  const last = block.items[block.items.length - 1];
  const extras = block.items.map((ex) => below?.(ex) ?? null);
  const rows = block.items.map((ex, i) => (
    <View key={ex.id}>
      <ExerciseRow
        ex={ex}
        number={start + i}
        joined={{ up: i > 0, down: i < block.items.length - 1 }}
        showRest={showRest && block.kind !== 'biserie'}
        progress={progress?.[ex.id]}
        pictures={pictures}
        flags={flags}
        before={before?.[ex.id]}
        onOpen={onOpen}
      />
      {extras[i]}
      {after?.(ex)}
    </View>
  ));
  if (block.kind !== 'biserie' && extras[0]) {
    return (
      <Card style={{ marginVertical: space.md, paddingTop: 2, paddingHorizontal: space.md, borderRadius: 20 }}>
        {rows}
      </Card>
    );
  }
  if (block.kind !== 'biserie') {
    return <View style={{ borderBottomWidth: 1, borderBottomColor: c.line, paddingVertical: 6 }}>{rows}</View>;
  }
  return (
    <Card style={{ marginVertical: space.md, paddingVertical: 14, paddingHorizontal: space.md, borderRadius: 16 }}>
      <Txt variant="small" muted style={{ marginLeft: NAME_LEFT }}>
        {t.today.plan.biserie}
      </Txt>
      {rows}
      <Txt variant="small" muted style={{ marginLeft: NAME_LEFT }}>
        {t.today.plan.restAfterBiserie(formatRestOf(last, t))}
      </Txt>
    </Card>
  );
}

function ExerciseRow({
  ex,
  number,
  joined,
  showRest,
  progress,
  pictures,
  flags,
  before,
  onOpen,
}: {
  ex: ScheduledExercise;
  number: number;
  /** Va en biserie con el de arriba o el de abajo: una barra roja los une. */
  joined: { up: boolean; down: boolean };
  showRest: boolean;
  progress?: { done: number; exerciseId: string };
  pictures: Map<string, Picture> | null;
  flags?: Record<string, ExerciseFlag>;
  before?: number;
  onOpen: Open;
}) {
  const c = useTheme();
  const t = useT();
  const p = t.today.plan;
  const hold = useHold();
  const held = useHeld();
  const current = ex.options.find((o) => o.exerciseId === progress?.exerciseId) ?? proposedOption(ex);
  const flag = flags?.[current.exerciseId];
  const picture = pictures?.get(current.exerciseId);
  const others = ex.options.filter((o) => o !== current).map((o) => o.exerciseName);
  const started = (progress?.done ?? 0) > 0;
  const complete = (progress?.done ?? 0) >= ex.sets;
  const title =
    ex.optionMode === 'elegir' && !started ? ex.options.map((o) => o.exerciseName).join(p.or) : current.exerciseName;
  const effort = formatEffort(ex.effort, t);
  const details = [effort.charAt(0).toLowerCase() + effort.slice(1)];
  if (before && !started && before > ex.sets) details.unshift(p.before(before));
  if (showRest) details.push(t.today.change.rest(formatRestOf(ex, t)));
  const detail = details.join(', ');

  const bar = { position: 'absolute', left: 4, width: 2, backgroundColor: c.accent } as const;

  return (
    <DragHandle>
      <Pressable
        accessibilityRole="button"
        onPress={() => onOpen(ex, current.exerciseId)}
        {...hold}
        style={({ pressed }) => ({
          minHeight: touch,
          paddingVertical: space.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          opacity: pressed && !held ? 0.6 : 1,
        })}>
        <View style={{ width: NAME_LEFT - space.md, alignSelf: 'stretch', justifyContent: 'center' }}>
          {complete ? (
            <CheckMark on size={26} />
          ) : (
            <Txt variant="subheading" style={{ fontWeight: '400', color: started ? c.text : c.textFaint }}>
              {number}
            </Txt>
          )}
          {joined.up ? <View style={[bar, { top: -space.md, bottom: '50%', marginBottom: 16 }]} /> : null}
          {joined.down ? <View style={[bar, { bottom: -space.md, top: '50%', marginTop: 16 }]} /> : null}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="subheading" style={{ color: complete ? c.dimmed : c.text }}>
            {title}
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 9 }}>
            <Txt style={{ fontWeight: '600', color: complete ? c.dimmed : c.text }}>
              {started ? t.common.countOf(progress?.done ?? 0, ex.sets) : formatSetsReps(ex)}
            </Txt>
            <Txt variant="small" muted>
              {detail.charAt(0).toUpperCase() + detail.slice(1)}
            </Txt>
          </View>
          {flag ? <Warning size={18}>{flagLine(flag, t)}</Warning> : null}
          {ex.optionMode === 'alternar' && others.length > 0 ? (
            <Txt variant="small" muted>
              {p.alternates(others.join(', '))}
            </Txt>
          ) : null}
          {ex.note ? (
            <Txt variant="small" muted>
              {ex.note}
            </Txt>
          ) : null}
        </View>
        <ExercisePicture of={picture} dim={complete} />
      </Pressable>
    </DragHandle>
  );
}
