import { fitDay, minutesLeft, toShort } from '@/domain/short-day';

import { migrate } from '../migrations';
import { addSet } from '../session';
import { loadPace, loadShortDay, restoreDay, shortenDay } from '../short-day';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const today = '2026-12-28';
const open = async () => {
  const db = openTestDatabase();
  await migrate(db);
  return db;
};
const dayOf = async (db: Awaited<ReturnType<typeof open>>) => (await loadWeekState(db, today))!.week;

it('acorta el día solo hoy, y «Día completo» lo deja como estaba', async () => {
  const db = await open();
  const week = await dayOf(db);
  const day = week.todayDay!;
  const info = await loadShortDay(db, day, today);
  expect(info).toMatchObject({ pace: 1, trims: null });
  const list = toShort(day.exercises, {}, info.works);
  expect(list.every((e) => e.work)).toBe(true);
  const fitted = fitDay(list, 45);
  await shortenDay(db, { date: today, day, items: week.todayItems, fitted });

  const short = await dayOf(db);
  expect(short.todayDay!.exercises.map((e) => [e.id, e.sets])).toEqual(fitted.map((e) => [e.id, e.sets]));
  expect(minutesLeft(toShort(short.todayDay!.exercises, {}, info.works))).toBeLessThanOrEqual(45);
  expect((await loadShortDay(db, day, today)).trims?.length).toBeGreaterThan(0);
  expect((await loadShortDay(db, day, '2026-12-29')).trims).toBeNull();

  await restoreDay(db, today, day.id, short.todayItems);
  expect((await dayOf(db)).todayDay).toEqual(day);
  expect((await loadShortDay(db, day, today)).trims).toBeNull();
});

it('el ritmo sale de las horas en que se guardaron las series', async () => {
  const db = await open();
  // 9 series, una cada 4 minutos: el cálculo da una cada 2 min 40 s, más los cambios de máquina.
  for (const date of ['2026-12-07', '2026-12-14', '2026-12-21']) {
    expect(await loadPace(db, today)).toBe(1);
    for (let i = 0; i < 9; i++) {
      const id = await addSet(db, {
        date,
        routineDayId: null,
        scheduledExerciseId: null,
        exerciseId: i < 5 ? 'press-banca' : 'remo-t',
        variantId: i < 5 ? 'press-banca.barra' : 'remo-t.maquina',
        weightKg: 40,
        reps: 8,
        rir: null,
        deload: false,
      });
      const at = new Date(Date.parse(`${date}T15:00:00.000Z`) + i * 240_000).toISOString();
      await db.runAsync(`UPDATE exercise_set SET created_at = ? WHERE id = ?`, at, id);
    }
  }
  const expected = (9 * 40 + 8 * 120 + 60) / 60;
  expect(await loadPace(db, today)).toBeCloseTo((32 + 40 / 60) / expected);
});
