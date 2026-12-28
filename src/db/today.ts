// Cambios de hoy: guarda la lista de ejercicios de una fecha y, si se pide, pasa los cambios a la rutina.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Effort } from '@/domain/routine';
import { NO_CHANGES, type TodayItem, hasChanges } from '@/domain/today';

import { setScheduledDropLast } from './drops';
import { exerciseName } from './factory-names';
import {
  addScheduled,
  dissolveLoneGroups,
  pairScheduled,
  removeScheduled,
  reorderScheduled,
  replaceScheduledExercise,
  setScheduledEffort,
  setScheduledRest,
  setScheduledSetsReps,
  unpairScheduled,
} from './routine';

/** Migración 25: la biserie de una partida de hoy (ver `TodayItem.pair`). */
export async function addTodayPairs(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`ALTER TABLE day_item ADD COLUMN pair INTEGER CHECK (pair >= 0);`);
}

/** Migración 39: lo que se dejó para después (ver `TodayItem.later`). */
export async function addTodayLater(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`ALTER TABLE day_item ADD COLUMN later INTEGER CHECK (later >= 0);`);
}

type ItemRow = {
  id: string;
  scheduled_exercise_id: string | null;
  exercise_id: string | null;
  exercise_name: string | null;
  timed: number | null;
  sets: number | null;
  reps_min: number | null;
  reps_max: number | null;
  effort: 'fallo' | 'reserva' | null;
  rir_min: number | null;
  rir_max: number | null;
  rest_sec: number | null;
  drop_last: number | null;
  pair: number | null;
  later: number | null;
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
    `SELECT i.id, i.scheduled_exercise_id, i.exercise_id, e.name AS exercise_name, e.timed, i.sets, i.reps_min, i.reps_max,
            i.effort, i.rir_min, i.rir_max, i.rest_sec, i.drop_last, i.pair, i.later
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
    timed: r.timed === 1 || undefined,
    sets: r.sets,
    repsMin: r.reps_min,
    repsMax: r.reps_max,
    effort: effortOf(r),
    restSec: r.rest_sec,
    dropLast: r.drop_last === null ? null : r.drop_last === 1,
    pair: r.pair,
    later: r.later,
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
         reps_max, effort, rir_min, rir_max, rest_sec, drop_last, pair, later)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      it.dropLast === null ? null : it.dropLast ? 1 : 0,
      it.pair,
      it.later,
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

/** Qué pasar a la rutina: una partida, un ejercicio quitado, el orden, una biserie unida o separada, o todo lo distinto. */
export type CommitWhat =
  | { kind: 'item'; itemId: string }
  | { kind: 'remove'; scheduledId: string }
  | { kind: 'order' }
  | { kind: 'pair'; itemIds: string[] }
  | { kind: 'all' };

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
  const dayIds = [...ctx.dayExerciseIds];
  const own = (it: TodayItem) => it.scheduledId === null || dayIds.includes(it.scheduledId);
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
      // Al pasar una biserie, sus ejercicios solo entran a la rutina si no estaban: sus otros cambios siguen siendo de hoy.
      const wanted =
        what.kind === 'item'
          ? it.id === what.itemId
          : what.kind === 'pair'
            ? what.itemIds.includes(it.id) && it.scheduledId === null
            : what.kind === 'all';
      if (!wanted || !own(it) || !hasChanges(it)) continue;
      next = await commitItem(db, ctx, next, it);
      if (it.scheduledId === null) dayIds.push(next.find((x) => x.id === it.id)!.scheduledId!);
    }
    if (what.kind === 'order' || what.kind === 'all') {
      const ids = next.filter((it) => it.scheduledId !== null && own(it)).map((it) => it.scheduledId!);
      await reorderScheduled(db, ctx.dayId, ids);
    }
    if (what.kind === 'pair' || what.kind === 'all') {
      next = await commitPairs(db, ctx.dayId, next, own, what.kind === 'pair' ? what.itemIds : null);
    }
    await dissolveLoneGroups(db, ctx.dayId);
    await writeItems(db, ctx.date, ctx.dayId, next);
  });
  return next;
}

/** Pasa a la rutina las biseries de hoy (`only`: solo las de esas partidas). Las que llevan uno de otro día se quedan. */
async function commitPairs(
  db: SQLiteDatabase,
  dayId: string,
  items: TodayItem[],
  own: (it: TodayItem) => boolean,
  only: string[] | null,
): Promise<TodayItem[]> {
  const saved = new Set<string>();
  for (const it of items) {
    if (it.pair === null || saved.has(it.id) || !own(it) || (only && !only.includes(it.id))) continue;
    const members = it.pair === 0 ? [it] : items.filter((o) => o.pair === it.pair);
    if (!members.every(own)) continue;
    const ids = members.map((m) => m.scheduledId!);
    if (ids.length === 2) await pairScheduled(db, dayId, ids[0], ids[1]);
    else await unpairScheduled(db, ids[0]);
    members.forEach((m) => saved.add(m.id));
  }
  return items.map((it) => (saved.has(it.id) ? { ...it, pair: null } : it));
}

async function commitItem(db: SQLiteDatabase, ctx: CommitContext, items: TodayItem[], it: TodayItem) {
  const v = ctx.effective(it);
  let scheduledId = it.scheduledId;
  if (scheduledId === null) {
    // Agregado solo hoy → pasa a ser parte del día; sus series de hoy quedan ligadas a él.
    scheduledId = await addScheduled(db, ctx.dayId, it.exerciseId!, v);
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
    // Otro ejercicio puede medirse distinto: su rango pasa con él.
    if (it.exerciseId || it.sets !== null || it.repsMin !== null || it.repsMax !== null) {
      await setScheduledSetsReps(db, scheduledId, v.sets, v.repsMin, v.repsMax);
    }
  }
  if (it.effort) await setScheduledEffort(db, scheduledId, it.effort);
  if (it.restSec !== null) await setScheduledRest(db, scheduledId, it.restSec);
  if (it.dropLast !== null) await setScheduledDropLast(db, scheduledId, it.dropLast);
  return items.map((x) => (x.id === it.id ? { ...x, scheduledId, ...NO_CHANGES, pair: x.pair, later: x.later } : x));
}
