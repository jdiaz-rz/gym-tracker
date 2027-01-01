// «Borrar todos mis datos»: lo de la app, las fotos, la salida en curso, los avisos y las copias automáticas. Después la app arranca como nueva.
import { reloadAppAsync } from 'expo';
import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Alert, Platform } from 'react-native';

import { erasePhotos } from '@/db/body-photos';
import { resetDatabase } from '@/db/reset';
import { endRecording } from '@/gps/recorder';
import { texts } from '@/i18n';
import { autoEraser } from '@/ui/auto-place';
import { forgetSharedCopies } from '@/ui/backup-files';
import { forgetGoogle } from '@/ui/cloud-enter';
import { signOut } from '@/ui/cloud-server';
import { deleteCloud } from '@/ui/cloud-sync';
import { syncWidget } from '@/ui/widget-sync';

const WEB = Platform.OS === 'web';

/** `stopRest`: quita los avisos del descanso en curso. `cloud`: también la cuenta y lo que hay en la nube. */
export async function eraseEverything(db: SQLiteDatabase, stopRest: () => void, cloud: boolean): Promise<void> {
  // Si algo de esto falla no se borra lo demás, y la pantalla lo dice.
  const t = texts();
  const eraseAuto = await autoEraser(db, t);
  // Lo único que necesita internet: va antes, para no dejar en la nube lo que aquí ya no está.
  if (cloud) await deleteCloud(db, true);
  await endRecording();
  await erasePhotos();
  await resetDatabase(db);
  stopRest();
  forgetSharedCopies();
  // Lo de afuera de la app: si falla, lo de adentro ya quedó borrado.
  const left = eraseAuto();
  await Promise.allSettled([
    WEB ? null : Notifications.cancelAllScheduledNotificationsAsync(),
    WEB ? null : Notifications.dismissAllNotificationsAsync(),
    left,
    signOut(),
    forgetGoogle(),
    syncWidget(db),
  ]);
  const folder = await left.catch(() => null);
  if (folder) {
    const k = t.autoBackup;
    await new Promise<void>((done) =>
      Alert.alert(k.notErased, k.notErasedHow(folder), [{ text: k.understood, onPress: () => done() }]),
    );
  }
  if (WEB) window.location.replace('/');
  else await reloadAppAsync();
}
