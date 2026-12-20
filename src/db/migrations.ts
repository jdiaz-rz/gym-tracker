// Esquema y migraciones, versionadas con PRAGMA user_version.
// Solo se agregan: una migración publicada nunca se edita; cualquier cambio va en una nueva al final.
import type { SQLiteDatabase } from 'expo-sqlite';

import { defaultIncrement } from '@/domain/catalog';

import { CATALOG_SEED } from './catalog-seed';

type Migration = (db: SQLiteDatabase) => Promise<void>;

const MIGRATIONS: Migration[] = [
  // 1: catálogo de ejercicios, variantes y ajustes
  async (db) => {
    await db.execAsync(`
      CREATE TABLE exercise (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        aliases TEXT NOT NULL DEFAULT '',
        primary_muscle TEXT NOT NULL,
        secondary_muscles TEXT NOT NULL DEFAULT '',
        kind TEXT NOT NULL CHECK (kind IN ('compuesto', 'aislamiento')),
        is_custom INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE TABLE variant (
        id TEXT PRIMARY KEY NOT NULL,
        exercise_id TEXT NOT NULL REFERENCES exercise(id),
        name TEXT NOT NULL,
        equipment TEXT NOT NULL,
        unit TEXT NOT NULL CHECK (unit IN ('kg', 'lb')),
        increment REAL NOT NULL,
        is_default INTEGER NOT NULL DEFAULT 0,
        photo_uri TEXT,
        is_custom INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE INDEX variant_by_exercise ON variant(exercise_id);
      CREATE TABLE setting (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);
    await insertCatalogSeed(db);
    await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES ('preferred_unit', 'kg')`);
  },
];

async function insertCatalogSeed(db: SQLiteDatabase) {
  const now = new Date().toISOString();
  for (const e of CATALOG_SEED) {
    await db.runAsync(
      `INSERT OR IGNORE INTO exercise (id, name, aliases, primary_muscle, secondary_muscles, kind, is_custom, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
      e.id,
      e.name,
      e.aliases.join('|'),
      e.primaryMuscle,
      e.secondaryMuscles.join('|'),
      e.kind,
      now,
    );
    for (const [i, v] of e.variants.entries()) {
      await db.runAsync(
        `INSERT OR IGNORE INTO variant (id, exercise_id, name, equipment, unit, increment, is_default, is_custom, sort_order, created_at)
         VALUES (?, ?, ?, ?, 'kg', ?, ?, 0, ?, ?)`,
        v.id,
        e.id,
        v.name,
        v.equipment,
        defaultIncrement(v.equipment, 'kg'),
        i === 0 ? 1 : 0,
        i,
        now,
      );
    }
  }
}

/** Aplica en orden las migraciones pendientes, cada una en su propia transacción. Se ejecuta al iniciar la app. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`PRAGMA journal_mode = 'wal'; PRAGMA foreign_keys = ON;`);
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const step = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await step(db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version += 1;
  }
}
