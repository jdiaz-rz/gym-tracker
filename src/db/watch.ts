// Los entrenos del reloj que se guardan, y si la persona aceptó que la app los lea.
import type { SQLiteDatabase } from 'expo-sqlite';

import { localDate } from '@/domain/logging';
import { workTime } from '@/domain/summary';
import { type Measured, type WatchWorkout, gymOnWatch, gymSearch } from '@/domain/watch';

import { dropOldCopies } from './cloud-code';
import { CALORIES_KEY } from './calories';
import { getSetting, setSetting } from './settings';
import { WATCH_COLUMNS, type WatchRow, readWatchRow } from './watch-rows';

/** Migración 37. */
export async function createWatchWorkouts(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE watch_workout (
      id TEXT PRIMARY KEY NOT NULL,
      kind TEXT NOT NULL,
      date TEXT NOT NULL,
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      avg_bpm INTEGER,
      max_bpm INTEGER,
      kcal INTEGER,
      distance_m INTEGER,
      steps INTEGER,
      has_route INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX watch_workout_by_date ON watch_workout (date);
  `);
}

/** Sube cuando cambia lo que se lee o para qué, para saber con cuál texto aceptó. */
export const CONSENT_VERSION = 2;
const ON = 'watch';
const CONSENT = 'watch_consent';

/** Qué aceptó y cuándo; `until`, cuándo lo retiró. */
export type WatchConsent = { version: number; at: string; until: string | null };

export async function getWatchConsent(db: SQLiteDatabase): Promise<WatchConsent | null> {
  const saved = await getSetting(db, CONSENT);
  return saved ? (JSON.parse(saved) as WatchConsent) : null;
}

export const isWatchOn = async (db: SQLiteDatabase): Promise<boolean> => (await getSetting(db, ON)) === '1';

export async function acceptWatch(db: SQLiteDatabase, nowIso: string): Promise<void> {
  const consent: WatchConsent = { version: CONSENT_VERSION, at: nowIso, until: null };
  await db.withTransactionAsync(async () => {
    await setSetting(db, CONSENT, JSON.stringify(consent));
    await setSetting(db, ON, '1');
  });
}

/** Deja de leer. `erase`: además borra lo que ya se había traído. */
export async function leaveWatch(db: SQLiteDatabase, nowIso: string, erase: boolean): Promise<void> {
  const consent = await getWatchConsent(db);
  await db.withTransactionAsync(async () => {
    await setSetting(db, ON, '0');
    if (consent && !consent.until) await setSetting(db, CONSENT, JSON.stringify({ ...consent, until: nowIso }));
    if (erase) {
      await dropOldCopies(db);
      await db.runAsync(`DELETE FROM watch_workout`);
      await db.runAsync(`DELETE FROM watch_outing WHERE outing_id IS NULL`);
    }
  });
}

/** Los últimos, del más nuevo al más viejo. */
export async function lastWatchWorkouts(db: SQLiteDatabase, limit: number): Promise<WatchWorkout[]> {
  const rows = await db.getAllAsync<WatchRow>(
    `SELECT ${WATCH_COLUMNS} FROM watch_workout ORDER BY started_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(readWatchRow);
}

export async function countWatchWorkouts(db: SQLiteDatabase): Promise<number> {
  return (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM watch_workout`))!.n;
}

/** A qué hora se anotó cada serie desde entonces, en milisegundos. */
export async function setTimesSince(db: SQLiteDatabase, from: number): Promise<number[]> {
  const rows = await db.getAllAsync<{ at: string }>(
    `SELECT created_at AS at FROM exercise_set WHERE created_at >= ?`,
    new Date(from).toISOString(),
  );
  return rows.map((r) => Date.parse(r.at));
}

/**
 * Guarda lo que se acaba de leer. Uno que ya estaba se pone al día sin perder lo que esta vez no vino (por un permiso
 * quitado, por ejemplo). Si el reloj lo volvió a escribir con otro nombre, el nuevo reemplaza al del mismo rato.
 */
export async function saveWatchWorkouts(db: SQLiteDatabase, workouts: WatchWorkout[]): Promise<void> {
  const ids = JSON.stringify(workouts.map((w) => w.id));
  await db.withTransactionAsync(async () => {
    for (const w of workouts) {
      const [from, to] = [w.startedAt, w.endedAt].map((at) => new Date(at).toISOString());
      await db.runAsync(
        `DELETE FROM watch_workout
         WHERE started_at < ? AND ended_at > ? AND id NOT IN (SELECT value FROM json_each(?))`,
        to,
        from,
        ids,
      );
      await db.runAsync(
        `INSERT INTO watch_workout
           (id, kind, date, started_at, ended_at, avg_bpm, max_bpm, kcal, distance_m, steps, has_route)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, date = excluded.date, started_at = excluded.started_at,
           ended_at = excluded.ended_at, avg_bpm = COALESCE(excluded.avg_bpm, avg_bpm),
           max_bpm = COALESCE(excluded.max_bpm, max_bpm), kcal = COALESCE(excluded.kcal, kcal),
           distance_m = COALESCE(excluded.distance_m, distance_m), steps = COALESCE(excluded.steps, steps),
           has_route = MAX(excluded.has_route, has_route)`,
        w.id,
        w.kind,
        localDate(new Date(w.startedAt)),
        from,
        to,
        w.avgBpm,
        w.maxBpm,
        w.kcal,
        w.distanceM,
        w.steps,
        w.hasRoute ? 1 : 0,
      );
    }
  });
}

export type GymWatch = Measured & {
  /** Desde la primera serie hasta la última, para comparar. */
  sets: { from: number; to: number; minutes: number };
};

/** Lo que midió el reloj del entreno de un día; null si no se anotaron series o el reloj no midió nada en ese rato. */
export async function loadGymWatch(db: SQLiteDatabase, date: string): Promise<GymWatch | null> {
  const rows = await db.getAllAsync<{ at: string }>(
    `SELECT st.created_at AS at FROM exercise_set st JOIN session se ON se.id = st.session_id WHERE se.date = ?`,
    date,
  );
  const times = rows.map((r) => Date.parse(r.at));
  const search = gymSearch(times);
  if (!search) return null;
  const workouts = await db.getAllAsync<WatchRow>(
    `SELECT ${WATCH_COLUMNS} FROM watch_workout WHERE kind = 'gym' AND ended_at >= ? AND started_at <= ?`,
    new Date(search.from).toISOString(),
    new Date(search.to).toISOString(),
  );
  const measured = gymOnWatch(workouts.map(readWatchRow), times);
  if (!measured) return null;
  const work = workTime(rows.map((r) => r.at))!;
  const sets = { from: Date.parse(work.from), to: Date.parse(work.to), minutes: work.minutes };
  // Quien quitó las calorías en Ajustes tampoco quiere las del reloj.
  const kcal = (await getSetting(db, CALORIES_KEY)) === '0' ? null : measured.kcal;
  return { ...measured, kcal, sets };
}
