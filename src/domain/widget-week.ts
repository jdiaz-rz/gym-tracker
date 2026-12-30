// Lo que muestra el widget de Tu semana: qué deportes hubo cada día y si ya se hizo todo. Funciones puras.
import type { Dict } from '@/i18n/es';

import { OUTING_SPORTS, type SportId } from './sports';
import { type SportOutings, dueOn } from './widget-card';
import { weekDates, weekStartOf } from './week';
import type { WeekMark } from './widget-tall';

/** Lo del gimnasio esa semana; null, sin rutina. */
export type GymWeek = {
  /** Fechas en las que toca o tocaba. */
  planned: string[];
  /** Se sabe qué toca cada día: en ciclo solo se sabe hoy. */
  fixed: boolean;
  /** Ya no queda ningún día por hacer ni saltado. */
  complete: boolean;
};

export type WidgetWeek = {
  title: string;
  /** "4 días activos", y en pedazos: "4" y "días". */
  count: string;
  number: string;
  unit: string;
  sports: SportId[];
  /** `missed`: ya pasó y no se hizo nada. */
  days: { letter: string; icons: (SportId | 'moon')[]; active: boolean; missed: boolean; today: boolean }[];
  /** Todo lo que tocaba ya está: los días hechos van en rojo. `title` ya lo dice; `short`, para dos celdas. */
  complete: { short: string } | null;
};

/** Lo que ese día no tocaba: descansar era el plan, no es un día perdido. En ciclo solo se sabe de hoy. */
function restDays(date: string, dates: string[], gym: GymWeek | null, outings: SportOutings[]) {
  const plan = outings.flatMap((s) => s.planned.filter((w) => dates.includes(w.date)));
  const any = plan.length > 0 || !!gym?.planned.some((d) => dates.includes(d));
  const rests = (d: string) =>
    any &&
    !gym?.planned.includes(d) &&
    (!gym || gym.fixed || d === date) &&
    !plan.some((w) => w.date === d && w.status !== 'saltada');
  return { plan, any, rests };
}

/** La semana en una fila de cuadritos, para el tamaño más grande de Hoy. `skipped`: hoy se saltó. */
export function weekRow(
  date: string,
  { byDate, gym }: { byDate: Record<string, SportId[]>; gym: GymWeek | null },
  outings: SportOutings[],
  skipped: boolean,
  t: Dict,
): WeekMark[] {
  const dates = weekDates(weekStartOf(date));
  const { rests } = restDays(date, dates, gym, outings);
  return dates.map((d, i) => ({
    letter: t.common.weekdayInitials[i],
    mark: byDate[d]?.length ? 'check' : skipped && d === date ? 'skip' : rests(d) ? 'moon' : '',
    today: d === date,
  }));
}

/** En un cuadro no caben más. */
const MAX_ICONS = 2;

export function weekFace(
  date: string,
  byDate: Record<string, SportId[]>,
  gym: GymWeek | null,
  outings: SportOutings[],
  t: Dict,
): WidgetWeek {
  const k = t.widget.week;
  const dates = weekDates(weekStartOf(date));
  const done = dates.flatMap((d) => byDate[d] ?? []);
  const active = dates.filter((d) => byDate[d]?.length).length;
  const { plan: weekPlan, any: anyPlan, rests } = restDays(date, dates, gym, outings);
  // En ciclo no hay una semana que completar.
  const complete =
    anyPlan &&
    (!gym || (gym.fixed && gym.complete)) &&
    !outings.some((s) => dueOn(s, date)) &&
    weekPlan.every((w) => w.status === 'hecha');
  const rested = (d: string) => (complete || d <= date) && rests(d);
  return {
    title: complete ? k.complete : k.title,
    count: `${active} ${t.allSports.daysLabel(active)}`,
    number: String(active),
    unit: k.days(active),
    sports: (['gym', ...OUTING_SPORTS.map((s) => s.id)] as SportId[]).filter((s) => done.includes(s)),
    days: dates.map((d, i) => {
      const icons = byDate[d] ?? [];
      return {
        letter: t.common.weekdayInitials[i],
        icons: icons.length ? icons.slice(0, MAX_ICONS) : rested(d) ? ['moon'] : [],
        active: icons.length > 0,
        missed: d < date && !icons.length && !rested(d),
        today: d === date,
      };
    }),
    complete: complete ? { short: k.completeShort } : null,
  };
}
