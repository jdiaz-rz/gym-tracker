// Intervalos de una salida: tramos rápidos y suaves que se repiten, y en cuál va mientras se graba. Funciones puras.
import type { Dict } from '@/i18n/es';

import type { PlanAmount } from './outing-plan';
import { distanceText, durationText } from './outings';
import type { OutingSport, OutingSportId } from './sports';

export type Intervals = {
  /** Null: sin ese tramo. */
  warm: PlanAmount | null;
  fast: PlanAmount;
  easy: PlanAmount;
  reps: number;
  cool: PlanAmount | null;
};
export type LegKind = 'calentar' | 'rapido' | 'suave' | 'final';
/** Un tramo. `rep`: cuál de las repeticiones es, desde 1; null si no se repite. */
export type Leg = { kind: LegKind; rep: number | null; amount: PlanAmount };
/** Un momento de la salida: milisegundos en movimiento y metros. */
export type Mark = { ms: number; m: number };

export const MAX_REPS = 30;
export const minutes = (n: number): PlanAmount => ({ distanceM: null, durationSec: Math.round(n * 60) });
export const meters = (n: number): PlanAmount => ({ distanceM: n, durationSec: null });

export type SavedIntervals = {
  id: string;
  /** Null en los de ejemplo sin renombrar: su nombre sale de los textos, en el idioma de la app. */
  name: string | null;
  plan: Intervals;
};
export type ExampleId = 'vueltas' | 'empezar' | 'series' | 'cortos';

/** Los que vienen de ejemplo. */
export const EXAMPLES: Partial<Record<OutingSportId, (SavedIntervals & { id: ExampleId })[]>> = {
  running: [
    {
      id: 'empezar',
      name: null,
      plan: { warm: minutes(5), fast: minutes(1), easy: minutes(2), reps: 8, cool: minutes(5) },
    },
    {
      id: 'vueltas',
      name: null,
      plan: { warm: minutes(10), fast: meters(400), easy: minutes(1.5), reps: 6, cool: minutes(5) },
    },
  ],
  ciclismo: [
    {
      id: 'cortos',
      name: null,
      plan: { warm: minutes(10), fast: minutes(0.5), easy: minutes(1.5), reps: 8, cool: minutes(5) },
    },
    {
      id: 'series',
      name: null,
      plan: { warm: minutes(10), fast: minutes(3), easy: minutes(2), reps: 5, cool: minutes(10) },
    },
  ],
};

const isExample = (id: string, t: Dict): id is ExampleId => id in t.intervals.examples;
export const nameOf = ({ id, name }: Pick<SavedIntervals, 'id' | 'name'>, t: Dict): string =>
  name ?? (isExample(id, t) ? t.intervals.examples[id] : t.intervals.title);

export function legsOf({ warm, fast, easy, reps, cool }: Intervals): Leg[] {
  const legs: Leg[] = warm ? [{ kind: 'calentar', rep: null, amount: warm }] : [];
  for (let rep = 1; rep <= reps; rep++)
    legs.push({ kind: 'rapido', rep, amount: fast }, { kind: 'suave', rep, amount: easy });
  return cool ? [...legs, { kind: 'final', rep: null, amount: cool }] : legs;
}

export const sameIntervals = (a: Intervals, b: Intervals): boolean =>
  a.reps === b.reps &&
  (['warm', 'fast', 'easy', 'cool'] as const).every(
    (part) => a[part]?.distanceM === b[part]?.distanceM && a[part]?.durationSec === b[part]?.durationSec,
  );

const START: Mark = { ms: 0, m: 0 };

/**
 * Los tramos terminados, con dónde acabó cada uno, al pasar de `from` a `now`. En una entrega de puntos caben varios
 * segundos, y hasta más de un tramo: lo de en medio se reparte por igual.
 */
export function advance(legs: Leg[], ends: Mark[], from: Mark, now: Mark): Mark[] {
  const out = [...ends];
  const mix = (a: number, b: number, part: number) => a + (b - a) * Math.min(1, Math.max(0, part));
  while (out.length < legs.length) {
    const start = out.at(-1) ?? START;
    const { distanceM, durationSec } = legs[out.length].amount;
    if (distanceM === null) {
      const ms = start.ms + durationSec * 1000;
      if (now.ms < ms) break;
      const part = now.ms > from.ms ? (ms - from.ms) / (now.ms - from.ms) : 1;
      out.push({ ms, m: Math.max(start.m, mix(from.m, now.m, part)) });
    } else {
      const m = start.m + distanceM;
      if (now.m < m) break;
      const part = now.m > from.m ? (m - from.m) / (now.m - from.m) : 1;
      out.push({ ms: Math.max(start.ms, mix(from.ms, now.ms, part)), m });
    }
  }
  return out;
}

