// Bajadas de las series descendentes, en su propia tabla: ninguna cuenta de series, récords ni metas las ve.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Drop } from '@/domain/drops';

/** Migración 36. Se borran con su serie. `drop_last`: la última serie de ese ejercicio es descendente. */
export async function createDropSets(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE drop_set (
      id TEXT PRIMARY KEY NOT NULL,
      set_id TEXT NOT NULL REFERENCES exercise_set(id) ON DELETE CASCADE,
      position INTEGER NOT NULL,
      weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
      reps INTEGER NOT NULL CHECK (reps > 0),
      created_at TEXT NOT NULL
    );
    CREATE INDEX drop_by_set ON drop_set(set_id);
    ALTER TABLE scheduled_exercise ADD COLUMN drop_last INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE day_item ADD COLUMN drop_last INTEGER;
  `);
}

/** Les pone sus bajadas a las series que tengan; las demás quedan igual. */
export async function attachDrops<T extends { id: string }>(
  db: SQLiteDatabase,
  sets: T[],
): Promise<(T & { drops?: Drop[] })[]> {
  if (!sets.length) return sets;
  // Son pocas: se leen todas en vez de preguntar por cada serie.
  const rows = await db.getAllAsync<Drop & { setId: string }>(
    `SELECT id, set_id AS setId, weight_kg AS weightKg, reps FROM drop_set ORDER BY set_id, position`,
  );
  if (!rows.length) return sets;
  const bySet = new Map<string, Drop[]>();
  for (const { setId, ...drop } of rows) bySet.set(setId, [...(bySet.get(setId) ?? []), drop]);
  return sets.map((s) => (bySet.has(s.id) ? { ...s, drops: bySet.get(s.id) } : s));
}

type Lift = { weightKg: number; reps: number };

export async function addDrop(db: SQLiteDatabase, setId: string, v: Lift): Promise<void> {
  await db.runAsync(
    `INSERT INTO drop_set (id, set_id, position, weight_kg, reps, created_at)
     VALUES (?, ?, (SELECT COALESCE(MAX(position), 0) + 1 FROM drop_set WHERE set_id = ?), ?, ?, ?)`,
    Crypto.randomUUID(),
    setId,
    setId,
    v.weightKg,
    v.reps,
    new Date().toISOString(),
  );
}

export async function updateDrop(db: SQLiteDatabase, id: string, v: Lift): Promise<void> {
  await db.runAsync(`UPDATE drop_set SET weight_kg = ?, reps = ? WHERE id = ?`, v.weightKg, v.reps, id);
}

export async function deleteDrop(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM drop_set WHERE id = ?`, id);
}

export async function setScheduledDropLast(db: SQLiteDatabase, scheduledId: string, on: boolean): Promise<void> {
  await db.runAsync(`UPDATE scheduled_exercise SET drop_last = ? WHERE id = ?`, on ? 1 : 0, scheduledId);
}
