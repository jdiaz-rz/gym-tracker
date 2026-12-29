// Progreso: historial por variante, récords por zona y metas (ADR 0004).
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { workingSets } from '@/domain/progression';
import { type Goal, type HistSet, topSet } from '@/domain/records';

import { getExercise, getVariant, isAssistedVariant } from './catalog';
import { attachDrops } from './drops';
import { exerciseName, variantName } from './factory-names';

/** Todas las series de una variante, de la más vieja a la más nueva. */
export async function getVariantSets(db: SQLiteDatabase, variantId: string): Promise<HistSet[]> {
  const sets = await db.getAllAsync<HistSet>(
    `SELECT st.id, se.date, st.weight_kg AS weightKg, st.reps
     FROM exercise_set st JOIN session se ON se.id = st.session_id
     WHERE st.variant_id = ? ORDER BY se.date, st.created_at`,
    variantId,
  );
  return attachDrops(db, sets);
}

/** Días de descarga: no dicen cuánto se progresó ni qué peso toca. */
export async function deloadDates(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ date: string }>(`SELECT date FROM session WHERE deload = 1`);
  return new Set(rows.map((r) => r.date));
}

/** Récord de un ejercicio en la variante que más se ha usado (más sesiones; empate: la más reciente). */
export type ExerciseRecord = {
  exercise: Pick<Exercise, 'id' | 'name' | 'primaryMuscle'>;
  variant: Pick<Variant, 'id' | 'name' | 'unit' | 'dumbbellPair'>;
  /** Máquina asistida: la carga es ayuda y mejorar es usar menos. */
  assisted: boolean;
  /** La carga es lastre: no cuenta el cuerpo. */
  added: boolean;
  /** Carga más alta levantada, o la menor ayuda (lo que se muestra primero en Récords). */
  heaviestKg: number;
  /** Repeticiones de esa serie. */
  heaviestReps: number;
  maxReps: number;
  sessions: number;
  lastDate: string;
  /** Otras variantes del ejercicio con series. */
  otherVariants: number;
  /** Alguna serie lleva carga o ayuda; si no, lo que mejora son las repeticiones. */
  loaded: boolean;
  /** Se mide por tiempo: las repeticiones son segundos. */
  timed: boolean;
  /** El peso de trabajo de cada día (o las repeticiones, sin carga), en orden y sin las descargas si hay otros. */
  days: { date: string; value: number }[];
};

type Row = {
  exercise_id: string;
  exercise_name: string;
  primary_muscle: Exercise['primaryMuscle'];
  variant_id: string;
  variant_name: string;
  equipment: Variant['equipment'];
  unit: Variant['unit'];
  dumbbell_pair: number;
  timed: number;
  date: string;
  deload: number;
  weight_kg: number;
  reps: number;
};

function push<T>(to: Map<string, T[]>, key: string, value: T): void {
  const list = to.get(key);
  if (list) list.push(value);
  else to.set(key, [value]);
}

function valueByDay(rows: Row[], assisted: boolean, loaded: boolean): ExerciseRecord['days'] {
  const normal = rows.filter((r) => r.deload === 0);
  const byDate = new Map<string, Row[]>();
  for (const r of normal.length ? normal : rows) push(byDate, r.date, r);
  return [...byDate.keys()].sort().map((date) => {
    const sets = byDate.get(date)!.map((r) => ({ weightKg: r.weight_kg, reps: r.reps }));
    return { date, value: loaded ? workingSets(sets, assisted)!.weightKg : Math.max(...sets.map((s) => s.reps)) };
  });
}

