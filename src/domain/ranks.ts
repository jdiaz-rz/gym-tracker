// Rangos: qué tan fuerte es cada músculo frente a otra gente del mismo sexo, peso y edad. Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';
import { type BodyWeight, type Sex, ageOn, bodyOn } from './profile';
import { epley } from './progression';
import { weekStartOf } from './week';
import { RANK_LIFTS, type RankBase, rankSource } from './rank-lifts';
import { RANK_TABLES } from './rank-tables';

/** De menor a mayor. Desde bronce, superan a 10, 25, 50, 75, 90 y 99 de cada 100. */
export const RANKS = ['hierro', 'bronce', 'plata', 'oro', 'esmeralda', 'diamante', 'rubi'] as const;
export type Rank = (typeof RANKS)[number];

/** Con quién se compara. Sin año de nacimiento no se ajusta por edad. */
export type Person = { sex: Sex; birthDate: string | null; weights: BodyWeight[] };

/** Con más repeticiones la fuerza estimada se infla: de ahí en adelante cuentan como 12. */
export const MAX_REPS = 12;

/**
 * Cuánta fuerza se conserva a cada edad frente a los 24–34 años: la mediana de cada grupo en competencias sin
 * equipo (OpenPowerlifting, 3,3 millones de levantamientos, 2026-12-19), quitando el efecto del peso corporal.
 * Solo se usa para bajar la exigencia, nunca para subirla.
 */
const AGES = [19, 22, 29, 37, 42, 47, 52, 57, 62, 67, 72, 77, 82];
const BY_AGE: Record<Sex, Record<'sentadilla' | 'banca' | 'muerto', number[]>> = {
  hombre: {
    sentadilla: [0.951, 1, 1, 0.958, 0.928, 0.886, 0.847, 0.806, 0.749, 0.681, 0.609, 0.543, 0.429],
    banca: [0.883, 0.954, 1, 1, 0.997, 0.968, 0.925, 0.881, 0.825, 0.763, 0.699, 0.642, 0.569],
    muerto: [0.956, 1, 1, 0.96, 0.931, 0.898, 0.863, 0.835, 0.795, 0.754, 0.692, 0.66, 0.56],
  },
  mujer: {
    sentadilla: [0.961, 1, 1, 0.943, 0.918, 0.869, 0.825, 0.776, 0.709, 0.664, 0.604, 0.493, 0.407],
    banca: [0.946, 1, 1, 0.973, 0.965, 0.942, 0.901, 0.851, 0.788, 0.733, 0.685, 0.605, 0.537],
    muerto: [0.951, 1, 1, 0.957, 0.944, 0.912, 0.884, 0.844, 0.801, 0.773, 0.717, 0.649, 0.572],
  },
};
const ageCurve = (base: RankBase) =>
  base === 'sentadilla' ? 'sentadilla' : base === 'muerto' || base === 'sumo' ? 'muerto' : 'banca';

/** Valor en `x` siguiendo la recta entre los puntos vecinos; en las puntas, el del extremo. */
function along(xs: readonly number[], ys: readonly number[], x: number): number {
  const i = xs.findIndex((v) => v >= x);
  if (i === 0) return ys[0];
  if (i === -1) return ys[ys.length - 1];
  return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]);
}

/** Kilos para 1 repetición desde los que empieza cada rango, de bronce a rubí, o null si la variante no da rango. */
export function rankSteps(variantId: string, person: Person, date: string): number[] | null {
  const lift = RANK_LIFTS[variantId];
  const body = bodyOn(person.weights, date);
  if (!lift || body === null) return null;
  const rows: readonly (readonly number[])[] = RANK_TABLES[lift.base][person.sex];
  const age = person.birthDate === null ? null : ageOn(person.birthDate, date);
  const factor = age === null ? 1 : along(AGES, BY_AGE[person.sex][ageCurve(lift.base)], age);
  return RANKS.slice(1).map((_, i) => {
    // Pesar más nunca pide menos: en las clases con poca gente el dato a veces baja.
    let top = 0;
    const kg = rows.map((r) => (top = Math.max(top, r[i + 1])));
    const at = along(
      rows.map((r) => r[0]),
      kg,
      body,
    );
    return at * factor * lift.ratio;
  });
}

export type RankSet = { variantId: string; date: string; weightKg: number; reps: number };

/** Fuerza estimada que cuenta para el rango. En dominadas y fondos se suma el cuerpo. */
function strength(set: RankSet, person: Person): number {
  const load = set.weightKg + bodyLoad(set.variantId, person, set.date);
  return set.reps < 1 || load <= 0 ? 0 : epley(load, Math.min(set.reps, MAX_REPS));
}

const bodyLoad = (variantId: string, person: Person, date: string) =>
  /^(dominadas|fondos)\.corporal$/.test(variantId) ? (bodyOn(person.weights, date) ?? 0) : 0;

/** `score`: el rango (0 = hierro) más cuánto del camino al siguiente lleva, de 0 a 1. */
export type MuscleRank = { rank: Rank; score: number; best: RankSet };

