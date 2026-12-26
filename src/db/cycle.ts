// Modo ciclo en la base: qué toca hoy (con lo hecho, saltado o elegido) y cambiar el orden y los descansos.
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  type CycleDay,
  type CycleEvent,
  type CycleStep,
  type CycleToday,
  MAX_REST,
  cycleFromWeekdays,
  cycleToday,
  upcoming,
  weekdaysFromCycle,
} from '@/domain/cycle';
import { moveTo } from '@/domain/drag';
import { type Routine, type RoutineMode, isSavedDay } from '@/domain/routine';
import { weekStartOf } from '@/domain/week';
import { texts } from '@/i18n';

import { dayById } from './routine-edit';
import { insertDay } from './routines';

export type CycleState = {
  now: CycleToday;
  /** Lo que sigue desde hoy (incluido), una vuelta completa. */
  steps: CycleStep[];
  /** Día que se saltó hoy, para poder deshacerlo. */
  skippedToday: string | null;
  /** Lo entrenado esta semana hasta hoy, en orden. */
  week: { date: string; dayId: string }[];
};

/** Los días del ciclo de una rutina, en orden. */
export function cycleDays(routine: Routine): CycleDay[] {
  return routine.days.filter((d) => !isSavedDay(d.id)).map((d) => ({ id: d.id, restAfter: d.restAfter ?? 0 }));
}

export async function loadCycle(db: SQLiteDatabase, routine: Routine, today: string): Promise<CycleState | null> {
  const days = cycleDays(routine);
  const done = await db.getAllAsync<{ date: string; routine_day_id: string; at: string }>(
    `SELECT se.date, se.routine_day_id, se.created_at AS at FROM session se
     JOIN routine_day d ON d.id = se.routine_day_id
     WHERE d.routine_id = ? AND se.date <= ? AND EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
    routine.id,
    today,
  );
  const marks = await db.getAllAsync<{ date: string; routine_day_id: string; kind: string; at: string }>(
    `SELECT m.date, m.routine_day_id, m.kind, m.created_at AS at FROM cycle_mark m
     JOIN routine_day d ON d.id = m.routine_day_id
     WHERE d.routine_id = ? AND m.date <= ?`,
    routine.id,
    today,
  );
  const events: (CycleEvent & { at: string })[] = [
    ...done.map((r) => ({ date: r.date, dayId: r.routine_day_id, kind: 'hecho' as const, at: r.at })),
    ...marks
      .filter((m) => m.kind === 'saltado')
      .map((m) => ({ date: m.date, dayId: m.routine_day_id, kind: 'saltado' as const, at: m.at })),
  ].sort((a, b) => (a.date === b.date ? (a.at < b.at ? -1 : 1) : a.date < b.date ? -1 : 1));
  const today_ = marks.filter((m) => m.date === today);
  const chosen = today_.filter((m) => m.kind === 'elegido').at(-1)?.routine_day_id ?? null;
  const now = cycleToday(days, events, today, chosen);
  if (!now) return null;
  const last = events.at(-1);
  const week = await db.getAllAsync<{ date: string; routine_day_id: string }>(
    `SELECT se.date, se.routine_day_id FROM session se
     WHERE se.date BETWEEN ? AND ? AND se.routine_day_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)
     ORDER BY se.date`,
    weekStartOf(today),
    today,
  );
  return {
    week: week
      .filter((r) => routine.days.some((d) => d.id === r.routine_day_id))
      .map((r) => ({ date: r.date, dayId: r.routine_day_id })),
    now,
    steps: upcoming(days, now),
    skippedToday: last?.kind === 'saltado' && last.date === today ? last.dayId : null,
  };
}

/** Salta un día del ciclo: pasa al siguiente. Lo elegido para hoy se olvida. */
export async function skipCycleDay(db: SQLiteDatabase, today: string, dayId: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM cycle_mark WHERE date = ? AND kind = 'elegido'`, today);
    await db.runAsync(
      `INSERT INTO cycle_mark (date, routine_day_id, kind, created_at) VALUES (?, ?, 'saltado', ?)`,
      today,
      dayId,
      new Date().toISOString(),
    );
  });
}

/** Deshace el último salto de hoy. */
export async function undoCycleSkip(db: SQLiteDatabase, today: string): Promise<void> {
  await db.runAsync(
    `DELETE FROM cycle_mark WHERE rowid = (
       SELECT rowid FROM cycle_mark WHERE date = ? AND kind = 'saltado' ORDER BY created_at DESC LIMIT 1)`,
    today,
  );
}

