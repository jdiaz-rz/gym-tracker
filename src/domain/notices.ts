// Los avisos pendientes de toda la app y cuáles no se han visto todavía. Funciones puras.
import type { OutingSportId } from './sports';

/** Dónde va cada uno en la pantalla de avisos. */
export type NoticeGroup = 'gym' | OutingSportId | 'datos';

/** `keys`: de qué habla. Si cambia (otro día perdido, otra salida del reloj), vuelve a ser nuevo. */
export type Pending = { group: NoticeGroup; keys: string[] };

const isNew = (p: Pending, seen: ReadonlySet<string>) => p.keys.some((k) => !seen.has(k));

export const newOnes = (pending: Pending[], seen: ReadonlySet<string>): Pending[] =>
  pending.filter((p) => isNew(p, seen));

export const keysOf = (pending: Pending[]): string[] => pending.flatMap((p) => p.keys);

export function countByGroup(pending: Pending[]): Partial<Record<NoticeGroup, number>> {
  const count: Partial<Record<NoticeGroup, number>> = {};
  for (const p of pending) count[p.group] = (count[p.group] ?? 0) + 1;
  return count;
}
