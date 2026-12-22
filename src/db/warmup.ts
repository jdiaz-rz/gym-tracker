// Series de calentamiento, en su propia tabla: así ninguna cuenta de series, récords, metas ni calendario las ve.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { WarmupSet } from '@/domain/warmup';

/** Migración 24. Van por fecha y ejercicio, sin sesión: un día solo con calentamiento no es un día entrenado. */
export async function createWarmupSets(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE warmup_set (
      id TEXT PRIMARY KEY NOT NULL,
      date TEXT NOT NULL,
      exercise_id TEXT NOT NULL REFERENCES exercise(id),
      variant_id TEXT NOT NULL REFERENCES variant(id),
      weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
      reps INTEGER NOT NULL CHECK (reps > 0),
      rir INTEGER CHECK (rir >= 0),
      created_at TEXT NOT NULL
    );
    CREATE INDEX warmup_by_date ON warmup_set(date);
    CREATE INDEX warmup_by_exercise ON warmup_set(exercise_id);
  `);
}

const SELECT = `SELECT id, date, exercise_id AS exerciseId, variant_id AS variantId, weight_kg AS weightKg, reps, rir,
  created_at AS createdAt FROM warmup_set`;

/** Las de una fecha, en el orden en que se anotaron. */
export const listWarmups = (db: SQLiteDatabase, date: string) =>
  db.getAllAsync<WarmupSet>(`${SELECT} WHERE date = ? ORDER BY created_at`, date);

/** Las de una variante, de la más vieja a la más nueva. */
export const variantWarmups = (db: SQLiteDatabase, variantId: string) =>
  db.getAllAsync<WarmupSet>(`${SELECT} WHERE variant_id = ? ORDER BY date, created_at`, variantId);

/** Las de la última vez que se hizo el ejercicio antes de esa fecha; ninguna si ese día no se calentó. */
export async function lastWarmups(db: SQLiteDatabase, exerciseId: string, before: string): Promise<WarmupSet[]> {
  const row = await db.getFirstAsync<{ date: string | null }>(
    `SELECT MAX(date) AS date FROM (
       SELECT se.date FROM exercise_set st JOIN session se ON se.id = st.session_id
         WHERE st.exercise_id = ? AND se.date < ?
       UNION ALL SELECT date FROM warmup_set WHERE exercise_id = ? AND date < ?)`,
    exerciseId,
    before,
    exerciseId,
    before,
  );
  return row?.date ? (await listWarmups(db, row.date)).filter((w) => w.exerciseId === exerciseId) : [];
}

/** Sin `id` ni `createdAt` es una nueva; con ellos, una serie que pasa a calentamiento. */
export async function addWarmup(
  db: SQLiteDatabase,
  w: Omit<WarmupSet, 'id' | 'createdAt'> & Partial<Pick<WarmupSet, 'id' | 'createdAt'>>,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO warmup_set (id, date, exercise_id, variant_id, weight_kg, reps, rir, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    w.id ?? Crypto.randomUUID(),
    w.date,
    w.exerciseId,
    w.variantId,
    w.weightKg,
    w.reps,
    w.rir,
    w.createdAt ?? new Date().toISOString(),
  );
}

export async function updateWarmup(db: SQLiteDatabase, id: string, v: { weightKg: number; reps: number }) {
  await db.runAsync(`UPDATE warmup_set SET weight_kg = ?, reps = ? WHERE id = ?`, v.weightKg, v.reps, id);
}

export async function deleteWarmup(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM warmup_set WHERE id = ?`, id);
}
