// Las salidas que midió el reloj: a cuál de las anotadas pertenece cada una, y agregar las que solo midió él.
import type { SQLiteDatabase } from 'expo-sqlite';

import { cleanDayName } from '@/domain/routine';
import type { OutingSportId } from '@/domain/sports';
import type { WatchWorkout } from '@/domain/watch';
import { type LoggedOuting, type OutingWatch, outingOnWatch, sameOuting } from '@/domain/watch-outings';

import { CALORIES_KEY } from './calories';
import { routineText } from './factory-names';
import { addOuting } from './outings';
import { getSetting } from './settings';
import { WATCH_COLUMNS, type WatchRow, readWatchRow } from './watch-rows';

/**
 * Migración 38. Qué se decidió con cada salida del reloj, por su hora: el reloj puede volver a escribirla con otro
 * nombre. Sin `outing_id`, no se quiso agregar (o se borró después) y no se vuelve a ofrecer. `added`: salió del reloj.
 */
export async function createWatchOutings(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE watch_outing (
      started_at TEXT PRIMARY KEY NOT NULL,
      ended_at TEXT NOT NULL,
      outing_id TEXT REFERENCES outing(id) ON DELETE SET NULL,
      added INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX watch_outing_by_outing ON watch_outing (outing_id);
  `);
}

const iso = (at: number) => new Date(at).toISOString();
const DAY_MS = 24 * 60 * 60 * 1000;

/** `date`: el día del reloj. */
export type WatchOuting = WatchWorkout & { date: string };

/** Las que todavía no se sabe qué son, la más nueva primero. */
async function undecided(db: SQLiteDatabase): Promise<WatchOuting[]> {
  const rows = await db.getAllAsync<WatchRow & { date: string }>(
    `SELECT ${WATCH_COLUMNS}, date FROM watch_workout w
     WHERE kind <> 'gym' AND NOT EXISTS (
       SELECT 1 FROM watch_outing d WHERE d.started_at < w.ended_at AND d.ended_at > w.started_at)
     ORDER BY started_at DESC`,
  );
  return rows.map((r) => ({ ...readWatchRow(r), date: r.date }));
}

const decide = (db: SQLiteDatabase, w: WatchWorkout, outingId: string | null, added = false) =>
  db.runAsync(
    `INSERT OR REPLACE INTO watch_outing (started_at, ended_at, outing_id, added) VALUES (?, ?, ?, ?)`,
    iso(w.startedAt),
    iso(w.endedAt),
    outingId,
    added ? 1 : 0,
  );

/** Une las del reloj con las que ya están anotadas y devuelve las que solo midió él, la más nueva primero. */
export async function settleWatchOutings(db: SQLiteDatabase): Promise<WatchOuting[]> {
  const left: WatchOuting[] = [];
  for (const w of await undecided(db)) {
    const day = (at: number) => iso(at).slice(0, 10);
    const rows = await db.getAllAsync<Omit<LoggedOuting, 'recorded' | 'savedAt'> & { recorded: number; at: string }>(
      `SELECT * FROM (
         SELECT id, sport, date, duration_sec AS durationSec, distance_m AS distanceM,
           COALESCE((SELECT file_ended_at FROM outing_track WHERE outing_id = outing.id), created_at) AS at,
           EXISTS (SELECT 1 FROM outing_track WHERE outing_id = outing.id) AS recorded,
           EXISTS (SELECT 1 FROM watch_outing WHERE outing_id = outing.id) AS taken
         FROM outing WHERE date BETWEEN ? AND ?)
       WHERE recorded OR NOT taken`,
      day(w.startedAt - DAY_MS),
      day(w.endedAt + DAY_MS),
    );
    const outings = rows.map(({ at, ...o }) => ({ ...o, recorded: o.recorded === 1, savedAt: Date.parse(at) }));
    const same = sameOuting(w, w.date, outings);
    if (same) await decide(db, w, same);
    else left.push(w);
  }
  return left;
}

/** Agrega una que solo midió el reloj. Devuelve su salida. */
export async function addWatchOuting(db: SQLiteDatabase, w: WatchOuting): Promise<string> {
  let id = '';
  await db.withTransactionAsync(async () => {
    id = await addOuting(
      db,
      w.kind as OutingSportId,
      {
        date: w.date,
        durationSec: Math.max(1, Math.round((w.endedAt - w.startedAt) / 1000)),
        distanceM: w.distanceM,
        climbM: null,
      },
      iso(w.endedAt),
    );
    await decide(db, w, id, true);
  });
  return id;
}

export async function skipWatchOuting(db: SQLiteDatabase, w: WatchWorkout): Promise<void> {
  await decide(db, w, null);
}

/** Deshace cualquiera de las dos: borra la salida que se agregó y vuelve a ofrecerla. */
export async function undoWatchOuting(db: SQLiteDatabase, w: WatchWorkout): Promise<void> {
  await db.withTransactionAsync(async () => {
    const at = iso(w.startedAt);
    await db.runAsync(
      `DELETE FROM outing WHERE id = (SELECT outing_id FROM watch_outing WHERE started_at = ? AND added = 1)`,
      at,
    );
    await db.runAsync(`DELETE FROM watch_outing WHERE started_at = ?`, at);
  });
}

/** Lo que midió el reloj de una salida, o null. */
export async function loadOutingWatch(db: SQLiteDatabase, id: string): Promise<OutingWatch | null> {
  const rows = await db.getAllAsync<WatchRow>(
    `SELECT ${WATCH_COLUMNS} FROM watch_workout w
     WHERE kind <> 'gym' AND EXISTS (
       SELECT 1 FROM watch_outing d
       WHERE d.outing_id = ? AND d.started_at < w.ended_at AND d.ended_at > w.started_at)`,
    id,
  );
  const measured = outingOnWatch(rows.map(readWatchRow));
  // Quien quitó las calorías en Ajustes tampoco quiere las del reloj.
  return measured && (await getSetting(db, CALORIES_KEY)) === '0' ? { ...measured, kcal: null } : measured;
}

export type Arrived = WatchOuting & {
  /** Cómo se llama ese día en la rutina, si ahí se anotaron series. */
  dayName: string | null;
  trained: boolean;
  /** La salida anotada, si ya lo está. */
  outing: { id: string; hasPath: boolean } | null;
};

/** Lo último que llegó, con lo que es aquí: el entreno de ese día o la salida anotada. */
export async function lastArrived(db: SQLiteDatabase, limit: number): Promise<Arrived[]> {
  const rows = await db.getAllAsync<
    WatchRow & { date: string; day: string | null; trained: number; outingId: string | null; hasPath: number }
  >(
    `SELECT x.*, EXISTS (SELECT 1 FROM outing_track WHERE outing_id = x.outingId) AS hasPath FROM (
     SELECT ${WATCH_COLUMNS}, date,
       (SELECT d.name FROM session se JOIN routine_day d ON d.id = se.routine_day_id WHERE se.date = w.date) AS day,
       EXISTS (SELECT 1 FROM session se JOIN exercise_set st ON st.session_id = se.id WHERE se.date = w.date) AS trained,
       (SELECT d.outing_id FROM watch_outing d
        WHERE w.kind <> 'gym' AND d.outing_id IS NOT NULL
          AND d.started_at < w.ended_at AND d.ended_at > w.started_at LIMIT 1) AS outingId
     FROM watch_workout w ORDER BY started_at DESC LIMIT ?) x`,
    limit,
  );
  return rows.map(({ day, trained, date, outingId, hasPath, ...r }) => ({
    ...readWatchRow(r),
    date,
    outing: outingId ? { id: outingId, hasPath: hasPath === 1 } : null,
    trained: trained === 1,
    dayName: day && trained ? routineText(cleanDayName(day)) : null,
  }));
}
