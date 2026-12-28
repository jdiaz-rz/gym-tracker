// En qué orden se hicieron los ejercicios de cada entreno: sale de la hora de su primera serie.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import type { ExerciseKind } from '@/domain/catalog';
import { type PastDay, tiredBefore } from '@/domain/exercise-order';
import { workingSets } from '@/domain/progression';
import type { Work } from '@/domain/short-day';
import { addDays } from '@/domain/week';

/** Lo que se mira hacia atrás. */
const DAYS = 180;

export async function loadWorks(db: SQLiteDatabase): Promise<Map<string, Work>> {
  const rows = await db.getAllAsync<{ id: string; kind: ExerciseKind; primary: Muscle; secondary: string }>(
    `SELECT id, kind, primary_muscle AS "primary", secondary_muscles AS secondary FROM exercise`,
  );
  return new Map(
    rows.map((r) => [r.id, { kind: r.kind, primary: r.primary, secondary: r.secondary.split('|').filter(isMuscle) }]),
  );
}

type Row = { date: string; exerciseId: string; variantId: string; weightKg: number; reps: number };

/** Los días anteriores a `before` en que se hizo esa variante, del más nuevo al más viejo y sin descargas. */
export async function loadPastDays(
  db: SQLiteDatabase,
  {
    variantId,
    exerciseId,
    before,
    assisted,
  }: { variantId: string; exerciseId: string; before: string; assisted: boolean },
  works: Map<string, Work>,
): Promise<PastDay[]> {
  const rows = await db.getAllAsync<Row>(
    `SELECT se.date, st.exercise_id AS exerciseId, st.variant_id AS variantId, st.weight_kg AS weightKg, st.reps
     FROM exercise_set st JOIN session se ON se.id = st.session_id
     WHERE se.deload = 0 AND se.date < ? AND se.date >= ?
       AND se.id IN (SELECT session_id FROM exercise_set WHERE variant_id = ?)
     ORDER BY se.date DESC, st.created_at`,
    before,
    addDays(before, -DAYS),
    variantId,
  );
  return [...new Set(rows.map((r) => r.date))].map((date) => {
    const day = rows.filter((r) => r.date === date);
    const own = day.filter((r) => r.variantId === variantId);
    return {
      date,
      tired: tiredBefore(
        day.map((r) => r.exerciseId),
        exerciseId,
        works,
      ),
      weightKg: workingSets(own, assisted)!.weightKg,
    };
  });
}
