// Cuántos avisos nuevos hay, para la campana. Se cuentan con calma, después de mostrar la pantalla, y de a uno.
import type { SQLiteDatabase } from 'expo-sqlite';
import { useSyncExternalStore } from 'react';

import { loadNotices, markNoticesSeen, seenNotices } from '@/db/notices';
import { localDate } from '@/domain/logging';
import { type Pending, newOnes } from '@/domain/notices';
import { CAN_AUTO_BACKUP } from '@/ui/auto-backup';

/** Espera para no frenar el cambio de pestaña. */
const WAIT_MS = 700;

let count = 0;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useNoticeCount = () => useSyncExternalStore(subscribe, () => count);

function setCount(next: number) {
  if (next === count) return;
  count = next;
  for (const l of listeners) l();
}

let queue: Promise<unknown> = Promise.resolve();
let timer: ReturnType<typeof setTimeout> | undefined;

function read(db: SQLiteDatabase, open: boolean): Promise<{ pending: Pending[]; fresh: Pending[] }> {
  const next = queue.then(async () => {
    const pending = await loadNotices(db, localDate(new Date()), CAN_AUTO_BACKUP);
    const fresh = newOnes(pending, await seenNotices(db));
    if (open) await markNoticesSeen(db, pending);
    setCount(open ? 0 : fresh.length);
    return { pending, fresh };
  });
  queue = next.catch(() => undefined);
  return next;
}

/** Vuelve a contar en un momento. */
export function countNotices(db: SQLiteDatabase): void {
  clearTimeout(timer);
  timer = setTimeout(() => read(db, false).catch(() => undefined), WAIT_MS);
}

/** Se están viendo: devuelve los que hay y cuáles eran nuevos, y quedan todos vistos. */
export function openNotices(db: SQLiteDatabase): Promise<{ pending: Pending[]; fresh: Pending[] }> {
  clearTimeout(timer);
  return read(db, true);
}
