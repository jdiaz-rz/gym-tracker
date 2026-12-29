// Calendario de entrenamientos: color de cada día de un rango y lo que se hizo un día.
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Equipment } from '@/domain/catalog';
import { type CalendarMark, type DoneDay, markOf, scheduledDates } from '@/domain/calendar';
import type { Drop } from '@/domain/drops';
import type { WeightUnit } from '@/domain/units';
import { type Routine, cleanDayName, isSavedDay } from '@/domain/routine';
import { type Rule, recordIds, ruleFor } from '@/domain/records';
import { REPS_DEFAULTS } from '@/domain/timed';
import { type Mark, addDays, basePlan, weekStartOf, withStored } from '@/domain/week';

import { attachDrops } from './drops';
import { exerciseName, routineText, variantName } from './factory-names';
import { exerciseNotesOn } from './notes';
import { listBodyWeights } from './profile';
import { getVariantSets } from './progress';
import { getActiveRoutine, getRoutine } from './routine';
import { listWarmups } from './warmup';

/** `first`: primer día con series (null si aún no hay ninguno). */
export type CalendarData = { marks: Record<string, CalendarMark>; trained: number; first: string | null };

type Totals = { total: number; light: number };

/** Primer día con series, o null si aún no hay ninguno. */
export async function firstTrainingDate(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ date: string | null }>(
    `SELECT MIN(se.date) AS date FROM session se WHERE EXISTS (SELECT 1 FROM exercise_set st WHERE st.session_id = se.id)`,
  );
  return row?.date ?? null;
}

/** Los días con series entre dos fechas, con cuántas se hicieron y cuántas tocaban. */
export async function loadDoneDays(
  db: SQLiteDatabase,
  from: string,
  to: string,
): Promise<(DoneDay & { date: string; day: string | null })[]> {
  const sessions = await db.getAllAsync<{ date: string; day: string | null; deload: number; n: number }>(
    `SELECT se.date, se.routine_day_id AS day, se.deload, COUNT(st.id) AS n
     FROM session se JOIN exercise_set st ON st.session_id = se.id
     WHERE se.date BETWEEN ? AND ? GROUP BY se.id`,
    from,
    to,
  );
  // Series que tocaban: con los cambios de ese día si los hubo; si no, las del día más las sumadas de otro. En descarga
  // (`light`), la mitad hacia arriba de las de la rutina, como en `deloadExercise`.
  const changed = await db.getAllAsync<{ date: string; day: string } & Totals>(
    `SELECT i.date, i.routine_day_id AS day, SUM(COALESCE(i.sets, se.sets, ?)) AS total,
            SUM(COALESCE(i.sets, (se.sets + 1) / 2, ?)) AS light
     FROM day_item i LEFT JOIN scheduled_exercise se ON se.id = i.scheduled_exercise_id
     WHERE i.date BETWEEN ? AND ? AND (i.scheduled_exercise_id IS NULL OR se.id IS NOT NULL)
     GROUP BY i.date, i.routine_day_id`,
    REPS_DEFAULTS.sets,
    REPS_DEFAULTS.sets,
    from,
    to,
  );
  const dayTotals = await db.getAllAsync<{ day: string } & Totals>(
    `SELECT routine_day_id AS day, SUM(sets) AS total, SUM((sets + 1) / 2) AS light
     FROM scheduled_exercise GROUP BY routine_day_id`,
  );
  const extras = await db.getAllAsync<{ date: string } & Totals>(
    `SELECT x.date, SUM(se.sets) AS total, SUM((se.sets + 1) / 2) AS light
     FROM day_extra x JOIN scheduled_exercise se ON se.id = x.scheduled_exercise_id
     WHERE x.date BETWEEN ? AND ? GROUP BY x.date`,
    from,
    to,
  );
  return sessions.map((s) => {
    let planned: number | null = null;
    const count = (t: Totals | undefined) => (s.deload ? t?.light : t?.total) ?? 0;
    if (s.day) {
      const own = changed.find((c) => c.date === s.date && c.day === s.day);
      planned = own
        ? count(own)
        : count(dayTotals.find((d) => d.day === s.day)) + count(extras.find((x) => x.date === s.date));
      if (!planned) planned = null;
    }
    return { date: s.date, day: s.day, sets: s.n, planned };
  });
}

/**
 * Color de cada fecha entre `from` y `to`. Las series hechas son exactas; qué tocaba cada día se saca de
 * la rutina que se usó esa semana (week_routine) con sus cambios guardados. Semanas de antes de anotarlo, o
 * con una rutina ya borrada, usan la activa (pueden no ser exactas).
 */
