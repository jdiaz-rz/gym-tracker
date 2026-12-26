// Plan de salidas: qué toca cada día de la semana en un deporte, y cómo va esta semana. Funciones puras.
import type { Dict } from '@/i18n/es';

import { parseCount, parseLoad } from './logging';
import { MAX_HOURS, MAX_KM, type Outing, distanceText } from './outings';
import type { Weekday } from './routine';
import type { OutingSport } from './sports';
import { addDays, weekDates, weekStartOf } from './week';

export const OUTING_KINDS = ['suave', 'larga', 'rapida'] as const;
export type OutingKind = (typeof OUTING_KINDS)[number];

/** Cuánto: metros o segundos, nunca los dos. */
export type PlanAmount = { distanceM: number; durationSec: null } | { distanceM: null; durationSec: number };
export type PlanValues = { kind: OutingKind } & PlanAmount;

/** Salida planeada: lo que toca un día de la semana. Hay como mucho una por día. */
export type PlannedOuting = PlanValues & {
  weekday: Weekday;
  /** Desde qué fecha cuenta: lo que caía antes de armar el plan no sale como pendiente. */
  since: string;
};

/** Lo que cambió solo esta semana en la salida de un día. Null: como dice el plan. */
export type PlanChange = {
  weekday: Weekday;
  date: string | null;
  skipped: boolean;
  values: PlanValues | null;
};

export type PlanStatus = 'pendiente' | 'hecha' | 'corta' | 'sin_hacer' | 'saltada';

export type WeekOuting = {
  weekday: Weekday;
  /** Dónde cae esta semana. */
  date: string;
  values: PlanValues;
  status: PlanStatus;
  /** Lo que se hizo ese día, en metros o segundos según lo planeado. */
  done: number;
  moved: boolean;
  /** Cambió cuánto o el tipo, solo esta semana. */
  edited: boolean;
};

/** Con esta parte de lo planeado la salida ya cuenta como cumplida. */
export const ENOUGH = 0.8;

export const amountOf = (v: PlanAmount): number => v.distanceM ?? v.durationSec;

const doneOn = (date: string, v: PlanAmount, outings: Outing[]) =>
  outings
    .filter((o) => o.date === date)
    .reduce((n, o) => n + (v.distanceM === null ? o.durationSec : (o.distanceM ?? 0)), 0);

