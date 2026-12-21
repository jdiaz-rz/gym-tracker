// Molestias e indicaciones de un profesional en la base. Son datos de salud: se quedan en el celular y van
// solo en la copia de seguridad.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { type Muscle, isMuscle } from '@/domain/anatomy';
import { type Side, SIDES, hasSide, parsePart } from '@/domain/body-parts';
import {
  type BodyState,
  type Discomfort,
  type ExerciseFlag,
  type Indication,
  type Override,
  flagFor,
  indicationActive,
} from '@/domain/discomfort';
import type { WeightUnit } from '@/domain/units';

import { editSnapshot } from './backup';
import { type ExerciseSummary, listExercises } from './catalog';
import { exerciseName } from './factory-names';

type DiscomfortRow = {
  id: string;
  part: string;
  side: string | null;
  level: number;
  since: string;
  note: string;
  checked: string;
  ended: string | null;
};

function toDiscomfort(r: DiscomfortRow): Discomfort[] {
  const part = parsePart(r.part);
  if (!part) return [];
  return [{ ...r, part, side: SIDES.find((s) => s === r.side) ?? null }];
}

/** Las que siguen, de la más fuerte a la más leve, y después las que ya pasaron, de la más reciente a la más vieja. */
export async function listDiscomforts(db: SQLiteDatabase): Promise<Discomfort[]> {
  const rows = await db.getAllAsync<DiscomfortRow>(
    `SELECT id, part, side, level, since, note, checked, ended FROM discomfort
     ORDER BY ended IS NOT NULL, ended DESC, level DESC, since`,
  );
  return rows.flatMap(toDiscomfort);
}

export async function listOverrides(db: SQLiteDatabase): Promise<Override[]> {
  const rows = await db.getAllAsync<{ discomfort_id: string; exercise_id: string; bothers: number }>(
    `SELECT discomfort_id, exercise_id, bothers FROM discomfort_exercise`,
  );
  return rows.map((r) => ({ discomfortId: r.discomfort_id, exerciseId: r.exercise_id, bothers: r.bothers === 1 }));
}

export type DiscomfortInput = Pick<Discomfort, 'part' | 'side' | 'level' | 'since' | 'note'>;

