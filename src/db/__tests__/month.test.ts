/// <reference types="node" />
import { migrate } from '../migrations';
import { getMonthOffer, loadMonth, markMonthSeen } from '../month';
import { addOuting } from '../outings';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const log = (db: Awaited<ReturnType<typeof fresh>>, date: string, weightKg: number) =>
  addSet(db, {
    date,
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg,
    reps: 5,
    rir: null,
  });

it('junta el gimnasio y las salidas del mes', async () => {
  const db = await fresh();
  await log(db, '2026-11-03', 60);
  await log(db, '2026-12-01', 65);
  await log(db, '2026-12-08', 70);
  await addOuting(db, 'running', { date: '2026-12-09', durationSec: 1800, distanceM: 5000, climbM: null });
  await addOuting(db, 'ciclismo', { date: '2026-11-09', durationSec: 1800, distanceM: 9000, climbM: null });
  const r = (await loadMonth(db, 2026, 12, '2026-12-27'))!;
  expect(r.gym.now).toMatchObject({ days: 2, sets: 2, kg: 675, records: 2 });
  expect(r.gym.before!.totals).toMatchObject({ days: 1, sets: 1 });
  expect(r.gym.risen[0]).toMatchObject({ before: { weightKg: 60 }, now: { weightKg: 70 } });
  expect(r.gym.work.pecho.direct).toBe(2);
  expect(r.outings).toEqual([{ sport: 'running', totals: { count: 1, durationSec: 1800, distanceM: 5000 } }]);
  expect(await loadMonth(db, 2027, 1, '2026-12-27')).toBeNull();
});

it('en Hoy se ofrece una vez el mes que acabó, si se entrenó', async () => {
  const db = await fresh();
  expect(await getMonthOffer(db, '2027-01-02')).toBeNull();
  await log(db, '2026-12-08', 70);
  await markMonthSeen(db, 2026, 11);
  expect(await getMonthOffer(db, '2027-01-02')).toBe('2026-12');
  expect(await getMonthOffer(db, '2027-01-09')).toBeNull();
  await markMonthSeen(db, 2026, 12);
  // Mirar después uno viejo no lo vuelve a ofrecer.
  await markMonthSeen(db, 2026, 10);
  expect(await getMonthOffer(db, '2027-01-02')).toBeNull();
});