/** La semana de hoy según el plan, con sus cambios y lo que ya se hizo, por fecha. */
export function weekOutings(
  plan: PlannedOuting[],
  changes: PlanChange[],
  outings: Outing[],
  today: string,
): WeekOuting[] {
  const monday = weekStartOf(today);
  return plan
    .map((p) => {
      const change = changes.find((x) => x.weekday === p.weekday);
      const base = addDays(monday, p.weekday - 1);
      const date = change?.date ?? base;
      const { kind, distanceM, durationSec } = p;
      const values = change?.values ?? ({ kind, distanceM, durationSec } as PlanValues);
      const done = doneOn(date, values, outings);
      const status: PlanStatus =
        done >= amountOf(values) * ENOUGH
          ? 'hecha'
          : done > 0
            ? 'corta'
            : change?.skipped
              ? 'saltada'
              : date < today
                ? 'sin_hacer'
                : 'pendiente';
      const planned = { weekday: p.weekday, date, values, status, done };
      return { ...planned, moved: date !== base, edited: !!change?.values, late: date < p.since && done === 0 };
    })
    .filter((x) => !x.late)
    .map(({ late: _, ...x }) => x)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Falta por hacer: todavía se puede mover, saltar o decir que ya se hizo otro día. */
export const isOpen = (o: WeekOuting) => o.status === 'pendiente' || o.status === 'sin_hacer';

/** De hoy al domingo, los días que no tienen otra salida planeada ni una ya hecha. */
export function freeDates(week: WeekOuting[], outings: Outing[], today: string): string[] {
  return weekDates(weekStartOf(today)).filter(
    (d) => d >= today && !week.some((w) => w.date === d) && !outings.some((o) => o.date === d),
  );
}

/**
 * Una salida de esta semana en un día sin plan, si queda alguna planeada por hacer y no se ha dicho que era aparte.
 * Las de antes de armar el plan no se preguntan.
 */
export function looseOuting(
  plan: PlannedOuting[],
  week: WeekOuting[],
  outings: Outing[],
  apart: string[],
): Outing | null {
  if (!week.some(isOpen)) return null;
  const from = plan.reduce((min, p) => (p.since < min ? p.since : min), plan[0].since);
  return outings.find((o) => o.date >= from && !week.some((w) => w.date === o.date) && !apart.includes(o.id)) ?? null;
}

export type PlanGoal =
  | { by: 'distancia'; done: number; goal: number }
  /** Con alguna salida por tiempo, los km no dicen cómo va el plan: se cuentan salidas. */
  | { by: 'salidas'; done: number; goal: number };

/**
 * La meta que sale del plan. Lo saltado sigue contando: saltar una salida no acerca a la meta. Null si no hay
 * nada planeado esta semana o si se saltó completa.
 */
export function planGoal(week: WeekOuting[], outings: Outing[]): PlanGoal | null {
  if (week.every((w) => w.status === 'saltada')) return null;
  if (week.some((w) => w.values.distanceM === null))
    return { by: 'salidas', done: week.filter((w) => w.status === 'hecha').length, goal: week.length };
  return {
    by: 'distancia',
    done: outings.reduce((n, o) => n + (o.distanceM ?? 0), 0),
    goal: week.reduce((n, w) => n + amountOf(w.values), 0),
  };
}

/** Metros por semana del plan, o null si está vacío o alguna salida va por tiempo. */
export function planDistance(plan: PlanAmount[]): number | null {
  if (!plan.length || plan.some((p) => p.distanceM === null)) return null;
  return plan.reduce((n, p) => n + amountOf(p), 0);
}

/** Lo de un día de la semana: una salida del plan y cómo va, una que se hizo sin tocar, o nada. */
export type PlanDay = {
  date: string;
  status: PlanStatus | 'libre';
  /** Lo hecho ese día o, si no se ha hecho nada, lo planeado. */
  amount: PlanAmount | null;
};

export function planDays(week: WeekOuting[], outings: Outing[], today: string): PlanDay[] {
  return weekDates(weekStartOf(today)).map((date) => {
    const w = week.find((x) => x.date === date);
    if (w && !w.done) return { date, status: w.status, amount: w.values };
    const made = outings.filter((o) => o.date === date);
    if (!made.length) return { date, status: 'libre', amount: null };
    const distanceM = made.reduce((n, o) => n + (o.distanceM ?? 0), 0);
    const byTime = w ? w.values.distanceM === null : !distanceM;
    const amount: PlanAmount = byTime
      ? { distanceM: null, durationSec: made.reduce((n, o) => n + o.durationSec, 0) }
      : { distanceM, durationSec: null };
    return { date, status: w?.status ?? 'hecha', amount };
  });
}

/** Lo alto que va cada salida en la gráfica del plan, de 0 a 1. Las que van por tiempo se pasan a km a ojo. */
export function planHeights(plan: PlanAmount[], sport: Pick<OutingSport, 'planKm' | 'minPerKm'>): number[] {
  const km = plan.map((p) => (p.distanceM === null ? p.durationSec / 60 / sport.minPerKm : p.distanceM / 1000));
  // Un plan de distancias cortas no llena la gráfica.
  const top = Math.max(sport.planKm[1], ...km);
  return km.map((n) => n / top);
}

/** Dos salidas en la misma fecha: pasa al planear un día al que ya se había movido otra. */
export function collides(week: Pick<WeekOuting, 'date'>[]): boolean {
  return new Set(week.map((w) => w.date)).size < week.length;
}

/** Lo escrito: kilómetros con decimales o minutos cerrados. Null si no sirve. */
export function readAmount(text: string, by: 'km' | 'min'): PlanAmount | null {
  if (by === 'km') {
    const km = parseLoad(text);
    const distanceM = km === null || km > MAX_KM ? 0 : Math.round(km * 1000);
    return distanceM > 0 ? { distanceM, durationSec: null } : null;
  }
  const min = parseCount(text, 1);
  return min === null || min > MAX_HOURS * 60 ? null : { distanceM: null, durationSec: min * 60 };
}

/** "5 km" o "40 min" */
export function amountText(v: PlanAmount, t: Dict): string {
  return v.distanceM === null ? `${Math.round(v.durationSec / 60)} min` : distanceText(v.distanceM, t);
}

/** Lo mismo en un espacio pequeño: "4,2" o "40'" */
export function shortAmount(v: PlanAmount, t: Dict): string {
  if (v.distanceM === null) return `${Math.round(v.durationSec / 60)}'`;
  return distanceText(Math.round(v.distanceM / 100) * 100, t).split(' ')[0];
}

/** "Suave, 5 km" */
export const whatText = (v: PlanValues, t: Dict) => t.plan.what(t.plan.kinds[v.kind], amountText(v, t));

/** "4,2 de 5 km" o "30 de 40 min" */
export function partText(done: number, v: PlanAmount, t: Dict): string {
  const did = amountText(v.distanceM === null ? { ...v, durationSec: done } : { ...v, distanceM: done }, t);
  return t.plan.part(did.split(' ')[0], amountText(v, t));
}
