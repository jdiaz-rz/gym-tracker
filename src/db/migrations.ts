// Esquema y migraciones, versionadas con PRAGMA user_version.
// Solo se agregan: una migración publicada nunca se edita; cualquier cambio va en una nueva al final.
import type { SQLiteDatabase } from 'expo-sqlite';

import { createDropSets } from './drops';
import { addTimedExercises, fixCatalog, insertCatalogSeed, splitMixedSlots } from './catalog-fixes';
import { NO_OWN_REST, fixRestRanges } from './rest';
import { storeRoutineTextsInSpanish } from './factory-names';
import { ARNOLD_SPLIT, type SeedRoutine } from './routine-seed';
import { addDrawing } from './machine-3d';
import { createSetDrafts } from './set-draft';
import { addMachineEase } from './machine-ease';
import { createNotes } from './notes';
import { createOutingPlan } from './outing-plan';
import { createPlateauAnswer } from './plateau';
import { createBodyMeasures } from './body-log';
import { createOutingIntervals } from './intervals';
import { createOutingTracks, createOutings } from './outings';
import { addTrackEnd } from './route-file';
import { addTodayLater, addTodayPairs } from './today';
import { createWarmupSets } from './warmup';
import { createWatchWorkouts } from './watch';
import { createWatchOutings } from './watch-outings';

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
  // 14: los agarres y posiciones pasan a ser ejercicios propios; nombres en español, los más usados
  async (db) => {
    await fixCatalog(db);
    // Se agregó en la 13 sin la marca de par de mancuernas.
    await db.runAsync(`UPDATE variant SET dumbbell_pair = 1 WHERE id = 'peso-muerto-piernas-rigidas.mancuernas'`);
  },
  // 15: los nombres que pone la app se guardan en español y se traducen al mostrarlos
  storeRoutineTextsInSpanish,
  // 16: qué rutina se usó cada semana (para el calendario y el turno de rutinas)
  async (db) => {
    await db.execAsync(`
      CREATE TABLE week_routine (
        week_start TEXT PRIMARY KEY,
        routine_id TEXT NOT NULL
      );
    `);
  },
  // 17: modo ciclo: descansos después de cada día y días saltados o elegidos a mano
  async (db) => {
    await db.execAsync(`
      ALTER TABLE routine_day ADD COLUMN rest_after INTEGER NOT NULL DEFAULT 0 CHECK (rest_after BETWEEN 0 AND 6);
      CREATE TABLE cycle_mark (
        date TEXT NOT NULL,
        routine_day_id TEXT NOT NULL REFERENCES routine_day(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('saltado', 'elegido')),
        created_at TEXT NOT NULL
      );
      CREATE INDEX cycle_mark_by_date ON cycle_mark(date);
    `);
  },
  // 18: descargas (semana o vuelta del ciclo más suave) y qué sesiones fueron de descarga
  async (db) => {
    await db.execAsync(`
      CREATE TABLE deload (
        start TEXT PRIMARY KEY NOT NULL,
        end TEXT,
        cycle_days INTEGER CHECK (cycle_days > 0),
        created_at TEXT NOT NULL
      );
      ALTER TABLE session ADD COLUMN deload INTEGER NOT NULL DEFAULT 0;
    `);
  },
  // 19: perfil: historial del peso corporal (uno por fecha)
  async (db) => {
    await db.execAsync(`
      CREATE TABLE body_weight (
        date TEXT PRIMARY KEY NOT NULL,
        weight_kg REAL NOT NULL CHECK (weight_kg > 0),
        created_at TEXT NOT NULL
      );
    `);
  },
  // 20: molestias (con su nivel por fecha y a qué ejercicios afectan) e indicaciones de un profesional
  async (db) => {
    await db.execAsync(`
      CREATE TABLE discomfort (
        id TEXT PRIMARY KEY NOT NULL,
        part TEXT NOT NULL,
        side TEXT CHECK (side IN ('izquierda', 'derecha', 'ambas')),
        level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 10),
        since TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        checked TEXT NOT NULL,
        ended TEXT,
        created_at TEXT NOT NULL
      );
      CREATE TABLE discomfort_level (
        discomfort_id TEXT NOT NULL REFERENCES discomfort(id) ON DELETE CASCADE,
        date TEXT NOT NULL,
        level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 10),
        PRIMARY KEY (discomfort_id, date)
      );
      CREATE TABLE discomfort_exercise (
        discomfort_id TEXT NOT NULL REFERENCES discomfort(id) ON DELETE CASCADE,
        exercise_id TEXT NOT NULL REFERENCES exercise(id) ON DELETE CASCADE,
        bothers INTEGER NOT NULL,
        PRIMARY KEY (discomfort_id, exercise_id)
      );
      CREATE TABLE indication (
        id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL CHECK (kind IN ('no_musculo', 'no_ejercicio', 'tope', 'nota')),
        muscle TEXT,
        exercise_id TEXT REFERENCES exercise(id) ON DELETE CASCADE,
        max_kg REAL CHECK (max_kg > 0),
        unit TEXT CHECK (unit IN ('kg', 'lb')),
        text TEXT,
        until TEXT,
        created_at TEXT NOT NULL
      );
    `);
  },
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
  // 25: una meta puede ser de 0 kg: hacerlo sin ayuda en una máquina asistida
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
];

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
        ...NO_OWN_REST,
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
