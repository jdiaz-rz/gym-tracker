// En la bienvenida, la copia ya se importó: la app vuelve a leer sus datos y entra.
import { router } from 'expo-router';
import type { SQLiteDatabase } from 'expo-sqlite';

import { markWelcomed } from '@/db/welcome';
import { currentSport } from '@/ui/current-sport';
import { setWelcome } from '@/ui/first-time';
import { loadChoices } from '@/ui/load-choices';
import { newsRead } from '@/ui/news';
import { checkConsent } from '@/ui/privacy-gate';

/** `refreshRest`: el descanso en curso vuelve a leerse. */
export async function copyArrived(db: SQLiteDatabase, refreshRest: () => void): Promise<void> {
  await markWelcomed(db);
  await loadChoices(db);
  refreshRest();
  await newsRead(db);
  setWelcome(false);
  // La copia puede traer peso o molestias sin su permiso.
  await checkConsent(db);
  router.replace(currentSport() === 'gym' ? '/' : '/registrar');
}
