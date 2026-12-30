// Copia automática: al salir de la app, y al abrirla por si la vez anterior no alcanzó, guarda una si algo cambió.
// Solo en Android 10 o más nuevo, donde se puede escribir en Descargas sin permisos.
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { autoFailed, autoMark, autoSaved, getAutoBackup } from '@/db/auto-backup';
import { exportData } from '@/db/backup';
import { hasOpenOnes, openOnesGone } from '@/db/backup-lock';
import { AUTO_KEEP, autoFileName, comparable } from '@/domain/auto-backup';
import { localDate } from '@/domain/logging';
import { backupText } from '@/ui/backup-lock';

import { Downloads } from '../../modules/downloads';

export const CAN_AUTO_BACKUP = Downloads !== null;
/** Al abrir se espera un poco, para no frenar la primera pantalla. */
const OPEN_WAIT_MS = 5000;

/** Sube cada vez que se guarda o falla, para que las pantallas abiertas lo vuelvan a leer. */
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useAutoBackupVersion = () => useSyncExternalStore(subscribe, () => version);

/** Lo que llevaba cambiado la base en la última revisión: si sigue igual, no hay que leerla toda. */
let seen: number | null = null;
const changes = async (db: SQLiteDatabase) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT total_changes() AS n`))?.n ?? null;

/** De a una: salir y volver rápido no arma dos a la vez. */
let queue: Promise<unknown> = Promise.resolve();
export function runAutoBackup(db: SQLiteDatabase): Promise<void> {
  const next = queue.then(() => run(db)).catch(() => undefined);
  queue = next;
  return next;
}

async function run(db: SQLiteDatabase): Promise<void> {
  if (!Downloads || !(await getAutoBackup(db)).on) return;
  const before = await changes(db);
  if (before !== null && before === seen) return;
  const now = new Date();
  try {
    const data = await exportData(db, now.toISOString());
    const mark = await digestStringAsync(CryptoDigestAlgorithm.SHA256, comparable(data));
    // Recién puesta la contraseña, las de antes siguen abiertas: se guarda una cerrada y se borran todas.
    const openOnes = await hasOpenOnes(db);
    if (openOnes || mark !== (await autoMark(db))) {
      const { text, locked } = await backupText(db, data);
      const alone = locked && openOnes;
      await Downloads.saveAuto(autoFileName(localDate(now)), text, alone ? 0 : AUTO_KEEP);
      if (alone) await openOnesGone(db);
      await autoSaved(db, mark, now.toISOString());
      // Lo que se haya anotado mientras tanto se revisa la próxima vez.
      seen = null;
    } else {
      seen = before;
      return;
    }
  } catch {
    await autoFailed(db, now.toISOString());
  }
  version++;
  listeners.forEach((fn) => fn());
}

export function useAutoBackup() {
  const db = useSQLiteContext();
  useEffect(() => {
    if (!CAN_AUTO_BACKUP) return;
    const wait = setTimeout(() => runAutoBackup(db), OPEN_WAIT_MS);
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') runAutoBackup(db);
    });
    return () => {
      clearTimeout(wait);
      watch.remove();
    };
  }, [db]);
}
