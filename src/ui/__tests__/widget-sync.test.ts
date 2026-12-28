import { migrate } from '@/db/migrations';
import { savePlanned } from '@/db/outing-plan';
import { addRecordedOuting } from '@/db/outings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { addDays, weekStartOf, weekdayOfDate } from '@/domain/week';

import { widgetDays } from '../widget-sync';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

// Un miércoles: así los días que siguen llegan a la otra semana.
beforeAll(() => jest.useFakeTimers({ now: new Date(2026, 11, 30, 12), advanceTimers: true }));
afterAll(() => jest.useRealTimers());

const today = '2026-12-30';

it('deja listos los tres widgets para cada día, con lo mismo de hoy en todos', async () => {
  const db = openTestDatabase();
  await migrate(db);
  await savePlanned(db, 'running', weekdayOfDate(today), { kind: 'suave', distanceM: 4000, durationSec: null }, today);
  const before = await widgetDays(db);
  expect(before.map((d) => d.date)).toEqual(Array.from({ length: 7 }, (_, i) => addDays(today, i)));
  expect(before[0].outing).toMatchObject({ red: 'running', url: 'gym://grabar?deporte=running' });
  expect(before[0].week).toMatchObject({ number: '0', complete: null });

  const path = [Array.from({ length: 20 }, (_, i) => ({ sec: i * 60, m: i * 200, lat: i / 500, lon: 0 }))];
  await addRecordedOuting(db, 'running', today, { durationSec: 1300, distanceM: 4000, climbM: null, path });
  const [day, ...others] = await widgetDays(db);
  expect(day.outing).toMatchObject({ bar: { icon: 'check' }, wide: { parts: [[1, 1]] } });
  expect(day.outing.route).toHaveLength(1);
  expect(day.week).toMatchObject({ number: '1', sports: ['running'] });
  expect(day.week.days.find((d) => d.today)).toMatchObject({ icons: ['running'], active: true });
  // La semana que viene empieza vacía.
  const next = others.find((d) => weekStartOf(d.date) !== weekStartOf(today))!;
  expect(next.week).toMatchObject({ number: '0', complete: null });
  expect(next.today).not.toBeNull();
});
