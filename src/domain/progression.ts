// Sugerencia de carga (doble progresión) y fuerza estimada (fórmula de Epley). Funciones puras.
import type { LoggedSet } from './logging';
import { TIME_RAISE } from './timed';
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

/** Carga más exigente de la sesión (la más alta; en máquina asistida, la menor ayuda) y sus series. */
export function workingSets(sets: SetLike[], assisted = false): { weightKg: number; sets: SetLike[] } | null {
  if (sets.length === 0) return null;
  const loads = sets.map((s) => s.weightKg);
  const weightKg = assisted ? Math.min(...loads) : Math.max(...loads);
  return { weightKg, sets: sets.filter((s) => s.weightKg === weightKg) };
}

/** 'subir' es hacerlo más difícil y 'bajar' más fácil: en máquina asistida, menos y más ayuda. */
export type Suggestion =
  | { kind: 'subir'; weightKg: number; fromKg: number; expectedReps: number | null }
  | {
      kind: 'mantener';
      weightKg: number;
      why:
        'en_rango' | 'incompleta' | 'bajo_una_vez' | 'molestia' | 'sin_ayuda' | 'maximo' | 'mas_cansado' | 'mas_fresco';
    }
  | { kind: 'bajar'; weightKg: number; fromKg: number }
  /** Por tiempo y sin carga: todas llegaron al tope, así que toca aguantar más (`reps`, en segundos). */
  | { kind: 'mas_tiempo'; weightKg: number; reps: { min: number; max: number } }
  /** Descarga: el peso de trabajo de la última vez, o un 10 % menos (`lighter`). */
  | { kind: 'descarga'; weightKg: number; lighter: boolean }
  /** Por una molestia: menos que la última vez (en máquina asistida, más ayuda). */
  | { kind: 'molestia'; weightKg: number }
  /** El máximo que puso un profesional. */
  | { kind: 'tope'; weightKg: number }
  /**
   * Varias semanas sin mejorar: se propone bajar a `lowerKg` o, si es null, pasar a `reps`. `last` es la última sesión.
   * `weightKg` sigue siendo el de siempre: nada cambia sin aceptarlo.
   */
  | {
      kind: 'estancado';
      weightKg: number;
      lowerKg: number | null;
      reps: { min: number; max: number } | null;
      weeks: number;
      sessions: number;
      /** El día de la última mejora. */
      since: string;
      last: string;
    }
  /** La primera vez después de aceptar lo que se propuso. */
  | { kind: 'reinicio'; fix: 'bajar' | 'reps'; weightKg: number; expectedReps: number | null };

/**
 * Doble progresión para la próxima sesión de una variante.
 * - Subir el aumento mínimo si todas las series programadas con el peso de trabajo llegaron al tope del rango.
 * - Bajar el aumento mínimo si la vez anterior y la anterior a esa, con el mismo peso, alguna serie quedó
 *   por debajo del mínimo del rango.
 * - Si no, mantener.
 * - Por tiempo es lo mismo con segundos; si no lleva carga, en vez de peso se sube el rango.
 * - Con el peso máximo de la máquina ya no se sube: se mantiene.
 * En máquina asistida es al revés: progresar es quitar ayuda y bajar es ponerle más.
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
  assisted?: boolean;
  /** Las repeticiones son segundos: la fuerza estimada no aplica. */
  timed?: boolean;
  /** El peso más alto que trae la máquina, en `unit`: nunca se propone más. */
  maxLoad?: number | null;
  /**
   * La carga es solo el lastre: para estimar repeticiones se suma el cuerpo. Con null (no se sabe cuánto
   * pesa o el ejercicio no lo mueve entero) no se estiman.
   */
  bodyweight?: { kg: number | null };
}): Suggestion | null {
  const assisted = input.assisted ?? false;
  const last = workingSets(input.last, assisted);
  if (!last) return null;
  const step = toKg(input.increment, input.unit);
  const maxKg = input.maxLoad == null ? Infinity : toKg(input.maxLoad, input.unit);
  // El 1e-6 evita que un decimal de la conversión de libras cuente como más peso.
  const atMax = !assisted && last.weightKg >= maxKg - 1e-6;
  const below = (s: SetLike) => s.reps < input.repsMin;

  const allAtTop = last.sets.length >= input.plannedSets && last.sets.every((s) => s.reps >= input.repsMax);
  if (allAtTop) {
    if (input.timed && last.weightKg <= 0) {
      const reps = { min: input.repsMin + TIME_RAISE, max: input.repsMax + TIME_RAISE };
      return { kind: 'mas_tiempo', weightKg: 0, reps };
    }
    if (atMax) return { kind: 'mantener', weightKg: last.weightKg, why: 'maximo' };
    if (assisted && last.weightKg <= 0) return { kind: 'mantener', weightKg: 0, why: 'sin_ayuda' };
    const weightKg = assisted ? Math.max(0, last.weightKg - step) : Math.min(maxKg, last.weightKg + step);
    const body = input.bodyweight ? input.bodyweight.kg : 0;
    const estimate =
      assisted || input.timed || body === null
        ? null
        : bestEstimate(last.sets.map((s) => ({ weightKg: s.weightKg + body, reps: s.reps })));
    return {
      kind: 'subir',
      weightKg,
      fromKg: last.weightKg,
      expectedReps: estimate === null ? null : repsAt(estimate, weightKg + (body ?? 0)),
    };
  }

  if (last.sets.some(below)) {
    const prev = workingSets(input.beforeLast, assisted);
    const twice = prev !== null && prev.weightKg === last.weightKg && prev.sets.some(below);
    const easier = assisted ? last.weightKg + step : last.weightKg - step;
    if (twice && easier >= 0 && easier <= maxKg + 1e-6) {
      return { kind: 'bajar', weightKg: easier, fromKg: last.weightKg };
    }
    return { kind: 'mantener', weightKg: last.weightKg, why: 'bajo_una_vez' };
  }

  const complete = last.sets.length >= input.plannedSets;
  return { kind: 'mantener', weightKg: last.weightKg, why: atMax ? 'maximo' : complete ? 'en_rango' : 'incompleta' };
}
