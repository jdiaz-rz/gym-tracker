// Vigila lo que falla sin que nadie lo diga: un error al tocar algo (la app instalada se cerraba) y un guardado que no se pudo
// hacer (no pasaba nada, y parecía hecho). Los errores al dibujar una pantalla van aparte: `failed-screen.tsx`.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

export type Failure = { why: string };

/** Lo que falla sin que la persona haya tocado nada hace poco no se avisa: no sabría de qué se le habla. */
const TOUCHED_MS = 8000;
let touchedAt = -Infinity;
let failure: Failure | null = null;
/** Los sitios que pueden mostrar el aviso. Habla el último: una ventana abierta tapa la pantalla. */
let places: symbol[] = [];
const listeners = new Set<() => void>();
const changed = () => {
  for (const l of listeners) l();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const waiting = new Set<() => void>();
/** Avisa de cada falla que nadie atendió, se muestre o no. */
export function onAnyFailure(tell: () => void) {
  waiting.add(tell);
  return () => {
    waiting.delete(tell);
  };
}
const failed = () => {
  for (const tell of waiting) tell();
};

export function noteTouch() {
  touchedAt = Date.now();
}

export function tellFailure(error: unknown) {
  // Se puede lanzar cualquier cosa, no solo un Error.
  failure = { why: String((error as Error | null)?.message ?? error) };
  changed();
}

export const currentFailure = () => failure;

export function closeFailure() {
  failure = null;
  changed();
}

/** Una promesa que falló y nadie atendió. */
export function onUnhandled(error: unknown) {
  failed();
  if (Date.now() - touchedAt <= TOUCHED_MS) tellFailure(error);
}

type Hermes = {
  enablePromiseRejectionTracker?(options: {
    allRejections: boolean;
    onUnhandled: (id: number, error: unknown) => void;
  }): void;
};

/** Se pone una vez, con la app ya abierta. Antes de eso un error sigue su camino de siempre. */
export function watchFailures(): () => void {
  if (Platform.OS === 'web') {
    const rejected = (e: PromiseRejectionEvent) => onUnhandled(e.reason);
    // Sin `error` son avisos del navegador, no de la app.
    const thrown = (e: ErrorEvent) => (e.error ? onUnhandled(e.error) : undefined);
    window.addEventListener('unhandledrejection', rejected);
    window.addEventListener('error', thrown);
    document.addEventListener('pointerdown', noteTouch, true);
    return () => {
      window.removeEventListener('unhandledrejection', rejected);
      window.removeEventListener('error', thrown);
      document.removeEventListener('pointerdown', noteTouch, true);
    };
  }
  const usual = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error, isFatal) => {
    // El de siempre cierra la app instalada; al programar, muestra dónde fue.
    if (__DEV__ || !isFatal) usual(error, isFatal);
    if (!isFatal) return;
    failed();
    tellFailure(error);
  });
  // Al programar, React Native ya las muestra a su manera.
  if (!__DEV__) {
    (globalThis as { HermesInternal?: Hermes }).HermesInternal?.enablePromiseRejectionTracker?.({
      allRejections: true,
      onUnhandled: (_, error) => onUnhandled(error),
    });
  }
  return () => ErrorUtils.setGlobalHandler(usual);
}

/** Lo que hay que avisar en este sitio, si es el que está a la vista. */
export function useFailure(): Failure | null {
  const [place] = useState(() => Symbol('sitio'));
  useEffect(() => {
    places = [...places, place];
    changed();
    return () => {
      places = places.filter((p) => p !== place);
      changed();
    };
  }, [place]);
  const read = () => (places.at(-1) === place ? failure : null);
  return useSyncExternalStore(subscribe, read, read);
}
