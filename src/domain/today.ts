// Cambios de hoy: la lista de ejercicios de hoy como una lista de "partidas" que se pueden reordenar,
// cambiar, agregar o quitar sin tocar la rutina. Funciones puras, sin base de datos.
import type { LoggedSet } from './logging';
import { type Effort, type Routine, type RoutineDay, type ScheduledExercise, toBlocks } from './routine';

/**
 * Una partida de la lista de hoy. Con `scheduledId` sale de la rutina (de hoy o sumada de otro día) y puede
 * llevar cambios solo de hoy: otro ejercicio (`exerciseId`), otras series, repeticiones, esfuerzo o descanso. Sin `scheduledId`
 * es un ejercicio agregado solo hoy.
 */
export type TodayItem = {
  id: string;
  scheduledId: string | null;
  exerciseId: string | null;
  exerciseName: string | null;
  sets: number | null;
  repsMin: number | null;
  repsMax: number | null;
  effort: Effort | null;
  restSec: number | null;
};

/** Lo que una partida cambia solo hoy, vacío = como la rutina. */
export const NO_CHANGES = {
  exerciseId: null,
  exerciseName: null,
  sets: null,
  repsMin: null,
  repsMax: null,
  effort: null,
  restSec: null,
} as const;

/** ¿La partida cambia algo de la rutina hoy (o es agregada solo hoy)? */
export function hasChanges(it: TodayItem): boolean {
  return (
    it.scheduledId === null ||
    it.exerciseId !== null ||
    it.sets !== null ||
    it.repsMin !== null ||
    it.repsMax !== null ||
    it.effort !== null ||
    it.restSec !== null
  );
}

/** Valores con que se agrega un ejercicio que no estaba. */
export const ADDED_DEFAULTS = { sets: 3, repsMin: 8, repsMax: 12 } as const;

/** Prefijo de los ejercicios agregados solo hoy (no existen en la rutina). */
export const ADHOC_PREFIX = 'hoy:';

/** Lista de hoy sin cambios: los ejercicios del día, más los sumados de otros días. */
export function baseItems(scheduledIds: string[]): TodayItem[] {
  return scheduledIds.map((id) => ({ id: `r:${id}`, scheduledId: id, ...NO_CHANGES }));
}

/**
 * Convierte las partidas en ejercicios programados para mostrarlos y anotarlos. Las biseries de otros días
 * se renumeran para que no se mezclen con las de hoy.
 */
export function buildList(items: TodayItem[], routine: Routine, dayId: string): ScheduledExercise[] {
  const all = routine.days.flatMap((d, di) => d.exercises.map((ex) => ({ ex, dayId: d.id, di })));
  const list: ScheduledExercise[] = [];
  for (const item of items) {
    if (item.scheduledId) {
      const found = all.find((a) => a.ex.id === item.scheduledId);
      if (!found) continue;
      const ex = found.ex;
      list.push({
        ...ex,
        options:
          item.exerciseId && item.exerciseName
            ? [{ exerciseId: item.exerciseId, exerciseName: item.exerciseName }]
            : ex.options,
        optionMode: item.exerciseId ? 'elegir' : ex.optionMode,
        sets: item.sets ?? ex.sets,
        repsMin: item.repsMin ?? ex.repsMin,
        repsMax: item.repsMax ?? ex.repsMax,
        effort: item.effort ?? ex.effort,
        restSec: item.restSec ?? ex.restSec,
        supersetGroup:
          ex.supersetGroup === null || found.dayId === dayId
            ? ex.supersetGroup
            : ex.supersetGroup + 100 * (found.di + 1),
      });
    } else if (item.exerciseId && item.exerciseName) {
      list.push({
        id: `${ADHOC_PREFIX}${item.id}`,
        options: [{ exerciseId: item.exerciseId, exerciseName: item.exerciseName }],
        optionMode: 'elegir',
        sets: item.sets ?? ADDED_DEFAULTS.sets,
        repsMin: item.repsMin ?? ADDED_DEFAULTS.repsMin,
        repsMax: item.repsMax ?? ADDED_DEFAULTS.repsMax,
        effort: item.effort ?? { kind: 'fallo' },
        normalRestSec: routine.normalRestSec,
        restSec: item.restSec,
        supersetGroup: null,
        note: '',
        adhoc: true,
      });
    }
  }
  return list;
}

/** ¿Esta serie es de ese ejercicio de la lista de hoy? Los agregados solo hoy se reconocen por el ejercicio. */
export function belongsTo(set: Pick<LoggedSet, 'scheduledExerciseId' | 'exerciseId'>, ex: ScheduledExercise): boolean {
  if (ex.adhoc) return set.scheduledExerciseId === null && ex.options.some((o) => o.exerciseId === set.exerciseId);
  return set.scheduledExerciseId === ex.id;
}

/**
 * Sube (-1) o baja (+1) el bloque que contiene la partida `index`. Una biserie se mueve entera.
 * `list` es la lista construida con `buildList` a partir de `items` (misma posición = misma partida).
 */
export function moveBlock<T>(items: T[], list: ScheduledExercise[], index: number, dir: -1 | 1): T[] {
  const blocks = toBlocks(list);
  const ranges: [number, number][] = [];
  let start = 0;
  for (const b of blocks) {
    ranges.push([start, start + b.items.length]);
    start += b.items.length;
  }
  const bi = ranges.findIndex(([a, z]) => index >= a && index < z);
  const target = bi + dir;
  if (bi === -1 || target < 0 || target >= ranges.length) return items;
  const chunks = ranges.map(([a, z]) => items.slice(a, z));
  [chunks[bi], chunks[target]] = [chunks[target], chunks[bi]];
  return chunks.flat();
}

export function updateItem(items: TodayItem[], id: string, patch: Partial<Omit<TodayItem, 'id'>>): TodayItem[] {
  return items.map((it) => (it.id === id ? { ...it, ...patch } : it));
}

export function removeItem(items: TodayItem[], id: string): TodayItem[] {
  return items.filter((it) => it.id !== id);
}

export function addItem(items: TodayItem[], id: string, exerciseId: string, exerciseName: string): TodayItem[] {
  return [...items, { id, scheduledId: null, ...NO_CHANGES, exerciseId, exerciseName }];
}

/** ¿La lista de hoy tiene algo distinto de la rutina en los ejercicios propios del día? */
export function differsFromRoutine(items: TodayItem[], dayExerciseIds: string[]): boolean {
  const own = items.filter((it) => it.scheduledId === null || dayExerciseIds.includes(it.scheduledId));
  if (own.some(hasChanges)) return true;
  const order = own.map((it) => it.scheduledId);
  return order.length !== dayExerciseIds.length || order.some((id, i) => id !== dayExerciseIds[i]);
}

/** Partida de la lista de hoy que corresponde a un ejercicio de la lista construida (por su id). */
export function itemOf(items: TodayItem[], exId: string): TodayItem | undefined {
  return items.find((it) => it.scheduledId === exId || `${ADHOC_PREFIX}${it.id}` === exId);
}

/** Busca el ejercicio en la lista de hoy y, si va en biserie, su pareja. */
export function findScheduled(day: RoutineDay | null, id: string) {
  const ex = day?.exercises.find((e) => e.id === id);
  if (!day || !ex) return null;
  const partner =
    ex.supersetGroup === null
      ? undefined
      : day.exercises.find((o) => o.id !== ex.id && o.supersetGroup === ex.supersetGroup);
  return { day, ex, partner };
}