export type LegNow = {
  leg: Leg;
  next: Leg | null;
  /** Lo que falta, en metros o en segundos según se mida. */
  left: PlanAmount;
  /** Cuánto lleva del tramo, de 0 a 1. */
  part: number;
};

/** El tramo en que va; null si ya terminó todos. */
export function legNow(legs: Leg[], ends: Mark[], now: Mark): LegNow | null {
  const leg = legs[ends.length];
  if (!leg) return null;
  const start = ends.at(-1) ?? START;
  const { distanceM, durationSec } = leg.amount;
  const total = distanceM ?? durationSec * 1000;
  const done = Math.min(total, Math.max(0, distanceM === null ? now.ms - start.ms : now.m - start.m));
  const left: PlanAmount =
    distanceM === null
      ? { distanceM: null, durationSec: Math.ceil((total - done) / 1000) }
      : { distanceM: Math.ceil(total - done), durationSec: null };
  return { leg, next: legs[ends.length + 1] ?? null, left, part: done / total };
}

export type FastLeg = { rep: number; sec: number; meters: number };
/** Con menos segundos, el tramo se saltó. */
const SKIPPED_SEC = 5;

/** Los rápidos que se terminaron, con su tiempo y sus metros. */
export function fastLegs(plan: Intervals, ends: Mark[]): FastLeg[] {
  return legsOf(plan)
    .slice(0, ends.length)
    .flatMap(({ kind, rep }, i) => {
      if (kind !== 'rapido') return [];
      const start = ends[i - 1] ?? START;
      const sec = (ends[i].ms - start.ms) / 1000;
      return sec < SKIPPED_SEC ? [] : [{ rep: rep!, sec, meters: ends[i].m - start.m }];
    });
}

/** Cuál fue el más rápido y cuánto hubo entre él y el más lento. Null si no hay con quién compararlo. */
export function legsSpread(legs: FastLeg[]): { rep: number; secPerKm: number; kmh: number } | null {
  const moved = legs.filter((l) => l.meters > 0);
  if (moved.length < 2) return null;
  const speed = (l: FastLeg) => l.meters / l.sec;
  const [first] = moved;
  const best = moved.reduce((a, b) => (speed(b) > speed(a) ? b : a), first);
  const worst = moved.reduce((a, b) => (speed(b) < speed(a) ? b : a), first);
  return {
    rep: best.rep,
    secPerKm: Math.round(1000 / speed(worst)) - Math.round(1000 / speed(best)),
    kmh: (speed(best) - speed(worst)) * 3.6,
  };
}

/** Cada cuánto sube y baja un tramo: fino en los cortos. */
const STEPS = {
  time: { min: 15, max: 7200, step: (n: number) => (n < 180 ? 15 : n < 600 ? 30 : 60) },
  distance: { min: 100, max: 20_000, step: (n: number) => (n < 2000 ? 100 : 500) },
};

/** El siguiente valor hacia arriba (1) o hacia abajo (-1). */
export function stepAmount(v: PlanAmount, by: 1 | -1): PlanAmount {
  const { min, max, step } = v.distanceM === null ? STEPS.time : STEPS.distance;
  const now = v.distanceM ?? v.durationSec;
  // Al bajar se mira el paso de lo que hay debajo: de 3:00 se va a 2:45 y no a 2:30.
  const next = Math.min(max, Math.max(min, now + by * step(by > 0 ? now : now - 1)));
  return v.distanceM === null ? { distanceM: null, durationSec: next } : meters(next);
}

/** "400 m", "1,5 km", "45 s", "1:30" o "10 min" */
export function legAmount(v: PlanAmount, t: Dict): string {
  if (v.distanceM !== null) return v.distanceM < 1000 ? `${Math.round(v.distanceM)} m` : distanceText(v.distanceM, t);
  if (v.durationSec < 60) return `${v.durationSec} s`;
  return v.durationSec % 60 ? durationText(v.durationSec) : `${v.durationSec / 60} min`;
}

/** "Rápido 3 de 6" */
export const legName = ({ kind, rep }: Leg, reps: number, t: Dict): string =>
  kind === 'rapido' ? t.intervals.fastOf(rep!, reps) : t.intervals.legs[kind];

/** "6 × 400 m, suave 1:30" */
export const intervalsText = ({ reps, fast, easy }: Intervals, t: Dict): string =>
  t.intervals.summary(reps, legAmount(fast, t), legAmount(easy, t));

/** Lo que dura todo, en minutos: los tramos por distancia, a ojo según el deporte. */
export function aboutMinutes(plan: Intervals, sport: Pick<OutingSport, 'minPerKm'>): number {
  const sec = legsOf(plan).reduce(
    (n, { amount: { distanceM, durationSec } }) => n + (durationSec ?? (distanceM / 1000) * sport.minPerKm * 60),
    0,
  );
  return Math.max(1, Math.round(sec / 60));
}
