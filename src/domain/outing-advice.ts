// Ayuda con el plan de salidas: proponer uno según lo que se ha salido, y sugerir subir, bajar o una semana suave.
// Nada de esto cambia el plan por sí solo. Funciones puras.
import type { Muscle } from './anatomy';
import { type OutingKind, type PlanValues, type PlannedOuting, type WeekOuting, amountOf, isOpen } from './outing-plan';
import type { Outing } from './outings';
import { daysBetween } from './records';
import { type Routine, type RoutineDay, WEEKDAYS, type Weekday, proposedOption } from './routine';
import type { OutingSport } from './sports';
import { addDays, weekStartOf } from './week';

/** Lo más que sube la semana, y lo más que una salida de Running pasa a la más larga del último mes. */
export const MAX_RAISE = 0.1;
/** La semana suave, y volver después de dos semanas sin salir. Volver tras cuatro es la mitad. */
const SOFT = 0.7;
const LONG_BREAK = 0.5;
/** Una suave después de tres semanas seguidas. */
const WEEKS_BEFORE_SOFT = 3;
export const BREAK_DAYS = 14;
/** Días hacia atrás que miran las sugerencias. */
export const LOOK_BACK = 30;
const HISTORY_DAYS = 28;

export type PlanDraft = PlanValues & { weekday: Weekday };

/** Los pasos en que se redondea: metros del deporte o cinco minutos. */
const stepOf = (v: PlanValues, sport: OutingSport) => (v.distanceM === null ? 300 : sport.planStepM);
const withAmount = <T extends PlanValues>(v: T, n: number): T =>
  v.distanceM === null ? { ...v, durationSec: n } : { ...v, distanceM: n };
const floorTo = (n: number, step: number) => Math.max(step, Math.floor(n / step + 1e-6) * step);

/** La misma salida más corta, en pasos cerrados. */
export const lighter = <T extends PlanValues>(v: T, part: number, sport: OutingSport): T =>
  withAmount(v, Math.min(amountOf(v), floorTo(amountOf(v) * part, stepOf(v, sport))));

const longestIn = (outings: Outing[], by: 'distanceM' | 'durationSec') =>
  outings.reduce((max, o) => Math.max(max, o[by] ?? 0), 0);

// — Proponer un plan —

export type Basis = {
  /** Metros de la salida más larga que se puede dar por hecha hoy. */
  longestM: number;
  /** Metros por semana de las últimas cuatro. */
  weeklyM: number;
  /** Salió en al menos tres de esas semanas: ya aguanta una rápida. */
  steady: boolean;
  /** Lleva dos semanas o más sin salir. */
  back: boolean;
};

/** De dónde parte la propuesta, con las salidas del último mes. Null si no hay: hay que preguntar cuánto aguanta. */
export function basisOf(outings: Outing[], today: string): Basis | null {
  const recent = outings.filter((o) => daysBetween(o.date, today) < HISTORY_DAYS && o.distanceM);
  if (!recent.length) return null;
  const ages = recent.map((o) => daysBetween(o.date, today));
  // Quien lleva dos semanas no se divide entre cuatro.
  const weeks = Math.ceil((Math.max(...ages) + 1) / 7);
  const back = Math.min(...ages) >= BREAK_DAYS;
  const part = back ? SOFT : 1;
  return {
    longestM: longestIn(recent, 'distanceM') * part,
    weeklyM: (recent.reduce((n, o) => n + (o.distanceM ?? 0), 0) / weeks) * part,
    steady: !back && new Set(ages.map((a) => Math.floor(a / 7))).size >= 3,
    back,
  };
}

/** Sin salidas: solo lo que la persona dice que aguanta. */
export const basisFrom = (longestM: number): Basis => ({ longestM, weeklyM: 0, steady: false, back: false });

/**
 * Un plan para esos días. Ninguna salida pasa a la más larga que ya se hizo; la semana suma lo de siempre o, si es
 * muy poco para tantos días, salidas de la mitad de la más larga.
 */
