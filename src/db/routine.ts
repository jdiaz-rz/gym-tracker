// Lectura de la rutina activa con sus días, ejercicios programados y opciones.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import {
  optionOf,
  type Effort,
  type OptionMode,
  type Routine,
  type RoutineDay,
  type RoutineMode,
  type ScheduledExercise,
  type Weekday,
  cleanDayName,
} from '@/domain/routine';

import { exerciseName, routineText } from './factory-names';
import { NO_OWN_REST, getNormalRest } from './rest';

type RoutineRow = { id: string; name: string; mode: RoutineMode };
type DayRow = { id: string; name: string; weekday: number | null; rest_after: number };
type ScheduledRow = {
  id: string;
  routine_day_id: string;
  option_mode: OptionMode;
  sets: number;
  reps_min: number;
  reps_max: number;
  effort: 'fallo' | 'reserva';
  rir_min: number | null;
  rir_max: number | null;
  rest_sec: number | null;
  superset_group: number | null;
  note: string;
  drop_last: number;
};
type OptionRow = { scheduled_exercise_id: string; exercise_id: string; name: string; timed: number };

/** La rutina activa completa, o null si no hay ninguna. */
/** Guarda el descanso elegido para un ejercicio programado. */
export async function setScheduledRest(db: SQLiteDatabase, scheduledExerciseId: string, sec: number): Promise<void> {
  await db.runAsync(`UPDATE scheduled_exercise SET rest_sec = ? WHERE id = ?`, sec, scheduledExerciseId);
}

export async function getActiveRoutine(db: SQLiteDatabase): Promise<Routine | null> {
  const active = await db.getFirstAsync<{ value: string }>(`SELECT value FROM setting WHERE key = 'active_routine'`);
  return active ? getRoutine(db, active.value) : null;
}

/** Una rutina completa por su id, o null si no existe. */
export async function getRoutine(db: SQLiteDatabase, routineId: string): Promise<Routine | null> {
  const r = await db.getFirstAsync<RoutineRow>(`SELECT id, name, mode FROM routine WHERE id = ?`, routineId);
  if (!r) return null;
  const normalRestSec = await getNormalRest(db);

  const days = await db.getAllAsync<DayRow>(
    `SELECT id, name, weekday, rest_after FROM routine_day WHERE routine_id = ? ORDER BY position`,
    r.id,
  );
  const scheduled = await db.getAllAsync<ScheduledRow>(
    `SELECT se.* FROM scheduled_exercise se
     JOIN routine_day d ON d.id = se.routine_day_id
     WHERE d.routine_id = ? ORDER BY se.position`,
    r.id,
  );
  const options = await db.getAllAsync<OptionRow>(
    `SELECT o.scheduled_exercise_id, o.exercise_id, e.name, e.timed FROM scheduled_option o
     JOIN exercise e ON e.id = o.exercise_id
     JOIN scheduled_exercise se ON se.id = o.scheduled_exercise_id
     JOIN routine_day d ON d.id = se.routine_day_id
     WHERE d.routine_id = ? ORDER BY o.position`,
    r.id,
  );

  const toExercise = (s: ScheduledRow): ScheduledExercise => {
    const effort: Effort =
      s.effort === 'fallo' ? { kind: 'fallo' } : { kind: 'reserva', min: s.rir_min ?? 0, max: s.rir_max ?? 0 };
    return {
      id: s.id,
      options: options
        .filter((o) => o.scheduled_exercise_id === s.id)
        .map((o) => optionOf(o.exercise_id, exerciseName(o.exercise_id, o.name), o.timed === 1)),
      optionMode: s.option_mode,
      sets: s.sets,
      repsMin: s.reps_min,
      repsMax: s.reps_max,
      effort,
      normalRestSec,
      restSec: s.rest_sec,
      supersetGroup: s.superset_group,
      note: routineText(s.note),
      ...(s.drop_last === 1 && { dropLast: true }),
    };
  };

  const toDay = (d: DayRow): RoutineDay => ({
    id: d.id,
    // Los días guardados con número ("Día 4 – …", de versiones viejas o copias) se muestran sin él.
    name: routineText(cleanDayName(d.name)),
    weekday: d.weekday as Weekday | null,
    exercises: scheduled.filter((s) => s.routine_day_id === d.id).map(toExercise),
    restAfter: d.rest_after,
  });

  return { id: r.id, name: routineText(r.name), mode: r.mode, normalRestSec, days: days.map(toDay) };
}

// ——— Cambios a la rutina (desde "También en mi rutina") ———

export async function setScheduledSetsReps(
  db: SQLiteDatabase,
  id: string,
  sets: number,
  repsMin: number,
  repsMax: number,
): Promise<void> {
  await db.runAsync(
    `UPDATE scheduled_exercise SET sets = ?, reps_min = ?, reps_max = ? WHERE id = ?`,
    sets,
    repsMin,
    repsMax,
    id,
  );
}