/** A cuántos de cada 100 supera cada rango (hierro es el de empezar). */
export const BEATS = [0, 10, 25, 50, 75, 90, 99];

/** A cuántos de cada 100 supera, más o menos: entre un rango y el siguiente se reparte por igual. */
export function beatsOf(score: number): number {
  const i = Math.floor(score);
  return i >= BEATS.length - 1
    ? BEATS[BEATS.length - 1]
    : Math.floor(BEATS[i] + (score - i) * (BEATS[i + 1] - BEATS[i]));
}

function scoreOf(kg: number, steps: number[]): number {
  const passed = steps.filter((s) => kg >= s - 1e-9).length;
  if (passed === steps.length) return passed;
  const from = passed === 0 ? 0 : steps[passed - 1];
  return passed + Math.min(0.999, Math.max(0, (kg - from) / (steps[passed] - from)));
}

/** Semanas de entreno que cuentan para el rango: así baja si se pierde fuerza. */
export const RANK_WEEKS = 2;

/**
 * Hasta dónde se llega solo con máquina o polea: el mismo peso puede costar la mitad en otra marca, así que los rangos
 * altos se ganan con peso libre.
 */
export const MACHINE_TOP: Rank = 'oro';

const byMachine = (r: { best: RankSet }) => RANK_LIFTS[r.best.variantId].source === 'maquina';

/** No se puede subir más: ya es rubí, o lo más alto que da una máquina. */
export const atTop = (r: MuscleRank): boolean => r.rank === (byMachine(r) ? MACHINE_TOP : RANKS[RANKS.length - 1]);

/** El mejor de las últimas semanas (de lunes a domingo) que hubo. Parar no borra el rango: siguen contando esas. */
function recentBest(ranked: MuscleRank[]): MuscleRank | null {
  const weeks = [...new Set(ranked.map((r) => weekStartOf(r.best.date)))].sort().slice(-RANK_WEEKS);
  return ranked
    .filter((r) => r.best.date >= weeks[0])
    .reduce<MuscleRank | null>((top, r) => (top && top.score >= r.score ? top : r), null);
}

/**
 * El rango de cada músculo: el de su mejor serie de las dos últimas semanas en que se entrenó, medida con el peso y la
 * edad de ese día. Si alguna vez se hizo con peso libre solo cuentan esas series, aunque sean de hace tiempo; las de
 * máquina son para el músculo que no tiene ninguna. `sets` llega sin las de descarga.
 */
export function muscleRanks(sets: (RankSet & { muscle: Muscle })[], person: Person): Record<Muscle, MuscleRank | null> {
  const free = new Map<Muscle, MuscleRank[]>();
  const machines = new Map<Muscle, MuscleRank[]>();
  for (const { muscle, ...set } of sets) {
    const steps = rankSteps(set.variantId, person, set.date);
    const kg = strength(set, person);
    if (!steps || kg <= 0) continue;
    const machine = byMachine({ best: set });
    const score = Math.min(scoreOf(kg, steps), machine ? RANKS.indexOf(MACHINE_TOP) : Infinity);
    const list = machine ? machines : free;
    if (!list.has(muscle)) list.set(muscle, []);
    list.get(muscle)!.push({ rank: RANKS[Math.floor(score)], score, best: set });
  }
  const of = (m: Muscle) => recentBest(free.get(m) ?? machines.get(m) ?? []);
  return Object.fromEntries(MUSCLES.map((m) => [m, of(rankSource(m))])) as Record<Muscle, MuscleRank | null>;
}

/** Lo que falta para el rango siguiente con el mismo ejercicio: carga anotada y repeticiones. Null si no puede subir más. */
export function nextStep(
  now: MuscleRank,
  person: Person,
  today: string,
): { rank: Rank; variantId: string; weightKg: number; reps: number } | null {
  const i = RANKS.indexOf(now.rank);
  const { variantId } = now.best;
  const steps = rankSteps(variantId, person, today);
  if (!steps || atTop(now)) return null;
  const goal = { rank: RANKS[i + 1], variantId };
  const body = bodyLoad(variantId, person, today);
  const reps = Math.min(now.best.reps, MAX_REPS);
  const weightKg = steps[i] / epley(1, reps) - body;
  // Quien lo hace sin lastre sube primero con más repeticiones, mientras cuenten.
  const alone = body > 0 ? Math.max(2, Math.ceil((steps[i] / body - 1) * 30 - 1e-9)) : Infinity;
  if (weightKg <= 0 || (now.best.weightKg === 0 && alone <= MAX_REPS)) return { ...goal, weightKg: 0, reps: alone };
  return { ...goal, weightKg, reps };
}

/** El rango al que subió un músculo entre antes y después. El primero que se saca no cuenta como subir. */
export function rankUp(before: MuscleRank | null, after: MuscleRank | null): Rank | null {
  return before && after && Math.floor(after.score) > Math.floor(before.score) ? after.rank : null;
}
