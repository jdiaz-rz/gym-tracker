// Rangos de fuerza por músculo. Se calculan al abrir con las series guardadas; no se guarda nada.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from '@/domain/anatomy';
import { RANK_LIFTS } from '@/domain/rank-lifts';
import { type MuscleRank, type Person, type Rank, type RankSet, muscleRanks, rankUp } from '@/domain/ranks';
import type { WeightUnit } from '@/domain/units';

import { exerciseName, variantName } from './factory-names';
import { getProfile, listBodyWeights } from './profile';

/** Cómo se anota cada variante que da rango, para decir cuánto falta en su unidad. */
export type RankedLift = { exerciseName: string; variantName: string; unit: WeightUnit; increment: number };

/**
 * Corre `log` (anotar una serie) y dice a qué rango subió ese músculo con ella, o null si no subió. El primer
 * rango que se saca no avisa.
 */
export async function withRankUp(
  db: SQLiteDatabase,
  variantId: string,
  muscle: Muscle,
  log: () => Promise<unknown>,
): Promise<Rank | null> {
  if (!RANK_LIFTS[variantId]) {
    await log();
    return null;
  }
  const before = await loadRanks(db);
  await log();
  const after = await loadRanks(db);
  return rankUp(before.muscles?.[muscle] ?? null, after.muscles?.[muscle] ?? null);
}

/** `person` es null si falta el sexo o el peso corporal: sin eso no hay con quién comparar. */
export type Ranks =
  | { person: Person; muscles: Record<Muscle, MuscleRank | null>; lifts: Record<string, RankedLift> }
  | { person: null; muscles: null };

/** Con quién se compara, o null si falta el sexo o el peso corporal. */
async function loadPerson(db: SQLiteDatabase): Promise<Person | null> {
  const [{ sex, birthDate }, weights] = await Promise.all([getProfile(db), listBodyWeights(db)]);
  return sex === null || weights.length === 0 ? null : { sex, birthDate, weights };
}

const IDS = Object.keys(RANK_LIFTS);
const MARKS = IDS.map(() => '?').join(', ');

/** Las series que dan rango, sin las de descarga. */
function rankSets(db: SQLiteDatabase): Promise<(RankSet & { muscle: Muscle })[]> {
  return db.getAllAsync<RankSet & { muscle: Muscle }>(
    `SELECT DISTINCT st.variant_id AS variantId, se.date, st.weight_kg AS weightKg, st.reps, e.primary_muscle AS muscle
     FROM exercise_set st
     JOIN session se ON se.id = st.session_id
     JOIN exercise e ON e.id = st.exercise_id
     WHERE se.deload = 0 AND st.variant_id IN (${MARKS})`,
    ...IDS,
  );
}

/** Los rangos como estaban antes de entrenar esa fecha y como quedaron, o null si no hay con quién comparar. */
export async function ranksAround(db: SQLiteDatabase, date: string) {
  const person = await loadPerson(db);
  if (!person) return null;
  const sets = await rankSets(db);
  const until = (ok: (d: string) => boolean) =>
    muscleRanks(
      sets.filter((s) => ok(s.date)),
      person,
    );
  return { before: until((d) => d < date), after: until((d) => d <= date) };
}

export async function loadRanks(db: SQLiteDatabase): Promise<Ranks> {
  const person = await loadPerson(db);
  if (!person) return { person: null, muscles: null };
  const sets = await rankSets(db);
  const rows = await db.getAllAsync<
    { id: string; variant: string; exerciseId: string; name: string } & Pick<RankedLift, 'unit' | 'increment'>
  >(
    `SELECT v.id, v.name AS variant, v.unit, v.increment, e.id AS exerciseId, e.name FROM variant v JOIN exercise e ON e.id = v.exercise_id
     WHERE v.id IN (${MARKS})`,
    ...IDS,
  );
  const lifts = Object.fromEntries(
    rows.map((r) => [
      r.id,
      {
        exerciseName: exerciseName(r.exerciseId, r.name),
        variantName: variantName(r.id, r.variant),
        unit: r.unit,
        increment: r.increment,
      },
    ]),
  );
  return { person, muscles: muscleRanks(sets, person), lifts };
}
