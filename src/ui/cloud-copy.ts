// Armar y abrir la copia en la nube: la parte cerrada va con AES-256-GCM y la llave sale del código de recuperación.
import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytes } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';

import { getCloudCode, keepCloudCode } from '@/db/cloud-code';
import type { Backup } from '@/domain/backup';
import { CODE_LENGTH, type CloudCopy, type Sealed, cloudFile, keySource, makeCode } from '@/domain/cloud-copy';
import { joinBackup, splitBackup } from '@/domain/cloud-parts';
import { seal, unseal } from '@/ui/backup-lock';

const keyOf = (code: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, keySource(code));

/** El código de este celular. Si no tiene, lo crea. */
export async function ensureCode(db: SQLiteDatabase): Promise<string> {
  return (await getCloudCode(db)) ?? keepCloudCode(db, makeCode(getRandomBytes(CODE_LENGTH)));
}

/** Lo que se sube. Si no se puede cerrar falla, y nunca sale abierto. */
export async function cloudText(backup: Backup, code: string): Promise<string> {
  const { open, closed } = splitBackup(backup);
  const sealed: Sealed = { ...closed, exportedAt: backup.exportedAt };
  return cloudFile(backup.exportedAt, open, await seal(JSON.stringify(sealed), await keyOf(code)));
}

/** La copia con sus dos partes. null: ese código no la abre, o se dañó. */
export async function openCloud(file: CloudCopy, code: string): Promise<Backup | null> {
  try {
    const closed = JSON.parse(await unseal(file.closed, await keyOf(code))) as Sealed;
    return closed.exportedAt === file.exportedAt ? joinBackup(file.open, closed, file.exportedAt) : null;
  } catch {
    return null;
  }
}

/** Solo la parte abierta, para quien perdió el código. */
export const openWithoutCode = (file: CloudCopy): Backup => joinBackup(file.open, null, file.exportedAt);
