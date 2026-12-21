// Cambios de hoy: guarda la lista de ejercicios de una fecha y, si se pide, pasa los cambios a la rutina.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Effort } from '@/domain/routine';
import { ADDED_DEFAULTS, NO_CHANGES, type TodayItem, hasChanges } from '@/domain/today';

import { exerciseName } from './factory-names';
import {
  addScheduled,
  removeScheduled,
  reorderScheduled,
  replaceScheduledExercise,
  setScheduledEffort,
  setScheduledRest,
  setScheduledSetsReps,
} from './routine';

type ItemRow = {
  id: string;
  scheduled_exercise_id: string | null;
  exercise_id: string | null;
  exercise_name: string | null;
  sets: number | null;
  reps_min: number | null;
  reps_max: number | null;
  effort: 'fallo' | 'reserva' | null;
  rir_min: number | null;
  rir_max: number | null;
  rest_sec: number | null;
};

function effortOf(r: ItemRow): Effort | null {
  if (r.effort === 'fallo') return { kind: 'fallo' };
  if (r.effort === 'reserva' && r.rir_min !== null && r.rir_max !== null) {
    return { kind: 'reserva', min: r.rir_min, max: r.rir_max };
  }
  return null;
}

/** Lista de hoy guardada para ese día de rutina, o null si hoy no tiene cambios (o eran de otro día). */
export async function loadItems(db: SQLiteDatabase, date: string, dayId: string): Promise<TodayItem[] | null> {
  const rows = await db.getAllAsync<ItemRow>(
    `SELECT i.id, i.scheduled_exercise_id, i.exercise_id, e.name AS exercise_name, i.sets, i.reps_min, i.reps_max,
            i.effort, i.rir_min, i.rir_max, i.rest_sec
     FROM day_item i LEFT JOIN exercise e ON e.id = i.exercise_id
     WHERE i.date = ? AND i.routine_day_id = ? ORDER BY i.position`,
    date,
    dayId,
  );
  if (rows.length === 0) return null;
  return rows.map((r) => ({
    id: r.id,
    scheduledId: r.scheduled_exercise_id,
    exerciseId: r.exercise_id,
    exerciseName: r.exercise_id && r.exercise_name ? exerciseName(r.exercise_id, r.exercise_name) : null,
    sets: r.sets,
    repsMin: r.reps_min,
    repsMax: r.reps_max,
    effort: effortOf(r),
    restSec: r.rest_sec,
  }));
}

/** Guarda la lista completa de hoy (reemplaza la anterior y los sumados del formato viejo). */
export async function saveItems(db: SQLiteDatabase, date: string, dayId: string, items: TodayItem[]): Promise<void> {
  await db.withTransactionAsync(() => writeItems(db, date, dayId, items));
}

export async function writeItems(db: SQLiteDatabase, date: string, dayId: string, items: TodayItem[]): Promise<void> {
  await db.runAsync(`DELETE FROM day_item WHERE date = ?`, date);
  await db.runAsync(`DELETE FROM day_extra WHERE date = ?`, date);
  for (const [i, it] of items.entries()) {
    await db.runAsync(
      `INSERT INTO day_item (date, id, routine_day_id, position, scheduled_exercise_id, exercise_id, sets, reps_min,
         reps_max, effort, rir_min, rir_max, rest_sec)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      date,
      it.id,
      dayId,
      i,
      it.scheduledId,
      it.exerciseId,
      it.sets,
      it.repsMin,
      it.repsMax,
      it.effort?.kind ?? null,
      it.effort?.kind === 'reserva' ? it.effort.min : null,
      it.effort?.kind === 'reserva' ? it.effort.max : null,
      it.restSec,
    );
  }
}

export type CommitContext = {
  date: string;
  dayId: string;
  /** Ids de los ejercicios del día en la rutina, en su orden. */
  dayExerciseIds: string[];
  /** Series y repeticiones que tiene cada partida hoy (de la lista construida), para guardarlas en la rutina. */
  effective: (item: TodayItem) => { sets: number; repsMin: number; repsMax: number };
};

/** Qué pasar a la rutina: una partida, un ejercicio quitado, el orden, o todo lo distinto. */
export type CommitWhat =
  { kind: 'item'; itemId: string } | { kind: 'remove'; scheduledId: string } | { kind: 'order' } | { kind: 'all' };

/**
 * Pasa a la rutina un cambio de hoy (o todos) y deja esas partidas sin cambios pendientes.
 * Las partidas sumadas de otros días no se tocan. Devuelve la lista de hoy actualizada.
 */
export async function commitToRoutine(
  db: SQLiteDatabase,
  ctx: CommitContext,
  items: TodayItem[],
  what: CommitWhat,
): Promise<TodayItem[]> {
  const own = (it: TodayItem) => it.scheduledId === null || ctx.dayExerciseIds.includes(it.scheduledId);
  let next = items;
  await db.withTransactionAsync(async () => {
    const removed =
      what.kind === 'remove'
        ? [what.scheduledId]
        : what.kind === 'all'
          ? ctx.dayExerciseIds.filter((id) => !items.some((it) => it.scheduledId === id))
          : [];
    for (const id of removed) if (ctx.dayExerciseIds.includes(id)) await removeScheduled(db, id);

    for (const it of items) {
      const wanted = what.kind === 'item' ? it.id === what.itemId : what.kind === 'all';
      if (wanted && own(it) && hasChanges(it)) next = await commitItem(db, ctx, next, it);
    }
    if (what.kind === 'order' || what.kind === 'all') {
      const ids = next.filter((it) => it.scheduledId !== null && own(it)).map((it) => it.scheduledId!);
      await reorderScheduled(db, ctx.dayId, ids);
    }
    await writeItems(db, ctx.date, ctx.dayId, next);
  });
  return next;
}

async function commitItem(db: SQLiteDatabase, ctx: CommitContext, items: TodayItem[], it: TodayItem) {
  const v = ctx.effective(it);
  let scheduledId = it.scheduledId;
  if (scheduledId === null) {
    // Agregado solo hoy → pasa a ser parte del día; sus series de hoy quedan ligadas a él.
    scheduledId = await addScheduled(db, ctx.dayId, it.exerciseId!, {
      ...v,
      restMinSec: ADDED_DEFAULTS.restMinSec,
      restMaxSec: ADDED_DEFAULTS.restMaxSec,
    });
    await db.runAsync(
      `UPDATE exercise_set SET scheduled_exercise_id = ?
       WHERE scheduled_exercise_id IS NULL AND exercise_id = ?
         AND session_id = (SELECT id FROM session WHERE date = ?)`,
      scheduledId,
      it.exerciseId,
      ctx.date,
    );
  } else {
    if (it.exerciseId) await replaceScheduledExercise(db, scheduledId, it.exerciseId);
    if (it.sets !== null || it.repsMin !== null || it.repsMax !== null) {
      await setScheduledSetsReps(db, scheduledId, v.sets, v.repsMin, v.repsMax);
    }
  }
  if (it.effort) await setScheduledEffort(db, scheduledId, it.effort);
  if (it.restSec !== null) await setScheduledRest(db, scheduledId, it.restSec);
  return items.map((x) => (x.id === it.id ? { ...x, scheduledId, ...NO_CHANGES } : x));
}
