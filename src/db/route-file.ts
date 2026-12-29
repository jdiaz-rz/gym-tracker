// El recorrido que se trae de un archivo: ponérselo a una salida que no lo tiene, o guardar una nueva con él.
import type { SQLiteDatabase } from 'expo-sqlite';

import { type FileRoute, byLikeness, guessSport, sameTime } from '@/domain/gpx';
import { encodePath } from '@/domain/outing-path';
import type { Outing } from '@/domain/outings';
import { OUTING_SPORTS, type OutingSportId } from '@/domain/sports';

import { removeKnownWay } from './known-ways';
import { addOuting, listOutings } from './outings';
import { type WatchOuting, addWatchOuting, settleWatchOutings } from './watch-outings';

/** Migración 43. A qué hora terminó el recorrido que vino de un archivo; null si lo grabó la app. */
export async function addTrackEnd(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`ALTER TABLE outing_track ADD COLUMN file_ended_at TEXT;`);
}

const iso = (at: number) => new Date(at).toISOString();

/** Se queda con la distancia y el tiempo que ya tenía la salida; de lo que le falte, toma lo del recorrido. */
async function attach(db: SQLiteDatabase, id: string, r: FileRoute): Promise<void> {
  await db.runAsync(
    `INSERT OR REPLACE INTO outing_track (outing_id, climb_m, path, file_ended_at) VALUES (?, ?, ?, ?)`,
    id,
    r.climbM,
    encodePath(r.path),
    iso(r.endedAt),
  );
  await db.runAsync(
    `UPDATE outing SET distance_m = COALESCE(distance_m, ?), climb_m = COALESCE(climb_m, ?) WHERE id = ?`,
    r.distanceM,
    r.climbM,
    id,
  );
}

export async function attachRoute(db: SQLiteDatabase, id: string, r: FileRoute): Promise<void> {
  await db.withTransactionAsync(() => attach(db, id, r));
}

/** Quita el recorrido que vino de un archivo; el que grabó la app se queda. */
export async function removeFileRoute(db: SQLiteDatabase, id: string): Promise<void> {
  if (!(await hasFileRoute(db, id))) return;
  await removeKnownWay(db, id);
  await db.runAsync(`DELETE FROM outing_track WHERE outing_id = ?`, id);
}

export async function hasFileRoute(db: SQLiteDatabase, id: string): Promise<boolean> {
  return !!(await db.getFirstAsync(`SELECT 1 FROM outing_track WHERE outing_id = ? AND file_ended_at IS NOT NULL`, id));
}

export type RouteHome = {
  /** Las de ese día sin recorrido, la más parecida primero. */
  outings: Outing[];
  /** La que ya tiene este mismo recorrido, o null. */
  already: Outing | null;
  /** El deporte que se propone si se guarda como nueva. */
  sport: OutingSportId;
};

const watched = async (db: SQLiteDatabase, r: FileRoute): Promise<WatchOuting | undefined> =>
  (await settleWatchOutings(db)).find((w) => sameTime(w, r));

/** De qué salida puede ser un recorrido. */
export async function findRouteHome(db: SQLiteDatabase, r: FileRoute): Promise<RouteHome> {
  const pending = await watched(db, r);
  const day = (await Promise.all(OUTING_SPORTS.map((s) => listOutings(db, s.id, r.date, r.date)))).flat();
  const ends = new Map(
    (
      await db.getAllAsync<{ id: string; at: string }>(
        `SELECT o.id, COALESCE(t.file_ended_at, o.created_at) AS at FROM outing o
         JOIN outing_track t ON t.outing_id = o.id WHERE o.date = ?`,
        r.date,
      )
    ).map((x) => [x.id, Date.parse(x.at)]),
  );
  const already = day.find((o) => {
    const endedAt = ends.get(o.id);
    return endedAt !== undefined && sameTime({ startedAt: endedAt - o.durationSec * 1000, endedAt }, r);
  });
  return {
    outings: byLikeness(
      r,
      day.filter((o) => !o.hasPath),
    ),
    already: already ?? null,
    sport: (pending?.kind as OutingSportId | undefined) ?? guessSport(r),
  };
}

/** Guarda una salida nueva con su recorrido. Si el reloj también la midió, con sus números. Devuelve su id. */
export async function addFileRoute(db: SQLiteDatabase, sport: OutingSportId, r: FileRoute): Promise<string> {
  const w = await watched(db, r);
  if (w?.kind === sport) {
    const id = await addWatchOuting(db, w);
    await attachRoute(db, id, r);
    return id;
  }
  let id = '';
  await db.withTransactionAsync(async () => {
    id = await addOuting(db, sport, r);
    await attach(db, id, r);
  });
  return id;
}
