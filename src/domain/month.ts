// El resumen de un mes de gimnasio y su comparación con el anterior. Funciones puras.
import { MUSCLES, type Muscle } from './anatomy';
import { monthRange, shiftMonth } from './calendar';
import { type Muscles, type Works, totalOf, workByMuscle } from './muscle-work';
import { type HistSet, type Rule, bestSet, daysBetween, isNewRecord, recordIds, strengthOf } from './records';
import { type DayLift, type DayRecord, volumeKg, workTime } from './summary';
import type { WeightUnit } from './units';

/** Un ejercicio con un equipo: todas sus series hasta el final del mes, de la más vieja a la más nueva. */
export type MonthLift = Muscles & {
  exerciseId: string;
  exerciseName: string;
  variantId: string;
  unit: WeightUnit;
  pair: boolean;
  rule: Rule;
  /** Lo que mueve el cuerpo en una fecha, además de la carga: 0 si no se mueve entero. */
  bodyKg: (date: string) => number;
  sets: HistSet[];
};

/** A qué hora se guardó cada serie, también las de calentamiento: para el tiempo. */
export type SetTime = { date: string; at: string };

export type Span = { from: string; to: string };

export type MonthTotals = { days: number; sets: number; minutes: number; kg: number; records: number };

export type MonthSummary = {
  now: MonthTotals;
  /** El mes anterior, hasta el mismo día si este va en curso. Null si no se puede comparar: aún no se anotaba. */
  before: { span: Span; totals: MonthTotals } | null;
  /** Lo que más subió: la mejor serie del mes contra la de antes. */
  risen: DayRecord[];
  work: Works;
};

/** Cuántos ejercicios se muestran en «Lo que más subió». */
const RISEN = 5;
/** Si se empezó a anotar así de tarde en el mes anterior, ese mes no está completo y no sirve para comparar. */
const LATE_START_DAYS = 6;

export const inside = ({ from, to }: Span, date: string) => date >= from && date <= to;

/** Los días que se cuentan de un mes (AAAA-MM): completo o, si va en curso, hasta hoy. Null si no ha llegado. */
export function monthSpan(year: number, month: number, today: string): (Span & { current: boolean }) | null {
  const { from, to } = monthRange(year, month);
  if (from > today) return null;
  return today < to ? { from, to: today, current: true } : { from, to, current: false };
}

/** Los mismos días del mes anterior. Un mes completo se compara con el otro completo, aunque sea más corto. */
export function spanBefore(year: number, month: number, today: string): Span {
  const last = shiftMonth(year, month, -1);
  const whole = monthRange(last.year, last.month);
  const now = monthSpan(year, month, today);
  if (!now?.current) return whole;
  const sameDay = `${whole.from.slice(0, 8)}${now.to.slice(8)}`;
  return { from: whole.from, to: sameDay < whole.to ? sameDay : whole.to };
}

/** Los días de un mes en que se guardó alguna serie. */
export const trainedDates = (lifts: MonthLift[], span: Span): Set<string> =>
  new Set(lifts.flatMap((l) => l.sets.flatMap((s) => (inside(span, s.date) ? [s.date] : []))).sort());

export function totalsIn(lifts: MonthLift[], times: SetTime[], span: Span): MonthTotals {
  const days = new Set<string>();
  let [sets, kg, records] = [0, 0, 0];
  for (const lift of lifts) {
    const mine = lift.sets.filter((s) => inside(span, s.date));
    if (!mine.length) continue;
    sets += mine.length;
    for (const s of mine) {
      days.add(s.date);
      kg += volumeKg([{ sets: [s], pair: lift.pair, rule: lift.rule, bodyKg: lift.bodyKg(s.date) }]);
    }
    // Superar la marca tres veces el mismo día es un récord, como en el resumen del entreno.
    const broken = recordIds(lift.sets, lift.rule);
    records += new Set(mine.filter((s) => broken.has(s.id)).map((s) => s.date)).size;
  }
  const byDay = new Map<string, string[]>();
  for (const { date, at } of times) if (inside(span, date)) byDay.set(date, [...(byDay.get(date) ?? []), at]);
  const minutes = [...byDay.values()].reduce((n, day) => n + (workTime(day)?.minutes ?? 0), 0);
  return { days: days.size, sets, minutes, kg: Math.round(kg), records };
}

/**
 * La mejor serie del mes (o del año) contra la mejor del anterior completo. Si ahí no se hizo, contra la primera vez de
 * este.
 */
