// Series por músculo de los últimos días, para el cuerpo de Progreso. Se calcula al abrir, no se guarda.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { WORK_DAYS, type Work, workByMuscle } from '@/domain/muscle-work';
import { addDays } from '@/domain/week';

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
