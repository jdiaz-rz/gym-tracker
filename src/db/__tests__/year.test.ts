/// <reference types="node" />
import { loadGymImage } from '../gym-image';
import { migrate } from '../migrations';
import { MONTH_OFFER_KEY } from '../month';
import { addOuting } from '../outings';
import { logBodyWeight, setSex } from '../profile';
import { addSet } from '../session';
import { setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';
import { getYearOffer, loadYear, markYearSeen } from '../year';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

async function trained() {
  const db = openTestDatabase();
  await migrate(db);
  for (const [date, weightKg] of [
    ['2026-03-02', 40],
    ['2026-10-05', 90],
  ] as const)
    await addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: 'press-banca',
      variantId: 'press-banca.barra',
      weightKg,
      reps: 5,
      rir: null,
    });
  return db;
}

it('junta el año, las salidas y el cuerpo del primer mes y el de ahora', async () => {
  const db = await trained();
  await addOuting(db, 'running', { date: '2026-12-09', durationSec: 1800, distanceM: 5000, climbM: null });
  const plain = (await loadYear(db, 2026, '2026-12-28'))!;
  expect(plain.gym.now).toMatchObject({ days: 2, sets: 2, records: 1 });
  expect(plain.outings).toMatchObject([{ sport: 'running', totals: { count: 1 } }]);
  expect(plain.body).toBeNull();
  await setSex(db, 'hombre');
  await logBodyWeight(db, '2026-01-01', 75);
  const { body } = (await loadYear(db, 2026, '2026-12-28'))!;
  expect(body!.then!.kind).toBe('mes');
  expect(body!.now.pecho!.score).toBeGreaterThan(body!.then!.ranks.pecho!.score);
  const next = (await loadYear(db, 2027, '2027-05-01'))!;
  expect(next.body!.then!.kind).toBe('anio');
  expect(next.gym.now.days).toBe(0);
  expect(await loadYear(db, 2028, '2026-12-28')).toBeNull();
});

it('la imagen del año lleva los días y lo que subió', async () => {
  const db = await trained();
  const data = (await loadGymImage(db, '2026', '2026-12-28'))!;
  expect(data).toMatchObject({ kind: 'anio', year: 2026, days: 2 });
  expect(data.items).toHaveLength(1);
  expect(data.records).toHaveLength(1);
  expect(await loadGymImage(db, '2025', '2026-12-28')).toBeNull();
});

it('en enero se ofrece una vez el año que acabó', async () => {
  const db = await trained();
  expect(await getYearOffer(db, '2026-12-28')).toBeNull();
  expect(await getYearOffer(db, '2027-01-20')).toBe(2026);
  await setSetting(db, MONTH_OFFER_KEY, '0');
  expect(await getYearOffer(db, '2027-01-20')).toBeNull();
  await setSetting(db, MONTH_OFFER_KEY, '1');
  await markYearSeen(db, 2026);
  expect(await getYearOffer(db, '2027-01-20')).toBeNull();
});
