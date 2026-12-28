// Los reemplazos de «Está ocupada», con su nombre, su figura y el peso con que empezar.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Candidate, type RepsWanted, replacementsFor, startFor } from '@/domain/busy';
import { type Equipment, isAssisted } from '@/domain/catalog';
import { type BodyState, flagFor } from '@/domain/discomfort';
import { type WeightUnit, roundLoad, toKg } from '@/domain/units';

import { listExercises } from './catalog';
import { variantName } from './factory-names';
import { loadEases } from './machine-ease';
import type { Picture } from './pictures';

type Row = {
  id: string;
  exercise_id: string;
  name: string;
  equipment: Equipment;
  unit: WeightUnit;
  increment: number;
  max_load: number | null;
  dumbbell_pair: number;
  like_id: string | null;
  drawing_id: string | null;
  is_default: number;
  last: string | null;
};

/** `hecho`: lo de la última vez; `aprox`: calculado con otros ejercicios. En una asistida, el peso es ayuda. */
export type ReplacementLoad = { kind: 'hecho' | 'aprox'; kg: number; reps: number };
export type Replacement = Candidate & {
  exerciseName: string;
  variantName: string;
  unit: WeightUnit;
  dumbbellPair: boolean;
  assisted: boolean;
  picture: Picture;
  load: ReplacementLoad | null;
};

export async function loadReplacements(
  db: SQLiteDatabase,
  {
    variantId,
    options,
    skip,
    wanted,
    body,
    today,
  }: {
    /** La variante ocupada. */
    variantId: string;
    options: string[];
    /** Los ejercicios que ya están hoy. */
    skip: string[];
    wanted: RepsWanted;
    body: BodyState;
    today: string;
  },
): Promise<Replacement[]> {
  const [rows, exercises, known] = await Promise.all([
    db.getAllAsync<Row>(
      `SELECT v.id, v.exercise_id, v.name, v.equipment, v.unit, v.increment, v.max_load, v.dumbbell_pair, v.like_id,
              v.drawing_id, v.is_default, (SELECT MAX(se.date) FROM exercise_set st JOIN session se
              ON se.id = st.session_id WHERE st.variant_id = v.id) AS last
       FROM variant v WHERE v.archived = 0 ORDER BY v.is_default DESC, v.sort_order, v.created_at`,
    ),
    listExercises(db),
    loadEases(db),
  ]);
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const all = rows.flatMap((row) => {
    const exercise = byId.get(row.exercise_id);
    if (!exercise) return [];
    return {
      id: row.id,
      exerciseId: exercise.id,
      muscle: exercise.primaryMuscle,
      kind: exercise.kind,
      timed: exercise.timed === true,
      equipment: row.equipment,
      lift: row.like_id ?? row.id,
      isDefault: row.is_default === 1,
      last: row.last,
      row,
      exercise,
    };
  });
  const from = all.find((v) => v.id === variantId);
  if (!from) return [];
  const bothers = exercises.filter((e) => flagFor(e, body, today)).map((e) => e.id);
  const picked = replacementsFor(from, all, { options, skip: new Set([...skip, ...bothers]) });
  return Promise.all(
    picked.map(async ({ row: r, exercise, ...v }) => {
      const assisted = isAssisted({ id: r.id, name: r.name, timed: v.timed });
      return {
        ...v,
        exerciseName: exercise.name,
        variantName: variantName(r.id, r.name),
        unit: r.unit,
        dumbbellPair: r.dumbbell_pair === 1,
        assisted,
        picture: { like: v.lift, drawing: r.drawing_id, equipment: r.equipment },
        load: (await lastLoad(db, r.id, assisted)) ?? approx(r),
      };
    }),
  );

  function approx(r: Row): ReplacementLoad | null {
    const to = known.variants.find((v) => v.id === r.id);
    const start = to && startFor(to, wanted, known);
    if (!to || !start) return null;
    const max = r.max_load === null ? Infinity : toKg(r.max_load, r.unit);
    return { kind: 'aprox', kg: Math.min(max, roundLoad(start.kg, to)), reps: start.reps };
  }
}

/** La mejor serie de la última vez, sin contar las descargas. */
async function lastLoad(db: SQLiteDatabase, variantId: string, assisted: boolean): Promise<ReplacementLoad | null> {
  const row = await db.getFirstAsync<{ kg: number; reps: number }>(
    `SELECT st.weight_kg AS kg, st.reps FROM exercise_set st JOIN session se ON se.id = st.session_id
     WHERE st.variant_id = ? AND se.deload = 0
     ORDER BY se.date DESC, st.weight_kg ${assisted ? 'ASC' : 'DESC'}, st.reps DESC LIMIT 1`,
    variantId,
  );
  return row && { kind: 'hecho', ...row };
}
