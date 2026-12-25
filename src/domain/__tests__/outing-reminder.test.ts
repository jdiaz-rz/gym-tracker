import { en } from '@/i18n/en';
import { es } from '@/i18n/es';

import type { PlannedOuting } from '../outing-plan';
import {
  type Clock,
  clockCode,
  clockText,
  justReached,
  moveClock,
  readClock,
  targetProgress,
  upcomingReminders,
} from '../outing-reminder';
import type { Outing } from '../outings';
import type { Weekday } from '../routine';

// Jueves.
const TODAY = '2026-12-24';
const day = (weekday: Weekday): PlannedOuting => ({
  weekday,
  kind: 'suave',
  distanceM: 5000,
  durationSec: null,
  since: '2026-12-01',
});
const five: Clock = { hour: 17, minute: 0 };
const dates = (
  plan: PlannedOuting[],
  hour: number,
  changes = [] as Parameters<typeof upcomingReminders>[1],
  outings: Outing[] = [],
) => upcomingReminders(plan, changes, outings, five, { date: TODAY, hour, minute: 0 }).map((r) => r.date);

describe('la hora', () => {
  it('se guarda, se lee y da la vuelta', () => {
    expect(readClock(clockCode({ hour: 6, minute: 5 }))).toEqual({ hour: 6, minute: 5 });
    for (const bad of [null, '', '24:00', '7', '7:60']) expect(readClock(bad)).toBeNull();
    expect(moveClock({ hour: 23, minute: 55 }, 5)).toEqual({ hour: 0, minute: 0 });
    expect(moveClock({ hour: 0, minute: 0 }, -60)).toEqual({ hour: 23, minute: 0 });
  });

  it('se dice con a. m. y p. m.', () => {
    expect(clockText(five, es)).toBe('5:00 p. m.');
    expect(clockText({ hour: 0, minute: 30 }, es)).toBe('12:30 a. m.');
    expect(clockText({ hour: 12, minute: 0 }, en)).toBe('12:00 PM');
  });
});

describe('qué salidas se recuerdan', () => {
  it('las de tres semanas, y la de hoy solo si no ha pasado la hora', () => {
    expect(dates([day(2), day(4)], 10)).toEqual([TODAY, '2026-12-29', '2026-12-31', '2027-01-05', '2027-01-07']);
    expect(dates([day(4)], 17)).toEqual(['2026-12-31', '2027-01-07']);
    expect(dates([], 10)).toEqual([]);
  });

  it('esta semana respeta lo movido, lo saltado y lo hecho', () => {
    const change = { weekday: 4 as Weekday, date: null, skipped: false, values: null };
    expect(dates([day(4)], 10, [{ ...change, date: '2026-12-26' }])[0]).toBe('2026-12-26');
    expect(dates([day(4)], 10, [{ ...change, skipped: true }])[0]).toBe('2026-12-31');
    const done = {
      id: 'a',
      sport: 'running',
      date: TODAY,
      durationSec: 1800,
      distanceM: 5000,
      climbM: null,
      hasPath: false,
    };
    expect(dates([day(4)], 10, [], [done])[0]).toBe('2026-12-31');
  });
});

describe('mientras se graba', () => {
  const km5 = { distanceM: 5000, durationSec: null };
  const min40 = { distanceM: null, durationSec: 2400 };

  it('dice cuánto va, sin adelantarse', () => {
    expect(targetProgress(km5, 3249, 0, es)).toEqual({ part: 3249 / 5000, text: '3,25 de 5 km', reached: false });
    expect(targetProgress(km5, 4999, 0, es).text).toBe('4,99 de 5 km');
    expect(targetProgress(min40, 0, 12.9 * 60_000, es).text).toBe('12 de 40 min');
    expect(targetProgress(km5, 6100, 0, es)).toEqual({ part: 1, text: 'Completaste los 5 km de hoy', reached: true });
  });

  it('avisa una sola vez, al llegar', () => {
    const at = (meters: number, ms = 0) => ({ meters, ms });
    expect(justReached(km5, at(4990), at(5002))).toBe(true);
    expect(justReached(km5, at(5002), at(5010))).toBe(false);
    expect(justReached(km5, at(4000), at(4100))).toBe(false);
    expect(justReached(min40, at(0, 2_399_000), at(0, 2_400_000))).toBe(true);
    expect(justReached(null, at(0), at(9000))).toBe(false);
  });
});