/** Elige a mano el día de hoy ("Cambiar día" o "Entrenar igual"); el ciclo sigue desde el que se haga. */
export async function chooseCycleDay(db: SQLiteDatabase, today: string, dayId: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM cycle_mark WHERE date = ? AND kind = 'elegido'`, today);
    await db.runAsync(
      `INSERT INTO cycle_mark (date, routine_day_id, kind, created_at) VALUES (?, ?, 'elegido', ?)`,
      today,
      dayId,
      new Date().toISOString(),
    );
  });
}

// ——— Editar el ciclo ———

type DayRow = { id: string; weekday: number | null; position: number };

async function dayRows(db: SQLiteDatabase, routineId: string): Promise<DayRow[]> {
  return db.getAllAsync<DayRow>(
    `SELECT id, weekday, position FROM routine_day WHERE routine_id = ? ORDER BY position`,
    routineId,
  );
}

async function writeOrder(db: SQLiteDatabase, ids: string[]): Promise<void> {
  for (const [i, id] of ids.entries()) await db.runAsync(`UPDATE routine_day SET position = ? WHERE id = ?`, i, id);
}

/**
 * Cambia el modo de la rutina. A ciclo: los días quedan en el orden de la semana con descansos que mantienen el
 * ritmo. A semanal: cada día recupera su día de la semana y los demás van a los libres (como mucho 7 días).
 */
export async function setRoutineMode(db: SQLiteDatabase, routineId: string, mode: RoutineMode): Promise<void> {
  await db.withTransactionAsync(async () => {
    const rows = await dayRows(db, routineId);
    if (mode === 'ciclo') {
      const order = cycleFromWeekdays(rows);
      await writeOrder(
        db,
        order.map((d) => d.id),
      );
      for (const d of order) {
        await db.runAsync(`UPDATE routine_day SET rest_after = ? WHERE id = ?`, d.restAfter, d.id);
      }
    } else {
      const weekdays = weekdaysFromCycle(rows);
      if (!weekdays) throw new Error(texts().routines.cycle.tooManyDays);
      await db.runAsync(`UPDATE routine_day SET weekday = NULL WHERE routine_id = ?`, routineId);
      for (const [id, w] of weekdays) await db.runAsync(`UPDATE routine_day SET weekday = ? WHERE id = ?`, w, id);
    }
    await db.runAsync(`UPDATE routine SET mode = ? WHERE id = ?`, mode, routineId);
  });
}

/** Sube (-1) o baja (+1) un día en el orden del ciclo. */
export async function moveCycleDay(db: SQLiteDatabase, routineId: string, dayId: string, dir: -1 | 1): Promise<void> {
  await reorder(db, routineId, dayId, (i) => i + dir);
}

/** Lleva un día al puesto `to` del ciclo (desde 0), como al arrastrarlo. */
export async function placeCycleDay(db: SQLiteDatabase, routineId: string, dayId: string, to: number): Promise<void> {
  await reorder(db, routineId, dayId, () => to);
}

async function reorder(db: SQLiteDatabase, routineId: string, dayId: string, target: (i: number) => number) {
  await db.withTransactionAsync(async () => {
    const ids = (await dayRows(db, routineId)).map((r) => r.id);
    const i = ids.indexOf(dayId);
    const j = target(i);
    if (i < 0 || j < 0 || j >= ids.length) return;
    await writeOrder(db, moveTo(ids, i, j));
  });
}

export async function setRestAfter(db: SQLiteDatabase, dayId: string, n: number): Promise<void> {
  await db.runAsync(`UPDATE routine_day SET rest_after = ? WHERE id = ?`, Math.max(0, Math.min(MAX_REST, n)), dayId);
}

/**
 * Agrega un día al ciclo (vacío o copia de otro, sin día de la semana). Con `after` va justo después de ese
 * día; si no, al final. Devuelve su id.
 */
export async function addCycleDay(
  db: SQLiteDatabase,
  routineId: string,
  copyOf: string | null,
  after: string | null = null,
): Promise<string> {
  let dayId = '';
  await db.withTransactionAsync(async () => {
    const ids = (await dayRows(db, routineId)).map((r) => r.id);
    const source = copyOf ? await dayById(db, copyOf) : null;
    dayId = await insertDay(db, routineId, ids.length, {
      name: source?.name ?? texts().names.newDay,
      weekday: null,
      exercises: source?.exercises ?? [],
    });
    const at = after ? ids.indexOf(after) + 1 : ids.length;
    ids.splice(at > 0 ? at : ids.length, 0, dayId);
    await writeOrder(db, ids);
  });
  return dayId;
}
