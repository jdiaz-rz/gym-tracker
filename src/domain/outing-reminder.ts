// Recordatorio del plan de salidas: a qué hora y qué salidas se recuerdan. Y cuánto falta mientras se graba. Funciones puras.
import type { Dict } from '@/i18n/es';

import {
  type PlanAmount,
  type PlanChange,
  type PlanValues,
  type PlannedOuting,
  amountText,
  partText,
  weekOutings,
} from './outing-plan';
import type { Outing } from './outings';
import { addDays, weekStartOf } from './week';

/** Hora del día. */
export type Clock = { hour: number; minute: number };
export const FIRST_CLOCK: Clock = { hour: 17, minute: 0 };

export function readClock(text: string | null): Clock | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text ?? '');
  if (!m) return null;
  const [hour, minute] = [Number(m[1]), Number(m[2])];
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

export const clockCode = ({ hour, minute }: Clock) => `${hour}:${String(minute).padStart(2, '0')}`;

/** Suma minutos dando la vuelta a medianoche. */
export function moveClock({ hour, minute }: Clock, minutes: number): Clock {
  const all = (((hour * 60 + minute + minutes) % 1440) + 1440) % 1440;
  return { hour: Math.floor(all / 60), minute: all % 60 };
}

/** "5:00 p. m." */
export const clockText = ({ hour, minute }: Clock, t: Dict) =>
  t.plan.reminder.clock(`${hour % 12 || 12}:${String(minute).padStart(2, '0')}`, hour >= 12);

export type Reminder = { date: string; values: PlanValues };

/** Se programan estas semanas; si en todo ese tiempo no se abre la app, dejan de llegar. */
const WEEKS = 3;

/** Las salidas por hacer que toca recordar desde ahora. Esta semana cuenta lo movido, lo saltado y lo ya hecho. */
export function upcomingReminders(
  plan: PlannedOuting[],
  changes: PlanChange[],
  outings: Outing[],
  at: Clock,
  now: { date: string } & Clock,
): Reminder[] {
  const late = at.hour * 60 + at.minute <= now.hour * 60 + now.minute;
  return Array.from({ length: WEEKS }, (_, i) => {
    const day = i ? addDays(weekStartOf(now.date), 7 * i) : now.date;
    return weekOutings(plan, i ? [] : changes, i ? [] : outings, day);
  })
    .flat()
    .filter((w) => w.status === 'pendiente' && !(w.date === now.date && late))
    .map(({ date, values }) => ({ date, values }));
}

/** Lo que se lleva de lo que tocaba, mientras se graba. */
export type TargetProgress = { part: number; text: string; reached: boolean };

const doneOf = (target: PlanAmount, meters: number, ms: number) =>
  target.distanceM === null ? ms / 1000 / target.durationSec : meters / target.distanceM;

export function targetProgress(target: PlanAmount, meters: number, ms: number, t: Dict): TargetProgress {
  const part = doneOf(target, meters, ms);
  if (part >= 1) return { part: 1, text: t.plan.live.reached(amountText(target, t)), reached: true };
  // Redondea como el número grande, pero sin decir «5 de 5 km» antes de llegar.
  const done =
    target.distanceM === null
      ? Math.floor(ms / 60_000) * 60
      : Math.min(Math.round(meters / 10) * 10, target.distanceM - 10);
  return { part, text: partText(done, target, t), reached: false };
}

/** Llegó a lo que tocaba justo entre estos dos momentos. */
export function justReached(
  target: PlanAmount | null,
  before: { meters: number; ms: number },
  after: { meters: number; ms: number },
): boolean {
  return !!target && doneOf(target, before.meters, before.ms) < 1 && doneOf(target, after.meters, after.ms) >= 1;
}
