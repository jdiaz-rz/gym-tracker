// El candado de las fotos del cuerpo y del código de recuperación: se abre con la huella, la cara o el PIN del celular, y se cierra al salir.
import * as LocalAuthentication from 'expo-local-authentication';
import { useFocusEffect } from 'expo-router';
import { useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { texts } from '@/i18n';
import { IPHONE } from '@/i18n/device';

import { PrivateScreen } from '../../modules/private-screen';

/** Con la cámara o la galería abiertas no se cierra, pero si tardan más que esto sí. */
const PICK_MS = 2 * 60_000;

/** El celular tiene huella, cara o PIN. */
export const canLock = async () =>
  (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;

/** Pide la huella o el PIN. Sin ninguno puesto en el celular no hay qué pedir. */
export async function askUnlock(why = texts().bodyLog.unlockTitle): Promise<boolean> {
  if (!(await canLock())) return true;
  return (await LocalAuthentication.authenticateAsync({ promptMessage: why })).success;
}

type LockState = {
  /** El celular tiene huella o PIN; null: todavía no se sabe. */
  lockable: boolean | null;
  open: boolean;
  /** En iPhone, mientras se cambia de app: ahí el sistema guarda una imagen de la pantalla. En Android la tapa `PrivateScreen`. */
  covered: boolean;
};

/** El candado sin React, para poder probarlo. Funciona mientras alguien lo mira (`subscribe`). */
/** `open`: empieza abierto, porque lo que guarda se acaba de crear aquí. */
export function createPhotoLock(why?: () => string, open = false) {
  let state: LockState = { lockable: null, open, covered: false };
  let picking = false;
  let onChange: () => void = () => undefined;
  const set = (next: Partial<LockState>) => {
    state = { ...state, ...next };
    onChange();
  };
  return {
    get: () => state,
    subscribe: (fn: () => void) => {
      onChange = fn;
      canLock()
        .catch(() => false)
        // Sin huella ni PIN no hay con qué cerrar: se ven, y la pantalla lo advierte.
        .then((lockable) => set({ lockable }));
      let leftAt = 0;
      const listener = AppState.addEventListener('change', (now) => {
        if (IPHONE) set({ covered: now !== 'active' });
        if (now === 'background') {
          leftAt = Date.now();
          if (!picking) set({ open: false });
        } else if (now === 'active' && leftAt && Date.now() - leftAt > PICK_MS) set({ open: false });
      });
      return () => {
        onChange = () => undefined;
        state = { ...state, open: false, covered: false };
        listener.remove();
      };
    },
    /** Mientras es la pantalla de encima no sale en capturas. Si otra la tapa, se cierra y eso termina. */
    shown: () => {
      PrivateScreen?.hide(true).catch(() => undefined);
      return () => {
        set({ open: false });
        PrivateScreen?.hide(false).catch(() => undefined);
      };
    },
    unlock: async () => set({ open: await askUnlock(why?.()).catch(() => false) }),
    /** Corre algo que abre otra app (la cámara, la galería) sin que se cierre el candado. */
    whilePicking: async <T>(task: () => Promise<T>): Promise<T> => {
      picking = true;
      try {
        return await task();
      } finally {
        picking = false;
      }
    },
  };
}

export type PhotoLock = ReturnType<typeof createPhotoLock>;

/** `why`: lo que dice la ventana de la huella. `startsOpen`: ver `createPhotoLock`. */
export function usePhotoLock(why?: () => string, startsOpen = false) {
  const [lock] = useState(() => createPhotoLock(why, startsOpen));
  useFocusEffect(lock.shown);
  const { lockable, open, covered } = useSyncExternalStore(lock.subscribe, lock.get, lock.get);
  return { lockable, open: lockable === false || (lockable === true && open), covered, lock };
}
