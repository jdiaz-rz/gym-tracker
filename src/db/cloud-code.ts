// El código de recuperación de la copia en la nube, para volverlo a ver en este celular. Nunca va en una copia
// (`exportData`) ni lo cambia importar una (`keepingOwn`).
import type { SQLiteDatabase } from 'expo-sqlite';

import { getSetting } from './settings';

const CODE = 'cloud_code';
export const CLOUD_KEYS = [CODE];

/** null: todavía no tiene. */
export const getCloudCode = (db: SQLiteDatabase) => getSetting(db, CODE);

/** Guarda `code` si no había uno, y devuelve el que queda: nunca se cambia el que ya cerró una copia. */
export async function keepCloudCode(db: SQLiteDatabase, code: string): Promise<string> {
  await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES (?, ?)`, CODE, code);
  return (await getCloudCode(db))!;
}
