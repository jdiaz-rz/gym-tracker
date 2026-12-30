// Series por músculo de las últimas semanas, para el cuerpo de Progreso. Se calcula al abrir, no se guarda.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { type MuscleWeek, type Muscles, firstMonday, muscleWeeks } from '@/domain/muscle-work';

import { exerciseName } from './factory-names';

type MuscleRow = { id: string; primary_muscle: Muscle; secondary_muscles: string };
const musclesOf = (r: MuscleRow): Muscles => ({
  primary: r.primary_muscle,
  secondary: r.secondary_muscles.split('|').filter(isMuscle),
});

export async function loadMuscleWeeks(db: SQLiteDatabase, today: string): Promise<MuscleWeek[]> {
  const rows = await db.getAllAsync<MuscleRow & { date: string; deload: number; name: string; sets: number }>(
    `SELECT se.date, MAX(se.deload) AS deload, e.id, e.name, e.primary_muscle, e.secondary_muscles, COUNT(*) AS sets
     FROM exercise_set st
     JOIN session se ON se.id = st.session_id
     JOIN exercise e ON e.id = st.exercise_id
     WHERE se.date >= ? AND se.date <= ?
     GROUP BY se.date, e.id`,
    firstMonday(today),
    today,
  );
  const first = await db.getFirstAsync<{ date: string | null }>(
    `SELECT MIN(se.date) AS date FROM session se
     WHERE EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
  );
  return muscleWeeks(
    rows.map((r) => ({
      ...musclesOf(r),
      date: r.date,
      deload: r.deload === 1,
      exerciseId: r.id,
      name: exerciseName(r.id, r.name),
      sets: r.sets,
    })),
    first?.date ?? null,
    today,
  );
}

/** Los que más trabaja un ejercicio. */
export async function loadMusclesOf(db: SQLiteDatabase, exerciseId: string): Promise<Muscle[]> {
  const row = await db.getFirstAsync<MuscleRow>(
    `SELECT id, primary_muscle, secondary_muscles FROM exercise WHERE id = ?`,
    exerciseId,
  );
  return row ? [musclesOf(row).primary] : [];
}

/** Qué trabaja cada ejercicio, para contar lo que pide la rutina. */
export async function loadExerciseMuscles(db: SQLiteDatabase): Promise<Record<string, Muscles>> {
  const rows = await db.getAllAsync<MuscleRow>(`SELECT id, primary_muscle, secondary_muscles FROM exercise`);
  return Object.fromEntries(rows.map((r) => [r.id, musclesOf(r)]));
}
