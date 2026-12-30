// Salidas de los deportes distintos de Gym, en su propia tabla: el gimnasio no las ve y cada deporte lee solo las suyas.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { FIRST_LOOK, type ImageLook, readLook } from '@/domain/outing-image';
import { applyFills, decodeAnswer } from '@/domain/known-way';
import { type PathPoint, decodePath, encodePath } from '@/domain/outing-path';
import type { Outing, OutingValues } from '@/domain/outings';
import type { Finished } from '@/domain/recording';
import { type OutingSportId, type SportId, parseSport } from '@/domain/sports';

import { type DoneIntervals, addOutingIntervals } from './intervals';
import { getSetting, setSetting } from './settings';

/** Migración 26. El deporte va como texto libre: agregar uno no obliga a cambiar la tabla. */
export async function createOutings(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE outing (
      id TEXT PRIMARY KEY NOT NULL,
      sport TEXT NOT NULL,
      date TEXT NOT NULL,
      duration_sec INTEGER NOT NULL CHECK (duration_sec > 0),
      distance_m INTEGER CHECK (distance_m > 0),
      climb_m INTEGER CHECK (climb_m >= 0),
      created_at TEXT NOT NULL
    );
    CREATE INDEX outing_by_sport ON outing (sport, date);
  `);
}

/** Migración 27. El recorrido de las salidas con GPS va aparte: las listas no lo cargan y se borra con su salida. */
export async function createOutingTracks(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE outing_track (
      outing_id TEXT PRIMARY KEY NOT NULL REFERENCES outing(id) ON DELETE CASCADE,
      climb_m INTEGER,
      path TEXT NOT NULL
    );
  `);
}

const COLUMNS = `id, sport, date, duration_sec AS durationSec, distance_m AS distanceM, climb_m AS climbM,
  EXISTS (SELECT 1 FROM outing_track WHERE outing_id = outing.id) AS hasPath,
  (SELECT NULLIF(filled_m, 0) FROM outing_track WHERE outing_id = outing.id) AS filledM,
  (SELECT MAX(added) FROM watch_outing WHERE outing_id = outing.id) AS added`;

type OutingRow = Omit<Outing, 'hasPath' | 'watch' | 'filledM'> & {
  hasPath: number;
  added: number | null;
  filledM: number | null;
};
const read = ({ added, filledM, ...row }: OutingRow): Outing => ({
  ...row,
  ...(filledM === null ? null : { filledM }),
  hasPath: row.hasPath === 1,
  ...(added === null ? null : { watch: added ? 'agregada' : 'unida' }),
});

/** Las salidas de un deporte entre dos fechas (incluidas), la más nueva primero. */
export async function listOutings(
  db: SQLiteDatabase,
  sport: OutingSportId,
  from: string,
  to: string,
): Promise<Outing[]> {
  const rows = await db.getAllAsync<OutingRow>(
    `SELECT ${COLUMNS} FROM outing WHERE sport = ? AND date BETWEEN ? AND ? ORDER BY date DESC, created_at DESC`,
    sport,
    from,
    to,
  );
  return rows.map(read);
}

/** Las últimas salidas de un deporte. */
export async function lastOutings(db: SQLiteDatabase, sport: OutingSportId, limit: number): Promise<Outing[]> {
  const rows = await db.getAllAsync<OutingRow>(
    `SELECT ${COLUMNS} FROM outing WHERE sport = ? ORDER BY date DESC, created_at DESC LIMIT ?`,
    sport,
    limit,
  );
  return rows.map(read);
}

/** Todas las salidas de un deporte, para sus marcas. */
export async function allOutings(db: SQLiteDatabase, sport: OutingSportId): Promise<Outing[]> {
  return (await db.getAllAsync<OutingRow>(`SELECT ${COLUMNS} FROM outing WHERE sport = ? ORDER BY date`, sport)).map(
    read,
  );
}

/** El día de la primera salida de un deporte. */
export async function firstOutingDate(db: SQLiteDatabase, sport: OutingSportId): Promise<string | null> {
  const row = await db.getFirstAsync<{ date: string | null }>(
    'SELECT MIN(date) AS date FROM outing WHERE sport = ?',
    sport,
  );
  return row?.date ?? null;
}

/** El deporte de la salida más nueva. */
export async function lastOutingSport(db: SQLiteDatabase): Promise<OutingSportId | null> {
  const row = await db.getFirstAsync<{ sport: OutingSportId }>('SELECT sport FROM outing ORDER BY date DESC LIMIT 1');
  return row?.sport ?? null;
}

export async function getOuting(db: SQLiteDatabase, id: string): Promise<Outing | null> {
  const row = await db.getFirstAsync<OutingRow>(`SELECT ${COLUMNS} FROM outing WHERE id = ?`, id);
  return row && read(row);
}

export async function addOuting(
  db: SQLiteDatabase,
  sport: OutingSportId,
  v: OutingValues,
  /** Cuándo terminó; sin decirlo, ahora. */
  at = new Date().toISOString(),
): Promise<string> {
  const id = Crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO outing (id, sport, date, duration_sec, distance_m, climb_m, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id,
    sport,
    v.date,
    v.durationSec,
    v.distanceM,
    v.climbM,
    at,
  );
  return id;
}

/** Guarda una salida que se grabó con el GPS, con su recorrido. */
export async function addRecordedOuting(
  db: SQLiteDatabase,
  sport: OutingSportId,
  date: string,
  { durationSec, distanceM, climbM, path }: Finished,
  /** Los intervalos que se hicieron en ella. */
  intervals: DoneIntervals | null = null,
): Promise<string> {
  let id = '';
  await db.withTransactionAsync(async () => {
    id = await addOuting(db, sport, { date, durationSec, distanceM, climbM });
    await db.runAsync(
      `INSERT INTO outing_track (outing_id, climb_m, path) VALUES (?, ?, ?)`,
      id,
      climbM,
      encodePath(path),
    );
    if (intervals?.ends.length) await addOutingIntervals(db, id, intervals);
  });
  return id;
}

