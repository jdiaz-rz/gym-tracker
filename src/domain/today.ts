// Cambios de hoy: la lista de ejercicios de hoy como una lista de "partidas" que se pueden reordenar,
// cambiar, agregar o quitar sin tocar la rutina. Funciones puras, sin base de datos.
import { moveTo } from './drag';
import type { LoggedSet } from './logging';
import { restFor } from './rest';
import {
  type Effort,
  type Routine,
  type RoutineDay,
  type ScheduledExercise,
  isTimed,
  optionOf,
  sameEffort,
  toBlocks,
} from './routine';
import { defaultsFor } from './timed';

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
  /** Ese otro ejercicio se mide por tiempo. */
  timed?: boolean;
  sets: number | null;
  repsMin: number | null;
  repsMax: number | null;
  effort: Effort | null;
  restSec: number | null;
  /** Terminar hoy bajando el peso (ver `ScheduledExercise`). */
  dropLast: boolean | null;
  /** Biserie de hoy: null = como en la rutina, 0 = hoy va suelto, otro número = va con la partida que tenga el mismo. */
  pair: number | null;
  /** Se dejó para después cuando llevaba estas series (ver `ScheduledExercise`). No es un cambio de la rutina. */
  later: number | null;
};

/** Lo que una partida cambia solo hoy, vacío = como la rutina. */
export const NO_CHANGES = {
  exerciseId: null,
  exerciseName: null,
  timed: undefined,
  sets: null,
  repsMin: null,
  repsMax: null,
  effort: null,
  restSec: null,
  dropLast: null,
  pair: null,
  later: null,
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
    it.restSec !== null ||
    it.dropLast !== null ||
    it.pair !== null
  );
}

/** Prefijo de los ejercicios agregados solo hoy (no existen en la rutina). */
export const ADHOC_PREFIX = 'hoy:';

/** Lista de hoy sin cambios: los ejercicios del día, más los sumados de otros días. */
export function baseItems(scheduledIds: string[]): TodayItem[] {
  return scheduledIds.map((id) => ({ id: `r:${id}`, scheduledId: id, ...NO_CHANGES }));
}

/** Las biseries armadas solo hoy se numeran desde aquí, lejos de las de la rutina. */
const TODAY_GROUPS = 10_000;

/** Biserie en la que va hoy una partida. Las de otros días se renumeran para que no se mezclen con las de hoy. */
function groupOf(item: TodayItem, routine: Routine, dayId: string): number | null {
  if (item.pair !== null) return item.pair === 0 ? null : TODAY_GROUPS + item.pair;
  const di = routine.days.findIndex((d) => d.exercises.some((e) => e.id === item.scheduledId));
  const group = routine.days[di]?.exercises.find((e) => e.id === item.scheduledId)?.supersetGroup ?? null;
  return group === null || routine.days[di].id === dayId ? group : group + 100 * (di + 1);
}

/** ¿Hoy se cambió por uno que se mide distinto (de repeticiones a tiempo, o al revés)? El rango de la rutina no le sirve. */
const changesMeasure = (it: TodayItem, ex: ScheduledExercise) => it.exerciseId !== null && !!it.timed !== isTimed(ex);

/** Olvida los cambios que volvieron a lo que ya dice la rutina: así dejan de contar como cambios de hoy. */
export function dropUnchanged(items: TodayItem[], routine: Routine, dayId: string): TodayItem[] {
  const all = routine.days.flatMap((d) => d.exercises);
  const inRoutine = (it: TodayItem) => groupOf({ ...it, pair: null }, routine, dayId);
  return items.map((it) => {
    const ex = all.find((e) => e.id === it.scheduledId);
    if (!ex || changesMeasure(it, ex)) return it;
    const sameExercise = ex.options.length === 1 && ex.options[0].exerciseId === it.exerciseId;
    const sameReps = (it.repsMin ?? ex.repsMin) === ex.repsMin && (it.repsMax ?? ex.repsMax) === ex.repsMax;
    const group = inRoutine(it);
    const samePair = it.pair
      ? group !== null && items.every((o) => (o.pair === it.pair) === (inRoutine(o) === group))
      : group === null;
    return {
      ...it,
      ...(sameExercise ? { exerciseId: null, exerciseName: null, timed: undefined } : null),
      ...(sameReps ? { repsMin: null, repsMax: null } : null),
      ...(samePair ? { pair: null } : null),
      sets: it.sets === ex.sets ? null : it.sets,
      effort: it.effort && sameEffort(it.effort, ex.effort) ? null : it.effort,
      restSec: it.restSec === restFor(ex) ? null : it.restSec,
      dropLast: it.dropLast === !!ex.dropLast ? null : it.dropLast,
    };
  });
}

/** Deja seguidas las dos partidas de cada biserie: la rutina pudo cambiar después de guardar la lista de hoy. */
export function gluePairs(items: TodayItem[], routine: Routine, dayId: string): TodayItem[] {
  const groups = items.map((it) => groupOf(it, routine, dayId));
  return items.flatMap((it, i) => {
    if (groups[i] === null) return [it];
    return groups.indexOf(groups[i]) === i ? items.filter((_, j) => groups[j] === groups[i]) : [];
  });
}

