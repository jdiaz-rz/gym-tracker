// Cuánto se trabajó cada músculo, por semanas de lunes a domingo: lo que muestra «Esta semana» en el cuerpo de
// Progreso. Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';
import { type Routine, isSavedDay } from './routine';
import { deloadDay } from './deload';
import { type PlannedDay, addDays, weekStartOf } from './week';

/** Semanas que se muestran, contando la que va en curso. */
export const SHOWN_WEEKS = 8;
/** Semanas completas que forman lo normal de una persona, y desde cuántas se puede decir. */
export const USUAL_WEEKS = 4;
export const USUAL_MIN = 2;
/** Por debajo de esto, en una semana completa, sale la nota. */
export const FEW_SETS = 5;
/** Hasta aquí de diferencia con lo normal es «igual»: series, o parte del promedio si es más. */
const SAME_SETS = 1.5;
const SAME_PART = 0.15;

/** Series de un músculo: directas (es el principal del ejercicio) y de apoyo (es secundario). */
export type Work = { direct: number; support: number };
export type Works = Record<Muscle, Work>;
export type Muscles = { primary: Muscle; secondary: Muscle[] };
export type MuscleExercise = { name: string; sets: number };

const noWork = () => Object.fromEntries(MUSCLES.map((m) => [m, { direct: 0, support: 0 }])) as Works;

export function workByMuscle(sets: (Muscles & { sets: number })[]): Works {
  const work = noWork();
  for (const s of sets) {
    work[s.primary].direct += s.sets;
    for (const m of new Set(s.secondary)) if (m !== s.primary) work[m].support += s.sets;
  }
  return work;
}

/** Dos de apoyo cuentan como una directa. */
export const totalOf = ({ direct, support }: Work) => direct + support / 2;

/** De 0 (nada) a 3 (10 series o más). */
export type WorkLevel = 0 | 1 | 2 | 3;
export function levelOf(work: Work): WorkLevel {
  const total = totalOf(work);
  if (total === 0) return 0;
  return total < 5 ? 1 : total < 10 ? 2 : 3;
}

/** Las series de un ejercicio en una fecha. */
export type DaySets = Muscles & { date: string; deload: boolean; exerciseId: string; name: string; sets: number };

export type MuscleWeek = {
  monday: string;
  /** Se entrenó al menos un día. */
  trained: boolean;
  /** La mayoría de lo entrenado fue de descarga. */
  deload: boolean;
  /** Ya terminó y se anotó desde el lunes: la primera de todas puede haber empezado a la mitad. */
  whole: boolean;
  work: Works;
  /** Con qué se trabajó cada músculo como principal, del que más series tuvo al que menos. */
  exercises: Partial<Record<Muscle, MuscleExercise[]>>;
};

/** El primer lunes que hay que leer: las que se muestran y las de antes, para comparar también la más vieja. */
export const firstMonday = (today: string) => addDays(weekStartOf(today), -7 * (SHOWN_WEEKS + USUAL_WEEKS - 1));

/** Todas las semanas desde `firstMonday`, de la más vieja a la de hoy. `since`: la primera serie de la persona. */
export function muscleWeeks(rows: DaySets[], since: string | null, today: string): MuscleWeek[] {
  const current = weekStartOf(today);
  return Array.from({ length: SHOWN_WEEKS + USUAL_WEEKS }, (_, i) => {
    const monday = addDays(firstMonday(today), 7 * i);
    const own = rows.filter((r) => weekStartOf(r.date) === monday);
    const days = new Set(own.map((r) => r.date));
    const light = new Set(own.filter((r) => r.deload).map((r) => r.date));
    const byExercise = new Map<string, DaySets>();
    for (const r of own) {
      byExercise.set(r.exerciseId, { ...r, sets: r.sets + (byExercise.get(r.exerciseId)?.sets ?? 0) });
    }
    const exercises: MuscleWeek['exercises'] = {};
    for (const r of [...byExercise.values()].sort((a, b) => b.sets - a.sets || a.name.localeCompare(b.name))) {
      (exercises[r.primary] ??= []).push({ name: r.name, sets: r.sets });
    }
    return {
      monday,
      trained: days.size > 0,
      deload: light.size * 2 > days.size,
      whole: monday < current && since !== null && since <= monday,
      work: workByMuscle(own),
      exercises,
    };
  });
}