/** El recorrido de una salida, con lo que se completó del camino de otra, y la subida que midió el GPS; null si se anotó a mano. */
export async function getTrack(
  db: SQLiteDatabase,
  id: string,
): Promise<{ climbM: number | null; path: PathPoint[][] } | null> {
  const row = await db.getFirstAsync<{ climb_m: number | null; path: string; fills: string | null }>(
    `SELECT climb_m, path, fills FROM outing_track WHERE outing_id = ?`,
    id,
  );
  return row && { climbM: row.climb_m, path: applyFills(decodePath(row.path), decodeAnswer(row.fills).fills) };
}

/** Corrige una salida; también la pasa a otro deporte, con su recorrido. */
export async function updateOuting(
  db: SQLiteDatabase,
  id: string,
  sport: OutingSportId,
  v: OutingValues,
): Promise<void> {
  // Con la distancia escrita a mano, ya no hay nada sumado que quitarle.
  await db.runAsync(
    `UPDATE outing_track SET filled_m = 0
     WHERE outing_id = ? AND (SELECT distance_m FROM outing WHERE id = outing_id) IS NOT ?`,
    id,
    v.distanceM,
  );
  await db.runAsync(
    `UPDATE outing SET sport = ?, date = ?, duration_sec = ?, distance_m = ?, climb_m = ? WHERE id = ?`,
    sport,
    v.date,
    v.durationSec,
    v.distanceM,
    v.climbM,
    id,
  );
}

export async function deleteOuting(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(`DELETE FROM outing WHERE id = ?`, id);
}

/** El último deporte que se usó: con él abre la app. */
export async function getSport(db: SQLiteDatabase): Promise<SportId> {
  return parseSport(await getSetting(db, 'sport'));
}

export async function saveSport(db: SQLiteDatabase, sport: SportId): Promise<void> {
  await setSetting(db, 'sport', sport);
}

/** Metros por semana que se propuso la persona en un deporte, o null. */
export async function getWeekGoal(db: SQLiteDatabase, sport: OutingSportId): Promise<number | null> {
  const meters = Number(await getSetting(db, `outing_goal_${sport}`));
  return meters > 0 ? meters : null;
}

/** Con null se quita. */
export async function saveWeekGoal(db: SQLiteDatabase, sport: OutingSportId, meters: number | null): Promise<void> {
  await setSetting(db, `outing_goal_${sport}`, String(meters ?? 0));
}

/** Avisar en cada parcial mientras se graba. Viene prendido. */
export async function getSplitAlerts(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, 'outing_split_alerts')) !== '0';
}

export async function saveSplitAlerts(db: SQLiteDatabase, on: boolean): Promise<void> {
  await setSetting(db, 'outing_split_alerts', on ? '1' : '0');
}

/** Avisar al llegar a lo que tocaba hoy. Viene prendido. */
export async function getTargetAlert(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, 'outing_target_alert')) !== '0';
}

export async function saveTargetAlert(db: SQLiteDatabase, on: boolean): Promise<void> {
  await setSetting(db, 'outing_target_alert', on ? '1' : '0');
}

/** Pausar sola la grabación al detenerse. Viene apagada y cada deporte recuerda la suya. */
export async function getAutoPause(db: SQLiteDatabase, sport: OutingSportId): Promise<boolean> {
  return (await getSetting(db, `outing_auto_pause_${sport}`)) === '1';
}

export async function saveAutoPause(db: SQLiteDatabase, sport: OutingSportId, on: boolean): Promise<void> {
  await setSetting(db, `outing_auto_pause_${sport}`, on ? '1' : '0');
}

/** Decir en voz alta cada parcial mientras se graba. Viene apagado. */
export async function getOutingVoice(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, 'outing_voice')) === '1';
}

export async function saveOutingVoice(db: SQLiteDatabase, on: boolean): Promise<void> {
  await setSetting(db, 'outing_voice', on ? '1' : '0');
}

/** Ver el mapa debajo del recorrido. Viene apagado: pedirlo le dice al proveedor qué zona se mira. */
export async function getMapOn(db: SQLiteDatabase): Promise<boolean> {
  return (await getSetting(db, 'outing_map')) === '1';
}

/** `light` en null: el mapa va como la app. */
export type MapChoices = { on: boolean; light: boolean | null };

export async function getMapChoices(db: SQLiteDatabase): Promise<MapChoices> {
  const [on, light] = await Promise.all([getMapOn(db), getSetting(db, 'outing_map_light')]);
  return { on, light: light === '1' ? true : light === '0' ? false : null };
}

export async function saveMapLight(db: SQLiteDatabase, light: boolean): Promise<void> {
  await setSetting(db, 'outing_map_light', light ? '1' : '0');
}

export async function saveMapOn(db: SQLiteDatabase, on: boolean): Promise<void> {
  await setSetting(db, 'outing_map', on ? '1' : '0');
}

/** Cómo quiere la persona la imagen para compartir. La primera vez, con mapa solo si ya lo tenía prendido. */
export async function getImageLook(db: SQLiteDatabase): Promise<ImageLook> {
  const saved = await getSetting(db, 'outing_image');
  if (saved) return readLook(saved);
  return { ...FIRST_LOOK, back: (await getMapOn(db)) ? 'mapa' : 'negro' };
}

export async function saveImageLook(db: SQLiteDatabase, look: ImageLook): Promise<void> {
  await setSetting(db, 'outing_image', JSON.stringify(look));
}
