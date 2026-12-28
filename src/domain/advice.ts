// Qué peso toca con una variante: la doble progresión (o la descarga), ajustada por molestias. Funciones puras.
import { type Variant, isAssisted } from './catalog';
import { type DeloadMode, deloadSuggestion } from './deload';
import { type OrderNote, withOrder } from './exercise-order';
import { type ExerciseFlag, adjustSuggestion, adviceFor } from './discomfort';
import type { LoggedSet } from './logging';
import { type PlateauState, withPlateau } from './plateau';
import { type Suggestion, suggestLoad, workingSets } from './progression';
import type { ScheduledExercise } from './routine';
import { type WeightUnit, toKg } from './units';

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
  /** Se mide por tiempo: `repsMin` y `repsMax` son segundos. */
  timed: boolean;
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
  /** Si lleva semanas sin mejorar. En descarga o con una molestia o indicación no se mira. */
  plateau?: PlateauState | null;
  /** Cómo llega hoy frente a `previous`, si no hubo un día en un momento parecido del entreno. */
  order?: OrderNote;
}): { advice: Advice; avoid: boolean } | null {
  const { variant, scheduled, previous, beforeLast, deload, flag } = input;
  const { increment, unit, maxLoad } = variant;
  // En una máquina asistida más peso es más ayuda: progresar es bajarlo.
  const assisted = isAssisted(variant);
  const bodyweight = variant.equipment === 'peso_corporal' ? { kg: input.bodyKg } : undefined;
  const timed = variant.timed === true;
  const plan = { repsMin: scheduled.repsMin, repsMax: scheduled.repsMax, plannedSets: scheduled.sets };
  const normal = deload
    ? deloadSuggestion(previous, deload.mode, increment, unit, assisted)
    : suggestLoad({ last: previous, beforeLast, ...plan, increment, unit, assisted, timed, maxLoad, bodyweight });
  const order = input.order ?? 'igual';
  const fresh =
    deload || flag || order !== 'igual'
      ? withOrder(normal, order, workingSets(previous, assisted)?.weightKg ?? null)
      : withPlateau(normal, input.plateau, {
          previous,
          repsMin: plan.repsMin,
          repsMax: plan.repsMax,
          increment,
          unit,
          assisted,
          bodyKg: bodyweight?.kg ?? null,
          maxKg: maxLoad == null ? Infinity : toKg(maxLoad, unit),
        });
  const suggestion = adjustSuggestion(fresh, {
    previous,
    level: flag?.level ?? null,
    capKg: flag?.cap?.maxKg ?? null,
    increment,
    unit,
    assisted,
  });
  if (!suggestion) return null;
  return {
    advice: { suggestion, unit, ...plan, increment, perDumbbell: variant.dumbbellPair, assisted, timed, bodyweight },
    avoid: flag?.stop != null || (flag?.level != null && adviceFor(flag.level) === 'evitar'),
  };
}
