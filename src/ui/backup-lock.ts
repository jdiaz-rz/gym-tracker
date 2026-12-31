// Cerrar y abrir las copias con contraseña (AES-256-GCM). La contraseña no se guarda: solo la llave que sale de ella.
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync, getRandomBytes } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { forgetAutoMark } from '@/db/auto-backup';
import { getLock, removeLock, saveLock } from '@/db/backup-lock';
import type { Backup } from '@/domain/backup';
import { type LockedBackup, ROUNDS, lockedFile, plainPassword, readLocked } from '@/domain/locked-backup';
import type { Dict } from '@/i18n/es';

import { PasswordKey } from '../../modules/password-key';

/** Falso en Expo Go y Android 7: ni se ofrece ni se pueden abrir. */
export const CAN_LOCK = PasswordKey !== null;

export const seal = async (text: string, key: string) =>
  (await aesEncryptAsync(new TextEncoder().encode(text), await AESEncryptionKey.import(key, 'hex'))).combined('base64');

export const unseal = async (data: string, key: string) =>
  new TextDecoder().decode(
    await aesDecryptAsync(AESSealedData.fromCombined(data), await AESEncryptionKey.import(key, 'hex')),
  );

/** Desde ahora las copias van cerradas con esta contraseña. */
export async function setPassword(db: SQLiteDatabase, password: string, hint: string): Promise<void> {
  const salt = btoa(String.fromCharCode(...getRandomBytes(16)));
  const key = await PasswordKey!.derive(plainPassword(password), salt, ROUNDS);
  // Antes de confiarle una copia: que lo que cierra, abra.
  if ((await unseal(await seal('Fortka ñ', key), key)) !== 'Fortka ñ') throw new Error('AES');
  await saveLock(db, { key, salt, rounds: ROUNDS, hint: hint.trim() || null });
  // La próxima automática se guarda aunque los datos no hayan cambiado.
  await forgetAutoMark(db);
}

export async function stopLocking(db: SQLiteDatabase): Promise<void> {
  await removeLock(db);
  await forgetAutoMark(db);
}

/** El texto del archivo de una copia: cerrado si hay contraseña. Si no se puede cerrar falla, y nunca sale abierto. */
export async function backupText(db: SQLiteDatabase, data: Backup): Promise<{ text: string; locked: boolean }> {
  const lock = await getLock(db);
  const text = JSON.stringify(data);
  if (!lock) return { text, locked: false };
  return { text: lockedFile(lock, data.exportedAt, await seal(text, lock.key)), locked: true };
}

/** null: el archivo no tiene contraseña. Un texto: la tiene, pero no se puede abrir aquí, y dice por qué. */
export function lockedCopy(text: string, t: Dict): LockedBackup | string | null {
  const file = readLocked(text);
  if (file === null) return null;
  if (file === 'nueva') return t.errors.newerBackup;
  if (file === 'danada') return t.backupLock.broken;
  return CAN_LOCK ? file : t.backupLock.cantHere;
}

/** Lo que hay dentro de una copia cerrada, o null si la contraseña no es o el archivo se dañó: no se pueden distinguir. */
export async function openLocked(file: LockedBackup, password: string): Promise<string | null> {
  const key = await PasswordKey!.derive(plainPassword(password), file.salt, file.rounds);
  try {
    return await unseal(file.data, key);
  } catch {
    return null;
  }
}
