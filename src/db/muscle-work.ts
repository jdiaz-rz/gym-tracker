// Series por músculo de los últimos días, para el cuerpo de Progreso. Se calcula al abrir, no se guarda.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { WORK_DAYS, type Work, workByMuscle } from '@/domain/muscle-work';
import { addDays } from '@/domain/week';

import { exerciseName } from './factory-names';

export async function loadMuscleWork(db: SQLiteDatabase, today: string): Promise<Record<Muscle, Work>> {
  const rows = await db.getAllAsync<{ primary_muscle: Muscle; secondary_muscles: string }>(
    `SELECT e.primary_muscle, e.secondary_muscles
     FROM exercise_set st
     JOIN session se ON se.id = st.session_id
     JOIN exercise e ON e.id = st.exercise_id
     WHERE se.date > ? AND se.date <= ?`,
    addDays(today, -WORK_DAYS),
    today,
  );
  return workByMuscle(
    rows.map((r) => ({ primary: r.primary_muscle, secondary: r.secondary_muscles.split('|').filter(isMuscle) })),
  );
}

export type MuscleExercise = { name: string; sets: number };

/** Con qué ejercicios se trabajó cada músculo esos mismos días, del que más series tuvo al que menos. */
export async function loadMuscleExercises(
  db: SQLiteDatabase,
  today: string,
): Promise<Partial<Record<Muscle, MuscleExercise[]>>> {
  const rows = await db.getAllAsync<{ muscle: Muscle; id: string; name: string; sets: number }>(
    `SELECT e.primary_muscle AS muscle, e.id, e.name, COUNT(*) AS sets
     FROM exercise_set st
     JOIN session se ON se.id = st.session_id
     JOIN exercise e ON e.id = st.exercise_id
     WHERE se.date > ? AND se.date <= ?
     GROUP BY e.id
     ORDER BY sets DESC, e.name`,
    addDays(today, -WORK_DAYS),
    today,
  );
  const out: Partial<Record<Muscle, MuscleExercise[]>> = {};
  for (const r of rows) (out[r.muscle] ??= []).push({ name: exerciseName(r.id, r.name), sets: r.sets });
  return out;
}
