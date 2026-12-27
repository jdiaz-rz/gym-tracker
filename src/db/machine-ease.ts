// Lo que hace falta para medir cuánto cuesta el mismo peso en cada máquina: a qué se parece cada variante, sus series
// y lo que la persona corrigió a mano. La medida no se guarda: se calcula con las series cada vez.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from '@/domain/anatomy';
import { type Equipment, isAssisted } from '@/domain/catalog';
import { type Ease, type EaseVariant, machineEases } from '@/domain/machine-ease';
import { RANK_LIFTS } from '@/domain/rank-lifts';
import { type Person, type RankSet, movesBody } from '@/domain/ranks';
import type { WeightUnit } from '@/domain/units';

import { exerciseName, variantName } from './factory-names';
import { getProfile, listBodyWeights } from './profile';

/** Migración 29: marca, a qué variante de fábrica se parece una propia y la medida puesta a mano. */
export async function addMachineEase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    ALTER TABLE variant ADD COLUMN brand TEXT;
    ALTER TABLE variant ADD COLUMN like_id TEXT;
    ALTER TABLE variant ADD COLUMN ease REAL CHECK (ease > 0);
  `);
  await linkVariants(db);
}

/** Une cada máquina propia sin copiar con la de fábrica del mismo ejercicio y equipo, si hay. Las asistidas no. */
export async function linkVariants(db: SQLiteDatabase): Promise<void> {
  await db.runAsync(
    `UPDATE variant SET like_id = (
       SELECT f.id FROM variant f
       WHERE f.exercise_id = variant.exercise_id AND f.is_custom = 0 AND f.equipment = variant.equipment
         AND f.id NOT LIKE '%.asistida'
       ORDER BY f.sort_order, f.id LIMIT 1)
     WHERE is_custom = 1 AND like_id IS NULL AND equipment IN ('maquina', 'polea', 'smith')
       AND name NOT LIKE '%asistid%' AND name NOT LIKE '%assisted%'`,
  );
}

export async function setVariantBrand(db: SQLiteDatabase, variantId: string, brand: string): Promise<void> {
  await db.runAsync(`UPDATE variant SET brand = ? WHERE id = ?`, brand.trim() || null, variantId);
}

/** Pone la medida a mano, o vuelve a medirla sola con null. */
export async function setVariantEase(db: SQLiteDatabase, variantId: string, factor: number | null): Promise<void> {
  await db.runAsync(`UPDATE variant SET ease = ? WHERE id = ?`, factor, variantId);
}

/** Con quién se compara, o null si falta el sexo o el peso corporal. */
export async function loadPerson(db: SQLiteDatabase): Promise<Person | null> {
  const [{ sex, birthDate }, weights] = await Promise.all([getProfile(db), listBodyWeights(db)]);
  return sex === null || weights.length === 0 ? null : { sex, birthDate, weights };
}

/** Una variante con lo que hace falta para nombrarla y escribir su peso. */
export type LiftVariant = EaseVariant & {
  exerciseName: string;
  variantName: string;
  brand: string | null;
  unit: WeightUnit;
  increment: number;
  equipment: Equipment;
  dumbbellPair: boolean;
};

type Row = {
  id: string;
  exercise_id: string;
  like_id: string | null;
  name: string;
  exercise_name: string;
  muscle: Muscle;
  brand: string | null;
  ease: number | null;
  unit: WeightUnit;
  increment: number;
  equipment: Equipment;
  dumbbell_pair: number;
  archived: number;
};

export type LiftSet = RankSet & { muscle: Muscle; lift: string };
export type Lifts = { variants: LiftVariant[]; sets: LiftSet[] };

/** Las variantes que se pueden comparar, sin las asistidas (ahí el peso es ayuda) ni las que se miden por tiempo, y sus series sin las de descarga. */
export async function loadLifts(db: SQLiteDatabase): Promise<Lifts> {
  const [rows, sets] = await Promise.all([
    db.getAllAsync<Row>(
      `SELECT v.id, v.exercise_id, v.like_id, v.name, e.name AS exercise_name, e.primary_muscle AS muscle, v.brand, v.ease,
              v.unit, v.increment, v.equipment, v.dumbbell_pair, v.archived
       FROM variant v JOIN exercise e ON e.id = v.exercise_id WHERE e.timed = 0`,
    ),
    db.getAllAsync<RankSet & { muscle: Muscle }>(
      `SELECT DISTINCT st.variant_id AS variantId, se.date, st.weight_kg AS weightKg, st.reps, e.primary_muscle AS muscle
       FROM exercise_set st JOIN session se ON se.id = st.session_id JOIN exercise e ON e.id = st.exercise_id
       WHERE se.deload = 0 AND e.timed = 0`,
    ),
  ]);
  const variants = rows
    .filter((r) => !isAssisted(r))
    .map((r) => ({
      id: r.id,
      exerciseId: r.exercise_id,
      muscle: r.muscle,
      lift: r.like_id ?? r.id,
      manual: r.ease,
      exerciseName: exerciseName(r.exercise_id, r.exercise_name),
      variantName: variantName(r.id, r.name),
      brand: r.brand,
      unit: r.unit,
      increment: r.increment,
      equipment: r.equipment,
      dumbbellPair: r.dumbbell_pair === 1,
      archived: r.archived === 1,
    }));
  const lift = new Map(variants.map((v) => [v.id, v.lift]));
  return {
    variants,
    sets: sets.flatMap((s) => (lift.has(s.variantId) ? [{ ...s, lift: lift.get(s.variantId)! }] : [])),
  };
}

export const rankedSets = (lifts: Lifts) => lifts.sets.filter((s) => s.lift in RANK_LIFTS);

/** Sin sexo se compara igual entre ejercicios; sin peso corporal no se cuentan los que mueven el cuerpo. */
export async function loadEases(
  db: SQLiteDatabase,
): Promise<Lifts & { person: Person; eases: Record<string, Ease>; knowsBody: boolean }> {
  const [lifts, profile, weights] = await Promise.all([loadLifts(db), getProfile(db), listBodyWeights(db)]);
  const knowsBody = weights.length > 0;
  const person: Person = {
    sex: profile.sex ?? 'hombre',
    birthDate: profile.birthDate,
    weights: knowsBody ? weights : [{ date: '2000-01-01', kg: 75 }],
  };
  const ok = (lift: string) => knowsBody || !movesBody(lift);
  const variants = lifts.variants.filter((v) => ok(v.lift));
  const sets = lifts.sets.filter((s) => ok(s.lift));
  return { variants, sets, person, knowsBody, eases: machineEases(variants, sets, person) };
}
