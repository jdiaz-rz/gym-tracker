// Lo que se está grabando, en su propia base: así se escribe con la app cerrada sin tocar la del gimnasio, y si el
// celular cierra la app no se pierde. Al guardar o descartar la salida se vacía.
import { type SQLiteDatabase, deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';
import { Platform } from 'react-native';

import type { PlanAmount } from '@/domain/outing-plan';
import type { GpsPoint, Recording } from '@/domain/recording';
import { outingSport } from '@/domain/sports';

export type SavedRecording = {
  rec: Recording;
  alerts: boolean;
  /** Lo que tocaba según el plan al empezar; null si nada. */
  target: PlanAmount | null;
};

let opened: Promise<SQLiteDatabase> | null = null;
const open = () =>
  (opened ??= (async () => {
    const db = await openDatabaseAsync('recording.db');
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      CREATE TABLE IF NOT EXISTS run (
        id INTEGER PRIMARY KEY CHECK (id = 1), sport TEXT NOT NULL, started_at INTEGER NOT NULL, alerts INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS pause (from_at INTEGER PRIMARY KEY, to_at INTEGER);
      CREATE TABLE IF NOT EXISTS point (
        at INTEGER PRIMARY KEY, lat REAL NOT NULL, lon REAL NOT NULL, accuracy REAL, altitude REAL, altitude_error REAL);
    `);
    // Columnas que no tenían las versiones anteriores.
    const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(run)`);
    if (!columns.some((c) => c.name === 'target_m'))
      await db.execAsync(`ALTER TABLE run ADD COLUMN target_m INTEGER; ALTER TABLE run ADD COLUMN target_sec INTEGER;`);
    // La prueba del GPS de versiones anteriores dejaba aquí su recorrido.
    if (Platform.OS !== 'web') await deleteDatabaseAsync('gps-test.db').catch(() => undefined);
    return db;
  })());

export async function loadRecording(): Promise<SavedRecording | null> {
  const db = await open();
  const run = await db.getFirstAsync<{
    sport: string;
    started_at: number;
    alerts: number;
    target_m: number | null;
    target_sec: number | null;
  }>(`SELECT * FROM run`);
  const sport = outingSport(run?.sport);
  if (!run || !sport) return null;
  const pauses = await db.getAllAsync<{ from: number; to: number | null }>(
    `SELECT from_at AS "from", to_at AS "to" FROM pause ORDER BY from_at`,
  );
  const { target_m: distanceM, target_sec: durationSec } = run;
  const target = distanceM === null && durationSec === null ? null : ({ distanceM, durationSec } as PlanAmount);
  return { rec: { sport: sport.id, startedAt: run.started_at, pauses }, alerts: run.alerts === 1, target };
}

export async function loadPoints(): Promise<GpsPoint[]> {
  return (await open()).getAllAsync<GpsPoint>(
    `SELECT at, lat, lon, accuracy, altitude, altitude_error AS altitudeError FROM point ORDER BY at`,
  );
}

export async function saveStart({ rec, alerts, target }: SavedRecording): Promise<void> {
  await clearRecording();
  await (
    await open()
  ).runAsync(
    `INSERT INTO run (id, sport, started_at, alerts, target_m, target_sec) VALUES (1, ?, ?, ?, ?, ?)`,
    rec.sport,
    rec.startedAt,
    alerts ? 1 : 0,
    target?.distanceM ?? null,
    target?.durationSec ?? null,
  );
}

export async function savePause(from: number): Promise<void> {
  await (await open()).runAsync(`INSERT OR IGNORE INTO pause (from_at) VALUES (?)`, from);
}

export async function saveResume(to: number): Promise<void> {
  await (await open()).runAsync(`UPDATE pause SET to_at = ? WHERE to_at IS NULL`, to);
}

export async function savePoints(points: GpsPoint[]): Promise<void> {
  const db = await open();
  await db.withTransactionAsync(async () => {
    for (const p of points) {
      await db.runAsync(
        `INSERT OR IGNORE INTO point (at, lat, lon, accuracy, altitude, altitude_error) VALUES (?, ?, ?, ?, ?, ?)`,
        p.at,
        p.lat,
        p.lon,
        p.accuracy,
        p.altitude,
        p.altitudeError,
      );
    }
  });
}

export async function clearRecording(): Promise<void> {
  await (await open()).execAsync(`DELETE FROM point; DELETE FROM pause; DELETE FROM run;`);
}
