// Guardar un día de rutina editado "para siempre": nombre, día de la semana y ejercicios, todo de una vez.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { type DayDraft, type Sibling, isNew, occupant } from '@/domain/day-draft';
import { texts } from '@/i18n';
import { type RoutineDay, type ScheduledExercise, type Weekday, cleanDayName } from '@/domain/routine';
import { baseItems } from '@/domain/today';
import type { PlannedDay } from '@/domain/week';

import { routineText, storedText } from './factory-names';
import { getRoutine, removeScheduled } from './routine';
import { NO_OWN_REST } from './rest';
import { loadItems, writeItems } from './today';

/** Un día de rutina con los demás días de su rutina y si es la rutina activa. */
export type DayToEdit = { routineId: string; active: boolean; day: RoutineDay; siblings: Sibling[] };

/** Desde cuándo vale un cambio de día de la semana en la rutina activa. */
export type WeekdayFrom = 'esta_semana' | 'proximo_lunes';

/** La semana en curso, para decidir qué pasa con ella al cambiar el día de la semana. */
export type WeekContext = { weekStart: string; today: string; plan: PlannedDay[] };

export async function siblingsOf(db: SQLiteDatabase, routineId: string): Promise<Sibling[]> {
  const rows = await db.getAllAsync<{ id: string; name: string; weekday: number | null }>(
    `SELECT id, name, weekday FROM routine_day WHERE routine_id = ? ORDER BY position`,
    routineId,
  );
  return rows.map((r) => ({ id: r.id, name: routineText(cleanDayName(r.name)), weekday: r.weekday as Weekday | null }));
}

/** Un día de cualquier rutina (también de los días guardados) por su id. */
export async function dayById(db: SQLiteDatabase, dayId: string): Promise<RoutineDay | null> {
  const routineId = await routineOfDay(db, dayId);
  const routine = routineId ? await getRoutine(db, routineId) : null;
  return routine?.days.find((d) => d.id === dayId) ?? null;
}

export async function routineOfDay(db: SQLiteDatabase, dayId: string): Promise<string | null> {
  const r = await db.getFirstAsync<{ routine_id: string }>(`SELECT routine_id FROM routine_day WHERE id = ?`, dayId);
  return r?.routine_id ?? null;
}

/**
 * Guarda el borrador. Si el día de la semana elegido ya lo tenía otro día, los dos se intercambian.
 * En la rutina activa, `from` decide la semana en curso: 'proximo_lunes' la deja como estaba y
 * 'esta_semana' pone ya los días en su nuevo día de la semana.
 */
export async function saveDay(
  db: SQLiteDatabase,
  dayId: string,
  draft: DayDraft,
  opts: { week: WeekContext | null; from: WeekdayFrom | null },
): Promise<void> {
  await db.withTransactionAsync(async () => {
    const old = await db.getFirstAsync<{ routine_id: string; weekday: number | null }>(
      `SELECT routine_id, weekday FROM routine_day WHERE id = ?`,
      dayId,
    );
    if (!old) throw new Error(texts().errors.dayMissing);
    const siblings = await siblingsOf(db, old.routine_id);
    const other = draft.weekday !== old.weekday ? occupant(siblings, dayId, draft.weekday) : null;
    const moved = [dayId, ...(other ? [other.id] : [])];

    if (draft.weekday !== old.weekday && opts.week) {
      if (opts.from === 'proximo_lunes') {
        // Esta semana sigue como estaba: se guarda la fecha que tenían hoy esos días.
        for (const p of opts.week.plan.filter((x) => moved.includes(x.dayId))) {
          await db.runAsync(
            `INSERT OR REPLACE INTO planned_day (week_start, routine_day_id, date, mark) VALUES (?, ?, ?, ?)`,
            opts.week.weekStart,
            p.dayId,
            p.date,
            p.mark,
          );
        }
      } else {
        // Desde esta semana: se olvidan los cambios de la semana de esos días y toman su nuevo día.
        for (const id of moved) {
          await db.runAsync(
            `DELETE FROM planned_day WHERE week_start = ? AND routine_day_id = ?`,
            opts.week.weekStart,
            id,
          );
        }
      }
    }

    if (other) await db.runAsync(`UPDATE routine_day SET weekday = ? WHERE id = ?`, old.weekday, other.id);
    await db.runAsync(
      `UPDATE routine_day SET name = ?, weekday = ? WHERE id = ?`,
      storedText(draft.name.trim()),
      draft.weekday,
      dayId,
    );

    const before = await db.getAllAsync<{ id: string }>(
      `SELECT id FROM scheduled_exercise WHERE routine_day_id = ?`,
      dayId,
    );
    const removed = before.map((r) => r.id).filter((id) => !draft.exercises.some((e) => e.id === id));
    for (const id of removed) await removeScheduled(db, id);

    const added: string[] = [];
    for (const [i, ex] of draft.exercises.entries()) {
      if (isNew(ex)) {
        const id = `${dayId}.${Crypto.randomUUID().slice(0, 8)}`;
        await writeScheduled(db, dayId, i, { ...ex, id }, true);
        added.push(id);
      } else {
        await writeScheduled(db, dayId, i, ex, false);
      }
    }

    // Si hoy ya tenía cambios de este día, la lista de hoy deja los quitados y suma los nuevos.
    if (opts.week) {
      const items = await loadItems(db, opts.week.today, dayId);
      if (items) {
        const kept = items.filter((it) => it.scheduledId === null || !removed.includes(it.scheduledId));
        await writeItems(db, opts.week.today, dayId, [...kept, ...baseItems(added)]);
      }
    }
  });
}

export async function writeScheduled(
  db: SQLiteDatabase,
  dayId: string,
  position: number,
  ex: ScheduledExercise,
  insert: boolean,
): Promise<void> {
  const rir = ex.effort.kind === 'reserva' ? [ex.effort.min, ex.effort.max] : [null, null];
  const values = [
    position,
    ex.optionMode,
    ex.sets,
    ex.repsMin,
    ex.repsMax,
    ex.effort.kind,
    rir[0],
    rir[1],
    ...NO_OWN_REST,
    ex.restSec,
    ex.supersetGroup,
    storedText(ex.note),
    ex.dropLast ? 1 : 0,
  ];
  if (insert) {
    await db.runAsync(
      `INSERT INTO scheduled_exercise
         (position, option_mode, sets, reps_min, reps_max, effort, rir_min, rir_max,
          rest_min_sec, rest_max_sec, rest_sec, superset_group, note, drop_last, id, routine_day_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ...values,
      ex.id,
      dayId,
    );
  } else {
    await db.runAsync(
      `UPDATE scheduled_exercise SET
         position = ?, option_mode = ?, sets = ?, reps_min = ?, reps_max = ?, effort = ?, rir_min = ?, rir_max = ?,
         rest_min_sec = ?, rest_max_sec = ?, rest_sec = ?, superset_group = ?, note = ?, drop_last = ?
       WHERE id = ? AND routine_day_id = ?`,
      ...values,
      ex.id,
      dayId,
    );
    await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ?`, ex.id);
  }
  for (const [i, o] of ex.options.entries()) {
    await db.runAsync(
      `INSERT INTO scheduled_option (scheduled_exercise_id, position, exercise_id) VALUES (?, ?, ?)`,
      ex.id,
      i,
      o.exerciseId,
    );
  }
}
