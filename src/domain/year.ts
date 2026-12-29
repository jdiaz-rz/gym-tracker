// El resumen de un año de gimnasio y cómo cambió el cuerpo en él. Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';
import { type MonthLift, type MonthTotals, type SetTime, type Span, inside, risesIn, totalsIn } from './month';
import { type WorkLevel, type Works, totalOf, workByMuscle } from './muscle-work';
import { rankSource } from './rank-lifts';
import { type MuscleRank, RANKS, type Rank } from './ranks';
import { daysBetween } from './records';
import type { StreakWeek } from './streak';
import type { DayRecord } from './summary';
import { addDays } from './week';

export type YearSummary = {
  now: MonthTotals;
  /** El año anterior, hasta la misma fecha si este va en curso. Null si no se anotó completo. */
  before: MonthTotals | null;
  /** Días entrenados de cada mes, de enero a diciembre. */
  months: number[];
  /** Lo más seguido que se llegó a la meta de la semana. */
  streak: number;
  risen: DayRecord[];
  work: Works;
};

const RISEN = 5;
/** Si se empezó a anotar así de tarde en el año anterior, no está completo y no sirve para comparar. */
const LATE_START_DAYS = 6;

export const yearRange = (year: number): Span => ({ from: `${year}-01-01`, to: `${year}-12-31` });

/** AAAA. */
export const readYear = (text: string | undefined): number | null =>
  /^[12]\d{3}$/.test(text ?? '') ? Number(text) : null;

/** Los días que se cuentan de un año: completo o, si va en curso, hasta hoy. Null si no ha llegado. */
export function yearSpan(year: number, today: string): (Span & { current: boolean }) | null {
  const { from, to } = yearRange(year);
  if (from > today) return null;
  return today < to ? { from, to: today, current: true } : { from, to, current: false };
}

/** Lo que más subió: la mejor serie del año contra la del anterior o, si no se hizo, contra la primera vez de este. */
export function yearRises(lifts: MonthLift[], year: number, today: string): DayRecord[] {
  const span = yearSpan(year, today);
  return span ? risesIn(lifts, span, yearRange(year - 1)) : [];
}

export function yearSummary(
  lifts: MonthLift[],
  times: SetTime[],
  weeks: StreakWeek[],
  /** Primer día con series de siempre. */
  first: string | null,
  year: number,
  today: string,
): YearSummary | null {
  const span = yearSpan(year, today);
  if (!span) return null;
  const last = yearRange(year - 1);
  const known = first !== null && daysBetween(last.from, first) <= LATE_START_DAYS;
  const same = { from: last.from, to: `${year - 1}${span.to.slice(4)}` };
  const days = new Set(lifts.flatMap((l) => l.sets.flatMap((s) => (inside(span, s.date) ? [s.date] : []))));
  const months = Array<number>(12).fill(0);
  for (const day of days) months[Number(day.slice(5, 7)) - 1]++;
  return {
    now: totalsIn(lifts, times, span),
    before: known ? totalsIn(lifts, times, same) : null,
    months,
    streak: Math.max(0, ...weeks.flatMap((w) => (w.metOn && inside(span, w.metOn) ? [w.streak] : []))),
    risen: yearRises(lifts, year, today).slice(0, RISEN),
    work: workByMuscle(
      lifts.map((l) => ({
        primary: l.primary,
        secondary: l.secondary,
        sets: l.sets.filter((s) => inside(span, s.date)).length,
      })),
    ),
  };
}

/** El mes con más días, de 1 a 12; null si hay menos de dos meses con entrenos: no hay cuál destacar. */
export function bestMonth(months: number[]): number | null {
  if (months.filter((n) => n > 0).length < 2) return null;
  return months.indexOf(Math.max(...months)) + 1;
}

/** El primer mes de quien empezó en ese año: con menos, los rangos son de cuando apenas buscaba sus pesos. */
const FIRST_DAYS = 28;

/**
 * Contra qué cuerpo se compara el del final: el del día antes de empezar el año o, si ese año se empezó a entrenar, el
 * del primer mes. Null si ese primer mes es casi todo lo que hay.
 */
export function bodyStart(first: string | null, { from, to }: Span): { date: string; kind: 'anio' | 'mes' } | null {
  if (!first) return null;
  if (first < from) return { date: addDays(from, -1), kind: 'anio' };
  const date = addDays(first, FIRST_DAYS - 1);
  return daysBetween(date, to) >= FIRST_DAYS ? { date, kind: 'mes' } : null;
}

export type BodyRanks = Record<Muscle, MuscleRank | null>;
export type RankChange = { muscle: Muscle; from: Rank | null; to: Rank };

/** Los músculos que terminaron en otro rango, del que más subió al que bajó. Los que comparten rango salen una vez. */
export function rankChanges(before: BodyRanks, after: BodyRanks): RankChange[] {
  const place = (rank: Rank | null) => (rank ? RANKS.indexOf(rank) : -1);
  const gain = (c: RankChange) => place(c.to) - place(c.from);
  return MUSCLES.filter((m) => rankSource(m) === m)
    .flatMap((muscle) => {
      const [from, to] = [before[muscle]?.rank ?? null, after[muscle]?.rank ?? null];
      return to && to !== from ? [{ muscle, from, to }] : [];
    })
    .sort((a, b) => gain(b) - gain(a));
}

/** Sin rangos el cuerpo se pinta por series: cuánto tuvo cada músculo comparado con el que más. */
export function workLevels(work: Works): Record<Muscle, WorkLevel> {
  const top = Math.max(...MUSCLES.map((m) => totalOf(work[m])));
  const of = (m: Muscle): WorkLevel => {
    const total = totalOf(work[m]);
    return total === 0 ? 0 : total > (top * 2) / 3 ? 3 : total > top / 3 ? 2 : 1;
  };
  return Object.fromEntries(MUSCLES.map((m) => [m, of(m)])) as Record<Muscle, WorkLevel>;
}

/** En enero, el año que acabó. */
export const yearToOffer = (today: string): number | null =>
  today.slice(5, 7) === '01' ? Number(today.slice(0, 4)) - 1 : null;
