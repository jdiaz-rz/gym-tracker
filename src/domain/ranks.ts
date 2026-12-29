// Rangos: qué tan fuerte es cada músculo frente a otra gente del mismo sexo, peso y edad. Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';
import { type BodyWeight, type Sex, ageOn, bodyOn } from './profile';
import { epley } from './progression';
import { weekStartOf } from './week';
import { MACHINE_ONLY, RANK_LIFTS, type RankBase, type RankLift, rankSource } from './rank-lifts';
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

/**
 * Kilos para 1 repetición desde los que empieza cada rango, de bronce a rubí, o null si la variante no da rango.
 * `ease`: cuántas veces lo normal se levanta en esa máquina (ver machine-ease.ts).
 */
export function rankSteps(liftId: string, person: Person, date: string, ease = 1): number[] | null {
  const lift = RANK_LIFTS[liftId];
  const body = bodyOn(person.weights, date);
  if (!lift || body === null) return null;
  const rows: readonly (readonly number[])[] = RANK_TABLES[lift.base][person.sex];
  const age = person.birthDate === null ? null : ageOn(person.birthDate, date);
  const key = `${lift.base} ${person.sex} ${body} ${age}`;
  let steps = known.get(key);
  if (!steps) {
    steps = baseSteps(rows, body, age === null ? 1 : along(AGES, BY_AGE[person.sex][ageCurve(lift.base)], age));
    if (known.size > 500) known.clear();
    known.set(key, steps);
  }
  return steps.map((kg) => kg * lift.ratio * ease);
}

/** Lo que ya salió de las tablas: con años de series se pide miles de veces lo mismo. */
const known = new Map<string, number[]>();

function baseSteps(rows: readonly (readonly number[])[], body: number, factor: number): number[] {
  return RANKS.slice(1).map((_, i) => {
    // Pesar más nunca pide menos: en las clases con poca gente el dato a veces baja.
    let top = 0;
    const kg = rows.map((r) => (top = Math.max(top, r[i + 1])));
    const at = along(
      rows.map((r) => r[0]),
      kg,
      body,
    );
    return at * factor;
  });
}

export type RankSet = {
  variantId: string;
  date: string;
  weightKg: number;
  reps: number;
  /** La variante de fábrica a la que se parece, si es una propia. */
  lift?: string;
};
const liftOf = (set: RankSet) => set.lift ?? set.variantId;

/** Fuerza estimada que cuenta para el rango. En dominadas y fondos se suma el cuerpo. */
export function strength(set: RankSet, person: Person): number {
  const load = set.weightKg + bodyLoad(liftOf(set), person, set.date);
  return set.reps < 1 || load <= 0 ? 0 : epley(load, Math.min(set.reps, MAX_REPS));
}

export const movesBody = (liftId: string) => /^(dominadas|fondos)\.corporal$/.test(liftId);
const bodyLoad = (liftId: string, person: Person, date: string) =>
  movesBody(liftId) ? (bodyOn(person.weights, date) ?? 0) : 0;

/** `score`: el rango (0 = hierro) más cuánto del camino al siguiente lleva, de 0 a 1. */
type Ranked = {
  rank: Rank;
  score: number;
  best: RankSet;
  /** De dónde sale: `medida` es una máquina ya comparada con peso libre. */
  source: RankLift['source'] | 'medida';
  ease: number;
};
export type MuscleRank = Ranked & {
  /** Hasta dónde puede llegar ese músculo con lo que ha hecho (ver `MACHINE_TOP`). */
  top: Rank;
  /** Cada vez que llegó a un rango más alto que todos los de antes, en orden: el último es el más alto que ha tenido. */
  reached: Ranked[];
};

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

/** Como `scoreOf`, pero sigue después de rubí: sirve para pasar una carga de un ejercicio a otro con `kgAt`. */
export function placeOf(kg: number, steps: number[]): number {
  const top = steps[steps.length - 1];
  if (kg >= top) return steps.length - 1 + kg / top;
  const i = steps.findIndex((s) => kg < s);
  const from = i === 0 ? 0 : steps[i - 1];
  return i + (kg - from) / (steps[i] - from);
}

