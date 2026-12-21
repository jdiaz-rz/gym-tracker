// Modo ciclo: los días de la rutina se hacen en orden, sin día de la semana. Toca el día que sigue al último
// que se hizo (o se saltó a propósito); los descansos que siguen a un día se gastan con los días que pasan.
// Funciones puras, sin base de datos.
import { addDays } from './week';

/** Un día del ciclo en su orden, con cuántos días de descanso van después. */
export type CycleDay = { id: string; restAfter: number };

/** Lo que pasó con un día del ciclo en una fecha: se hizo (tiene series) o se saltó a propósito. */
export type CycleEvent = { date: string; dayId: string; kind: 'hecho' | 'saltado' };

export type CycleToday =
  /** `dueSince`: fecha desde la que toca, si es anterior a hoy (no se hizo ese día). */
  | { kind: 'dia'; dayId: string; dueSince: string | null }
  | { kind: 'descanso'; n: number; of: number; nextDayId: string };

/** Un paso de lo que sigue: un día del ciclo o un descanso. */
export type CycleStep = { kind: 'dia'; dayId: string } | { kind: 'descanso' };

export const MAX_REST = 6;

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/**
 * Qué toca hoy. `events` va en orden cronológico; `chosen` es el día elegido a mano para hoy
 * ("Cambiar día" o "Entrenar igual"), que manda si hoy todavía no se hizo nada.
 */
export function cycleToday(
  days: CycleDay[],
  events: CycleEvent[],
  today: string,
  chosen: string | null = null,
): CycleToday | null {
  if (!days.length) return null;
  const known = events.filter((e) => e.date <= today && days.some((d) => d.id === e.dayId));
  const doneToday = known.filter((e) => e.date === today && e.kind === 'hecho').at(-1);
  if (doneToday) return { kind: 'dia', dayId: doneToday.dayId, dueSince: null };
  if (chosen && days.some((d) => d.id === chosen)) return { kind: 'dia', dayId: chosen, dueSince: null };

  const last = known.at(-1);
  if (!last) return { kind: 'dia', dayId: days[0].id, dueSince: null };
  const i = days.findIndex((d) => d.id === last.dayId);
  const next = days[(i + 1) % days.length];
  const rests = days[i].restAfter;
  const passed = daysBetween(last.date, today);
  if (passed >= 1 && passed <= rests) return { kind: 'descanso', n: passed, of: rests, nextDayId: next.id };
  // Un salto de hoy pasa directo al siguiente; si no, toca desde que terminaron los descansos.
  const due = passed <= 0 ? today : addDays(last.date, rests + 1);
  return { kind: 'dia', dayId: next.id, dueSince: due < today ? due : null };
}

/** Lo que sigue desde hoy (incluido), una vuelta completa del ciclo. */
export function upcoming(days: CycleDay[], now: CycleToday): CycleStep[] {
  if (!days.length) return [];
  const steps: CycleStep[] = [];
  let i: number;
  if (now.kind === 'descanso') {
    for (let r = now.n; r <= now.of; r++) steps.push({ kind: 'descanso' });
    i = days.findIndex((d) => d.id === now.nextDayId);
  } else {
    i = days.findIndex((d) => d.id === now.dayId);
  }
  const total = days.reduce((n, d) => n + 1 + d.restAfter, 0);
  while (steps.length < total) {
    const d = days[i];
    steps.push({ kind: 'dia', dayId: d.id });
    for (let r = 0; r < d.restAfter && steps.length < total; r++) steps.push({ kind: 'descanso' });
    i = (i + 1) % days.length;
  }
  return steps;
}

/**
 * Orden y descansos al pasar de semanal a ciclo: los días por día de la semana (los que no tienen, al final)
 * y, de descanso, los días libres hasta el siguiente, así el ritmo queda igual.
 */
export function cycleFromWeekdays(days: { id: string; weekday: number | null }[]): CycleDay[] {
  const withDay = days.filter((d) => d.weekday !== null).sort((a, b) => a.weekday! - b.weekday!);
  const without = days.filter((d) => d.weekday === null);
  return [
    ...withDay.map((d, i) => {
      const next = withDay[(i + 1) % withDay.length];
      const gap = (next.weekday! - d.weekday! + 7) % 7 || 7;
      return { id: d.id, restAfter: Math.min(gap - 1, MAX_REST) };
    }),
    ...without.map((d) => ({ id: d.id, restAfter: 0 })),
  ];
}

/**
 * Días de la semana al volver de ciclo a semanal: cada día conserva el suyo si lo tenía y está libre; los
 * demás van a los días libres en orden. null si hay más de 7 días.
 */
export function weekdaysFromCycle(days: { id: string; weekday: number | null }[]): Map<string, number> | null {
  if (days.length > 7) return null;
  const result = new Map<string, number>();
  const taken = new Set<number>();
  for (const d of days) {
    if (d.weekday !== null && !taken.has(d.weekday)) {
      result.set(d.id, d.weekday);
      taken.add(d.weekday);
    }
  }
  const free = [1, 2, 3, 4, 5, 6, 7].filter((w) => !taken.has(w));
  for (const d of days) if (!result.has(d.id)) result.set(d.id, free.shift()!);
  return result;
}
