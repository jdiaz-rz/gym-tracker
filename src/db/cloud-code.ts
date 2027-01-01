// Lo de la copia en la nube que se guarda en los ajustes de este celular: el código de recuperación, para volverlo a ver, y
// cómo va la subida. Nunca va en una copia (`exportData`) ni lo cambia importar una (`keepingOwn`).
import type { SQLiteDatabase } from 'expo-sqlite';

import type { CloudFail } from '@/domain/cloud-server';

import { getSetting, setSetting } from './settings';

const CODE = 'cloud_code';
/** Este celular es el que sube, y quién entró. Sin esto no sube nada, aunque haya una sesión. */
const USER = 'cloud_user';
const LAST = 'cloud_last';
/** Huella de los datos de la última subida: al importar se olvida, porque ya son otros. */
export const CLOUD_MARK = 'cloud_mark';
const FAILED = 'cloud_failed';
export const CLOUD_KEYS = [CODE, USER, LAST, CLOUD_MARK, FAILED];

/** null: todavía no tiene. */
export const getCloudCode = (db: SQLiteDatabase) => getSetting(db, CODE);

/** Guarda `code` si no había uno, y devuelve el que queda: nunca se cambia el que ya cerró una copia. */
export async function keepCloudCode(db: SQLiteDatabase, code: string): Promise<string> {
  await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES (?, ?)`, CODE, code);
  return (await getCloudCode(db))!;
}

export type CloudState = {
  /** De quién es lo que sube este celular. null: no sube. */
  user: string | null;
  last: string | null;
  mark: string | null;
  failed: CloudFail | null;
};

export async function getCloudState(db: SQLiteDatabase): Promise<CloudState> {
  const [user, last, mark, failed] = await Promise.all([USER, LAST, CLOUD_MARK, FAILED].map((k) => getSetting(db, k)));
  return { user, last, mark, failed: failed as CloudFail | null };
}

const forget = (db: SQLiteDatabase, keys: string[]) =>
  db.runAsync(`DELETE FROM setting WHERE key IN (${keys.map(() => '?').join(', ')})`, ...keys);

/** Desde ahora sube este celular, con la cuenta de `user`. */
export async function startCloud(db: SQLiteDatabase, user: string): Promise<void> {
  await forget(db, [LAST, CLOUD_MARK, FAILED]);
  await setSetting(db, USER, user);
}

/** Deja de subir. El código se queda: es el que abre las copias que ya están allá. */
export const stopCloud = (db: SQLiteDatabase) => forget(db, [USER, LAST, CLOUD_MARK, FAILED]);

export async function cloudSaved(db: SQLiteDatabase, mark: string, at: string): Promise<void> {
  await setSetting(db, CLOUD_MARK, mark);
  await setSetting(db, LAST, at);
  await forget(db, [FAILED]);
}

export const cloudFailed = (db: SQLiteDatabase, why: CloudFail) => setSetting(db, FAILED, why);
