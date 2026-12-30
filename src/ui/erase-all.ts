// «Borrar todos mis datos»: lo de la app, las fotos, la salida en curso, los avisos y las copias automáticas. Después la app arranca como nueva.
import { reloadAppAsync } from 'expo';
import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';

import { erasePhotos } from '@/db/body-photos';
import { resetDatabase } from '@/db/reset';
import { endRecording } from '@/gps/recorder';
import { forgetSharedCopies } from '@/ui/backup-files';
import { syncWidget } from '@/ui/widget-sync';

import { Downloads } from '../../modules/downloads';

const WEB = Platform.OS === 'web';

/** `stopRest`: quita los avisos del descanso en curso. */
export async function eraseEverything(db: SQLiteDatabase, stopRest: () => void): Promise<void> {
  // Si algo de esto falla no se borra lo demás, y la pantalla lo dice.
  await endRecording();
  await erasePhotos();
  await resetDatabase(db);
  stopRest();
  forgetSharedCopies();
  // Lo de afuera de la app: si falla, lo de adentro ya quedó borrado.
  await Promise.allSettled([
    WEB ? null : Notifications.cancelAllScheduledNotificationsAsync(),
    WEB ? null : Notifications.dismissAllNotificationsAsync(),
    Downloads?.eraseAuto(),
    syncWidget(db),
  ]);
  if (WEB) window.location.replace('/');
  else await reloadAppAsync();
}