export function proposePlan(days: Weekday[], basis: Basis, sport: OutingSport, legDays: Weekday[] = []): PlanDraft[] {
  if (!days.length) return [];
  const { longestM: top, weeklyM } = basis;
  const others = days.length - 1;
  const total = Math.max(weeklyM, top * (0.7 + 0.5 * others));
  const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
  const long = clamp(others ? total * (others === 1 ? 0.6 : 0.4) : total, top * 0.7, top);
  const rest = others ? clamp((total - long) / others, top * 0.5, long) : 0;
  const longDay = others ? pickLong(days, legDays) : null;
  const fastDay = others >= 2 && basis.steady && longDay ? pickFast(days, longDay, legDays) : null;
  return [...days]
    .sort((a, b) => a - b)
    .map((weekday) => {
      const kind: OutingKind = weekday === longDay ? 'larga' : weekday === fastDay ? 'rapida' : 'suave';
      const distanceM = floorTo(weekday === longDay || !others ? long : rest, sport.planStepM);
      return { weekday, kind, distanceM: Math.min(distanceM, Math.max(100, Math.floor(top))), durationSec: null };
    });
}

const BIG_LEGS: readonly Muscle[] = ['cuadriceps', 'isquios', 'gluteo'];

/** Los días de la semana en que la rutina del gimnasio carga la pierna. En modo ciclo no hay días fijos. */
export function legDaysOf(routine: Routine | null, muscleOf: ReadonlyMap<string, Muscle> | null): Weekday[] {
  if (!routine || !muscleOf || routine.mode === 'ciclo') return [];
  const isLeg = (d: RoutineDay) =>
    d.exercises.filter((e) => {
      const muscle = muscleOf.get(proposedOption(e).exerciseId);
      return muscle !== undefined && BIG_LEGS.includes(muscle);
    }).length >= 2;
  return routine.days.flatMap((d) => (d.weekday !== null && isLeg(d) ? [d.weekday] : []));
}

const before = (d: Weekday) => (d === 1 ? 7 : d - 1) as Weekday;
/** Días entre dos días de la semana, por el lado más corto. */
const apart = (a: Weekday, b: Weekday) => Math.min(Math.abs(a - b), 7 - Math.abs(a - b));
/** Pierna ese día pesa menos que el día anterior: cansado se corre peor que al revés. */
const tired = (d: Weekday, legDays: Weekday[]) => (legDays.includes(d) ? 2 : 0) + (legDays.includes(before(d)) ? 3 : 0);

const best = (days: Weekday[], score: (d: Weekday) => number) =>
  days.reduce((a, b) => (score(b) > score(a) ? b : a), days[0]);

const weekend = (d: Weekday) => (d === 7 ? 1.5 : d === 6 ? 1 : 0);

/** La larga, en fin de semana y lejos de la pierna si se puede. */
function pickLong(days: Weekday[], legDays: Weekday[]): Weekday {
  return best(days, (d) => weekend(d) - tired(d, legDays));
}

/** La rápida, sin tocar la larga ni la pierna. */
function pickFast(days: Weekday[], long: Weekday, legDays: Weekday[]): Weekday {
  return best(
    days.filter((d) => d !== long),
    (d) => (apart(d, long) > 1 ? 4 : 0) - tired(d, legDays),
  );
}

/** Qué días conviene salir: repartidos y sin poner la larga encima de la pierna. */
export function suggestDays(n: number, legDays: Weekday[] = []): Weekday[] {
  const groups = (from: number, left: number): Weekday[][] =>
    left === 0
      ? [[]]
      : WEEKDAYS.slice(from).flatMap((d, i) => groups(from + i + 1, left - 1).map((rest) => [d, ...rest]));
  const score = (days: Weekday[]) => {
    const gaps = days.map((d, i) => (i + 1 < days.length ? days[i + 1] - d : days[0] + 7 - d));
    const long = pickLong(days, legDays);
    const spread = -gaps.reduce((sum, g) => sum + (g - 7 / n) ** 2, 0);
    return (
      spread * 2 -
      tired(long, legDays) * 1.5 +
      weekend(long) -
      days.reduce((sum, d) => sum + tired(d, legDays), 0) * 0.4
    );
  };
  return groups(0, n).reduce((a, b) => (score(b) > score(a) + 1e-9 ? b : a));
}

// — Ajustar el plan que ya hay —

export type AdviceState = {
  /** Lunes de la semana en que ya se respondió una sugerencia. */
  week: string | null;
  /** Lunes de la última semana suave, aceptada o no. */
  soft: string | null;
  /** Última salida antes de la pausa por la que ya se preguntó. */
  back: string | null;
};
export const NO_ADVICE: AdviceState = { week: null, soft: null, back: null };