export function kgAt(place: number, steps: number[]): number {
  if (place >= steps.length) return (place - steps.length + 1) * steps[steps.length - 1];
  const i = Math.floor(place);
  const from = i === 0 ? 0 : steps[i - 1];
  return from + (place - i) * (steps[i] - from);
}

/** Semanas de entreno que cuentan para el rango: así baja si se pierde fuerza. */
export const RANK_WEEKS = 2;

/**
 * Hasta dónde se llega solo con máquina o polea: el mismo peso puede costar la mitad en otra marca, así que los rangos
 * altos se ganan con peso libre. Los músculos que no tienen con qué (`MACHINE_ONLY`) no llevan tope.
 */
export const MACHINE_TOP: Rank = 'oro';

const BEST = RANKS[RANKS.length - 1];

/** No se puede subir más: ya es rubí, o lo más alto que da una máquina. */
export const atTop = (r: MuscleRank): boolean => r.rank === r.top;

/** El mejor de las últimas semanas (de lunes a domingo) que hubo. Parar no borra el rango: siguen contando esas. */
function recentBest(ranked: Ranked[]): Ranked {
  const weeks = [...new Set(ranked.map((r) => weekStartOf(r.best.date)))].sort().slice(-RANK_WEEKS);
  return ranked.filter((r) => r.best.date >= weeks[0]).reduce((top, r) => (r.score > top.score ? r : top));
}

/** Los rangos a los que fue llegando, sin las bajadas. Si en un día pasó varios, queda el último. */
function climbs(ranked: Ranked[]): Ranked[] {
  const out: Ranked[] = [];
  for (const r of [...ranked].sort((x, y) =>
    x.best.date === y.best.date ? x.score - y.score : x.best.date < y.best.date ? -1 : 1,
  )) {
    const last = out.at(-1);
    if (last && Math.floor(r.score) <= Math.floor(last.score)) continue;
    if (last?.best.date === r.best.date) out.pop();
    out.push(r);
  }
  return out;
}

/**
 * El rango de cada músculo: el de su mejor serie de las dos últimas semanas en que se entrenó, medida con el peso y la
 * edad de ese día. Si alguna vez se hizo con peso libre solo cuentan esas series, aunque sean de hace tiempo, y las de
 * las máquinas medidas contra peso libre (`trusted` en `eases`); las demás máquinas son para el músculo que no tiene
 * ninguna. `sets` llega sin las de descarga.
 */
export function muscleRanks(
  sets: (RankSet & { muscle: Muscle })[],
  person: Person,
  eases: Record<string, { factor: number; trusted: boolean }> = {},
): Record<Muscle, MuscleRank | null> {
  const free = new Map<Muscle, Ranked[]>();
  const machines = new Map<Muscle, Ranked[]>();
  const machineTop = (m: Muscle) => (MACHINE_ONLY.includes(m) ? BEST : MACHINE_TOP);
  for (const { muscle, ...set } of sets) {
    const { factor, trusted } = eases[set.variantId] ?? { factor: 1, trusted: false };
    const steps = rankSteps(liftOf(set), person, set.date, factor);
    const kg = strength(set, person);
    if (!steps || kg <= 0) continue;
    const from = RANK_LIFTS[liftOf(set)].source;
    const source = from === 'maquina' && trusted && !MACHINE_ONLY.includes(muscle) ? 'medida' : from;
    const machine = source === 'maquina';
    const score = Math.min(scoreOf(kg, steps), RANKS.indexOf(machine ? machineTop(muscle) : BEST));
    const list = machine ? machines : free;
    if (!list.has(muscle)) list.set(muscle, []);
    list.get(muscle)!.push({ rank: RANKS[Math.floor(score)], score, best: set, source, ease: factor });
  }
  const of = (m: Muscle): MuscleRank | null => {
    const ranked = free.get(m) ?? machines.get(m);
    if (!ranked) return null;
    return { ...recentBest(ranked), top: free.has(m) ? BEST : machineTop(m), reached: climbs(ranked) };
  };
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
  const lift = liftOf(now.best);
  const steps = rankSteps(lift, person, today, now.ease);
  if (!steps || atTop(now)) return null;
  const goal = { rank: RANKS[i + 1], variantId };
  const body = bodyLoad(lift, person, today);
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