export async function loadCalendar(db: SQLiteDatabase, from: string, to: string, today: string): Promise<CalendarData> {
  const first = await firstTrainingDate(db);
  const sessions = await loadDoneDays(db, from, to);
  const done = new Map<string, DoneDay>(sessions.map((s) => [s.date, s]));

  // Qué fechas tocaba entrenar, semana por semana.
  const active = await getActiveRoutine(db);
  const used = await db.getAllAsync<{ week_start: string; routine_id: string }>(
    `SELECT week_start, routine_id FROM week_routine WHERE week_start BETWEEN ? AND ?`,
    weekStartOf(from),
    to,
  );
  const routines = new Map<string, Routine | null>();
  const routineOf = async (ws: string) => {
    const id = used.find((u) => u.week_start === ws)?.routine_id;
    if (!id || id === active?.id) return active;
    if (!routines.has(id)) routines.set(id, await getRoutine(db, id));
    return routines.get(id) ?? active;
  };
  const stored = await db.getAllAsync<{ week_start: string; routine_day_id: string; date: string | null; mark: Mark }>(
    `SELECT week_start, routine_day_id, date, mark FROM planned_day WHERE week_start BETWEEN ? AND ?`,
    weekStartOf(from),
    to,
  );
  const scheduled = new Set<string>();
  for (let ws = weekStartOf(from); ws <= to; ws = addDays(ws, 7)) {
    const routine = await routineOf(ws);
    const mine = stored
      .filter((r) => r.week_start === ws && (routine?.mode !== 'ciclo' || isSavedDay(r.routine_day_id)))
      .map((r) => ({ dayId: r.routine_day_id, date: r.date, mark: r.mark }));
    const plan = withStored(
      routine ? basePlan(routine, ws) : [],
      mine,
      mine.map((m) => m.dayId),
    );
    for (const d of scheduledDates(plan)) scheduled.add(d);
  }

  const marks: Record<string, CalendarMark> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) {
    marks[d] = markOf(d, today, first, done.get(d), scheduled.has(d));
  }
  return { marks, trained: sessions.length, first };
}

export type HistoryExercise = {
  exerciseId: string;
  variantId: string;
  exerciseName: string;
  variantName: string;
  unit: WeightUnit;
  /** Se mide por tiempo: `reps` son segundos. */
  timed: boolean;
  /** Calentamiento: se muestra, pero no cuenta. */
  warmups: { id: string; weightKg: number; reps: number }[];
  sets: { id: string; weightKg: number; reps: number; rir: number | null; drops?: Drop[] }[];
  /** Alguna serie superó el récord de esa variante. */
  record: boolean;
  /** Lo que se anotó ese día en el ejercicio. */
  note: string;
};

export type DayHistory = { dayName: string | null; exercises: HistoryExercise[]; totalSets: number };

/** Lo que se hizo una fecha: ejercicios en el orden en que se anotaron, con sus series y récords. */
export async function loadDayHistory(db: SQLiteDatabase, date: string): Promise<DayHistory> {
  type Names = {
    exercise_id: string;
    exercise_name: string;
    variant_id: string;
    variant_name: string;
    equipment: Equipment;
    unit: WeightUnit;
    timed: number;
  };
  const found = await db.getAllAsync<Names & { id: string; weight_kg: number; reps: number; rir: number | null }>(
    `SELECT st.id, st.exercise_id, e.name AS exercise_name, st.variant_id, v.name AS variant_name, v.equipment,
            v.unit, e.timed, st.weight_kg, st.reps, st.rir
     FROM exercise_set st JOIN session se ON se.id = st.session_id
       JOIN exercise e ON e.id = st.exercise_id JOIN variant v ON v.id = st.variant_id
     WHERE se.date = ? ORDER BY st.created_at`,
    date,
  );
  const rows = await attachDrops(db, found);
  const day = await db.getFirstAsync<{ name: string }>(
    `SELECT d.name FROM session se JOIN routine_day d ON d.id = se.routine_day_id WHERE se.date = ?`,
    date,
  );
  const weights = await listBodyWeights(db);
  const groups = new Map<string, HistoryExercise & { rule: Rule }>();
  const groupOf = (r: Names) => {
    const key = `${r.exercise_id}|${r.variant_id}`;
    const g = groups.get(key) ?? {
      exerciseId: r.exercise_id,
      exerciseName: exerciseName(r.exercise_id, r.exercise_name),
      variantName: variantName(r.variant_id, r.variant_name),
      unit: r.unit,
      timed: r.timed === 1,
      variantId: r.variant_id,
      rule: ruleFor(
        { id: r.variant_id, name: r.variant_name, equipment: r.equipment, timed: r.timed === 1 },
        r.exercise_id,
        weights,
      ),
      warmups: [],
      sets: [],
      record: false,
      note: '',
    };
    groups.set(key, g);
    return g;
  };
  for (const r of rows)
    groupOf(r).sets.push({
      id: r.id,
      weightKg: r.weight_kg,
      reps: r.reps,
      rir: r.rir,
      ...(r.drops && { drops: r.drops }),
    });
  // Uno con calentamiento o con nota se ve aunque no tenga series.
  const groupFor = async (variantId: string) => {
    const names = await db.getFirstAsync<Names>(
      `SELECT v.exercise_id, e.name AS exercise_name, v.id AS variant_id, v.name AS variant_name, v.equipment, v.unit, e.timed
       FROM variant v JOIN exercise e ON e.id = v.exercise_id WHERE v.id = ?`,
      variantId,
    );
    return names && groupOf(names);
  };
  for (const w of await listWarmups(db, date)) (await groupFor(w.variantId))?.warmups.push(w);
  for (const [variantId, note] of await exerciseNotesOn(db, date)) {
    const g = await groupFor(variantId);
    if (g) g.note = note;
  }
  const exercises: HistoryExercise[] = [];
  for (const { rule, ...g } of groups.values()) {
    const records = recordIds(await getVariantSets(db, g.variantId), rule);
    exercises.push({ ...g, record: g.sets.some((s) => records.has(s.id)) });
  }
  return { dayName: day ? routineText(cleanDayName(day.name)) : null, exercises, totalSets: rows.length };
}
