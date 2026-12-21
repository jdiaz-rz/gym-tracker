// Sugerencia de carga (doble progresión) y fuerza estimada (fórmula de Epley). Funciones puras.
import type { LoggedSet } from './logging';
import { type WeightUnit, toKg } from './units';

type SetLike = Pick<LoggedSet, 'weightKg' | 'reps'>;

/** Fuerza estimada (carga máxima para 1 repetición) con la fórmula de Epley. Con 1 repetición es la carga misma. */
export function epley(weightKg: number, reps: number): number {
  if (reps <= 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** Mejor fuerza estimada de un grupo de series, o null si no hay series con carga. */
export function bestEstimate(sets: SetLike[]): number | null {
  const values = sets.filter((s) => s.weightKg > 0).map((s) => epley(s.weightKg, s.reps));
  return values.length ? Math.max(...values) : null;
}

/** Repeticiones que se esperan con una carga, según la fuerza estimada (Epley despejada). Al menos 1. */
export function repsAt(estimateKg: number, weightKg: number): number {
  if (weightKg <= 0) return 0;
  // El 1e-9 evita que 9,99999… (error de decimales) quede en 9.
  return Math.max(1, Math.floor(30 * (estimateKg / weightKg - 1) + 1e-9));
}

/** Carga más alta de la sesión y las series hechas con ella. */
export function workingSets(sets: SetLike[]): { weightKg: number; sets: SetLike[] } | null {
  if (sets.length === 0) return null;
  const weightKg = Math.max(...sets.map((s) => s.weightKg));
  return { weightKg, sets: sets.filter((s) => s.weightKg === weightKg) };
}

export type Suggestion =
  | { kind: 'subir'; weightKg: number; fromKg: number; expectedReps: number | null }
  | { kind: 'mantener'; weightKg: number; why: 'en_rango' | 'incompleta' | 'bajo_una_vez' | 'molestia' }
  | { kind: 'bajar'; weightKg: number; fromKg: number }
  /** Descarga: el peso de trabajo de la última vez, o un 10 % menos (`lighter`). */
  | { kind: 'descarga'; weightKg: number; lighter: boolean }
  /** Por una molestia: menos que la última vez. */
  | { kind: 'molestia'; weightKg: number }
  /** El máximo que puso un profesional. */
  | { kind: 'tope'; weightKg: number };

/**
 * Doble progresión para la próxima sesión de una variante.
 * - Subir el aumento mínimo si todas las series programadas con el peso de trabajo llegaron al tope del rango.
 * - Bajar el aumento mínimo si la vez anterior y la anterior a esa, con el mismo peso, alguna serie quedó
 *   por debajo del mínimo del rango.
 * - Si no, mantener.
 * `last` y `beforeLast` son las series de las dos sesiones anteriores (vacías si no hubo).
 */
export function suggestLoad(input: {
  last: SetLike[];
  beforeLast: SetLike[];
  repsMin: number;
  repsMax: number;
  plannedSets: number;
  increment: number;
  unit: WeightUnit;
}): Suggestion | null {
  const last = workingSets(input.last);
  if (!last) return null;
  const step = toKg(input.increment, input.unit);
  const below = (s: SetLike) => s.reps < input.repsMin;

  const allAtTop = last.sets.length >= input.plannedSets && last.sets.every((s) => s.reps >= input.repsMax);
  if (allAtTop) {
    const weightKg = last.weightKg + step;
    const estimate = bestEstimate(last.sets);
    return {
      kind: 'subir',
      weightKg,
      fromKg: last.weightKg,
      expectedReps: estimate === null ? null : repsAt(estimate, weightKg),
    };
  }

  if (last.sets.some(below)) {
    const prev = workingSets(input.beforeLast);
    const twice = prev !== null && prev.weightKg === last.weightKg && prev.sets.some(below);
    if (twice && last.weightKg - step >= 0) {
      return { kind: 'bajar', weightKg: last.weightKg - step, fromKg: last.weightKg };
    }
    return { kind: 'mantener', weightKg: last.weightKg, why: 'bajo_una_vez' };
  }

  const complete = last.sets.length >= input.plannedSets;
  return { kind: 'mantener', weightKg: last.weightKg, why: complete ? 'en_rango' : 'incompleta' };
}
