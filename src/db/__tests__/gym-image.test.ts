/// <reference types="node" />
import { readGymLook } from '@/domain/gym-image';

import { getGymLook, loadGymImage, saveGymLook } from '../gym-image';
import { migrate } from '../migrations';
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
const log = (db: Awaited<ReturnType<typeof fresh>>, date: string, weightKg: number, equipment = 'barra') =>
  addSet(db, {
    date,
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: `press-banca.${equipment}`,
    weightKg,
    reps: 5,
    rir: null,
  });

it('un día y un mes llevan sus totales, sus músculos y lo que subió', async () => {
  const db = await fresh();
  await log(db, '2026-12-01', 65);
  await log(db, '2026-12-08', 70);
  const day = await loadGymImage(db, '2026-12-08', '2026-12-27');
  expect(day).toMatchObject({ kind: 'dia', date: '2026-12-08', items: [{ sets: 1, kg: 350, primary: 'pecho' }] });
  expect(day!.records).toMatchObject([{ id: 'press-banca.barra', set: { weightKg: 70 } }]);
  const month = await loadGymImage(db, '2026-12', '2026-12-27');
  expect(month).toMatchObject({
    kind: 'mes',
    year: 2026,
    month: 12,
    days: 2,
    items: [{ sets: 2, kg: 675, top: { weightKg: 70 } }],
  });
  expect(month!.records).toHaveLength(1);
});

it('el mismo ejercicio con dos equipos va aparte y dice cuál es', async () => {
  const db = await fresh();
  await log(db, '2026-12-08', 70);
  await log(db, '2026-12-08', 90, 'smith');
  const day = await loadGymImage(db, '2026-12-08', '2026-12-27');
  expect(day!.items.map((i) => i.name)).toEqual([
    expect.stringMatching(/^Press de banca \(.+\)$/),
    expect.stringMatching(/^Press de banca \(.+\)$/),
  ]);
  expect(new Set(day!.items.map((i) => i.name)).size).toBe(2);
});

it('sin series no hay imagen', async () => {
  const db = await fresh();
  await log(db, '2026-12-08', 70);
  expect(await loadGymImage(db, '2026-12-07', '2026-12-27')).toBeNull();
  expect(await loadGymImage(db, '2026-11', '2026-12-27')).toBeNull();
});

it('recuerda cómo se quiere', async () => {
  const db = await fresh();
  expect(await getGymLook(db)).toEqual(readGymLook(null));
  const look = { ...readGymLook(null), shape: 'cuadrada' as const };
  await saveGymLook(db, look);
  expect(await getGymLook(db)).toEqual(look);
});
