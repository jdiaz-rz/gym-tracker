// Esquema y migraciones, versionadas con PRAGMA user_version.
// Solo se agregan: una migración publicada nunca se edita; cualquier cambio va en una nueva al final.
import type { SQLiteDatabase } from 'expo-sqlite';

import { FIRST_MIGRATIONS, type Migration } from './migrations-first';
import { createDropSets } from './drops';
import { addTimedExercises } from './catalog-fixes';
import { fixRestRanges } from './rest';
import { addDrawing } from './machine-3d';
import { createSetDrafts } from './set-draft';
import { addMachineEase } from './machine-ease';
import { createNotes } from './notes';
import { createOutingPlan } from './outing-plan';
import { createPlateauAnswer } from './plateau';
import { createBodyMeasures } from './body-log';
import { createOutingIntervals } from './intervals';
import { createOutingTracks, createOutings } from './outings';
import { addTrackFills } from './known-ways';
import { addTrackEnd } from './route-file';
import { addTodayLater, addTodayPairs } from './today';
import { createWarmupSets } from './warmup';
import { createWatchWorkouts } from './watch';
import { createWatchOutings } from './watch-outings';

const MIGRATIONS: Migration[] = [
  ...FIRST_MIGRATIONS,
  // 21: el descanso es un tiempo fijo y no un rango
  fixRestRanges,
  // 22: series escritas y todavía sin guardar
  createSetDrafts,
  // 23: el descanso automático lo enciende la persona; antes venía encendido
  async (db) => void (await db.runAsync(`UPDATE setting SET value = '0' WHERE key = 'rest_autostart'`)),
  // 24: series de calentamiento
  createWarmupSets,
  addTodayPairs, // 25
  createOutings, // 26
  createOutingTracks, // 27
  // 28: una meta puede ser de 0 kg: hacerlo sin ayuda en una máquina asistida
  async (db) => {
    await db.execAsync(`
      CREATE TABLE goal_new (
        id TEXT PRIMARY KEY NOT NULL,
        variant_id TEXT NOT NULL REFERENCES variant(id) ON DELETE CASCADE,
        target_kg REAL NOT NULL CHECK (target_kg >= 0),
        deadline TEXT,
        created_on TEXT NOT NULL,
        start_kg REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      INSERT INTO goal_new (id, variant_id, target_kg, deadline, created_on, start_kg, created_at)
        SELECT id, variant_id, target_kg, deadline, created_on, start_kg, created_at FROM goal;
      DROP TABLE goal;
      ALTER TABLE goal_new RENAME TO goal;
    `);
  },
  addMachineEase, // 29
  addDrawing, // 30
  createOutingPlan, // 31
  // 32: el peso más alto que trae la máquina
  async (db) => {
    await db.execAsync(`ALTER TABLE variant ADD COLUMN max_load REAL;`);
  },
  createPlateauAnswer, // 33
  addTimedExercises, // 34
  // 35: metas de tiempo (los segundos que se quieren aguantar, y desde cuántos se empezó)
  async (db) => {
    await db.execAsync(`
      ALTER TABLE goal ADD COLUMN target_sec INTEGER CHECK (target_sec > 0);
      ALTER TABLE goal ADD COLUMN start_sec INTEGER;
    `);
  },
  createDropSets, // 36
  createWatchWorkouts, // 37
  createWatchOutings, // 38
  addTodayLater, // 39
  createNotes, // 40
  createOutingIntervals, // 41
  createBodyMeasures, // 42
  addTrackEnd, // 43
  addTrackFills, // 44
];

/** Aplica en orden las migraciones pendientes, cada una en su propia transacción. Se ejecuta al iniciar la app. */
export async function migrate(db: SQLiteDatabase): Promise<void> {
  // Con `secure_delete`, lo que la persona borra se tapa con ceros y no queda en el archivo ni en la copia de la nube.
  await db.execAsync(`PRAGMA journal_mode = 'wal'; PRAGMA foreign_keys = ON; PRAGMA secure_delete = ON;`);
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
