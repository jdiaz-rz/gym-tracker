// Cuándo fue la última copia, dicho en palabras.
import type { AutoBackup } from '@/db/auto-backup';
import { localDate } from '@/domain/logging';
import { clockText } from '@/domain/outing-reminder';
import { daysBetween } from '@/domain/records';
import type { Dict } from '@/i18n/es';

/** Días desde una fecha y hora guardada hasta hoy (0 = hoy). */
export function daysAgo(iso: string, today: string): number {
  return daysBetween(localDate(new Date(iso)), today);
}

/** «hoy, 3:40 p. m.» */
export function copyWhen(iso: string, today: string, t: Dict): string {
  const at = new Date(iso);
  return t.autoBackup.when(
    t.common.ago(daysAgo(iso, today)),
    clockText({ hour: at.getHours(), minute: at.getMinutes() }, t),
  );
}

export const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** La más nueva en archivo, sea automática o de las que guarda la persona. */
export function newestFile(last: string | null, auto: AutoBackup | null): { at: string; auto: boolean } | null {
  if (auto?.last && (!last || auto.last > last)) return { at: auto.last, auto: true };
  return last ? { at: last, auto: false } : null;
}