/** Lo normal en un músculo antes de esa semana: el promedio de las últimas completas, sin descargas ni semanas sin entrenar. */
export function usualOf(weeks: MuscleWeek[], index: number, muscle: Muscle): number | null {
  const past = weeks
    .slice(0, index)
    .filter((w) => w.whole && w.trained && !w.deload)
    .slice(-USUAL_WEEKS);
  if (past.length < USUAL_MIN) return null;
  return past.reduce((sum, w) => sum + totalOf(w.work[muscle]), 0) / past.length || null;
}

/** Las series que pide la rutina esta semana. Null en ciclo, que no va por semanas. */
export function plannedWork(
  routine: Routine,
  week: { plan: PlannedDay[]; lighter: ReadonlySet<string> },
  muscles: Record<string, Muscles>,
): Works | null {
  if (routine.mode === 'ciclo') return null;
  // Un día guardado puesto encima de uno de la rutina lo reemplaza; uno saltado sin más sigue contando.
  const replaced = (p: PlannedDay) =>
    p.mark === 'saltado' && week.plan.some((x) => x.date === p.date && x.dayId !== p.dayId && isSavedDay(x.dayId));
  const days = week.plan
    .filter((p) => !replaced(p))
    .flatMap((p) => routine.days.filter((d) => d.id === p.dayId))
    .map((d) => (week.lighter.has(d.id) ? deloadDay(d) : d));
  return workByMuscle(
    days
      .flatMap((d) => d.exercises)
      .flatMap((e) => {
        const m = muscles[e.options[0]?.exerciseId];
        return m ? [{ ...m, sets: e.sets }] : [];
      }),
  );
}

/** Cómo va un músculo en una semana, para decirlo en una frase. Null si no hay con qué comparar. */
export type Reading =
  | { kind: 'rutina'; done: number; of: number }
  | { kind: 'curso'; usual: number }
  | { kind: 'cerrada'; than: 'menos' | 'igual' | 'mas'; usual: number }
  | { kind: 'descarga' }
  | { kind: 'sin_entrenar' }
  | null;

export function readingOf(weeks: MuscleWeek[], index: number, muscle: Muscle, planned: Works | null): Reading {
  const week = weeks[index];
  const total = totalOf(week.work[muscle]);
  const usual = usualOf(weeks, index, muscle);
  if (index === weeks.length - 1) {
    const of = planned ? totalOf(planned[muscle]) : 0;
    if (of > 0) return { kind: 'rutina', done: total, of };
    return usual === null ? null : { kind: 'curso', usual };
  }
  if (!week.trained) return { kind: 'sin_entrenar' };
  if (week.deload) return { kind: 'descarga' };
  if (!week.whole || usual === null) return null;
  const gap = total - usual;
  const same = Math.abs(gap) <= Math.max(SAME_SETS, usual * SAME_PART);
  return { kind: 'cerrada', than: same ? 'igual' : gap > 0 ? 'mas' : 'menos', usual };
}

/** En una semana completa y normal, el músculo quedó con muy pocas series. Sin ninguna no: puede que no lo entrene. */
export function fewSets(week: MuscleWeek, muscle: Muscle): boolean {
  const total = totalOf(week.work[muscle]);
  return week.whole && !week.deload && total > 0 && total < FEW_SETS;
}

/** La semana que se ve al abrir: la de hoy o, mientras no tenga series, la anterior si se entrenó. */
export function openingWeek(weeks: MuscleWeek[]): number {
  const last = weeks.length - 1;
  return !weeks[last].trained && weeks[last - 1].trained ? last - 1 : last;
}
