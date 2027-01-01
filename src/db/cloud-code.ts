// Lo de la copia en la nube que se guarda en los ajustes de este celular: el código de recuperación, para volverlo a ver, y
// cómo va la subida. Nunca va en una copia (`exportData`) ni lo cambia importar una (`keepingOwn`).
import type { SQLiteDatabase } from 'expo-sqlite';

import type { CloudFail } from '@/domain/cloud-server';

import { getSetting, setSetting } from './settings';

const CODE = 'cloud_code';
/** La persona dijo que ya lo guardó fuera del celular. */
const CODE_SAVED = 'cloud_code_saved';
/** Este celular es el que sube, y quién entró. Sin esto no sube nada, aunque haya una sesión. */
const USER = 'cloud_user';
const LAST = 'cloud_last';
/** Huella de los datos de la última subida: al importar se olvida, porque ya son otros. */
export const CLOUD_MARK = 'cloud_mark';
const FAILED = 'cloud_failed';
/** La versión de la política que el servidor ya sabe que se aceptó: él guarda la prueba. */
const POLICY_SENT = 'cloud_policy';
/** Se quitó un permiso: las copias de antes traen esos datos y no se pueden quedar. */
const OLD_GO = 'cloud_old_go';
export const CLOUD_KEYS = [CODE, CODE_SAVED, USER, LAST, CLOUD_MARK, FAILED, POLICY_SENT, OLD_GO];

/** null: todavía no tiene. */
export const getCloudCode = (db: SQLiteDatabase) => getSetting(db, CODE);

/** Guarda `code` si no había uno, y devuelve el que queda: nunca se cambia el que ya cerró una copia. */
export async function keepCloudCode(db: SQLiteDatabase, code: string): Promise<string> {
  await db.runAsync(`INSERT OR IGNORE INTO setting (key, value) VALUES (?, ?)`, CODE, code);
  return (await getCloudCode(db))!;
}

export const codeWasSaved = (db: SQLiteDatabase) => setSetting(db, CODE_SAVED, 'si');

/** Con el que se abrió la copia que se trajo: queda como el de este celular, y la persona ya lo tiene guardado. */
export async function setTypedCode(db: SQLiteDatabase, code: string): Promise<void> {
  await setSetting(db, CODE, code);
  await codeWasSaved(db);
}

export type CloudState = {
  /** De quién es lo que sube este celular. null: no sube. */
  user: string | null;
  last: string | null;
  mark: string | null;
  failed: CloudFail | null;
  /** El código ya está guardado fuera del celular. */
  codeSaved: boolean;
  /** Ver `POLICY_SENT`. */
  policySent: number | null;
  /** Hay que borrar las copias de antes. */
  oldGo: boolean;
};

export async function getCloudState(db: SQLiteDatabase): Promise<CloudState> {
  const [user, last, mark, failed, saved, policy, old] = await Promise.all(
    [USER, LAST, CLOUD_MARK, FAILED, CODE_SAVED, POLICY_SENT, OLD_GO].map((k) => getSetting(db, k)),
  );
  return {
    user,
    last,
    mark,
    failed: failed as CloudFail | null,
    codeSaved: saved !== null,
    policySent: policy === null ? null : Number(policy),
    oldGo: old !== null,
  };
}

const forget = (db: SQLiteDatabase, keys: string[]) =>
  db.runAsync(`DELETE FROM setting WHERE key IN (${keys.map(() => '?').join(', ')})`, ...keys);

/** Desde ahora sube este celular, con la cuenta de `user`. */
export async function startCloud(db: SQLiteDatabase, user: string): Promise<void> {
  await forget(db, [LAST, CLOUD_MARK, FAILED, POLICY_SENT]);
  await setSetting(db, USER, user);
}

/** Deja de subir. El código se queda: es el que abre las copias que ya están allá. */
export const stopCloud = (db: SQLiteDatabase) => forget(db, [USER, LAST, CLOUD_MARK, FAILED, POLICY_SENT]);

export const policyWasSent = (db: SQLiteDatabase, version: number) => setSetting(db, POLICY_SENT, String(version));

/** Al quitar un permiso o lo guardado con él. Sin cuenta no hay nada que borrar allá. */
export async function dropOldCopies(db: SQLiteDatabase): Promise<void> {
  if (await getSetting(db, USER)) await setSetting(db, OLD_GO, 'si');
}
export const oldCopiesGone = (db: SQLiteDatabase) => forget(db, [OLD_GO]);

/** Ya no hay cuenta ni copias allá: el código tampoco abre nada. */
export const forgetCloud = (db: SQLiteDatabase) => forget(db, CLOUD_KEYS);

export async function cloudSaved(db: SQLiteDatabase, mark: string, at: string): Promise<void> {
  await setSetting(db, CLOUD_MARK, mark);
  await setSetting(db, LAST, at);
  await forget(db, [FAILED]);
}

export const cloudFailed = (db: SQLiteDatabase, why: CloudFail) => setSetting(db, FAILED, why);
