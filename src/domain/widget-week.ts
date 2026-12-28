// Lo que muestra el widget de Tu semana: qué deportes hubo cada día y si ya se hizo todo. Funciones puras.
import type { Dict } from '@/i18n/es';

import { OUTING_SPORTS, type SportId } from './sports';
import { type SportOutings, dueOn } from './widget-card';
import { weekDates, weekStartOf } from './week';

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
  /** "4 días activos", en pedazos para cada tamaño. */
  count: string;
  number: string;
  unit: string;
  shortUnit: string;
  sports: SportId[];
  days: { letter: string; icons: (SportId | 'moon')[]; active: boolean; today: boolean }[];
  /** Todo lo que tocaba ya está: los días hechos van en rojo. */
  complete: { title: string; text: string } | null;
};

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
  const weekPlan = outings.flatMap((s) => s.planned.filter((w) => dates.includes(w.date)));
  const anyPlan = weekPlan.length > 0 || !!gym?.planned.some((d) => dates.includes(d));
  // En ciclo no hay una semana que completar.
  const complete =
    anyPlan &&
    (!gym || (gym.fixed && gym.complete)) &&
    !outings.some((s) => dueOn(s, date)) &&
    weekPlan.every((w) => w.status === 'hecha');
  /** Descansar era el plan: no es un día perdido. */
  const rested = (d: string) =>
    anyPlan &&
    (complete || d <= date) &&
    !gym?.planned.includes(d) &&
    (!gym || gym.fixed || d === date) &&
    !weekPlan.some((w) => w.date === d && w.status !== 'saltada');
  const [workouts, trips] = [done.filter((s) => s === 'gym').length, done.filter((s) => s !== 'gym').length];
  const what = [workouts && t.allSports.workouts(workouts), trips && t.plan.count(trips)].filter(Boolean) as string[];
  return {
    title: k.title,
    count: `${active} ${t.allSports.daysLabel(active)}`,
    number: String(active),
    unit: t.allSports.daysLabel(active),
    shortUnit: k.days(active),
    sports: (['gym', ...OUTING_SPORTS.map((s) => s.id)] as SportId[]).filter((s) => done.includes(s)),
    days: dates.map((d, i) => {
      const icons = byDate[d] ?? [];
      return {
        letter: t.common.weekdayInitials[i],
        icons: icons.length ? icons.slice(0, MAX_ICONS) : rested(d) ? ['moon'] : [],
        active: icons.length > 0,
        today: d === date,
      };
    }),
    complete: complete ? { title: k.complete, text: t.allSports.joined(what) } : null,
  };
}
