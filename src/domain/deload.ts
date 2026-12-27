// Descarga: una semana (o una vuelta del ciclo) más suave para recuperarse. Mitad de las series, sin llegar al
// fallo (2–3 en reserva) y, si se elige, un 10 % menos de peso. Funciones puras.
import { workingSets } from './progression';
import type { LoggedSet } from './logging';
import type { Routine, RoutineDay, ScheduledExercise } from './routine';
import { type WeightUnit, toKg } from './units';
import { addDays, weekStartOf } from './week';

/** 'series': mitad de las series con el mismo peso. 'series_peso': además, un 10 % menos de peso. */
export type DeloadMode = 'series' | 'series_peso';

export const DELOAD_RIR = { min: 2, max: 3 };
export const DELOAD_LOAD = 0.9;
/** Cada cuántas semanas puede tocar sola (0 = nunca). */
export const DELOAD_EVERY = [0, 4, 5, 6, 8, 10, 12];

export function deloadExercise(ex: ScheduledExercise): ScheduledExercise {
  return {
    ...ex,
    sets: Math.ceil(ex.sets / 2),
    effort: { kind: 'reserva', min: DELOAD_RIR.min, max: DELOAD_RIR.max },
    dropLast: undefined,
  };
}

export const deloadDay = (day: RoutineDay): RoutineDay => ({ ...day, exercises: day.exercises.map(deloadExercise) });

export function deloadRoutine(routine: Routine): Routine {
  return { ...routine, days: routine.days.map(deloadDay) };
}

/** Peso de descarga: el 90 % redondeado al aumento mínimo de la máquina (nunca negativo). */
export function deloadLoad(weightKg: number, increment: number, unit: WeightUnit): number {
  const step = toKg(increment, unit);
  const target = weightKg * DELOAD_LOAD;
  if (step <= 0) return target;
  return Math.max(0, Math.round(target / step) * step);
}

/** Sugerencia durante la descarga, a partir de la última sesión normal. null si nunca se hizo. */
export function deloadSuggestion(
  previous: Pick<LoggedSet, 'weightKg' | 'reps'>[],
  mode: DeloadMode,
  increment: number,
  unit: WeightUnit,
  assisted = false,
): { kind: 'descarga'; weightKg: number; lighter: boolean } | null {
  const work = workingSets(previous, assisted);
  if (!work) return null;
  const lighter = mode === 'series_peso';
  // En máquina asistida, más liviano es un aumento más de ayuda.
  const light = assisted ? work.weightKg + toKg(increment, unit) : deloadLoad(work.weightKg, increment, unit);
  return { kind: 'descarga', weightKg: lighter ? light : work.weightKg, lighter };
}

/**
 * Lunes en que empieza la próxima descarga automática, o null si no toca: `every` semanas después de la
 * semana de la última descarga (o de cuando se activó el ajuste, si nunca hubo una).
 */
export function autoDeloadStart(every: number, since: string | null, today: string): string | null {
  if (!every || !since) return null;
  const due = addDays(weekStartOf(since), 7 * every);
  return weekStartOf(today) >= due ? weekStartOf(today) : null;
}

/** Una descarga guardada: con fecha de fin (semanal o terminada antes) o con días de entrenamiento (ciclo). */
export type DeloadRow = { start: string; end: string | null; cycleDays: number | null };

/** ¿Sigue la descarga hoy? `trainedBefore`: días entrenados desde que empezó, sin contar hoy. */
export function deloadActive(row: DeloadRow, today: string, trainedBefore: number): boolean {
  if (today < row.start) return false;
  if (row.end !== null && today > row.end) return false;
  return row.cycleDays === null || trainedBefore < row.cycleDays;
}