/** Crea o corrige una molestia. Guardarla cuenta como decir cómo sigue hoy. Devuelve su id. */
export async function saveDiscomfort(
  db: SQLiteDatabase,
  input: DiscomfortInput,
  today: string,
  id?: string,
): Promise<string> {
  const side: Side | null = hasSide(input.part) ? input.side : null;
  const key = id ?? Crypto.randomUUID();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO discomfort (id, part, side, level, since, note, checked, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET part = excluded.part, side = excluded.side, level = excluded.level,
         since = excluded.since, note = excluded.note, checked = excluded.checked`,
      key,
      input.part,
      side,
      input.level,
      input.since,
      input.note.trim(),
      today,
      new Date().toISOString(),
    );
    await logLevel(db, key, today, input.level);
  });
  return key;
}

async function logLevel(db: SQLiteDatabase, id: string, date: string, level: number): Promise<void> {
  await db.runAsync(
    `INSERT INTO discomfort_level (discomfort_id, date, level) VALUES (?, ?, ?)
     ON CONFLICT (discomfort_id, date) DO UPDATE SET level = excluded.level`,
    id,
    date,
    level,
  );
}

/** Respuesta a "¿Cómo sigue?": cuánto molesta ahora. */
export async function checkDiscomfort(db: SQLiteDatabase, id: string, level: number, today: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`UPDATE discomfort SET level = ?, checked = ? WHERE id = ?`, level, today, id);
    await logLevel(db, id, today, level);
  });
}

/** Ya pasó (o, con null, volvió a molestar). Queda en el historial. */
export async function endDiscomfort(db: SQLiteDatabase, id: string, ended: string | null): Promise<void> {
  await db.runAsync(`UPDATE discomfort SET ended = ?, checked = COALESCE(?, checked) WHERE id = ?`, ended, ended, id);
}

export async function deleteDiscomfort(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(`DELETE FROM discomfort_level WHERE discomfort_id = ?`, id);
    await db.runAsync(`DELETE FROM discomfort_exercise WHERE discomfort_id = ?`, id);
    await db.runAsync(`DELETE FROM discomfort WHERE id = ?`, id);
  });
}

/** Cómo ha ido una molestia: un nivel por fecha, del más antiguo al más reciente. */
export async function levelHistory(db: SQLiteDatabase, id: string): Promise<{ date: string; level: number }[]> {
  return db.getAllAsync(`SELECT date, level FROM discomfort_level WHERE discomfort_id = ? ORDER BY date`, id);
}

/** "Este no me molesta" (false), "este también" (true) o volver a lo que calcula la app (null). */
export async function setOverride(
  db: SQLiteDatabase,
  discomfortId: string,
  exerciseId: string,
  bothers: boolean | null,
): Promise<void> {
  if (bothers === null) {
    await db.runAsync(
      `DELETE FROM discomfort_exercise WHERE discomfort_id = ? AND exercise_id = ?`,
      discomfortId,
      exerciseId,
    );
    return;
  }
  await db.runAsync(
    `INSERT INTO discomfort_exercise (discomfort_id, exercise_id, bothers) VALUES (?, ?, ?)
     ON CONFLICT (discomfort_id, exercise_id) DO UPDATE SET bothers = excluded.bothers`,
    discomfortId,
    exerciseId,
    bothers ? 1 : 0,
  );
}

type IndicationRow = {
  id: string;
  kind: Indication['kind'];
  muscle: string | null;
  exercise_id: string | null;
  exercise_name: string | null;
  max_kg: number | null;
  unit: string | null;
  text: string | null;
  until: string | null;
};

function toIndication(r: IndicationRow): Indication[] {
  const base = { id: r.id, until: r.until };
  const exercise =
    r.exercise_id && r.exercise_name
      ? { exerciseId: r.exercise_id, exerciseName: exerciseName(r.exercise_id, r.exercise_name) }
      : null;
  if (r.kind === 'nota') return r.text ? [{ ...base, kind: r.kind, text: r.text }] : [];
  if (r.kind === 'no_musculo')
    return r.muscle && isMuscle(r.muscle) ? [{ ...base, kind: r.kind, muscle: r.muscle }] : [];
  if (!exercise) return [];
  if (r.kind === 'no_ejercicio') return [{ ...base, kind: r.kind, ...exercise }];
  return r.max_kg === null
    ? []
    : [{ ...base, kind: 'tope', ...exercise, maxKg: r.max_kg, unit: r.unit === 'lb' ? 'lb' : 'kg' }];
}

export async function listIndications(db: SQLiteDatabase): Promise<Indication[]> {
  const rows = await db.getAllAsync<IndicationRow>(
    `SELECT i.id, i.kind, i.muscle, i.exercise_id, e.name AS exercise_name, i.max_kg, i.unit, i.text, i.until
     FROM indication i LEFT JOIN exercise e ON e.id = i.exercise_id ORDER BY i.created_at`,
  );
  return rows.flatMap(toIndication);
}

export type IndicationInput = { until: string | null } & (
  | { kind: 'no_musculo'; muscle: Muscle }
  | { kind: 'no_ejercicio'; exerciseId: string }
  | { kind: 'tope'; exerciseId: string; maxKg: number; unit: WeightUnit }
  | { kind: 'nota'; text: string }
);

export async function addIndication(db: SQLiteDatabase, i: IndicationInput): Promise<string> {
  const id = Crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO indication (id, kind, muscle, exercise_id, max_kg, unit, text, until, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    i.kind,
    i.kind === 'no_musculo' ? i.muscle : null,
    i.kind === 'no_ejercicio' || i.kind === 'tope' ? i.exerciseId : null,
    i.kind === 'tope' ? i.maxKg : null,
    i.kind === 'tope' ? i.unit : null,
    i.kind === 'nota' ? i.text.trim() : null,
    i.until,
    new Date().toISOString(),
  );
  return id;
}

export async function deleteIndication(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM indication WHERE id = ?`, id);
}

export type Body = BodyState & {
  /** Avisos por ejercicio; los que no están no tienen ninguno. */
  flags: Record<string, ExerciseFlag>;
  /** Catálogo, para buscar con qué cambiar un ejercicio (vacío si no hay nada activo). */
  exercises: ExerciseSummary[];
};

/** Lo que está activo hoy y a qué ejercicios afecta. */
export async function loadBody(db: SQLiteDatabase, today: string): Promise<Body> {
  const [all, overrides, indications] = await Promise.all([
    listDiscomforts(db),
    listOverrides(db),
    listIndications(db),
  ]);
  const state: BodyState = {
    discomforts: all.filter((d) => d.ended === null),
    overrides,
    indications: indications.filter((i) => indicationActive(i, today)),
  };
  if (!state.discomforts.length && !state.indications.length) return { ...state, flags: {}, exercises: [] };
  const exercises = await listExercises(db);
  const flags: Body['flags'] = {};
  for (const e of exercises) {
    const flag = flagFor(e, state, today);
    if (flag) flags[e.id] = flag;
  }
  return { ...state, flags, exercises };
}

const TABLES = ['discomfort_level', 'discomfort_exercise', 'indication', 'discomfort'] as const;

/** Borra todas las molestias e indicaciones, también de lo guardado para "Deshacer importación". */
export async function deleteAllDiscomforts(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const table of TABLES) await db.runAsync(`DELETE FROM ${table}`);
    await editSnapshot(db, (tables) => {
      for (const table of TABLES) tables[table] = [];
    });
  });
}
