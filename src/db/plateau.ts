// Ejercicios estancados de la rutina activa. Se calcula al abrir; solo se guarda lo que se respondió en cada uno.
import type { SQLiteDatabase } from 'expo-sqlite';

import { adviseLoad } from '@/domain/advice';
import { type Variant } from '@/domain/catalog';
import type { ExerciseFlag } from '@/domain/discomfort';
import { MANY, type PlateauAnswer, type PlateauState, SNOOZE_DAYS, plateauOf } from '@/domain/plateau';
import { type HistSet, bodyFor, daysBetween, ruleFor, sessionsOf } from '@/domain/records';
import type { Routine, ScheduledExercise } from '@/domain/routine';
import { addDays } from '@/domain/week';

import { getExercise } from './catalog';
import { startDeload } from './deload';
import { listBodyWeights } from './profile';
import { deloadDates } from './progress';
import { getSetting, setSetting } from './settings';

/** Migración 33: qué se respondió cuando un ejercicio se estancó. */
export async function createPlateauAnswer(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE plateau_answer (
      variant_id TEXT NOT NULL REFERENCES variant(id) ON DELETE CASCADE,
      answered_on TEXT NOT NULL,
      after_date TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('bajar', 'reps', 'no')),
      PRIMARY KEY (variant_id, answered_on)
    );
  `);
}

/** Lo que se mira hacia atrás: de sobra para saber si lleva semanas igual. */
const LOOK_BACK_DAYS = 180;
/** Día en que se respondió al aviso de varios estancados a la vez. */
const MANY_KEY = 'plateau_many_answered';

export type Stuck = { exerciseId: string; variantId: string; weeks: number };

export type Plateaus = {
  /** Por variante; las que van bien no están. */
  states: Record<string, PlateauState>;
  stuck: Stuck[];
  /** Son varios a la vez: se propone una descarga y no se avisa de cada uno. */
  many: boolean;
};

const NONE: Plateaus = { states: {}, stuck: [], many: false };

type SetRow = HistSet & { variant_id: string; exercise_id: string } & {
  name: string;
  equipment: Variant['equipment'];
};

/** `beforeToday`: sin contar lo de hoy, para la hoja donde se está anotando. */
export async function loadPlateaus(
  db: SQLiteDatabase,
  input: {
    routine: Routine;
    deloading: boolean;
    flags: Record<string, ExerciseFlag>;
    today: string;
    beforeToday?: boolean;
  },
): Promise<Plateaus> {
  const { routine, flags, today } = input;
  if (input.deloading) return NONE;
  const scheduled = new Map<string, ScheduledExercise>();
  for (const ex of routine.days.flatMap((d) => d.exercises)) {
    for (const o of ex.options) if (!scheduled.has(o.exerciseId)) scheduled.set(o.exerciseId, ex);
  }
  // Los que se miden por tiempo no entran: ni bajar un 10 % ni pasar a otras repeticiones les sirve.
  const rows = await db.getAllAsync<SetRow>(
    `SELECT st.id, se.date, st.weight_kg AS weightKg, st.reps, st.variant_id, st.exercise_id, v.name, v.equipment
     FROM exercise_set st JOIN session se ON se.id = st.session_id JOIN variant v ON v.id = st.variant_id
       JOIN exercise e ON e.id = st.exercise_id
     WHERE v.archived = 0 AND e.timed = 0 AND se.date >= ? AND se.date <= ? ORDER BY se.date, st.created_at`,
    addDays(today, -LOOK_BACK_DAYS),
    input.beforeToday ? addDays(today, -1) : today,
  );
  const byVariant = new Map<string, SetRow[]>();
  for (const r of rows) {
    if (!scheduled.has(r.exercise_id)) continue;
    byVariant.set(r.variant_id, [...(byVariant.get(r.variant_id) ?? []), r]);
  }
  if (!byVariant.size) return NONE;

  const [weights, deloads, answers, manyOn] = [
    await listBodyWeights(db),
    await deloadDates(db),
    await listAnswers(db),
    await getSetting(db, MANY_KEY),
  ];
  const states: Plateaus['states'] = {};
  const stuck: Stuck[] = [];
  for (const [variantId, sets] of byVariant) {
    const exerciseId = sets[0].exercise_id;
    const rule = ruleFor({ id: variantId, name: sets[0].name, equipment: sets[0].equipment }, exerciseId, weights);
    const state = plateauOf({ sets, rule, deloads, answers: answers[variantId] ?? [], today });
    if (!state) continue;
    states[variantId] = state;
    if (state.kind !== 'estancado') continue;
    // Lo mismo que se verá al abrirlo: si toca subir, o hay una molestia, no está estancado.
    const variant = (await getExercise(db, exerciseId))?.variants.find((v) => v.id === variantId);
    if (!variant) continue;
    const sessions = sessionsOf(sets).filter((s) => !deloads.has(s.date));
    const advised = adviseLoad({
      variant,
      scheduled: scheduled.get(exerciseId)!,
      previous: sessions.at(-1)?.sets ?? [],
      beforeLast: sessions.at(-2)?.sets ?? [],
      bodyKg: bodyFor(rule, today),
      deload: null,
      flag: flags[exerciseId],
      plateau: state,
    });
    if (advised?.advice.suggestion.kind === 'estancado') stuck.push({ exerciseId, variantId, weeks: state.weeks });
  }
  const answered = manyOn !== null && daysBetween(manyOn, today) < SNOOZE_DAYS;
  return { states, stuck, many: !answered && new Set(stuck.map((s) => s.exerciseId)).size >= MANY };
}

/** Lo que se avisa en un ejercicio: nada si ya hay un aviso para varios. */
export function plateauFor(all: Plateaus | null, variantId: string): PlateauState | null {
  const state = all?.states[variantId] ?? null;
  return all?.many && state?.kind === 'estancado' ? null : state;
}

async function listAnswers(db: SQLiteDatabase): Promise<Record<string, PlateauAnswer[]>> {
  const rows = await db.getAllAsync<PlateauAnswer & { variantId: string }>(
    `SELECT variant_id AS variantId, answered_on AS "on", after_date AS "after", kind FROM plateau_answer`,
  );
  const out: Record<string, PlateauAnswer[]> = {};
  for (const { variantId, ...a } of rows) out[variantId] = [...(out[variantId] ?? []), a];
  return out;
}

/** Una respuesta por día: la última cambia la anterior. */
export async function answerPlateau(db: SQLiteDatabase, variantId: string, answer: PlateauAnswer): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO plateau_answer (variant_id, answered_on, after_date, kind) VALUES (?, ?, ?, ?)`,
    variantId,
    answer.on,
    answer.after,
    answer.kind,
  );
}

export async function undoPlateau(db: SQLiteDatabase, variantId: string, on: string): Promise<void> {
  await db.runAsync(`DELETE FROM plateau_answer WHERE variant_id = ? AND answered_on = ?`, variantId, on);
}

/** Con varios estancados: empezar la descarga o «Ahora no». */
export async function answerMany(
  db: SQLiteDatabase,
  routine: Routine,
  today: string,
  what: 'descarga' | 'no',
): Promise<void> {
  if (what === 'descarga') await startDeload(db, routine, today);
  await setSetting(db, MANY_KEY, today);
}
