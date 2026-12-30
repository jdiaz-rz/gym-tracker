// Lo que dicen los avisos del descanso. Va aparte de `rest.ts`, que `routine.ts` usa por debajo: juntos harían un círculo.
import type { Dict } from '@/i18n/es';

import { capitalize } from './logging';
import { type NextSet, type RestTimer, sheetOf } from './rest';
import { type ScheduledExercise, formatReps, isTimed } from './routine';

/** Le pone a lo que sigue cuál ejercicio es, su peso y las repeticiones de la rutina, para el aviso. */
export function withPlan(next: NextSet, exercises: ScheduledExercise[], load: string | null, t: Dict): NextSet {
  const to = exercises.find((e) => e.id === next.id);
  if (!to) return { ...next, load };
  const { repsMin, repsMax, options } = to;
  const exerciseId = (options.find((o) => o.exerciseName === next.exerciseName) ?? options[0])?.exerciseId;
  const reps = isTimed(to)
    ? formatReps(repsMin, repsMax, true)
    : t.session.rest.repsOf(String(repsMin), String(repsMax));
  return { ...next, exerciseId, load, reps };
}

/** Lo que se queda a la vista mientras se descansa: qué sigue y con cuánto. */
export function liveText(next: NextSet | null, t: Dict) {
  const r = t.session.rest;
  if (!next) return { title: r.allDone, body: '' };
  return {
    title: r.nowSet(next.exerciseName, next.set, next.of),
    body: capitalize([next.load, next.reps].filter(Boolean).join(', ')),
  };
}

/** Lo que dice el aviso 10 segundos antes. */
export function warnText(next: NextSet | null, t: Dict) {
  const r = t.session.rest;
  return { title: next ? r.getReady(next.exerciseName, next.load ?? '') : r.title, body: r.warn };
}

/** Lo que dice al acabarse: qué toca y con cuánto. */
export function endText(next: Omit<NextSet, 'id'> | null, t: Dict) {
  const r = t.session.rest;
  if (!next) return { title: r.done, body: r.allDone };
  const how = capitalize([next.load, next.reps].filter(Boolean).join(', '));
  return { title: r.nowSet(next.exerciseName, next.set, next.of), body: how ? `${r.over} ${how}.` : r.over };
}

/** Lo que dicen las tarjetas del iPhone mientras se descansa: hasta cuándo, qué sigue y a dónde lleva tocarlas. */
export function restWords(timer: RestTimer, t: Dict) {
  const { next, endsAt, durationSec } = timer;
  const r = t.session.rest;
  return {
    from: endsAt - durationSec * 1000,
    to: endsAt,
    name: next?.exerciseName ?? r.allDone,
    set: next ? capitalize(r.nextSet(next.set, next.of)) : '',
    url: `gym://sesion/${encodeURIComponent(sheetOf(timer))}`,
  };
}