function riseOf(lift: MonthLift, span: Span, last: Span): DayRecord | null {
  const mine = lift.sets.filter((s) => inside(span, s.date));
  const now = bestSet(mine, lift.rule, span.to);
  if (!now) return null;
  const old = lift.sets.filter((s) => inside(last, s.date));
  const before = bestSet(old.length ? old : mine.filter((s) => s.date === mine[0].date), lift.rule, span.to);
  if (!before || !isNewRecord(now, [before], true, lift.rule, span.to)) return null;
  const shown: DayLift = {
    exerciseId: lift.exerciseId,
    exerciseName: lift.exerciseName,
    variantId: lift.variantId,
    unit: lift.unit,
    bodyKg: 0,
    pair: lift.pair,
    rule: lift.rule,
    sets: [now],
    before: [before],
  };
  return { lift: shown, now, before };
}

/** Cuánto subió, en parte de lo que hacía. Donde no se sabe la fuerza (ayuda, lastre sin peso), por la carga. */
function part({ lift, now, before }: DayRecord, date: string): number {
  const [a, b] = [strengthOf(now, lift.rule, date), strengthOf(before, lift.rule, date)];
  if (a !== null && b) return a / b - 1;
  const load = Math.abs(now.weightKg - before.weightKg) / Math.max(now.weightKg, before.weightKg, 1);
  return load || (now.reps - before.reps) / Math.max(before.reps, 1) / 30;
}

/** Todo lo que subió en `span` contra `last`, de lo que más a lo que menos. */
export function risesIn(lifts: MonthLift[], span: Span, last: Span): DayRecord[] {
  const rises = lifts.flatMap((l) => riseOf(l, span, last) ?? []);
  return rises.sort((a, b) => part(b, span.to) - part(a, span.to));
}

export function monthRises(
  lifts: MonthLift[],
  { year, month }: { year: number; month: number },
  today: string,
): DayRecord[] {
  const span = monthSpan(year, month, today);
  if (!span) return [];
  const last = shiftMonth(year, month, -1);
  return risesIn(lifts, span, monthRange(last.year, last.month));
}

export function monthSummary(
  lifts: MonthLift[],
  times: SetTime[],
  /** Primer día con series de siempre. */
  first: string | null,
  { year, month }: { year: number; month: number },
  today: string,
): MonthSummary | null {
  const span = monthSpan(year, month, today);
  if (!span) return null;
  const last = shiftMonth(year, month, -1);
  const lastMonth = monthRange(last.year, last.month);
  const known = first !== null && daysBetween(lastMonth.from, first) <= LATE_START_DAYS;
  const same = spanBefore(year, month, today);
  return {
    now: totalsIn(lifts, times, span),
    before: known ? { span: same, totals: totalsIn(lifts, times, same) } : null,
    risen: monthRises(lifts, { year, month }, today).slice(0, RISEN),
    work: workByMuscle(
      lifts.map((l) => ({
        primary: l.primary,
        secondary: l.secondary,
        sets: l.sets.filter((s) => inside(span, s.date)).length,
      })),
    ),
  };
}

export type MuscleSets = { muscle: Muscle; total: number };
/** Cuántos músculos van en «más» y en «menos». */
const EDGE = 3;

/** Los músculos con sus series, de más a menos, y aparte los que no tuvieron. */
export function muscleTotals(work: Works): { done: MuscleSets[]; none: Muscle[] } {
  const all = MUSCLES.map((muscle) => ({ muscle, total: totalOf(work[muscle]) }));
  return {
    done: all.filter((m) => m.total > 0).sort((a, b) => b.total - a.total),
    none: all.filter((m) => m.total === 0).map((m) => m.muscle),
  };
}

/** Los músculos con más series y los que menos, de más a menos. Con pocos entrenados van todos juntos en `most`. */
export function muscleEdges(work: Works): { most: MuscleSets[]; least: MuscleSets[]; none: Muscle[] } {
  const { done, none } = muscleTotals(work);
  return done.length > EDGE * 2
    ? { most: done.slice(0, EDGE), least: done.slice(-EDGE), none }
    : { most: done, least: [], none };
}

/** Días en que Hoy ofrece ver cómo fue el mes que acabó. */
const OFFER_DAYS = 7;

/** El mes que acaba de cerrar (AAAA-MM), si hoy es de los primeros días del siguiente. */
export function monthToOffer(today: string): string | null {
  if (Number(today.slice(8)) > OFFER_DAYS) return null;
  const { year, month } = shiftMonth(Number(today.slice(0, 4)), Number(today.slice(5, 7)), -1);
  return monthKey(year, month);
}

export const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;
