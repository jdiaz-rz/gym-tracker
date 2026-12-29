// Rangos de fuerza por músculo. Se calculan al abrir con las series guardadas; no se guarda nada.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Muscle } from '@/domain/anatomy';
import { machineEases } from '@/domain/machine-ease';
import { RANK_LIFTS } from '@/domain/rank-lifts';
import { type MuscleRank, type Person, type Rank, muscleRanks, rankUp } from '@/domain/ranks';

import { type LiftVariant, type Lifts, loadLifts, loadPerson, rankedSets } from './machine-ease';

/** Cómo se anota cada variante que da rango, para decir cuánto falta en su unidad. */
export type RankedLift = LiftVariant;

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
  const person = await loadPerson(db);
  const before = person && (await loadLifts(db));
  const lift = before?.variants.find((v) => v.id === variantId)?.lift;
  await log();
  if (!before || !lift || !(lift in RANK_LIFTS)) return null;
  const after = await loadLifts(db);
  // Las dos con la medida de ahora: que una máquina quede medida no es subir de rango.
  const eases = machineEases(after.variants, after.sets, person);
  const of = (lifts: Lifts) => muscleRanks(rankedSets(lifts), person, eases)[muscle];
  return rankUp(of(before), of(after));
}

/** `person` es null si falta el sexo o el peso corporal: sin eso no hay con quién comparar. */
export type Ranks =
  | { person: Person; muscles: Record<Muscle, MuscleRank | null>; lifts: Record<string, RankedLift> }
  | { person: null; muscles: null };

/** Los rangos como estaban antes de entrenar esa fecha y como quedaron, o null si no hay con quién comparar. */
export async function ranksAround(db: SQLiteDatabase, date: string) {
  const person = await loadPerson(db);
  if (!person) return null;
  const { variants, sets } = await loadLifts(db);
  const known = sets.filter((s) => s.date <= date);
  const eases = machineEases(variants, known, person);
  const of = (list: typeof known) => muscleRanks(rankedSets({ variants, sets: list }), person, eases);
  return { before: of(known.filter((s) => s.date < date)), after: of(known) };
}

/** Los rangos como estaban al terminar cada fecha, todos con la medida de la última. Null si no hay con quién comparar. */
export async function ranksAt(db: SQLiteDatabase, dates: string[]) {
  const person = await loadPerson(db);
  if (!person) return null;
  const { variants, sets } = await loadLifts(db);
  const until = (date: string) => sets.filter((s) => s.date <= date);
  const eases = machineEases(variants, until(dates[dates.length - 1]), person);
  return dates.map((date) => muscleRanks(rankedSets({ variants, sets: until(date) }), person, eases));
}

export async function loadRanks(db: SQLiteDatabase): Promise<Ranks> {
  const person = await loadPerson(db);
  if (!person) return { person: null, muscles: null };
  const lifts = await loadLifts(db);
  const eases = machineEases(lifts.variants, lifts.sets, person);
  return {
    person,
    muscles: muscleRanks(rankedSets(lifts), person, eases),
    lifts: Object.fromEntries(lifts.variants.map((v) => [v.id, v])),
  };
}
