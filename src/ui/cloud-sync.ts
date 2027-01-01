// Sube la copia a la nube: al salir de la app, y al abrirla por si la vez anterior no alcanzó, si algo cambió. Es lo mismo
// que hace la copia automática (`auto-backup.ts`), pero solo si la persona entró y este celular es el que sube.
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { exportData } from '@/db/backup';
import {
  cloudFailed,
  cloudSaved,
  forgetCloud,
  getCloudState,
  oldCopiesGone,
  policyWasSent,
  startCloud,
  stopCloud,
} from '@/db/cloud-code';
import { endConsent, hasConsent } from '@/db/consent';
import { comparable } from '@/domain/auto-backup';
import { CloudError } from '@/domain/cloud-server';
import { POLICY } from '@/domain/privacy';
import { cloudText, ensureCode } from '@/ui/cloud-copy';
import { CAN_KEEP } from '@/ui/cloud-keep';
import { sendPhotos } from '@/ui/cloud-photos';
import {
  HAS_CLOUD,
  deleteAccount,
  getSession,
  keepLastCopy,
  saveCloudCopy,
  sendPolicy,
  signOut,
  uploadFromHere,
  whoUploads,
} from '@/ui/cloud-server';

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
  // Con una política nueva no sube nada hasta que se acepte.
  if (!(await hasConsent(db, 'nube'))) return;
  const sent = state.policySent === POLICY.version;
  const session = await getSession();
  try {
    // Sin sesión, o con la de otra persona (el iPhone la conserva al desinstalar), no se sube nada.
    if (session?.user !== state.user) throw new CloudError('sesion');
    const data = await exportData(db, new Date().toISOString());
    const mark = await digestStringAsync(CryptoDigestAlgorithm.SHA256, comparable(data));
    if (mark === state.mark && sent && !state.oldGo) return;
    // La prueba del permiso llega antes que los datos.
    if (!sent) {
      await sendPolicy(POLICY.version);
      await policyWasSent(db, POLICY.version);
    }
    if (mark !== state.mark) {
      const code = await ensureCode(db);
      const { light, photos } = await sendPhotos(data, code);
      await cloudSaved(db, mark, await saveCloudCopy(await cloudText(light, code), photos));
    }
    if (state.oldGo) {
      await keepLastCopy();
      await oldCopiesGone(db);
    }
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

/**
 * Borra la cuenta y lo que hay en la nube. Si falla lanza `CloudError` y todo sigue igual. Lo del celular se queda.
 * `onlyMine`: no la borra si ahora la usa otro celular.
 */
export async function deleteCloud(db: SQLiteDatabase, onlyMine = false): Promise<void> {
  // Después de la copia que esté subiendo, para que no se crucen.
  const next = queue.then(async () => {
    if (onlyMine && (await whoUploads()) === 'otro') throw new CloudError('otro-celular');
    await deleteAccount();
    await forgetCloud(db);
    await endConsent(db, 'nube', new Date().toISOString());
  });
  queue = next.catch(() => undefined);
  await next.finally(tell);
}

/**
 * Qué pasa con la nube al borrar todo lo de este celular. `borrar`: se va también la cuenta. `otro`: la usa otro celular, y se
 * queda. `cerrada`: la sesión se cerró y desde aquí no se puede. `nada`: no hay cuenta.
 */
export type CloudFate = 'nada' | 'borrar' | 'otro' | 'cerrada';

export async function cloudFate(db: SQLiteDatabase): Promise<CloudFate> {
  if (!CAN_CLOUD) return 'nada';
  const { user, failed } = await getCloudState(db);
  const session = await getSession();
  // Con la sesión de otra persona (el iPhone la conserva al desinstalar) tampoco: borraría la de ella.
  if (!session || (user && session.user !== user)) return user ? 'cerrada' : 'nada';
  // Entró y no ha decidido: lo que hay allá es de otro celular.
  if (!user || failed === 'otro-celular') return 'otro';
  try {
    return (await whoUploads()) === 'otro' ? 'otro' : 'borrar';
  } catch (e) {
    // Sin internet se sabe al borrar, y ahí no se borra nada.
    return e instanceof CloudError && e.why === 'sesion' ? 'cerrada' : 'borrar';
  }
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
