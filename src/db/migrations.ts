// Esquema y migraciones, versionadas con PRAGMA user_version.
// Solo se agregan: una migración publicada nunca se edita; cualquier cambio va en una nueva al final.
import type { SQLiteDatabase } from 'expo-sqlite';

import { defaultIncrement } from '@/domain/catalog';

import { CATALOG_SEED } from './catalog-seed';
import { ARNOLD_SPLIT, type SeedRoutine } from './routine-seed';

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

  // 2: rutina (días, ejercicios programados y sus opciones) con el Arnold Split como rutina activa
  async (db) => {
    await db.execAsync(`
      CREATE TABLE routine (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'semanal' CHECK (mode IN ('semanal', 'ciclo')),
        is_custom INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE TABLE routine_day (
        id TEXT PRIMARY KEY NOT NULL,
        routine_id TEXT NOT NULL REFERENCES routine(id),
        position INTEGER NOT NULL,
        name TEXT NOT NULL,
        weekday INTEGER CHECK (weekday BETWEEN 1 AND 7)
      );
      CREATE INDEX routine_day_by_routine ON routine_day(routine_id);
      CREATE TABLE scheduled_exercise (
        id TEXT PRIMARY KEY NOT NULL,
        routine_day_id TEXT NOT NULL REFERENCES routine_day(id),
        position INTEGER NOT NULL,
        option_mode TEXT NOT NULL DEFAULT 'elegir' CHECK (option_mode IN ('elegir', 'alternar')),
        sets INTEGER NOT NULL CHECK (sets > 0),
        reps_min INTEGER NOT NULL CHECK (reps_min > 0),
        reps_max INTEGER NOT NULL CHECK (reps_max >= reps_min),
        effort TEXT NOT NULL CHECK (effort IN ('fallo', 'reserva')),
        rir_min INTEGER,
        rir_max INTEGER,
        rest_min_sec INTEGER NOT NULL,
        rest_max_sec INTEGER NOT NULL,
        superset_group INTEGER,
        note TEXT NOT NULL DEFAULT ''
      );
      CREATE INDEX scheduled_by_day ON scheduled_exercise(routine_day_id);
      CREATE TABLE scheduled_option (
        scheduled_exercise_id TEXT NOT NULL REFERENCES scheduled_exercise(id),
        position INTEGER NOT NULL,
        exercise_id TEXT NOT NULL REFERENCES exercise(id),
        PRIMARY KEY (scheduled_exercise_id, position)
      );
    `);
    await insertRoutineSeed(db, ARNOLD_SPLIT);
    await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES ('active_routine', ?)`, ARNOLD_SPLIT.id);
  },

  // 3: sesiones y series; marca de par de mancuernas en las variantes
  async (db) => {
    await db.execAsync(`
      ALTER TABLE variant ADD COLUMN dumbbell_pair INTEGER NOT NULL DEFAULT 0;
      UPDATE variant SET dumbbell_pair = 1
        WHERE equipment = 'mancuernas' AND id NOT LIKE '%.mancuerna' AND id <> 'sentadilla.goblet';
      CREATE TABLE session (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL UNIQUE,
        routine_day_id TEXT REFERENCES routine_day(id),
        created_at TEXT NOT NULL
      );
      CREATE TABLE exercise_set (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL REFERENCES session(id),
        scheduled_exercise_id TEXT REFERENCES scheduled_exercise(id),
        exercise_id TEXT NOT NULL REFERENCES exercise(id),
        variant_id TEXT NOT NULL REFERENCES variant(id),
        weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
        reps INTEGER NOT NULL CHECK (reps > 0),
        rir INTEGER CHECK (rir >= 0),
        created_at TEXT NOT NULL
      );
      CREATE INDEX set_by_session ON exercise_set(session_id);
      CREATE INDEX set_by_variant ON exercise_set(variant_id);
      CREATE INDEX set_by_exercise ON exercise_set(exercise_id);
    `);
  },

  // 4: descanso elegido por ejercicio programado y arranque automático del temporizador
  async (db) => {
    await db.execAsync(`ALTER TABLE scheduled_exercise ADD COLUMN rest_sec INTEGER CHECK (rest_sec > 0);`);
    await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES ('rest_autostart', '1')`);
  },
  // 5: cambios de la semana en curso (días movidos, saltados o hechos en parte) y ejercicios sumados a un día
  async (db) => {
    await db.execAsync(`
      CREATE TABLE planned_day (
        week_start TEXT NOT NULL,
        routine_day_id TEXT NOT NULL REFERENCES routine_day(id) ON DELETE CASCADE,
        date TEXT,
        mark TEXT NOT NULL CHECK (mark IN ('normal', 'saltado', 'en_parte')),
        PRIMARY KEY (week_start, routine_day_id)
      );
      CREATE TABLE day_extra (
        date TEXT NOT NULL,
        scheduled_exercise_id TEXT NOT NULL REFERENCES scheduled_exercise(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        PRIMARY KEY (date, scheduled_exercise_id)
      );
    `);
  },
  // 6: lista de ejercicios de un día con cambios solo de ese día (orden, reemplazos, agregados, quitados)
  async (db) => {
    await db.execAsync(`
      CREATE TABLE day_item (
        date TEXT NOT NULL,
        id TEXT NOT NULL,
        routine_day_id TEXT NOT NULL REFERENCES routine_day(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        scheduled_exercise_id TEXT REFERENCES scheduled_exercise(id) ON DELETE CASCADE,
        exercise_id TEXT REFERENCES exercise(id),
        sets INTEGER CHECK (sets > 0),
        reps_min INTEGER CHECK (reps_min > 0),
        reps_max INTEGER CHECK (reps_max >= reps_min),
        CHECK (scheduled_exercise_id IS NOT NULL OR exercise_id IS NOT NULL),
        PRIMARY KEY (date, id)
      );
      CREATE INDEX day_item_date ON day_item (date, position);
    `);
    await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES ('today_changes_ask', '1')`);
  },
  // 7: metas de carga por variante con fecha límite
  async (db) => {
    await db.execAsync(`
      CREATE TABLE goal (
        id TEXT PRIMARY KEY NOT NULL,
        variant_id TEXT NOT NULL REFERENCES variant(id) ON DELETE CASCADE,
        target_kg REAL NOT NULL CHECK (target_kg > 0),
        deadline TEXT NOT NULL,
        created_on TEXT NOT NULL,
        start_kg REAL NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `);
  },
  // 8: metas sin fecha límite (deadline puede quedar vacío); SQLite no cambia columnas, se rehace la tabla
  async (db) => {
    await db.execAsync(`
      CREATE TABLE goal_new (
        id TEXT PRIMARY KEY NOT NULL,
        variant_id TEXT NOT NULL REFERENCES variant(id) ON DELETE CASCADE,
        target_kg REAL NOT NULL CHECK (target_kg > 0),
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
  // 9: lo que había antes de la última importación de una copia, para poder deshacerla
  async (db) => {
    await db.execAsync(`
      CREATE TABLE backup_snapshot (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        created_at TEXT NOT NULL,
        data TEXT NOT NULL
      );
    `);
  },
  // 10: foto de la máquina (achicada, en base64) y nota de ajustes por variante
  async (db) => {
    await db.execAsync(`
      ALTER TABLE variant ADD COLUMN setup_note TEXT;
      CREATE TABLE variant_photo (
        variant_id TEXT PRIMARY KEY NOT NULL REFERENCES variant(id),
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    `);
  },
  // 11: niveles de los ajustes de la máquina (asiento, respaldo… y los propios), en JSON
  async (db) => {
    await db.execAsync(`ALTER TABLE variant ADD COLUMN setup_levels TEXT;`);
  },
  // 12: esfuerzo y descanso cambiados solo hoy en la lista de hoy
  async (db) => {
    await db.execAsync(`
      ALTER TABLE day_item ADD COLUMN effort TEXT CHECK (effort IN ('fallo', 'reserva'));
      ALTER TABLE day_item ADD COLUMN rir_min INTEGER;
      ALTER TABLE day_item ADD COLUMN rir_max INTEGER;
      ALTER TABLE day_item ADD COLUMN rest_sec INTEGER CHECK (rest_sec > 0);
    `);
  },
  // 13: un ejercicio por puesto (las variantes son solo el equipo) y más tipos de peso muerto
  async (db) => {
    await insertCatalogSeed(db);
    await splitMixedSlots(db);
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

/**
 * Deja un solo ejercicio en cada puesto que juntaba varios. En cada rutina, los puestos con las mismas
 * opciones se reparten en orden de la semana: el primero se queda con la primera opción, el segundo con
 * la siguiente… (Arnold: miércoles hip thrust y sábado peso muerto rumano; lunes remo sentado y jueves
 * pull-over). El historial no cambia: las series siguen ligadas al mismo puesto y a su ejercicio.
 */
export async function splitMixedSlots(db: SQLiteDatabase): Promise<void> {
  const rows = await db.getAllAsync<{ routine_id: string; slot: string; exercise_id: string }>(
    `SELECT d.routine_id, se.id AS slot, o.exercise_id
     FROM scheduled_exercise se JOIN routine_day d ON d.id = se.routine_day_id
       JOIN scheduled_option o ON o.scheduled_exercise_id = se.id
     WHERE se.id IN (SELECT scheduled_exercise_id FROM scheduled_option GROUP BY scheduled_exercise_id HAVING COUNT(*) > 1)
     ORDER BY d.routine_id, d.weekday IS NULL, d.weekday, d.position, se.position, o.position`,
  );
  const slots = new Map<string, { routine: string; options: string[] }>();
  for (const r of rows) {
    const s = slots.get(r.slot) ?? { routine: r.routine_id, options: [] };
    s.options.push(r.exercise_id);
    slots.set(r.slot, s);
  }
  // Por rutina y grupo de opciones: el orden del primer puesto y cuántos van.
  const groups = new Map<string, { order: string[]; next: number }>();
  for (const [slot, s] of slots) {
    const key = `${s.routine}|${[...s.options].sort().join('|')}`;
    const g = groups.get(key) ?? { order: s.options, next: 0 };
    const keep = g.order[g.next % g.order.length];
    g.next += 1;
    groups.set(key, g);
    await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ? AND exercise_id <> ?`, slot, keep);
    await db.runAsync(`UPDATE scheduled_option SET position = 0 WHERE scheduled_exercise_id = ?`, slot);
    await db.runAsync(`UPDATE scheduled_exercise SET option_mode = 'elegir' WHERE id = ?`, slot);
  }
}

async function insertRoutineSeed(db: SQLiteDatabase, r: SeedRoutine) {
  await db.runAsync(
    `INSERT OR IGNORE INTO routine (id, name, mode, is_custom, created_at) VALUES (?, ?, 'semanal', 0, ?)`,
    r.id,
    r.name,
    new Date().toISOString(),
  );
  for (const [di, d] of r.days.entries()) {
    await db.runAsync(
      `INSERT OR IGNORE INTO routine_day (id, routine_id, position, name, weekday) VALUES (?, ?, ?, ?, ?)`,
      d.id,
      r.id,
      di,
      d.name,
      d.weekday,
    );
    for (const [ei, e] of d.exercises.entries()) {
      const id = `${d.id}.${ei + 1}`;
      const rir = e.effort.kind === 'reserva' ? [e.effort.min, e.effort.max] : [null, null];
      await db.runAsync(
        `INSERT OR IGNORE INTO scheduled_exercise
           (id, routine_day_id, position, option_mode, sets, reps_min, reps_max, effort, rir_min, rir_max,
            rest_min_sec, rest_max_sec, superset_group, note)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        d.id,
        ei,
        e.optionMode,
        e.sets,
        e.repsMin,
        e.repsMax,
        e.effort.kind,
        rir[0],
        rir[1],
        e.restMinSec,
        e.restMaxSec,
        e.supersetGroup,
        e.note,
      );
      for (const [oi, exerciseId] of e.options.entries()) {
        await db.runAsync(
          `INSERT OR IGNORE INTO scheduled_option (scheduled_exercise_id, position, exercise_id) VALUES (?, ?, ?)`,
          id,
          oi,
          exerciseId,
        );
      }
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
