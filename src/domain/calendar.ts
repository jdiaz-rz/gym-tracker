// Calendario de entrenamientos: color de cada día y cuadrícula del mes. Funciones puras.
import type { Dict } from '@/i18n/es';

import { type PlannedDay, addDays, weekdayOfDate } from './week';

/**
 * Cómo se ve un día:
 * completo (hiciste todas las series que tocaban, o un día fuera de la rutina), en_parte (algunas),
 * saltado (tocaba entrenar y no hubo series), descanso (no tocaba) y vacio (aún no llega o es antes de empezar).
 */
export type CalendarMark = 'completo' | 'en_parte' | 'saltado' | 'descanso' | 'vacio';

/** Lo que se hizo un día: series anotadas y series que tocaban (null = día fuera de la rutina). */
export type DoneDay = { sets: number; planned: number | null };

/** Se hicieron todas las series que tocaban. */
export const isWhole = (d: DoneDay): boolean => d.planned === null || d.sets >= d.planned;

/**
 * Color de una fecha. `first` es el primer día con series (antes de él no se marca nada) y `scheduled`
 * dice si ese día tocaba entrenar según la semana.
 */
export function markOf(
  date: string,
  today: string,
  first: string | null,
  done: DoneDay | undefined,
  scheduled: boolean,
): CalendarMark {
  if (done && done.sets > 0) return isWhole(done) ? 'completo' : 'en_parte';
  if (first === null || date < first || date >= today) return 'vacio';
  return scheduled ? 'saltado' : 'descanso';
}

/** Fechas que tocaba entrenar en una semana ya armada (con sus cambios). */
export function scheduledDates(plan: PlannedDay[]): string[] {
  return plan.flatMap((p) => (p.date === null ? [] : [p.date]));
}

/** El calendario de un deporte por salidas entre dos fechas: solo hay días con salida y sin ella. */
export function outingMarks(days: string[], from: string, to: string): Record<string, CalendarMark> {
  const marks: Record<string, CalendarMark> = {};
  for (let d = from; d <= to; d = addDays(d, 1)) marks[d] = 'descanso';
  for (const d of days) marks[d] = 'completo';
  return marks;
}

/** El mes de un texto AAAA-MM; null si no lo es. */
export function readMonth(text: string | undefined): { year: number; month: number } | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(text ?? '');
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

/** Primer y último día del mes (`month` de 1 a 12). */
export function monthRange(year: number, month: number): { from: string; to: string } {
  const from = `${year}-${String(month).padStart(2, '0')}-01`;
  const next = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`;
  return { from, to: addDays(next, -1) };
}

/** Semanas del mes de lunes a domingo; null en los huecos antes del 1 y después del último día. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const { from, to } = monthRange(year, month);
  const cells: (string | null)[] = Array.from({ length: weekdayOfDate(from) - 1 }, () => null);
  for (let d = from; d <= to; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** Mes anterior o siguiente. */
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const i = year * 12 + (month - 1) + delta;
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

/**
 * Medio año en columnas de semanas (lunes arriba, domingo abajo), como una tira de cuadritos. Lo que cae fuera
 * queda en null. `monthStarts` dice en qué columna empieza cada uno de sus seis meses.
 */
export function halfYearWeeks(year: number, half: 0 | 1): { weeks: (string | null)[][]; monthStarts: number[] } {
  const first = half === 0 ? `${year}-01-01` : `${year}-07-01`;
  const last = half === 0 ? `${year}-06-30` : `${year}-12-31`;
  const weeks: (string | null)[][] = [];
  const monthStarts: number[] = [];
  for (let ws = addDays(first, 1 - weekdayOfDate(first)); ws <= last; ws = addDays(ws, 7)) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).map((d) => (d >= first && d <= last ? d : null));
    for (const d of week) if (d && d.endsWith('-01')) monthStarts.push(weeks.length);
    weeks.push(week);
  }
  return { weeks, monthStarts };
}

/**
 * Colores simples (si la persona apaga "en parte" y "saltado"): en parte cuenta como entrenado y
 * saltado como descanso.
 */
export function simpleMark(mark: CalendarMark): CalendarMark {
  return mark === 'en_parte' ? 'completo' : mark === 'saltado' ? 'descanso' : mark;
}

/** Los colores del calendario, simplificados o no. */
export function shownMarks(marks: Record<string, CalendarMark>, simple: boolean): Record<string, CalendarMark> {
  if (!simple) return marks;
  return Object.fromEntries(Object.entries(marks).map(([d, m]) => [d, simpleMark(m)]));
}

/** Nombre de un color en la leyenda: con colores simples, "completo" se llama "Entrenado". */
export function markLabel(mark: CalendarMark, simple: boolean, t: Dict): string {
  return simple && mark === 'completo' ? t.labels.trained : t.labels.marks[mark];
}
