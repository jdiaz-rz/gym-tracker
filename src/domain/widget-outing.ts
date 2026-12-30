// Lo que muestra el widget de Tu salida cada día, si no se está grabando. Funciones puras.
import type { Dict } from '@/i18n/es';

import { capitalize } from './logging';
import { amountText } from './outing-plan';
import { totalsOf } from './outings';
import { daysBetween } from './records';
import {
  type SportOutings,
  type WeekSoFar,
  type WidgetButton,
  type WidgetCard,
  cardOf,
  lastBelow,
  doneAmount,
  doneOn,
  dueCard,
  dueOn,
  dueText,
  outingDoneCard,
  partsOf,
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

type Next = NonNullable<ReturnType<typeof nextAfter>>;

/** Cómo va la semana después de salir: el plan y la que sigue o, sin plan, cuánto se lleva. */
function weekSoFar(s: SportOutings, date: string, next: Next | null, t: Dict): WeekSoFar {
  const k = t.widget.outing;
  const parts = progressOf(s, date);
  const done = parts.filter(Boolean).length;
  const line: [string, string] = isFull(parts)
    ? ['', t.widget.week.complete]
    : next
      ? [`${k.upcoming}: `, k.next(dayName(next.due.date, date, t).toLowerCase(), amountText(next.due.values, t))]
      : [k.ofWeek(done, parts.length), ''];
  const { count, distanceM, durationSec } = totalsOf(s.done.filter((o) => o.date <= date));
  const short = doneAmount({ distanceM, durationSec }, t);
  return { parts: partsOf(parts), line, total: { short, long: k.inOutings(short, count) } };
}

/** Hoy no toca: cuándo es la próxima y cómo va la semana. */
function nextCard({ of, due }: Next, date: string, t: Dict): WidgetCard {
  const k = t.widget.outing;
  const [day, what] = [dayName(due.date, date, t), dueText(of.sport.id, due.values, t)];
  const week = progressOf(of, date);
  const [done, parts] = [week.filter(Boolean).length, partsOf(week)];
  const icon = of.sport.id;
  const line = (text: string): [string, string] => [week.length ? text : '', ''];
  const base = { label: k.nextOuting, title: day, gap: 3, strong: what, parts };
  return cardOf(
    {
      wide: { ...base, size: 32, corner: { what: icon, size: 52 }, line: line(k.ofWeek(done, week.length)) },
      medium: { ...base, size: 28, corner: { what: icon, size: 46 }, line: line(k.ofWeekShort(done, week.length)) },
      square: {
        ...base,
        label: k.upcoming,
        gap: 18,
        corner: { what: icon, size: 36 },
        under: week.length ? k.count(done, week.length) : '',
      },
      bar: { icon, title: t.plan.change.other(day, what), text: k.notToday },
      small: { icon, title: day, text: amountText(due.values, t) },
    },
    { kind: 'proxima', url: sportUrl(icon) },
  );
}

/** Sin plan sirve igual para grabar: se ofrece el deporte de la última salida. */
function anyCard(all: SportOutings[], date: string, t: Dict): WidgetCard {
  const k = t.widget.outing;
  const [{ sport, last }] = [...all].sort((a, b) => (b.last?.date ?? '').localeCompare(a.last?.date ?? ''));
  const icon = sport.id;
  const amount = last ? doneAmount({ ...last, distanceM: last.distanceM ?? 0 }, t) : '';
  const short = amount && k.last(amount);
  const record: WidgetButton = { kind: 'grabar', label: k.record, url: recordUrl(icon) };
  const plan: WidgetButton = { kind: 'borde', label: k.makePlan, url: `gym://plan?deporte=${icon}` };
  const hasPlan = all.some((s) => s.planned.length);
  const base = { title: k.goOut, gap: 0, corner: { what: icon, size: 48 }, buttons: [record] };
  return cardOf(
    {
      wide: {
        ...base,
        size: 26,
        text: last ? k.lastOn(short, agoText(last.date, date, t)) : '',
        buttons: hasPlan ? [record] : [record, plan],
      },
      medium: { ...base, size: 23, text: short },
      square: { marks: [icon], title: lastBelow(k.goOut), size: 22, gap: 8, buttons: [record] },
      bar: { icon, title: k.goOut, text: short, button: record },
      small: { icon, title: k.recordOuting },
    },
    { kind: 'sinPlan', url: record.url },
  );
}

export function outingCard(all: SportOutings[], date: string, t: Dict): WidgetCard {
  for (const s of all) {
    const due = dueOn(s, date);
    if (due) return dueCard(s, due, t, { parts: partsOf(progressOf(s, date)) });
  }
  const next = nextAfter(all, date);
  for (const s of all) {
    const done = doneOn(s, date);
    if (done) return outingDoneCard(s, done, t, { week: weekSoFar(s, date, next, t) });
  }
  return next ? nextCard(next, date, t) : anyCard(all, date, t);
}
