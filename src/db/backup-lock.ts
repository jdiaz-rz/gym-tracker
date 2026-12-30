// La contraseña de las copias: los ajustes `backup_lock…`, que son de este celular. Nunca van en una copia (`exportData`)
// ni los cambia importar una (`keepingOwn`).
import type { SQLiteDatabase } from 'expo-sqlite';

import type { BackupLock } from '@/domain/locked-backup';

import { getSetting, setSetting } from './settings';

const LOCK = 'backup_lock';
/** Quedan copias automáticas de antes de la contraseña: se borran al guardar la primera cerrada. */
const OPEN_ONES = 'backup_lock_open_ones';
export const LOCK_KEYS = [LOCK, OPEN_ONES];

const forget = (db: SQLiteDatabase, key: string) => db.runAsync(`DELETE FROM setting WHERE key = ?`, key);

/** null: las copias van sin contraseña. */
export async function getLock(db: SQLiteDatabase): Promise<BackupLock | null> {
  const saved = await getSetting(db, LOCK);
  return saved === null ? null : (JSON.parse(saved) as BackupLock);
}

export async function saveLock(db: SQLiteDatabase, lock: BackupLock): Promise<void> {
  const had = await getSetting(db, LOCK);
  await setSetting(db, LOCK, JSON.stringify(lock));
  if (had === null) await setSetting(db, OPEN_ONES, '1');
}

export async function removeLock(db: SQLiteDatabase): Promise<void> {
  await forget(db, LOCK);
  await forget(db, OPEN_ONES);
}

export const hasOpenOnes = async (db: SQLiteDatabase) => (await getSetting(db, OPEN_ONES)) !== null;
export const openOnesGone = (db: SQLiteDatabase) => forget(db, OPEN_ONES);
