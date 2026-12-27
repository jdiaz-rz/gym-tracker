// Todos los deportes juntos: qué se hizo cada día y cuánto suma un mes. Solo para mirar. Funciones puras.
import { monthRange, shiftMonth } from './calendar';
import { type MonthLift, type SetTime, type Span, spanBefore } from './month';
import type { Outing } from './outings';
import { daysBetween } from './records';
import { type OutingSportId, OUTING_SPORTS, type SportId } from './sports';
import { volumeKg, workTime } from './summary';

/** Una cosa que se hizo: el entreno de un día o una salida. `kcal`, 0 si no se saben o están apagadas. */
export type Activity = { date: string; sec: number; kcal: number } & (
  { sport: 'gym'; name: string | null; sets: number; kg: number } | { sport: OutingSportId; outing: Outing }
);

export type AllTotals = { days: number; minutes: number; kcal: number; kg: number; meters: number };

/** Con cuántos deportes anotados aparece «Todo» en el menú: con uno solo diría lo mismo que ese deporte. */
export const MIN_SPORTS = 2;
/** Si se empezó a anotar más tarde que esto en el mes anterior, no sirve para comparar. */
const LATE_START_DAYS = 6;

const inside = ({ from, to }: Span, date: string) => date >= from && date <= to;
export const within = (all: Activity[], span: Span): Activity[] => all.filter((a) => inside(span, a.date));

/** Los entrenos de gimnasio, uno por día. `kcalOf`: lo que gastan las series guardadas a esas horas. */
export function gymActivities(
  lifts: MonthLift[],
  times: SetTime[],
  names: ReadonlyMap<string, string>,
  kcalOf: (date: string, times: string[]) => number,
  span: Span,
): Activity[] {
  const days = new Map<string, { sets: number; kg: number }>();
  for (const lift of lifts)
    for (const s of lift.sets) {
      if (!inside(span, s.date)) continue;
      const day = days.get(s.date) ?? { sets: 0, kg: 0 };
      day.sets++;
      day.kg += volumeKg([{ sets: [s], pair: lift.pair, rule: lift.rule, bodyKg: lift.bodyKg(s.date) }]);
      days.set(s.date, day);
    }
  return [...days].map(([date, { sets, kg }]) => {
    const at = times.filter((x) => x.date === date).map((x) => x.at);
    return {
      sport: 'gym',
      date,
      name: names.get(date) ?? null,
      sets,
      kg,
      sec: (workTime(at)?.minutes ?? 0) * 60,
      kcal: kcalOf(date, at),
    };
  });
}

export function allTotals(activities: Activity[]): AllTotals {
  const sum = (of: (a: Activity) => number) => activities.reduce((n, a) => n + of(a), 0);
  return {
    days: new Set(activities.map((a) => a.date)).size,
    minutes: Math.round(sum((a) => a.sec) / 60),
    kcal: sum((a) => a.kcal),
    kg: Math.round(sum((a) => (a.sport === 'gym' ? a.kg : 0))),
    meters: sum((a) => (a.sport === 'gym' ? 0 : (a.outing.distanceM ?? 0))),
  };
}

export type SportTotals = { sport: SportId; count: number; totals: AllTotals };

/** Cada deporte con lo suyo, en el orden del menú; los que no se hicieron no salen. */
export function bySport(activities: Activity[]): SportTotals[] {
  const ids: SportId[] = ['gym', ...OUTING_SPORTS.map((s) => s.id)];
  return ids.flatMap((sport) => {
    const mine = activities.filter((a) => a.sport === sport);
    return mine.length ? [{ sport, count: mine.length, totals: allTotals(mine) }] : [];
  });
}

/** Qué deportes hubo cada fecha, sin repetir. */
export function sportsByDate(activities: Activity[]): Record<string, SportId[]> {
  const byDate: Record<string, SportId[]> = {};
  for (const { date, sport } of activities) {
    const day = (byDate[date] ??= []);
    if (!day.includes(sport)) day.push(sport);
  }
  return byDate;
}

/** Los días del mes anterior contra los que se compara; null si entonces todavía no se anotaba. */
export function comparedSpan(year: number, month: number, today: string, first: string | null): Span | null {
  const last = shiftMonth(year, month, -1);
  const { from } = monthRange(last.year, last.month);
  return first !== null && daysBetween(from, first) <= LATE_START_DAYS ? spanBefore(year, month, today) : null;
}
