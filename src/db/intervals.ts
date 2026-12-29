// Los intervalos guardados de cada deporte, los de la próxima salida y los que se hicieron en una.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { EXAMPLES, type Intervals, type Mark, type SavedIntervals } from '@/domain/intervals';
import type { OutingSportId } from '@/domain/sports';

import { getSetting, setSetting } from './settings';

/** Migración 41. Lo que se hizo en una salida se borra con ella. */
export async function createOutingIntervals(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE outing_interval (
      outing_id TEXT PRIMARY KEY NOT NULL REFERENCES outing(id) ON DELETE CASCADE,
      plan TEXT NOT NULL,
      ends TEXT NOT NULL
    );
  `);
}

const listKey = (sport: OutingSportId) => `intervals_${sport}`;
const nextKey = (sport: OutingSportId) => `intervals_next_${sport}`;

/** Los de ejemplo salen hasta que se cambie o se borre alguno; desde ahí manda lo guardado. */
export async function listIntervals(db: SQLiteDatabase, sport: OutingSportId): Promise<SavedIntervals[]> {
  const saved = await getSetting(db, listKey(sport));
  return saved ? (JSON.parse(saved) as SavedIntervals[]) : (EXAMPLES[sport] ?? []);
}

/** Con un `id` que ya está, lo cambia; con null, agrega uno. Devuelve su id. */
export async function saveIntervals(
  db: SQLiteDatabase,
  sport: OutingSportId,
  { id, name, plan }: Omit<SavedIntervals, 'id'> & { id: string | null },
): Promise<string> {
  const list = await listIntervals(db, sport);
  const next: SavedIntervals = { id: id ?? Crypto.randomUUID(), name, plan };
  const all = list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? next : x)) : [...list, next];
  await setSetting(db, listKey(sport), JSON.stringify(all));
  return next.id;
}

export async function deleteIntervals(db: SQLiteDatabase, sport: OutingSportId, id: string): Promise<void> {
  const list = await listIntervals(db, sport);
  await setSetting(db, listKey(sport), JSON.stringify(list.filter((x) => x.id !== id)));
}

/** `date` en blanco: ya se usó o se quitó, y queda solo para empezar por ahí la próxima vez. */
type Next = { date: string; plan: Intervals };

const readNext = async (db: SQLiteDatabase, sport: OutingSportId) =>
  JSON.parse((await getSetting(db, nextKey(sport))) ?? 'null') as Next | null;

/** Los elegidos para la próxima salida. Valen solo el día en que se eligieron: otro día se sale sin intervalos. */
export async function getNextIntervals(
  db: SQLiteDatabase,
  sport: OutingSportId,
  today: string,
): Promise<Intervals | null> {
  const next = await readNext(db, sport);
  return next?.date === today ? next.plan : null;
}

export async function setNextIntervals(
  db: SQLiteDatabase,
  sport: OutingSportId,
  today: string,
  plan: Intervals,
): Promise<void> {
  await setSetting(db, nextKey(sport), JSON.stringify({ date: today, plan } satisfies Next));
}

/** Ya se usaron, o se sale sin ellos. */
export async function clearNextIntervals(db: SQLiteDatabase, sport: OutingSportId): Promise<void> {
  const next = await readNext(db, sport);
  if (next) await setNextIntervals(db, sport, '', next.plan);
}

/** Los últimos que se eligieron, para empezar por ahí. */
export const lastIntervals = async (db: SQLiteDatabase, sport: OutingSportId): Promise<Intervals | null> =>
  (await readNext(db, sport))?.plan ?? null;

export type DoneIntervals = { plan: Intervals; ends: Mark[] };

export async function addOutingIntervals(
  db: SQLiteDatabase,
  outingId: string,
  { plan, ends }: DoneIntervals,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO outing_interval (outing_id, plan, ends) VALUES (?, ?, ?)`,
    outingId,
    JSON.stringify(plan),
    JSON.stringify(ends.map(({ ms, m }) => ({ ms: Math.round(ms), m: Math.round(m) }))),
  );
}

export async function getOutingIntervals(db: SQLiteDatabase, outingId: string): Promise<DoneIntervals | null> {
  const row = await db.getFirstAsync<{ plan: string; ends: string }>(
    `SELECT plan, ends FROM outing_interval WHERE outing_id = ?`,
    outingId,
  );
  return row && { plan: JSON.parse(row.plan) as Intervals, ends: JSON.parse(row.ends) as Mark[] };
}
