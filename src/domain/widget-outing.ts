// Lo que muestra el widget de Tu salida cada día, si no se está grabando. Funciones puras.
import type { Dict } from '@/i18n/es';

import { capitalize } from './logging';
import { daysBetween } from './records';
import {
  EMPTY_CARD,
  type SportOutings,
  type WidgetCard,
  doneAmount,
  doneOn,
  dueCard,
  dueOn,
  dueText,
  outingDoneCard,
  recordUrl,
  sportUrl,
} from './widget-card';
import { addDays, relativeDay, weekStartOf, weekdayOfDate } from './week';

/** Las salidas de la semana de esa fecha: una cumplida por pedazo. Lo saltado sigue contando, como en el plan. */
export function progressOf({ planned }: SportOutings, date: string): boolean[] {
  const week = planned.filter((w) => weekStartOf(w.date) === weekStartOf(date));
  const done = week.filter((w) => w.status === 'hecha').length;
  return week.map((_, i) => i < done);
}

const isFull = (parts: boolean[]) => parts.length > 0 && parts.every(Boolean);

/** La próxima después de esa fecha, entre todos los deportes. */
function nextAfter(all: SportOutings[], date: string) {
  const later = all.flatMap((s) =>
    s.planned.filter((w) => w.date > date && w.status === 'pendiente').map((w) => ({ of: s, due: w })),
  );
  return later.sort((a, b) => a.due.date.localeCompare(b.due.date))[0] ?? null;
}

/** "Mañana" o "Sábado" */
const dayName = (date: string, today: string, t: Dict) =>
  date === addDays(today, 1) ? capitalize(t.common.tomorrow) : t.common.weekdays[weekdayOfDate(date)];

/** "el martes" o, si ya no fue esta semana, "hace 9 días". */
const agoText = (date: string, today: string, t: Dict) =>
  daysBetween(date, today) < 7 ? relativeDay(date, today, t) : t.common.ago(daysBetween(date, today));

/** `rests`: ese día tampoco toca gimnasio.  */
export function outingCard(all: SportOutings[], date: string, rests: boolean, t: Dict): WidgetCard {
  const k = t.widget.outing;
  const counts = (s: SportOutings, text: (parts: boolean[]) => string, short?: (parts: boolean[]) => string) => {
    const parts = progressOf(s, date);
    const count = (p: boolean[]) => k.count(p.filter(Boolean).length, p.length);
    return parts.length ? { text: text(parts), short: (short ?? count)(parts), parts } : null;
  };
  const inWeek = (parts: boolean[]) => k.ofWeek(parts.filter(Boolean).length, parts.length);

  for (const s of all) {
    const due = dueOn(s, date);
    if (due) return dueCard(s, due, t, { then: null, progress: counts(s, inWeek) });
  }
  const next = nextAfter(all, date);
  const [day, what] = next
    ? [dayName(next.due.date, date, t), dueText(next.of.sport.id, next.due.values, t)]
    : ['', ''];
  for (const s of all) {
    const done = doneOn(s, date);
    if (!done) continue;
    const progress = counts(
      s,
      (p) => (isFull(p) ? k.full(p.length) : next ? k.next(day.toLowerCase(), what.replace(',', '')) : inWeek(p)),
      (p) => (isFull(p) || !next ? k.count(p.filter(Boolean).length, p.length) : t.plan.change.other(day, what)),
    );
    return outingDoneCard(s, done, t, { then: null, progress });
  }
  if (next) {
    const { of } = next;
    const label = rests ? k.resting : t.plan.todayFree;
    return {
      ...EMPTY_CARD,
      icon: rests ? 'moon' : of.sport.id,
      sport: rests ? of.sport.id : null,
      big: { label, title: `${day}:\n${what}`, text: '' },
      square: { label: rests ? k.resting : k.upcoming, title: day, text: what },
      bar: { title: label, text: t.plan.change.other(day, what), small: t.plan.change.other(day, what), side: null },
      progress: counts(of, (p) => (isFull(p) ? k.allDone(p.length) : inWeek(p))),
      url: sportUrl(of.sport.id),
    };
  }
  // Sin plan sirve igual para grabar: se ofrece el deporte de la última salida.
  const recent = [...all].sort((a, b) => (b.last?.date ?? '').localeCompare(a.last?.date ?? ''))[0];
  const { sport, last } = recent;
  const line = last
    ? k.last(doneAmount({ ...last, distanceM: last.distanceM ?? 0 }, t), agoText(last.date, date, t))
    : '';
  const url = recordUrl(sport.id);
  const label = all.some((s) => s.planned.length) ? t.plan.todayFree : k.noPlan;
  return {
    ...EMPTY_CARD,
    icon: sport.id,
    big: { label, title: k.recordOuting, text: '' },
    square: { label, title: k.recordOuting, text: '' },
    bar: { title: k.recordOuting, text: line || label, small: label, side: null },
    line,
    play: { label: k.record, url },
    url,
  };
}
