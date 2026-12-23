// Salidas de los deportes distintos de Gym, en su propia tabla: el gimnasio no las ve y cada deporte lee solo las suyas.
import * as Crypto from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import type { Outing, OutingValues } from '@/domain/outings';
import { type OutingSportId, type SportId, parseSport } from '@/domain/sports';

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

const COLUMNS = `id, sport, date, duration_sec AS durationSec, distance_m AS distanceM, climb_m AS climbM`;

/** Las salidas de un deporte entre dos fechas (incluidas), la más nueva primero. */
export async function listOutings(
  db: SQLiteDatabase,
  sport: OutingSportId,
  from: string,
  to: string,
): Promise<Outing[]> {
  return db.getAllAsync<Outing>(
    `SELECT ${COLUMNS} FROM outing WHERE sport = ? AND date BETWEEN ? AND ? ORDER BY date DESC, created_at DESC`,
    sport,
    from,
    to,
  );
}

/** Las últimas salidas de un deporte. */
export async function lastOutings(db: SQLiteDatabase, sport: OutingSportId, limit: number): Promise<Outing[]> {
  return db.getAllAsync<Outing>(
    `SELECT ${COLUMNS} FROM outing WHERE sport = ? ORDER BY date DESC, created_at DESC LIMIT ?`,
    sport,
    limit,
  );
}

/** Todas las salidas de un deporte, para sus marcas. */
export async function allOutings(db: SQLiteDatabase, sport: OutingSportId): Promise<Outing[]> {
  return db.getAllAsync<Outing>(`SELECT ${COLUMNS} FROM outing WHERE sport = ? ORDER BY date`, sport);
}

export async function getOuting(db: SQLiteDatabase, id: string): Promise<Outing | null> {
  return db.getFirstAsync<Outing>(`SELECT ${COLUMNS} FROM outing WHERE id = ?`, id);
}

export async function addOuting(db: SQLiteDatabase, sport: OutingSportId, v: OutingValues): Promise<string> {
  const id = Crypto.randomUUID();
  await db.runAsync(
    `INSERT INTO outing (id, sport, date, duration_sec, distance_m, climb_m, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    id,
    sport,
    v.date,
    v.durationSec,
    v.distanceM,
    v.climbM,
    new Date().toISOString(),
  );
  return id;
}

export async function updateOuting(db: SQLiteDatabase, id: string, v: OutingValues): Promise<void> {
  await db.runAsync(
    `UPDATE outing SET date = ?, duration_sec = ?, distance_m = ?, climb_m = ? WHERE id = ?`,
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
