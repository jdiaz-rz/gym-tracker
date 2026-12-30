// Lo que se está grabando, en su propia base: así se escribe con la app cerrada sin tocar la del gimnasio, y si el
// celular cierra la app no se pierde. Al guardar o descartar la salida se vacía.
import { type SQLiteDatabase, deleteDatabaseAsync, openDatabaseAsync } from 'expo-sqlite';
import { Platform } from 'react-native';

import type { Intervals, Mark } from '@/domain/intervals';
import type { PlanAmount } from '@/domain/outing-plan';
import type { GpsPoint, Pause, Recording } from '@/domain/recording';
import { outingSport } from '@/domain/sports';

export type SavedRecording = {
  rec: Recording;
  alerts: boolean;
  /** Se pausa sola al detenerse. */
  autoPause: boolean;
  /** Lo dice en voz alta. */
  voice: boolean;
  /** Lo que tocaba según el plan al empezar; null si nada. */
  target: PlanAmount | null;
  /** Avisa al llegar a eso. */
  targetAlert: boolean;
  /** Los tramos rápidos y suaves; null si se salió sin intervalos. */
  intervals: Intervals | null;
  /** Dónde terminó cada tramo que ya se hizo. */
  ends: Mark[];
};

let opened: Promise<SQLiteDatabase> | null = null;
const open = () =>
  (opened ??= (async () => {
    const db = await openDatabaseAsync('recording.db');
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      PRAGMA secure_delete = ON;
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
    if (!columns.some((c) => c.name === 'auto_pause'))
      await db.execAsync(`
        ALTER TABLE run ADD COLUMN auto_pause INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE run ADD COLUMN voice INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE pause ADD COLUMN auto INTEGER NOT NULL DEFAULT 0;
      `);
    if (!columns.some((c) => c.name === 'target_alert'))
      await db.execAsync(`ALTER TABLE run ADD COLUMN target_alert INTEGER NOT NULL DEFAULT 1;`);
    if (!columns.some((c) => c.name === 'intervals'))
      await db.execAsync(`ALTER TABLE run ADD COLUMN intervals TEXT; ALTER TABLE run ADD COLUMN leg_ends TEXT;`);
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
    auto_pause: number;
    voice: number;
    target_m: number | null;
    target_sec: number | null;
    target_alert: number;
    intervals: string | null;
    leg_ends: string | null;
  }>(`SELECT * FROM run`);
  const sport = outingSport(run?.sport);
  if (!run || !sport) return null;
  const rows = await db.getAllAsync<{ from: number; to: number | null; auto: number }>(
    `SELECT from_at AS "from", to_at AS "to", auto FROM pause ORDER BY from_at`,
  );
  const pauses = rows.map(({ from, to, auto }): Pause => (auto ? { from, to, auto: true } : { from, to }));
  const { target_m: distanceM, target_sec: durationSec } = run;
  const target = distanceM === null && durationSec === null ? null : ({ distanceM, durationSec } as PlanAmount);
  return {
    rec: { sport: sport.id, startedAt: run.started_at, pauses },
    alerts: run.alerts === 1,
    autoPause: run.auto_pause === 1,
    voice: run.voice === 1,
    target,
    targetAlert: run.target_alert === 1,
    intervals: run.intervals === null ? null : (JSON.parse(run.intervals) as Intervals),
    ends: JSON.parse(run.leg_ends ?? '[]') as Mark[],
  };
}

export async function loadPoints(): Promise<GpsPoint[]> {
  return (await open()).getAllAsync<GpsPoint>(
    `SELECT at, lat, lon, accuracy, altitude, altitude_error AS altitudeError FROM point ORDER BY at`,
  );
}

export async function saveStart(saved: SavedRecording): Promise<void> {
  const { rec, alerts, autoPause, voice, target, targetAlert, intervals } = saved;
  await clearRecording();
  await (
    await open()
  ).runAsync(
    `INSERT INTO run (id, sport, started_at, alerts, auto_pause, voice, target_m, target_sec, target_alert, intervals)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    rec.sport,
    rec.startedAt,
    alerts ? 1 : 0,
    autoPause ? 1 : 0,
    voice ? 1 : 0,
    target?.distanceM ?? null,
    target?.durationSec ?? null,
    targetAlert ? 1 : 0,
    intervals && JSON.stringify(intervals),
  );
}

export async function savePause({ from, to, auto }: Pause): Promise<void> {
  await (
    await open()
  ).runAsync(`INSERT OR REPLACE INTO pause (from_at, to_at, auto) VALUES (?, ?, ?)`, from, to, auto ? 1 : 0);
}

/** Terminó un tramo: queda anotado por si el celular cierra la app. */
export async function saveEnds(ends: Mark[]): Promise<void> {
  await (await open()).runAsync(`UPDATE run SET leg_ends = ?`, JSON.stringify(ends));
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
