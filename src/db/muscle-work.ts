// Lo que pinta el cuerpo de Progreso: series y cambio de fuerza por músculo. Se calcula al abrir, no se guarda.
import type { SQLiteDatabase } from 'expo-sqlite';

import { MUSCLES, type Muscle, isMuscle } from '@/domain/anatomy';
import type { Variant } from '@/domain/catalog';
import { CHANGE_DAYS, RECENT_DAYS, WORK_DAYS, type Work, strengthChange, workByMuscle } from '@/domain/muscle-work';
import { ruleFor } from '@/domain/records';
import { addDays } from '@/domain/week';

import { listBodyWeights } from './profile';

export type MuscleWork = Work & { change: number | null };

type Row = {
  date: string;
  deload: number;
  exercise_id: string;
  primary_muscle: Muscle;
  secondary_muscles: string;
  variant_id: string;
  variant_name: string;
  equipment: Variant['equipment'];
  weight_kg: number;
  reps: number;
};

export async function loadMuscleWork(db: SQLiteDatabase, today: string): Promise<Record<Muscle, MuscleWork>> {
  const rows = await db.getAllAsync<Row>(
    `SELECT se.date, se.deload, e.id AS exercise_id, e.primary_muscle, e.secondary_muscles, v.id AS variant_id,
            v.name AS variant_name, v.equipment, st.weight_kg, st.reps
     FROM exercise_set st
     JOIN session se ON se.id = st.session_id
     JOIN variant v ON v.id = st.variant_id
     JOIN exercise e ON e.id = st.exercise_id
     WHERE se.date > ? AND se.date <= ?`,
    addDays(today, -CHANGE_DAYS),
    today,
  );
  const weights = await listBodyWeights(db);
  const from = addDays(today, 1 - WORK_DAYS);
  const work = workByMuscle(
    rows
      .filter((r) => r.date >= from)
      .map((r) => ({ primary: r.primary_muscle, secondary: r.secondary_muscles.split('|').filter(isMuscle) })),
  );
  const since = addDays(today, 1 - RECENT_DAYS);
  // En semana de descarga se levanta menos a propósito: no dice nada de la fuerza.
  const lifts = rows
    .filter((r) => !r.deload)
    .map((r) => ({
      muscle: r.primary_muscle,
      variantId: r.variant_id,
      date: r.date,
      weightKg: r.weight_kg,
      reps: r.reps,
      rule: ruleFor({ id: r.variant_id, name: r.variant_name, equipment: r.equipment }, r.exercise_id, weights),
    }));
  return Object.fromEntries(
    MUSCLES.map((m) => [
      m,
      {
        ...work[m],
        change: strengthChange(
          lifts.filter((l) => l.muscle === m),
          since,
        ),
      },
    ]),
  ) as Record<Muscle, MuscleWork>;
}