export async function listRecords(db: SQLiteDatabase): Promise<ExerciseRecord[]> {
  const rows = await db.getAllAsync<Row>(
    `SELECT e.id AS exercise_id, e.name AS exercise_name, e.primary_muscle, v.id AS variant_id,
            v.name AS variant_name, v.equipment, v.unit, v.dumbbell_pair, e.timed, se.date, se.deload, st.weight_kg,
            st.reps
     FROM exercise_set st
     JOIN session se ON se.id = st.session_id
     JOIN variant v ON v.id = st.variant_id
     JOIN exercise e ON e.id = st.exercise_id`,
  );
  const byVariant = new Map<string, Row[]>();
  for (const r of rows) push(byVariant, r.variant_id, r);

  const byExercise = new Map<string, { rows: Row[]; sessions: number; lastDate: string }[]>();
  for (const vr of byVariant.values()) {
    const dates = [...new Set(vr.map((r) => r.date))].sort();
    const entry = { rows: vr, sessions: dates.length, lastDate: dates.at(-1)! };
    const id = vr[0].exercise_id;
    byExercise.set(id, [...(byExercise.get(id) ?? []), entry]);
  }

  return [...byExercise.values()].map((variants) => {
    const main = [...variants].sort((a, b) => b.sessions - a.sessions || b.lastDate.localeCompare(a.lastDate))[0];
    const r = main.rows[0];
    const assisted = isAssisted({ id: r.variant_id, name: r.variant_name });
    const sets = main.rows.map((x) => ({ weightKg: x.weight_kg, reps: x.reps }));
    const top = topSet(sets, assisted);
    const loaded = assisted || sets.some((s) => s.weightKg > 0);
    return {
      exercise: {
        id: r.exercise_id,
        name: exerciseName(r.exercise_id, r.exercise_name),
        primaryMuscle: r.primary_muscle,
      },
      variant: {
        id: r.variant_id,
        name: variantName(r.variant_id, r.variant_name),
        unit: r.unit,
        dumbbellPair: r.dumbbell_pair === 1,
      },
      assisted,
      added: r.equipment === 'peso_corporal',
      heaviestKg: top?.weightKg ?? 0,
      heaviestReps: top?.reps ?? 0,
      maxReps: Math.max(...sets.map((s) => s.reps)),
      sessions: main.sessions,
      lastDate: main.lastDate,
      otherVariants: variants.length - 1,
      loaded,
      timed: r.timed === 1,
      days: valueByDay(main.rows, assisted, loaded),
    };
  });
}

/**
 * Carga más alta levantada (al menos 1 repetición) en una variante, y desde qué día llega a `targetKg`.
 * En máquina asistida, la menor ayuda y desde qué día usó esa ayuda o menos. `kg` es null si no hay series.
 */
export async function heaviest(
  db: SQLiteDatabase,
  variantId: string,
  targetKg?: number,
): Promise<{ kg: number | null; reachedOn: string | null }> {
  const assisted = await isAssistedVariant(db, variantId);
  const max = await db.getFirstAsync<{ kg: number | null }>(
    `SELECT ${assisted ? 'MIN' : 'MAX'}(weight_kg) AS kg FROM exercise_set WHERE variant_id = ? AND reps >= 1`,
    variantId,
  );
  let reachedOn: string | null = null;
  if (targetKg !== undefined) {
    const row = await db.getFirstAsync<{ date: string | null }>(
      `SELECT MIN(se.date) AS date FROM exercise_set st JOIN session se ON se.id = st.session_id
       WHERE st.variant_id = ? AND st.reps >= 1 AND st.weight_kg ${assisted ? '<=' : '>='} ?`,
      variantId,
      assisted ? targetKg + 1e-9 : targetKg - 1e-9,
    );
    reachedOn = row?.date ?? null;
  }
  return { kg: max?.kg ?? null, reachedOn };
}

/** Lo más que se ha aguantado con ese peso o más, y desde qué día se llega a `targetSec`. */
async function longest(
  db: SQLiteDatabase,
  variantId: string,
  minKg: number,
  targetSec: number,
): Promise<{ sec: number; reachedOn: string | null }> {
  const row = await db.getFirstAsync<{ sec: number | null; reached: string | null }>(
    `SELECT MAX(st.reps) AS sec, MIN(CASE WHEN st.reps >= ? THEN se.date END) AS reached
     FROM exercise_set st JOIN session se ON se.id = st.session_id WHERE st.variant_id = ? AND st.weight_kg >= ?`,
    targetSec,
    variantId,
    minKg - 1e-9,
  );
  return { sec: row?.sec ?? 0, reachedOn: row?.reached ?? null };
}

