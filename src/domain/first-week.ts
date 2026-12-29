// La primera semana de quien acaba de instalar la app: empezar hoy o esperar al lunes. Funciones puras.
import type { Routine, RoutineDay } from './routine';
import { type PlannedDay, addDays, basePlan, weekDates, weekStartOf } from './week';

export type Start = 'hoy' | 'lunes';

/** El primer día con ejercicios, en el orden de la semana (o del ciclo). null si la rutina está vacía. */
export function firstDay(routine: Routine): RoutineDay | null {
  const days = routine.mode === 'ciclo' ? routine.days : inWeekOrder(routine);
  return days.find((d) => d.exercises.length) ?? null;
}

const inWeekOrder = (routine: Routine) =>
  routine.days.filter((d) => d.weekday !== null).sort((a, b) => a.weekday! - b.weekday!);

/**
 * Empezando hoy, el primer día cae hoy y los demás siguen en los días de entreno que le quedan a la semana; los que
 * no caben quedan saltados. Empezando el lunes, los de esta semana quedan saltados en su fecha.
 */
export function firstWeek(routine: Routine, start: Start, today: string): PlannedDay[] {
  const weekStart = weekStartOf(today);
  const base = basePlan(routine, weekStart);
  if (start === 'lunes') return base.map((p) => ({ ...p, mark: 'saltado' }));
  const first = firstDay(routine);
  if (routine.mode === 'ciclo' || !first) return base;
  const days = inWeekOrder(routine);
  const order = days.slice(days.indexOf(first));
  const training = new Set(base.map((p) => p.date));
  const dates = weekDates(weekStart).filter((d) => d === today || (d > today && training.has(d)));
  return days.map((d) => {
    const date = dates[order.indexOf(d)];
    return date ? { dayId: d.id, date, mark: 'normal' } : { dayId: d.id, date: null, mark: 'saltado' };
  });
}

/** Eligió empezar el lunes: esta semana todavía no hay nada que hacer ni nada que se haya saltado. */
export const waitsForMonday = (week: { first: boolean; plan: PlannedDay[] }): boolean =>
  week.first && week.plan.length > 0 && week.plan.every((p) => p.mark === 'saltado');

/** El lunes en que empieza quien decide esperar. */
export const nextMonday = (today: string) => addDays(weekStartOf(today), 7);