/** Une dos partidas en una biserie de hoy. La segunda queda justo debajo de la primera. */
export function pairItems(items: TodayItem[], firstId: string, secondId: string): TodayItem[] {
  const second = items.find((it) => it.id === secondId);
  if (!second || firstId === secondId) return items;
  const pair = Math.max(0, ...items.map((it) => it.pair ?? 0)) + 1;
  return items
    .filter((it) => it.id !== secondId)
    .flatMap((it) =>
      it.id === firstId
        ? [
            { ...it, pair },
            { ...second, pair },
          ]
        : [it],
    );
}

/** Separa hoy esas partidas. La que en la rutina ya va suelta queda sin cambios. */
export function unpairItems(items: TodayItem[], ids: string[], routine: Routine): TodayItem[] {
  return items.map((it) =>
    ids.includes(it.id) ? { ...it, pair: groupOf({ ...it, pair: null }, routine, '') === null ? null : 0 } : it,
  );
}

/** Convierte las partidas en ejercicios programados para mostrarlos y anotarlos. */
export function buildList(items: TodayItem[], routine: Routine, dayId: string): ScheduledExercise[] {
  const all = routine.days.flatMap((d) => d.exercises);
  const list: ScheduledExercise[] = [];
  for (const item of items) {
    if (item.scheduledId) {
      const ex = all.find((e) => e.id === item.scheduledId);
      if (!ex) continue;
      const range = changesMeasure(item, ex) ? defaultsFor(item.timed) : ex;
      list.push({
        ...ex,
        options:
          item.exerciseId && item.exerciseName
            ? [optionOf(item.exerciseId, item.exerciseName, item.timed)]
            : ex.options,
        optionMode: item.exerciseId ? 'elegir' : ex.optionMode,
        sets: item.sets ?? ex.sets,
        repsMin: item.repsMin ?? range.repsMin,
        repsMax: item.repsMax ?? range.repsMax,
        effort: item.effort ?? ex.effort,
        restSec: item.restSec ?? ex.restSec,
        dropLast: (item.dropLast ?? ex.dropLast) || undefined,
        later: item.later ?? undefined,
        supersetGroup: groupOf(item, routine, dayId),
      });
    } else if (item.exerciseId && item.exerciseName) {
      const usual = defaultsFor(item.timed);
      list.push({
        id: `${ADHOC_PREFIX}${item.id}`,
        options: [optionOf(item.exerciseId, item.exerciseName, item.timed)],
        optionMode: 'elegir',
        sets: item.sets ?? usual.sets,
        repsMin: item.repsMin ?? usual.repsMin,
        repsMax: item.repsMax ?? usual.repsMax,
        effort: item.effort ?? { kind: 'fallo' },
        normalRestSec: routine.normalRestSec,
        restSec: item.restSec,
        dropLast: item.dropLast || undefined,
        later: item.later ?? undefined,
        supersetGroup: groupOf(item, routine, dayId),
        note: '',
        adhoc: true,
      });
    }
  }
  // Si a uno le quitaron la pareja, queda como ejercicio normal.
  const size = (g: number | null) => list.filter((e) => e.supersetGroup === g).length;
  return list.map((e) => (e.supersetGroup !== null && size(e.supersetGroup) < 2 ? { ...e, supersetGroup: null } : e));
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
  let end = 0;
  const bi = blocks.findIndex((b) => index < (end += b.items.length));
  const target = bi + dir;
  if (bi === -1 || target < 0 || target >= blocks.length) return items;
  return placeBlock(items, list, bi, target);
}

/** Lleva el bloque `from` (contando bloques, no ejercicios) al puesto `to`, como al arrastrarlo. */
export function placeBlock<T>(items: T[], list: ScheduledExercise[], from: number, to: number): T[] {
  let start = 0;
  const chunks = toBlocks(list).map((b) => items.slice(start, (start += b.items.length)));
  return moveTo(chunks, from, to).flat();
}

export function updateItem(items: TodayItem[], id: string, patch: Partial<Omit<TodayItem, 'id'>>): TodayItem[] {
  return items.map((it) => (it.id === id ? { ...it, ...patch } : it));
}

export function removeItem(items: TodayItem[], id: string): TodayItem[] {
  return items.filter((it) => it.id !== id);
}

/** Un ejercicio del catálogo, para ponerlo en la lista. */
export type Picked = { id: string; name: string; timed?: boolean };

export function addItem(items: TodayItem[], id: string, e: Picked): TodayItem[] {
  return [
    ...items,
    { id, scheduledId: null, ...NO_CHANGES, exerciseId: e.id, exerciseName: e.name, timed: e.timed || undefined },
  ];
}

/** Lo que cambia hoy al hacer otro ejercicio. Si `was` se medía distinto, las repeticiones o el tiempo que tenía no le sirven. */
export function swapPatch(e: Picked, was: ScheduledExercise): Partial<Omit<TodayItem, 'id'>> {
  return {
    exerciseId: e.id,
    exerciseName: e.name,
    timed: e.timed || undefined,
    ...(!!e.timed === isTimed(was) ? null : { repsMin: null, repsMax: null }),
  };
}

/** ¿La lista de hoy tiene algo distinto de la rutina en los ejercicios propios del día? */
export function differsFromRoutine(items: TodayItem[], dayExerciseIds: string[]): boolean {
  const own = items.filter((it) => it.scheduledId === null || dayExerciseIds.includes(it.scheduledId));
  // Una biserie de hoy con un ejercicio de otro día no puede pasar a la rutina: esa no cuenta.
  const mixed = (it: TodayItem) => !!it.pair && items.some((o) => o.pair === it.pair && !own.includes(o));
  if (own.some((it) => hasChanges(mixed(it) ? { ...it, pair: null } : it))) return true;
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
