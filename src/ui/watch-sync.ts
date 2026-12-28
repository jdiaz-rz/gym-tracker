// Trae los entrenos del reloj al abrir la app y al volver a ella. Solo si la persona lo aceptó, y nunca con la app cerrada.
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { isWatchOn, lastWatchWorkouts, saveWatchWorkouts, setTimesSince } from '@/db/watch';
import { settleWatchOutings } from '@/db/watch-outings';
import { type UnusedWorkout, searchFrom, unusedWorkouts, usefulWorkouts } from '@/domain/watch';

import { Watch } from '../../modules/watch';

/** Al abrir se espera un poco, para no frenar la primera pantalla. */
const OPEN_WAIT_MS = 3000;

/** Sube cada vez que llega algo, para que las pantallas abiertas lo vuelvan a leer. */
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useWatchVersion = () => useSyncExternalStore(subscribe, () => version);

/** `apagado`: no lo ha aceptado o aquí no se puede. */
export type WatchRead = 'listo' | 'apagado' | 'sin_permiso' | 'falla';

/** De a una: abrir y volver rápido no lee dos veces a la vez. */
let queue: Promise<unknown> = Promise.resolve();
/** Lo que llegó en la última búsqueda y no se usa. No se guarda. */
let unused: UnusedWorkout[] = [];
export const lastUnused = () => unused;
/** Cuándo se buscó por última vez desde que se abrió la app. */
let searchedAt: number | null = null;
export const lastSearch = () => searchedAt;

export function readWatch(db: SQLiteDatabase): Promise<WatchRead> {
  const next = queue.then(() => run(db)).catch((): WatchRead => 'falla');
  queue = next;
  return next;
}

async function run(db: SQLiteDatabase): Promise<WatchRead> {
  if (!Watch || !(await isWatchOn(db))) return 'apagado';
  if (!Watch.granted().includes('entrenos')) return 'sin_permiso';
  const now = Date.now();
  const from = searchFrom(now, (await lastWatchWorkouts(db, 1))[0]?.startedAt ?? null);
  const raw = await Watch.read(from, now);
  // Si se desconectó mientras leía, no se guarda.
  if (!(await isWatchOn(db))) return 'apagado';
  const setTimes = await setTimesSince(db, from);
  const found = usefulWorkouts(raw, setTimes);
  unused = unusedWorkouts(raw, setTimes);
  if (found.length) await saveWatchWorkouts(db, found);
  await settleWatchOutings(db);
  searchedAt = Date.now();
  if (raw.length) {
    version++;
    listeners.forEach((fn) => fn());
  }
  return 'listo';
}

export function useWatchSync() {
  const db = useSQLiteContext();
  useEffect(() => {
    if (!Watch) return;
    const wait = setTimeout(() => readWatch(db), OPEN_WAIT_MS);
    const watch = AppState.addEventListener('change', (state) => {
      if (state === 'active') readWatch(db);
    });
    return () => {
      clearTimeout(wait);
      watch.remove();
    };
  }, [db]);
}
