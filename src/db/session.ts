// Sesiones y series: escritura y consultas de historial (ADR 0004).
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Exercise, type Variant, isAssisted } from '@/domain/catalog';
import { type OrderNote, comparableDays, tiredBefore } from '@/domain/exercise-order';
import type { LoggedSet } from '@/domain/logging';
import { type HistSet, type Rule, ruleFor } from '@/domain/records';
import { type RoutineDay, type ScheduledExercise, proposedOption } from '@/domain/routine';
import { type SetDraft, positionOf, unsavedSets } from '@/domain/set-draft';
import { belongsTo } from '@/domain/today';
import type { WarmupSet } from '@/domain/warmup';
import { addDays } from '@/domain/week';

import { getExercise } from './catalog';
import { attachDrops } from './drops';
import { loadPastDays, loadWorks } from './exercise-order';
import { listBodyWeights } from './profile';
import { getVariantSets } from './progress';
import { listDrafts } from './set-draft';
import { addWarmup, deleteWarmup, lastWarmups, listWarmups } from './warmup';

type SetRow = {
  id: string;
  date: string;
  scheduled_exercise_id: string | null;
  exercise_id: string;
  variant_id: string;
  weight_kg: number;
  reps: number;
  rir: number | null;
};

const SELECT_SETS = `SELECT st.id, se.date, st.scheduled_exercise_id, st.exercise_id, st.variant_id,
  st.weight_kg, st.reps, st.rir, st.created_at
  FROM exercise_set st JOIN session se ON se.id = st.session_id`;

function toSet(r: SetRow): LoggedSet {
  return {
    id: r.id,
    date: r.date,
    scheduledExerciseId: r.scheduled_exercise_id,
    exerciseId: r.exercise_id,
    variantId: r.variant_id,
    weightKg: r.weight_kg,
    reps: r.reps,
    rir: r.rir,
  };
}

export type NewSet = {
  date: string;
  routineDayId: string | null;
  scheduledExerciseId: string | null;
  exerciseId: string;
  variantId: string;
  weightKg: number;
  reps: number;
  rir: number | null;
  /** La sesión es de descarga (no cuenta para la sugerencia de peso). */
  deload?: boolean;
};

/** Dónde se anota lo que se hace en una hoja: la fecha, el día y el ejercicio de la rutina. */
export type SetPlace = Pick<NewSet, 'date' | 'routineDayId' | 'scheduledExerciseId' | 'deload'>;

/**
 * Anota una serie. La sesión de esa fecha se crea sola con la primera serie y queda ligada al día que toca
 * hoy (si se movió el día después de borrar todas las series, se actualiza).
 */
export async function addSet(db: SQLiteDatabase, s: NewSet): Promise<string> {
  const id = Crypto.randomUUID();
  await db.withTransactionAsync(() => insertSet(db, s, id, new Date().toISOString()));
  return id;
}

async function insertSet(db: SQLiteDatabase, s: NewSet, id: string, createdAt: string): Promise<void> {
  await db.runAsync(
    `INSERT INTO session (id, date, routine_day_id, created_at, deload) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (date) DO UPDATE SET routine_day_id = excluded.routine_day_id, deload = excluded.deload`,
    Crypto.randomUUID(),
    s.date,
    s.routineDayId,
    createdAt,
    s.deload ? 1 : 0,
  );
  await db.runAsync(
    `INSERT INTO exercise_set
         (id, session_id, scheduled_exercise_id, exercise_id, variant_id, weight_kg, reps, rir, created_at)
       VALUES (?, (SELECT id FROM session WHERE date = ?), ?, ?, ?, ?, ?, ?, ?)`,
    id,
    s.date,
    s.scheduledExerciseId,
    s.exerciseId,
    s.variantId,
    s.weightKg,
    s.reps,
    s.rir,
    createdAt,
  );
}

/** Una serie ya guardada era de calentamiento: deja de contar. */
export async function toWarmup(db: SQLiteDatabase, setId: string): Promise<void> {
  const s = await db.getFirstAsync<SetRow & { created_at: string }>(`${SELECT_SETS} WHERE st.id = ?`, setId);
  if (!s) return;
  await db.withTransactionAsync(async () => {
    await deleteSet(db, setId);
    const { id, date, weightKg, reps, rir, exerciseId, variantId } = toSet(s);
    await addWarmup(db, { id, date, weightKg, reps, rir, exerciseId, variantId, createdAt: s.created_at });
  });
}

/** Un calentamiento ya guardado era una serie de verdad: pasa a contar. */
export async function toWorkingSet(db: SQLiteDatabase, w: WarmupSet, place: SetPlace): Promise<void> {
  const { exerciseId, variantId, weightKg, reps, rir } = w;
  await db.withTransactionAsync(async () => {
    await deleteWarmup(db, w.id);
    await insertSet(db, { ...place, exerciseId, variantId, weightKg, reps, rir }, w.id, w.createdAt);
  });
}

