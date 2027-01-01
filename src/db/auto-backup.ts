// Copia automática: si está prendida, cuándo se hizo la última y si falló. Todo va en los ajustes `backup_auto…`,
// que son de este celular: importar una copia no los cambia (`keepingOwn`).
import type { SQLiteDatabase } from 'expo-sqlite';

import { FOLDER_KEYS } from './auto-folder';
import { LOCK_KEYS } from './backup-lock';
import { CLOUD_KEYS, CLOUD_MARK } from './cloud-code';
import { getSetting, setSetting } from './settings';

const ON = 'backup_auto';
const SINCE = 'backup_auto_since';
const LAST = 'backup_auto_last';
const MARK = 'backup_auto_mark';
const FAILED = 'backup_auto_failed';
/** El permiso general para guardar datos (`consent.ts`): lo da quien usa este celular. */
export const DATA_CONSENT = 'data_consent';
export const CLOUD_CONSENT = 'cloud_consent';

const forget = (db: SQLiteDatabase, key: string) => db.runAsync(`DELETE FROM setting WHERE key = ?`, key);

export type AutoBackup = {
  /** null: todavía no se le ha preguntado. */
  on: boolean | null;
  /** Desde cuándo está prendida (ISO). */
  since: string | null;
  last: string | null;
  /** El último intento no se pudo guardar. */
  failed: boolean;
};

export async function getAutoBackup(db: SQLiteDatabase): Promise<AutoBackup> {
  const [on, since, last, failed] = await Promise.all([ON, SINCE, LAST, FAILED].map((key) => getSetting(db, key)));
  return { on: on === null ? null : on === '1', since, last, failed: failed !== null };
}

export async function setAutoBackup(db: SQLiteDatabase, on: boolean, nowIso: string): Promise<void> {
  await setSetting(db, ON, on ? '1' : '0');
  if (on) await setSetting(db, SINCE, nowIso);
  // Al volver a prenderla se guarda una aunque nada haya cambiado: pudo borrarse la carpeta.
  await forget(db, MARK);
  await forget(db, FAILED);
}

/** Huella de los datos de la última copia. */
export const autoMark = (db: SQLiteDatabase) => getSetting(db, MARK);
/** Para que se guarde otra aunque nada haya cambiado. */
export const forgetAutoMark = (db: SQLiteDatabase) => forget(db, MARK);

export async function autoSaved(db: SQLiteDatabase, mark: string, nowIso: string): Promise<void> {
  await setSetting(db, MARK, mark);
  await setSetting(db, LAST, nowIso);
  await forget(db, FAILED);
}

export const autoFailed = (db: SQLiteDatabase, nowIso: string) => setSetting(db, FAILED, nowIso);
export const hideAutoFailed = (db: SQLiteDatabase) => forget(db, FAILED);

/**
 * Corre `replace` (cambiar todos los datos por los de una copia) dejando lo de este celular como estaba. La huella sí se
 * olvida: los datos son otros y hay que guardarlos.
 */
export async function keepingOwn(db: SQLiteDatabase, replace: () => Promise<void>): Promise<void> {
  const keys = [
    ON,
    SINCE,
    LAST,
    MARK,
    FAILED,
    DATA_CONSENT,
    CLOUD_CONSENT,
    ...FOLDER_KEYS,
    ...LOCK_KEYS,
    ...CLOUD_KEYS,
  ];
  const own = await Promise.all(keys.map((key) => getSetting(db, key)));
  await replace();
  for (const [i, key] of keys.entries()) {
    const value = own[i];
    if (value === null || key === MARK || key === CLOUD_MARK) await forget(db, key);
    else await setSetting(db, key, value);
  }
}