export async function setScheduledEffort(db: SQLiteDatabase, id: string, effort: Effort): Promise<void> {
  await db.runAsync(
    `UPDATE scheduled_exercise SET effort = ?, rir_min = ?, rir_max = ? WHERE id = ?`,
    effort.kind,
    effort.kind === 'reserva' ? effort.min : null,
    effort.kind === 'reserva' ? effort.max : null,
    id,
  );
}

/** Cambia el ejercicio (o las opciones) de un ejercicio programado por uno solo. */
export async function replaceScheduledExercise(db: SQLiteDatabase, id: string, exerciseId: string): Promise<void> {
  await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ?`, id);
  await db.runAsync(
    `INSERT INTO scheduled_option (scheduled_exercise_id, position, exercise_id) VALUES (?, 0, ?)`,
    id,
    exerciseId,
  );
  await db.runAsync(`UPDATE scheduled_exercise SET option_mode = 'elegir' WHERE id = ?`, id);
}

/** Quita un ejercicio programado de la rutina. Sus series se conservan en el historial. */
export async function removeScheduled(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`UPDATE exercise_set SET scheduled_exercise_id = NULL WHERE scheduled_exercise_id = ?`, id);
  await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ?`, id);
  await db.runAsync(`DELETE FROM scheduled_exercise WHERE id = ?`, id);
}

/** Agrega un ejercicio al final de un día de rutina. Devuelve el id del nuevo ejercicio programado. */
export async function addScheduled(
  db: SQLiteDatabase,
  dayId: string,
  exerciseId: string,
  v: { sets: number; repsMin: number; repsMax: number },
): Promise<string> {
  const id = `${dayId}.${Crypto.randomUUID().slice(0, 8)}`;
  const last = await db.getFirstAsync<{ n: number | null }>(
    `SELECT MAX(position) AS n FROM scheduled_exercise WHERE routine_day_id = ?`,
    dayId,
  );
  await db.runAsync(
    `INSERT INTO scheduled_exercise
       (id, routine_day_id, position, option_mode, sets, reps_min, reps_max, effort, rir_min, rir_max,
        rest_min_sec, rest_max_sec, superset_group, note)
     VALUES (?, ?, ?, 'elegir', ?, ?, ?, 'fallo', NULL, NULL, ?, ?, NULL, '')`,
    id,
    dayId,
    (last?.n ?? -1) + 1,
    v.sets,
    v.repsMin,
    v.repsMax,
    ...NO_OWN_REST,
  );
  await db.runAsync(
    `INSERT INTO scheduled_option (scheduled_exercise_id, position, exercise_id) VALUES (?, 0, ?)`,
    id,
    exerciseId,
  );
  return id;
}

/** Guarda el orden de los ejercicios de un día (los que no estén en la lista conservan su lugar relativo al final). */
export async function reorderScheduled(db: SQLiteDatabase, dayId: string, orderedIds: string[]): Promise<void> {
  const rest = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM scheduled_exercise WHERE routine_day_id = ? ORDER BY position`,
    dayId,
  );
  const all = [...orderedIds, ...rest.map((r) => r.id).filter((id) => !orderedIds.includes(id))];
  for (const [i, id] of all.entries()) {
    await db.runAsync(`UPDATE scheduled_exercise SET position = ? WHERE id = ? AND routine_day_id = ?`, i, id, dayId);
  }
}

/** Une en biserie dos ejercicios de un día y deja el segundo justo después del primero. */
export async function pairScheduled(
  db: SQLiteDatabase,
  dayId: string,
  firstId: string,
  secondId: string,
): Promise<void> {
  const rows = await db.getAllAsync<{ id: string; superset_group: number | null }>(
    `SELECT id, superset_group FROM scheduled_exercise WHERE routine_day_id = ? ORDER BY position`,
    dayId,
  );
  const group = Math.max(0, ...rows.map((r) => r.superset_group ?? 0)) + 1;
  for (const id of [firstId, secondId]) {
    await db.runAsync(`UPDATE scheduled_exercise SET superset_group = ? WHERE id = ?`, group, id);
  }
  const ids = rows.map((r) => r.id).filter((id) => id !== secondId);
  await reorderScheduled(
    db,
    dayId,
    ids.flatMap((id) => (id === firstId ? [id, secondId] : [id])),
  );
}

export async function unpairScheduled(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`UPDATE scheduled_exercise SET superset_group = NULL WHERE id = ?`, id);
}

/** Un ejercicio que se quedó sin su pareja deja de ser biserie. */
export async function dissolveLoneGroups(db: SQLiteDatabase, dayId: string): Promise<void> {
  await db.runAsync(
    `UPDATE scheduled_exercise SET superset_group = NULL
     WHERE routine_day_id = ? AND superset_group IN (
       SELECT superset_group FROM scheduled_exercise WHERE routine_day_id = ? GROUP BY superset_group HAVING COUNT(*) = 1)`,
    dayId,
    dayId,
  );
}
