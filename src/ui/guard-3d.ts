// El seguro del 3D: mientras se dibuja queda anotado, así al volver a abrir la app se sabe si se cerró ahí. Si es la
// persona quien sale de la app, la nota se quita: cerrarla justo después de ver un dibujo no es una falla.
import type { SQLiteDatabase } from 'expo-sqlite';
import { AppState, Platform } from 'react-native';

import { markLoading3D, recoverFrom3D } from '@/db/machine-3d';

/** Lo que se espera después de dibujar o de cerrar el 3D para dar por hecho que todo salió bien. */
const SETTLE_MS = 1500;
/** En el navegador un dibujo no cierra la app, y recargar la página parecería una falla. */
const NEEDED = Platform.OS !== 'web';

const isOpen = (state: string | null | undefined) => state !== 'background' && state !== 'inactive';

let settling: ReturnType<typeof setTimeout> | undefined;
/** La base del dibujo que se está vigilando. */
let watched: SQLiteDatabase | null = null;
let listening = false;

/** Va a cargarse un dibujo, o acaba de cerrarse: al cerrarse también puede fallar. */
export async function watch3D(db: SQLiteDatabase): Promise<void> {
  if (!NEEDED) return;
  clearTimeout(settling);
  watched = db;
  if (!listening) {
    listening = true;
    AppState.addEventListener('change', (state) => {
      if (watched) void markLoading3D(watched, isOpen(state)).catch(() => {});
    });
  }
  await markLoading3D(db, isOpen(AppState.currentState));
}

/** Se dibujó bien: se deja de vigilar en un momento. */
export function settle3D(db: SQLiteDatabase): void {
  if (!NEEDED) return;
  clearTimeout(settling);
  settling = setTimeout(() => {
    watched = null;
    void markLoading3D(db, false).catch(() => {});
  }, SETTLE_MS);
}

let recovery: Promise<boolean> | undefined;
/** Se mira una sola vez por cada vez que se abre la app, antes de mostrar el primer 3D. */
export function closedBy3D(db: SQLiteDatabase): Promise<boolean> {
  recovery ??= NEEDED ? recoverFrom3D(db).catch(() => false) : Promise.resolve(false);
  return recovery;
}
