// Prueba del GPS con la pantalla apagada, antes de hacer Running y Ciclismo (docs/plan-deportes.md). Se borra después.
// Guarda en su propia base: los puntos no entran a los datos del gimnasio ni a las copias que se exportan.
import * as Location from 'expo-location';
import { type SQLiteDatabase, openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';
import { AppState, Platform } from 'react-native';

import type { TrackPoint } from '@/domain/track';

const TASK = 'prueba-gps';

export type GpsRun = {
  startedAt: number;
  stoppedAt: number | null;
  points: (TrackPoint & { receivedAt: number; away: boolean })[];
};
export type StartProblem = 'permiso' | 'aproximada' | 'apagado';

let opened: Promise<SQLiteDatabase> | null = null;
const open = () =>
  (opened ??= (async () => {
    const db = await openDatabaseAsync('gps-test.db');
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';
      CREATE TABLE IF NOT EXISTS run (id INTEGER PRIMARY KEY CHECK (id = 1), started_at INTEGER NOT NULL, stopped_at INTEGER);
      CREATE TABLE IF NOT EXISTS point (
        at INTEGER PRIMARY KEY, lat REAL NOT NULL, lon REAL NOT NULL, accuracy REAL, received_at INTEGER NOT NULL,
        away INTEGER NOT NULL);
    `);
    return db;
  })());

// Android entrega los puntos aquí aunque la pantalla esté apagada; por eso se define al abrir la app y no en la pantalla.
if (Platform.OS !== 'web') {
  TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
    if (error || !data) return;
    const db = await open();
    const away = AppState.currentState === 'active' ? 0 : 1;
    const now = Date.now();
    for (const { timestamp, coords } of data.locations) {
      await db.runAsync(
        `INSERT OR IGNORE INTO point (at, lat, lon, accuracy, received_at, away) VALUES (?, ?, ?, ?, ?, ?)`,
        Math.round(timestamp),
        coords.latitude,
        coords.longitude,
        coords.accuracy,
        now,
        away,
      );
    }
  });
}

/** La prueba en curso o la última hecha; null si no hay. */
export async function loadGpsRun(): Promise<GpsRun | null> {
  const db = await open();
  const run = await db.getFirstAsync<{ started_at: number; stopped_at: number | null }>(`SELECT * FROM run`);
  if (!run) return null;
  // El celular puede entregar primero una ubicación vieja: solo cuentan las de la prueba.
  const rows = await db.getAllAsync<TrackPoint & { received_at: number; away: number }>(
    `SELECT * FROM point WHERE at BETWEEN ? AND ? ORDER BY at`,
    run.started_at,
    run.stopped_at ?? Number.MAX_SAFE_INTEGER,
  );
  return {
    startedAt: run.started_at,
    stoppedAt: run.stopped_at,
    points: rows.map(({ received_at, away, ...p }) => ({ ...p, receivedAt: received_at, away: away === 1 })),
  };
}

/** Pide el permiso y empieza. Devuelve qué lo impide, o null si empezó. */
export async function startGpsRun(notice: { title: string; body: string }): Promise<StartProblem | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return 'permiso';
  if (permission.android?.accuracy === 'coarse') return 'aproximada';
  if (!(await Location.hasServicesEnabledAsync())) return 'apagado';
  await clearGpsRun();
  const db = await open();
  await db.runAsync(`INSERT INTO run (id, started_at) VALUES (1, ?)`, Date.now());
  try {
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 0,
      // Con la pantalla apagada los entrega de a varios: gasta menos y no se pierde ninguno.
      deferredUpdatesInterval: 5000,
      foregroundService: { notificationTitle: notice.title, notificationBody: notice.body },
    });
  } catch (e) {
    await clearGpsRun();
    throw e;
  }
  return null;
}

async function stopUpdates() {
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
}

export async function stopGpsRun(): Promise<void> {
  await stopUpdates();
  await (await open()).runAsync(`UPDATE run SET stopped_at = ? WHERE stopped_at IS NULL`, Date.now());
}

/** Borra la prueba y todos sus puntos. */
export async function clearGpsRun(): Promise<void> {
  await stopUpdates();
  await (await open()).execAsync(`DELETE FROM point; DELETE FROM run;`);
}