export async function updateSet(
  db: SQLiteDatabase,
  id: string,
  v: { weightKg: number; reps: number; rir: number | null },
): Promise<void> {
  await db.runAsync(
    `UPDATE exercise_set SET weight_kg = ?, reps = ?, rir = ? WHERE id = ?`,
    v.weightKg,
    v.reps,
    v.rir,
    id,
  );
}

export async function deleteSet(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM exercise_set WHERE id = ?`, id);
}

/** Todas las series de la sesión de esa fecha, en el orden en que se anotaron. */
export async function getSetsForDate(db: SQLiteDatabase, date: string): Promise<LoggedSet[]> {
  const rows = await db.getAllAsync<SetRow>(`${SELECT_SETS} WHERE se.date = ? ORDER BY st.created_at`, date);
  return attachDrops(db, rows.map(toSet));
}

/** La vez anterior: series de la sesión más reciente antes de `beforeDate` con esa variante. */
/** Series de la última sesión antes de una fecha con esa variante. Con `skipDeload`, sin contar descargas. */
export async function getPreviousSets(
  db: SQLiteDatabase,
  variantId: string,
  beforeDate: string,
  skipDeload = false,
): Promise<LoggedSet[]> {
  const rows = await db.getAllAsync<SetRow>(
    `${SELECT_SETS}
     WHERE st.variant_id = ? AND se.date = (
       SELECT MAX(s2.date) FROM exercise_set t2 JOIN session s2 ON s2.id = t2.session_id
       WHERE t2.variant_id = ? AND s2.date < ? ${skipDeload ? 'AND s2.deload = 0' : ''})
     ORDER BY st.created_at`,
    variantId,
    variantId,
    beforeDate,
  );
  return attachDrops(db, rows.map(toSet));
}

/** Variante usada la última vez en ese ejercicio (sin contar las borradas), si alguna vez se hizo. */
export async function getLastVariantId(db: SQLiteDatabase, exerciseId: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ variant_id: string }>(
    `SELECT st.variant_id FROM exercise_set st JOIN session se ON se.id = st.session_id JOIN variant v ON v.id = st.variant_id
     WHERE st.exercise_id = ? AND v.archived = 0 ORDER BY se.date DESC, st.created_at DESC LIMIT 1`,
    exerciseId,
  );
  return row?.variant_id ?? null;
}

/** Cuál de esos ejercicios se hizo más recientemente antes de `beforeDate` (para la alternancia). */
export async function getLastDoneAmong(
  db: SQLiteDatabase,
  exerciseIds: string[],
  beforeDate: string,
): Promise<string | undefined> {
  if (exerciseIds.length === 0) return undefined;
  const marks = exerciseIds.map(() => '?').join(', ');
  const row = await db.getFirstAsync<{ exercise_id: string }>(
    `SELECT st.exercise_id FROM exercise_set st JOIN session se ON se.id = st.session_id
     WHERE st.exercise_id IN (${marks}) AND se.date < ?
     ORDER BY se.date DESC, st.created_at DESC LIMIT 1`,
    ...exerciseIds,
    beforeDate,
  );
  return row?.exercise_id;
}

/** Todo lo que necesita la hoja de un ejercicio programado hoy. */
export type LogState = {
  exercise: Exercise;
  variants: Variant[];
  variant: Variant;
  /** Series de hoy de este ejercicio programado y este ejercicio (cualquier variante). */
  today: LoggedSet[];
  previous: LoggedSet[];
  /** Series de la sesión anterior a `previous` con esa variante (para saber si quedó corto dos veces seguidas). */
  beforeLast: LoggedSet[];
  /** Hoy va más cansado o más descansado que en `previous`. */
  order: OrderNote;
  /** La vez anterior, si no es `previous`: fue en otro momento del entreno, y hoy va más descansado o más cansado. */
  skipped: { date: string; fresher: boolean } | null;
  /** Series de esta variante antes de hoy (para avisar un nuevo récord). */
  earlier: HistSet[];
  /** Cómo se comparan las series de esta variante. */
  rule: Rule;
  /** Calentamiento de hoy en este ejercicio (cualquier variante) y el de la última vez que se hizo. */
  warmups: WarmupSet[];
  lastWarmups: WarmupSet[];
  /** Lo escrito hoy en este ejercicio sin guardar, de cualquier variante. */
  drafts: SetDraft[];
};

/**
 * Resuelve qué ejercicio y qué variante mostrar: lo elegido en pantalla, lo que quedó escrito sin guardar, lo de hoy,
 * o lo que propone la rutina (alternancia) y la última variante usada.
 */
export async function loadLogState(
  db: SQLiteDatabase,
  scheduled: ScheduledExercise,
  date: string,
  pick: { exerciseId?: string; variantId?: string },
): Promise<LogState | null> {
  const all = await getSetsForDate(db, date);
  const mine = all.filter((s) => belongsTo(s, scheduled));
  const waiting = unsavedSets(scheduled, mine, await listDrafts(db, date)).map((u) => u.draft);
  const warm = await warmupsOf(db, scheduled, date);
  let exerciseId = pick.exerciseId ?? waiting.at(-1)?.exerciseId ?? mine.at(-1)?.exerciseId ?? warm.at(-1)?.exerciseId;
  if (!exerciseId) {
    const last = await getLastDoneAmong(
      db,
      scheduled.options.map((o) => o.exerciseId),
      date,
    );
    exerciseId = proposedOption(scheduled, last).exerciseId;
  }
  const catalog = await getExercise(db, exerciseId, true);
  if (!catalog) return null;

  const today = mine.filter((s) => s.exerciseId === exerciseId);
  const warmups = warm.filter((w) => w.exerciseId === exerciseId);
  // Una variante borrada sigue aquí solo si hoy ya tiene series.
  const variants = catalog.variants.filter(
    (v) => !v.archived || [...today, ...warmups].some((s) => s.variantId === v.id),
  );
  if (variants.length === 0) return null;
  // Corregir una serie ya guardada no cambia la variante: esas se ven siempre.
  const typed = waiting.filter((d) => d.exerciseId === exerciseId && positionOf(d.key) !== null).at(-1);
  const wanted =
    pick.variantId ??
    typed?.variantId ??
    today.at(-1)?.variantId ??
    warmups.at(-1)?.variantId ??
    (await getLastVariantId(db, exerciseId));
  const variant = variants.find((v) => v.id === wanted) ?? variants.find((v) => v.isDefault) ?? variants[0];
  // Las descargas no cuentan: la vez anterior y la sugerencia miran las sesiones normales.
  // Se compara con un día en que se hizo en un momento parecido del entreno, si lo hay.
  const works = await loadWorks(db);
  const assisted = isAssisted(variant);
  const past = await loadPastDays(db, { variantId: variant.id, exerciseId, before: date, assisted }, works);
  const tired = tiredBefore(
    all.map((s) => s.exerciseId),
    exerciseId,
    works,
  );
  const { days, order, skipped } = comparableDays(past, tired, date, assisted);
  const setsOn = (day: string) => getPreviousSets(db, variant.id, addDays(day, 1), true);
  const previous = days[0] ? await setsOn(days[0].date) : await getPreviousSets(db, variant.id, date, true);
  const beforeLast = days[1] ? await setsOn(days[1].date) : [];
  const earlier = (await getVariantSets(db, variant.id)).filter((s) => s.date < date);
  return {
    exercise: catalog.exercise,
    variants,
    variant,
    today,
    previous,
    beforeLast,
    order,
    skipped: skipped && { date: skipped.date, fresher: tired < skipped.tired },
    earlier,
    rule: ruleFor(variant, exerciseId, await listBodyWeights(db)),
    warmups,
    lastWarmups: await lastWarmups(db, exerciseId, date),
    // Al final: se lee lo más reciente que se haya escrito.
    drafts: (await listDrafts(db, date)).filter((d) => d.slotId === scheduled.id && d.exerciseId === exerciseId),
  };
}

/** El calentamiento de esa fecha en los ejercicios de un puesto de la lista. */
async function warmupsOf(db: SQLiteDatabase, ex: ScheduledExercise, date: string): Promise<WarmupSet[]> {
  return (await listWarmups(db, date)).filter((w) => ex.options.some((o) => o.exerciseId === w.exerciseId));
}

export type DayProgress = Record<string, { done: number; exerciseId: string }>;

/** Por ejercicio programado del día: series hechas hoy y qué ejercicio se hace (o se propone). */
export async function getDayProgress(db: SQLiteDatabase, day: RoutineDay, date: string): Promise<DayProgress> {
  const sets = await getSetsForDate(db, date);
  const progress: DayProgress = {};
  for (const ex of day.exercises) {
    const mine = sets.filter((s) => belongsTo(s, ex));
    let exerciseId = mine.at(-1)?.exerciseId ?? (await warmupsOf(db, ex, date)).at(-1)?.exerciseId;
    if (!exerciseId) {
      const last = await getLastDoneAmong(
        db,
        ex.options.map((o) => o.exerciseId),
        date,
      );
      exerciseId = proposedOption(ex, last).exerciseId;
    }
    progress[ex.id] = { done: mine.length, exerciseId };
  }
  return progress;
}
