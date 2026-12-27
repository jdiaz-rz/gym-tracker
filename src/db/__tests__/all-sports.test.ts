import { countSports, firstActivityDate, loadActivities } from '../all-sports';
import { migrate } from '../migrations';
import { addOuting } from '../outings';
import { getActiveRoutine } from '../routine';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

it('junta el gimnasio y las salidas, y cuenta en cuántos deportes hay algo', async () => {
  const db = openTestDatabase();
  await migrate(db);
  expect(await countSports(db)).toBe(0);
  expect(await firstActivityDate(db)).toBeNull();

  const day = (await getActiveRoutine(db))!.days[0];
  await addSet(db, {
    date: '2026-12-15',
    routineDayId: day.id,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg: 60,
    reps: 10,
    rir: null,
  });
  expect(await countSports(db)).toBe(1);
  await addOuting(db, 'running', { date: '2026-12-14', durationSec: 1800, distanceM: 5000, climbM: null });
  await addOuting(db, 'running', { date: '2026-12-20', durationSec: 1800, distanceM: 5000, climbM: null });
  expect(await countSports(db)).toBe(2);
  expect(await firstActivityDate(db)).toBe('2026-12-14');

  expect(await loadActivities(db, { from: '2026-12-14', to: '2026-12-19' })).toMatchObject([
    { sport: 'running', date: '2026-12-14', sec: 1800, outing: { distanceM: 5000 } },
    { sport: 'gym', date: '2026-12-15', name: day.name, sets: 1, kg: 600 },
  ]);
});
