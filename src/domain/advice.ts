// Qué peso toca con una variante: la doble progresión (o la descarga), ajustada por molestias. Funciones puras.
import { type Variant, isAssisted } from './catalog';
import { type DeloadMode, deloadSuggestion } from './deload';
import { type ExerciseFlag, adjustSuggestion, adviceFor } from './discomfort';
import type { LoggedSet } from './logging';
import { type Suggestion, suggestLoad } from './progression';
import type { ScheduledExercise } from './routine';
import type { WeightUnit } from './units';

type SetLike = Pick<LoggedSet, 'weightKg' | 'reps'>;

export type Advice = {
  suggestion: Suggestion;
  unit: WeightUnit;
  repsMin: number;
  repsMax: number;
  plannedSets: number;
  /** El aumento mínimo de la variante, en su unidad. */
  increment: number;
  /** La carga es de una mancuerna (par). */
  perDumbbell: boolean;
  /** Máquina asistida: la carga es ayuda, así que mejorar es bajarla. */
  assisted: boolean;
  /** La carga es lastre; `kg` es el peso del cuerpo que se le suma, o null si no se sabe. */
  bodyweight?: { kg: number | null };
};

/** Null si no hay series anteriores. `avoid`: por una molestia o una indicación, lo mejor es no hacerlo. */
export function adviseLoad(input: {
  variant: Variant;
  /** El ejercicio en la rutina: de ahí salen las repeticiones y las series. */
  scheduled: Pick<ScheduledExercise, 'repsMin' | 'repsMax' | 'sets'>;
  /** Series de las dos últimas sesiones, sin contar descargas. */
  previous: SetLike[];
  beforeLast: SetLike[];
  bodyKg: number | null;
  deload: { mode: DeloadMode } | null;
  flag: ExerciseFlag | undefined;
}): { advice: Advice; avoid: boolean } | null {
  const { variant, scheduled, previous, beforeLast, deload, flag } = input;
  const { increment, unit, maxLoad } = variant;
  // En una máquina asistida más peso es más ayuda: progresar es bajarlo.
  const assisted = isAssisted(variant);
  const bodyweight = variant.equipment === 'peso_corporal' ? { kg: input.bodyKg } : undefined;
  const plan = { repsMin: scheduled.repsMin, repsMax: scheduled.repsMax, plannedSets: scheduled.sets };
  const normal = deload
    ? deloadSuggestion(previous, deload.mode, increment, unit, assisted)
    : suggestLoad({ last: previous, beforeLast, ...plan, increment, unit, assisted, maxLoad, bodyweight });
  const suggestion = adjustSuggestion(normal, {
    previous,
    level: flag?.level ?? null,
    capKg: flag?.cap?.maxKg ?? null,
    increment,
    unit,
    assisted,
  });
  if (!suggestion) return null;
  return {
    advice: { suggestion, unit, ...plan, increment, perDumbbell: variant.dumbbellPair, assisted, bodyweight },
    avoid: flag?.stop != null || (flag?.level != null && adviceFor(flag.level) === 'evitar'),
  };
}
