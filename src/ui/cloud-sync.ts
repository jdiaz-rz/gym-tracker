// Sube la copia a la nube: al salir de la app, y al abrirla por si la vez anterior no alcanzó, si algo cambió. Es lo mismo
// que hace la copia automática (`auto-backup.ts`), pero solo si la persona entró y este celular es el que sube.
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { exportData } from '@/db/backup';
import { cloudFailed, cloudSaved, getCloudState, startCloud, stopCloud } from '@/db/cloud-code';
import { comparable } from '@/domain/auto-backup';
import { CloudError } from '@/domain/cloud-server';
import { cloudText, ensureCode } from '@/ui/cloud-copy';
import { CAN_KEEP } from '@/ui/cloud-keep';
import { HAS_CLOUD, getSession, saveCloudCopy, signOut, uploadFromHere } from '@/ui/cloud-server';

export const CAN_CLOUD = HAS_CLOUD && CAN_KEEP;

/** Después de la automática, para no leer toda la base dos veces a la vez. */
const OPEN_WAIT_MS = 9000;

let version = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
/** Sube cada vez que cambia cómo va la nube, para que las pantallas abiertas lo vuelvan a leer. */
export const useCloudVersion = () => useSyncExternalStore(subscribe, () => version);
const tell = () => {
  version++;
  listeners.forEach((fn) => fn());
};

/** De a una: salir y volver rápido no sube dos a la vez. */
let queue: Promise<unknown> = Promise.resolve();
export function runCloud(db: SQLiteDatabase): Promise<void> {
  const next = queue.then(() => run(db)).catch(() => undefined);
  queue = next;
  return next;
}

async function run(db: SQLiteDatabase): Promise<void> {
  const state = await getCloudState(db);
  // Si ahora sube otro no se insiste: eso se cambia desde la pantalla.
  if (!state.user || state.failed === 'otro-celular') return;
  const session = await getSession();
  try {
    // Sin sesión, o con la de otra persona (el iPhone la conserva al desinstalar), no se sube nada.
    if (session?.user !== state.user) throw new CloudError('sesion');
    const data = await exportData(db, new Date().toISOString());
    const mark = await digestStringAsync(CryptoDigestAlgorithm.SHA256, comparable(data));
    if (mark === state.mark) return;
    await cloudSaved(db, mark, await saveCloudCopy(await cloudText(data, await ensureCode(db))));
  } catch (e) {
    await cloudFailed(db, e instanceof CloudError ? e.why : 'servidor');
  }
  tell();
}

/**
 * Este celular empieza a subir con la cuenta que entró. Se llama cuando la persona ya decidió qué hacer con lo que había.
 * `bring`: trae la copia. Va después de avisarle al servidor, que es lo que puede fallar, y antes de subir la primera.
 */
export async function startUploading(db: SQLiteDatabase, bring?: () => Promise<void>): Promise<void> {
  const session = await getSession();
  if (!session) throw new CloudError('sesion');
  await uploadFromHere();
  await bring?.();
  await startCloud(db, session.user);
  tell();
  await runCloud(db);
}

/** Sale de la cuenta. Lo del celular y lo de la nube se quedan. */
export async function leaveCloud(db: SQLiteDatabase): Promise<void> {
  await stopCloud(db);
  await signOut();
  tell();
}

export function useCloud() {
  const db = useSQLiteContext();
  useEffect(() => {
    if (!CAN_CLOUD) return;
    const wait = setTimeout(() => runCloud(db), OPEN_WAIT_MS);
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'background') void runCloud(db);
    });
    return () => {
      clearTimeout(wait);
      watch.remove();
    };
  }, [db]);
}