export type GoalView = {
  goal: Goal;
  exercise: Exercise;
  variant: Variant;
  /** Hasta dónde va: kg, o segundos si la meta es de tiempo. */
  current: number;
  /** Primer día en que se cumplió, o null. */
  reachedOn: string | null;
};

type GoalRow = {
  id: string;
  variant_id: string;
  target_kg: number;
  deadline: string | null;
  created_on: string;
  start_kg: number;
  target_sec: number | null;
  start_sec: number | null;
};

const toGoal = (r: GoalRow): Goal => ({
  id: r.id,
  variantId: r.variant_id,
  targetKg: r.target_kg,
  deadline: r.deadline,
  createdOn: r.created_on,
  startKg: r.start_kg,
  time: r.target_sec === null ? null : { target: r.target_sec, start: r.start_sec ?? 0 },
});

export async function getGoal(db: SQLiteDatabase, id: string): Promise<Goal | null> {
  const row = await db.getFirstAsync<GoalRow>(`SELECT * FROM goal WHERE id = ?`, id);
  return row ? toGoal(row) : null;
}

/** Metas con su ejercicio, variante y avance; primero las de fecha límite más cercana y al final las sin fecha. */
export async function listGoals(db: SQLiteDatabase): Promise<GoalView[]> {
  const rows = await db.getAllAsync<GoalRow>(`SELECT * FROM goal ORDER BY deadline IS NULL, deadline, created_at`);
  const views: GoalView[] = [];
  for (const r of rows) {
    const goal = toGoal(r);
    const variant = await getVariant(db, goal.variantId);
    const ex = variant ? await getExercise(db, variant.exerciseId) : null;
    if (!variant || !ex) continue;
    if (goal.time) {
      const { sec, reachedOn } = await longest(db, variant.id, goal.targetKg, goal.time.target);
      views.push({ goal, exercise: ex.exercise, variant, current: sec, reachedOn });
      continue;
    }
    const h = await heaviest(db, variant.id, goal.targetKg);
    views.push({
      goal,
      exercise: ex.exercise,
      variant,
      current: h.kg ?? (isAssisted(variant) ? goal.startKg : 0),
      reachedOn: h.reachedOn,
    });
  }
  return views;
}

/**
 * Crea o cambia una meta. Con `targetSec` es de tiempo. Al crearla, el punto de partida es hoy con lo mejor que había.
 * Al cambiarla se conserva el punto de partida, salvo que pase a medir otra cosa: otra variante, tiempo en vez de
 * peso, o tiempo con otro peso.
 */
export async function saveGoal(
  db: SQLiteDatabase,
  input: { id?: string; variantId: string; targetKg: number; targetSec?: number | null; deadline: string | null },
  today: string,
): Promise<string> {
  const old = input.id ? await getGoal(db, input.id) : null;
  const targetSec = input.targetSec ?? null;
  const sameKind = targetSec === null ? !old?.time : !!old?.time && old.targetKg === input.targetKg;
  if (old && old.variantId === input.variantId && sameKind) {
    await db.runAsync(
      `UPDATE goal SET target_kg = ?, target_sec = ?, deadline = ? WHERE id = ?`,
      input.targetKg,
      targetSec,
      input.deadline,
      old.id,
    );
    return old.id;
  }
  const kg = (await heaviest(db, input.variantId)).kg ?? 0;
  const sec = targetSec === null ? null : (await longest(db, input.variantId, input.targetKg, targetSec)).sec;
  if (old) {
    await db.runAsync(
      `UPDATE goal SET variant_id = ?, target_kg = ?, target_sec = ?, deadline = ?, created_on = ?, start_kg = ?,
         start_sec = ? WHERE id = ?`,
      input.variantId,
      input.targetKg,
      targetSec,
      input.deadline,
      today,
      kg,
      sec,
      old.id,
    );
    return old.id;
  }
  const id = Crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO goal (id, variant_id, target_kg, target_sec, deadline, created_on, start_kg, start_sec, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.variantId,
    input.targetKg,
    targetSec,
    input.deadline,
    today,
    kg,
    sec,
    new Date().toISOString(),
  );
  return id;
}

export async function deleteGoal(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM goal WHERE id = ?`, id);
}