export type PlanAdvice =
  /** `days`: cómo quedaría cada salida que cambia. Volver y subir cambian el plan; suave, solo esta semana. */
  { kind: 'subir' | 'suave' | 'volver'; days: { weekday: Weekday; from: PlanValues; to: PlanValues }[] };

export function planAdvice({
  plan,
  week,
  lastWeek,
  outings,
  lastDate,
  state,
  sport,
  today,
}: {
  plan: PlannedOuting[];
  /** Esta semana y la anterior, según el plan. */
  week: WeekOuting[];
  lastWeek: WeekOuting[];
  /** Las del último mes. */
  outings: Outing[];
  /** La última salida de todas. */
  lastDate: string | null;
  state: AdviceState;
  sport: OutingSport;
  today: string;
}): PlanAdvice | null {
  if (!plan.length) return null;
  const monday = weekStartOf(today);
  const since = plan.reduce((min, p) => (p.since < min ? p.since : min), plan[0].since);
  const shorter = (items: WeekOuting[] | PlannedOuting[], part: number) =>
    items
      .map((x) => {
        const { kind, distanceM, durationSec } = 'values' in x ? x.values : x;
        const from = { kind, distanceM, durationSec } as PlanValues;
        return { weekday: x.weekday, from, to: lighter(from, part, sport) };
      })
      .filter((d) => amountOf(d.to) < amountOf(d.from));

  // Una pausa que empezó antes de armar el plan ya la tuvo en cuenta quien lo armó.
  const pause = lastDate && lastDate >= since ? daysBetween(lastDate, today) : 0;
  if (pause >= BREAK_DAYS) {
    if (state.back === lastDate) return null;
    const days = shorter(plan, pause >= HISTORY_DAYS ? LONG_BREAK : SOFT);
    return days.length ? { kind: 'volver', days } : null;
  }
  if (state.week === monday) return null;

  // La primera semana entera del plan, o la que siguió a la última suave.
  const whole = since === weekStartOf(since) ? since : addDays(weekStartOf(since), 7);
  const start = state.soft && addDays(state.soft, 7) > whole ? addDays(state.soft, 7) : whole;
  const ran = (i: number) => outings.some((o) => weekStartOf(o.date) === addDays(monday, -7 * i));
  if (sport.softWeeks && daysBetween(start, monday) >= 7 * WEEKS_BEFORE_SOFT && [1, 2, 3].every(ran)) {
    const days = shorter(week.filter(isOpen), SOFT);
    if (days.length) return { kind: 'suave', days };
  }

  const met = lastWeek.length > 0 && lastWeek.every((w) => w.status === 'hecha');
  if (!met || since > addDays(monday, -7)) return null;
  const days = raise(plan, outings, sport);
  return days.length ? { kind: 'subir', days } : null;
}

/** Reparte hasta un 10 % más entre las salidas, empezando por la larga. */
function raise(plan: PlannedOuting[], outings: Outing[], sport: OutingSport) {
  const order: OutingKind[] = ['larga', 'suave', 'rapida'];
  const result = new Map<Weekday, PlanValues>();
  // Los kilómetros y los minutos se suben cada uno por su lado.
  for (const by of ['distanceM', 'durationSec'] as const) {
    const items = plan
      .filter((p) => p[by] !== null)
      .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || amountOf(b) - amountOf(a));
    if (!items.length) continue;
    const longest = longestIn(outings, by);
    const step = stepOf(items[0], sport);
    // En pasos cerrados o, si ni uno cabe, en pasos de un quinto.
    for (const s of [step, step / 5]) {
      let left = items.reduce((n, p) => n + amountOf(p), 0) * MAX_RAISE + 1e-6;
      for (const p of items) {
        const next = amountOf(p) + s;
        const jump = sport.guardLongest && next > longest * (1 + MAX_RAISE) + 1e-6;
        if (s > left || jump) continue;
        const { kind, distanceM, durationSec } = p;
        result.set(p.weekday, withAmount({ kind, distanceM, durationSec } as PlanValues, next));
        left -= s;
      }
      if (items.some((p) => result.has(p.weekday))) break;
    }
  }
  return plan.flatMap(({ weekday, kind, distanceM, durationSec }) => {
    const to = result.get(weekday);
    return to ? [{ weekday, from: { kind, distanceM, durationSec } as PlanValues, to }] : [];
  });
}
