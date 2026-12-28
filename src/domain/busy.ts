// «Está ocupada»: con qué reemplazar un ejercicio cuando su máquina, su barra o sus mancuernas están en uso, y con qué
// peso empezar. Funciones puras.
import type { Muscle } from './anatomy';
import type { Equipment, ExerciseKind } from './catalog';
import { type EaseVariant, type Known, hintFor, lastBest, sameEffort, sameMove } from './machine-ease';
import { type RankSet, movesBody, strength } from './ranks';

/** Una variante que se podría hacer. `last`: la última fecha en que se hizo. */
export type Candidate = {
  id: string;
  exerciseId: string;
  muscle: Muscle;
  kind: ExerciseKind;
  timed: boolean;
  equipment: Equipment;
  /** La de fábrica a la que se parece, o ella misma. */
  lift: string;
  isDefault: boolean;
  last: string | null;
};

export const MAX_REPLACEMENTS = 3;
/** Del mismo ejercicio con otro equipo, como mucho estas: si no, no queda puesto para otra cosa. */
const MAX_SAME = 2;

/** Lo que se comparte entre muchos ejercicios: si está ocupado para uno, lo está para todos. */
const SHARED: Equipment[] = ['smith', 'polea'];

/**
 * Hasta tres reemplazos de `from`, del más al menos parecido: el mismo ejercicio con otro equipo, otra opción del mismo
 * puesto de la rutina, un movimiento casi igual y otro ejercicio del músculo. Entre parecidos, primero lo ya hecho.
 */
export function replacementsFor<T extends Candidate>(
  from: Candidate,
  all: T[],
  {
    options,
    skip,
  }: {
    /** Los otros ejercicios que la rutina permite en ese puesto. */
    options: string[];
    /** Los que no se proponen: ya están hoy o cargan algo que molesta. */
    skip: Set<string>;
  },
): T[] {
  const tier = (v: Candidate) => {
    if (v.exerciseId === from.exerciseId) return 0;
    if (options.includes(v.exerciseId)) return 1;
    if (sameMove(v.lift, from.lift)) return 2;
    return v.muscle === from.muscle ? 3 : null;
  };
  // Negativo: `a` va antes. Lo hecho hace menos va primero; lo nunca hecho, al final.
  const order = (a: Candidate, b: Candidate) =>
    tier(a)! - tier(b)! ||
    Number(b.timed === from.timed) - Number(a.timed === from.timed) ||
    (b.last ?? '').localeCompare(a.last ?? '') ||
    Number(b.kind === from.kind) - Number(a.kind === from.kind) ||
    Number(b.isDefault) - Number(a.isDefault);
  const free = all
    .filter(
      (v) =>
        v.id !== from.id &&
        tier(v) !== null &&
        !(SHARED.includes(from.equipment) && v.equipment === from.equipment) &&
        (v.exerciseId === from.exerciseId || !skip.has(v.exerciseId)),
    )
    .sort(order);
  const own = free.filter((v) => v.exerciseId === from.exerciseId);
  // De cada uno de los otros, una sola variante: la que se hizo la última vez o la de siempre.
  const others = free.filter(
    (v, i) => v.exerciseId !== from.exerciseId && free.findIndex((o) => o.exerciseId === v.exerciseId) === i,
  );
  const picked = [...own.slice(0, MAX_SAME), ...others].slice(0, MAX_REPLACEMENTS);
  return [...picked, ...own.slice(MAX_SAME)].slice(0, MAX_REPLACEMENTS).sort(order);
}

export type RepsWanted = { min: number; max: number };
/** `set` es la serie de la que sale: tantos kilos en `to`, con esas repeticiones. */
export type Start = { set: RankSet; other: EaseVariant; kg: number; reps: number };

/**
 * Con qué peso empezar en una variante que nunca se ha hecho, comparándola con lo que la persona ya levanta; null si no
 * hay con qué: primero un movimiento casi igual y, si no, otro del músculo, el más reciente. En dominadas y fondos no se
 * dice: ahí el peso es el lastre.
 */
export function startFor(to: EaseVariant, wanted: RepsWanted, known: Known): Start | null {
  if (movesBody(to.lift) || lastBest(to.id, known.sets, known.person)) return null;
  const hint = hintFor(to, known);
  // De otra máquina igual que no se ha comparado no se sabe nada.
  if (hint?.kind === 'nueva') return null;
  const near = (o: EaseVariant) => (sameMove(o.lift, to.lift) ? 0 : o.muscle === to.muscle ? 1 : null);
  const found =
    hint?.kind === 'empezar'
      ? [hint]
      : known.variants
          .filter((o) => o.id !== to.id && o.exerciseId !== to.exerciseId && near(o) !== null)
          .flatMap((other) => {
            const set = lastBest(other.id, known.sets, known.person);
            return set ? [{ other, set }] : [];
          })
          .sort((a, b) => near(a.other)! - near(b.other)! || b.set.date.localeCompare(a.set.date))
          .flatMap(({ other, set }) => {
            const kg = sameEffort(set, to, known);
            return kg !== null && kg > 0 ? [{ other, set, kg }] : [];
          });
  if (!found.length) return null;
  const { set, other, kg } = found[0];
  const reps = Math.min(wanted.max, Math.max(wanted.min, set.reps));
  // La misma fuerza con otras repeticiones: más repeticiones, menos peso.
  const effort = (n: number) => strength({ ...set, lift: to.lift, weightKg: 1, reps: n }, known.person);
  return { set, other, reps, kg: (kg * effort(set.reps)) / effort(reps) };
}
