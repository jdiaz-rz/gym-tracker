// Lectura de la rutina activa con sus días, ejercicios programados y opciones.
import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  Effort,
  OptionMode,
  Routine,
  RoutineDay,
  RoutineMode,
  ScheduledExercise,
  Weekday,
} from '@/domain/routine';

type RoutineRow = { id: string; name: string; mode: RoutineMode };
type DayRow = { id: string; name: string; weekday: number | null };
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
  rest_min_sec: number;
  rest_max_sec: number;
  rest_sec: number | null;
  superset_group: number | null;
  note: string;
};
type OptionRow = { scheduled_exercise_id: string; exercise_id: string; name: string };

/** La rutina activa completa, o null si no hay ninguna. */
/** Guarda el descanso elegido para un ejercicio programado. */
export async function setScheduledRest(db: SQLiteDatabase, scheduledExerciseId: string, sec: number): Promise<void> {
  await db.runAsync(`UPDATE scheduled_exercise SET rest_sec = ? WHERE id = ?`, sec, scheduledExerciseId);
}

export async function getActiveRoutine(db: SQLiteDatabase): Promise<Routine | null> {
  const r = await db.getFirstAsync<RoutineRow>(
    `SELECT r.id, r.name, r.mode FROM routine r
     JOIN setting s ON s.key = 'active_routine' AND s.value = r.id`,
  );
  if (!r) return null;

  const days = await db.getAllAsync<DayRow>(
    `SELECT id, name, weekday FROM routine_day WHERE routine_id = ? ORDER BY position`,
    r.id,
  );
  const scheduled = await db.getAllAsync<ScheduledRow>(
    `SELECT se.* FROM scheduled_exercise se
     JOIN routine_day d ON d.id = se.routine_day_id
     WHERE d.routine_id = ? ORDER BY se.position`,
    r.id,
  );
  const options = await db.getAllAsync<OptionRow>(
    `SELECT o.scheduled_exercise_id, o.exercise_id, e.name FROM scheduled_option o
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
        .map((o) => ({ exerciseId: o.exercise_id, exerciseName: o.name })),
      optionMode: s.option_mode,
      sets: s.sets,
      repsMin: s.reps_min,
      repsMax: s.reps_max,
      effort,
      restMinSec: s.rest_min_sec,
      restMaxSec: s.rest_max_sec,
      restSec: s.rest_sec,
      supersetGroup: s.superset_group,
      note: s.note,
    };
  };

  const toDay = (d: DayRow): RoutineDay => ({
    id: d.id,
    name: d.name,
    weekday: d.weekday as Weekday | null,
    exercises: scheduled.filter((s) => s.routine_day_id === d.id).map(toExercise),
  });

  return { id: r.id, name: r.name, mode: r.mode, days: days.map(toDay) };
}
