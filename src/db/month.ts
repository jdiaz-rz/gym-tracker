// Lee lo que se necesita para el resumen de un mes. Se calcula al abrir, no se guarda.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { monthRange } from '@/domain/calendar';
import { type Equipment, isAssisted } from '@/domain/catalog';
import { type MonthLift, type MonthSummary, type SetTime, monthKey, monthSummary, monthToOffer } from '@/domain/month';
import { type OutingTotals, totalsOf } from '@/domain/outings';
import { bodyOn, movesWholeBody } from '@/domain/profile';
import { type HistSet, ruleFor } from '@/domain/records';
import { OUTING_SPORTS, type OutingSportId } from '@/domain/sports';
import type { WeightUnit } from '@/domain/units';

import { attachDrops } from './drops';
import { firstTrainingDate } from './calendar';
import { exerciseName } from './factory-names';
import { listOutings } from './outings';
import { listBodyWeights } from './profile';
import { getSetting, setSetting } from './settings';

export type MonthData = {
  gym: MonthSummary;
  /** Cada ejercicio con sus series, también las de antes. */
  lifts: MonthLift[];
  /** Primer día con series de siempre. */
  first: string | null;
  /** Solo los deportes con salidas ese mes. */
  outings: { sport: OutingSportId; totals: OutingTotals }[];
};

type Row = {
  exercise_id: string;
  exercise_name: string;
  primary_muscle: Muscle;
  secondary_muscles: string;
  variant_id: string;
  variant_name: string;
  equipment: Equipment;
  unit: WeightUnit;
  dumbbell_pair: number;
  timed: number;
  created_at: string;
} & HistSet;

/** Cada ejercicio con sus series entre dos fechas (incluidas), y a qué hora se guardó cada una. */
export async function loadLifts(
  db: SQLiteDatabase,
  from: string,
  to: string,
): Promise<{ lifts: MonthLift[]; times: SetTime[] }> {
  const found = await db.getAllAsync<Row>(
    `SELECT st.id, se.date, st.weight_kg AS weightKg, st.reps, st.created_at, st.exercise_id, e.name AS exercise_name,
            e.primary_muscle, e.secondary_muscles, st.variant_id, v.name AS variant_name, v.equipment, v.unit,
            v.dumbbell_pair, e.timed
     FROM exercise_set st JOIN session se ON se.id = st.session_id
       JOIN exercise e ON e.id = st.exercise_id JOIN variant v ON v.id = st.variant_id
     WHERE se.date BETWEEN ? AND ? ORDER BY se.date, st.created_at`,
    from,
    to,
  );
  const rows = await attachDrops(db, found);
  const warmups = await db.getAllAsync<SetTime>(
    `SELECT date, created_at AS at FROM warmup_set WHERE date >= ? AND date <= ?`,
    from,
    to,
  );
  const weights = await listBodyWeights(db);
  const lifts = new Map<string, MonthLift>();
  for (const r of rows) {
    let lift = lifts.get(r.variant_id);
    if (!lift) {
      const variant = { id: r.variant_id, name: r.variant_name, equipment: r.equipment, timed: r.timed === 1 };
      const whole = movesWholeBody(r.exercise_id, isAssisted(variant) ? 'peso_corporal' : r.equipment);
      lift = {
        exerciseId: r.exercise_id,
        exerciseName: exerciseName(r.exercise_id, r.exercise_name),
        variantId: r.variant_id,
        unit: r.unit,
        pair: r.dumbbell_pair === 1,
        rule: ruleFor(variant, r.exercise_id, weights),
        bodyKg: (date) => (whole ? (bodyOn(weights, date) ?? 0) : 0),
        primary: r.primary_muscle,
        secondary: r.secondary_muscles.split('|').filter(isMuscle),
        sets: [],
      };
      lifts.set(r.variant_id, lift);
    }
    lift.sets.push({ id: r.id, date: r.date, weightKg: r.weightKg, reps: r.reps, ...(r.drops && { drops: r.drops }) });
  }
  return { lifts: [...lifts.values()], times: [...rows.map((r) => ({ date: r.date, at: r.created_at })), ...warmups] };
}

/** Null si el mes no ha llegado. */
export async function loadMonth(
  db: SQLiteDatabase,
  year: number,
  month: number,
  today: string,
): Promise<MonthData | null> {
  const { from, to } = monthRange(year, month);
  const first = await firstTrainingDate(db);
  // Todas las de antes también: dicen qué era récord en su momento.
  const { lifts, times } = await loadLifts(db, first ?? from, to);
  const gym = monthSummary(lifts, times, first, { year, month }, today);
  if (!gym) return null;
  const outings = [];
  for (const { id: sport } of OUTING_SPORTS) {
    const totals = totalsOf(await listOutings(db, sport, from, to));
    if (totals.count) outings.push({ sport, totals });
  }
  return { gym, lifts, first, outings };
}

const SEEN = 'month_seen';
/** Ofrecerlo en Hoy; '0' es que no. */
export const MONTH_OFFER_KEY = 'month_offer';

/** Ya se vio el resumen de ese mes, o se cerró su tarjeta. No borra uno más nuevo. */
export async function markMonthSeen(db: SQLiteDatabase, year: number, month: number): Promise<void> {
  const key = monthKey(year, month);
  if (key > ((await getSetting(db, SEEN)) ?? '')) await setSetting(db, SEEN, key);
}

/** El mes que acabó, para ofrecer su resumen en Hoy: si se entrenó y todavía no se ha visto. */
export async function getMonthOffer(db: SQLiteDatabase, today: string): Promise<string | null> {
  const key = monthToOffer(today);
  if (key && (await getSetting(db, MONTH_OFFER_KEY)) === '0') return null;
  if (!key || key <= ((await getSetting(db, SEEN)) ?? '')) return null;
  const row = await db.getFirstAsync<{ n: number }>(
    `SELECT EXISTS (SELECT 1 FROM exercise_set st JOIN session se ON se.id = st.session_id
                    WHERE se.date LIKE ?) AS n`,
    `${key}-%`,
  );
  return row?.n === 1 ? key : null;
}
