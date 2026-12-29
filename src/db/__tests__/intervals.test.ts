/// <reference types="node" />
import { EXAMPLES, minutes } from '@/domain/intervals';

import {
  clearNextIntervals,
  deleteIntervals,
  getNextIntervals,
  getOutingIntervals,
  lastIntervals,
  listIntervals,
  saveIntervals,
  setNextIntervals,
} from '../intervals';
import { migrate } from '../migrations';
import { addRecordedOuting, deleteOuting } from '../outings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const plan = { warm: null, fast: minutes(1), easy: minutes(1), reps: 4, cool: null };

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

it('vienen los de ejemplo, y se agregan, cambian y borran', async () => {
  const db = await fresh();
  expect(await listIntervals(db, 'running')).toEqual(EXAMPLES.running);
  const id = await saveIntervals(db, 'running', { id: null, name: 'Pista', plan });
  await saveIntervals(db, 'running', { id: 'vueltas', name: null, plan });
  await deleteIntervals(db, 'running', 'empezar');
  expect(await listIntervals(db, 'running')).toEqual([
    { id: 'vueltas', name: null, plan },
    { id, name: 'Pista', plan },
  ]);
  await deleteIntervals(db, 'running', 'vueltas');
  await deleteIntervals(db, 'running', id);
  // Si se borran todos no vuelven los de ejemplo.
  expect(await listIntervals(db, 'running')).toEqual([]);
  expect(await listIntervals(db, 'ciclismo')).toEqual(EXAMPLES.ciclismo);
});

it('los elegidos valen solo ese día', async () => {
  const db = await fresh();
  await setNextIntervals(db, 'running', '2026-12-28', plan);
  expect(await getNextIntervals(db, 'running', '2026-12-28')).toEqual(plan);
  expect(await getNextIntervals(db, 'ciclismo', '2026-12-28')).toBeNull();
  expect(await getNextIntervals(db, 'running', '2026-12-29')).toBeNull();
  await clearNextIntervals(db, 'running');
  expect(await getNextIntervals(db, 'running', '2026-12-28')).toBeNull();
  expect(await lastIntervals(db, 'running')).toEqual(plan);
});

it('quedan con su salida y se borran con ella', async () => {
  const db = await fresh();
  const done = { durationSec: 600, distanceM: 2000, climbM: null, path: [] };
  const ends = [{ ms: 60_000.4, m: 250.2 }];
  const id = await addRecordedOuting(db, 'running', '2026-12-28', done, { plan, ends });
  expect(await getOutingIntervals(db, id)).toEqual({ plan, ends: [{ ms: 60_000, m: 250 }] });
  const plain = await addRecordedOuting(db, 'running', '2026-12-28', done);
  expect(await getOutingIntervals(db, plain)).toBeNull();
  await deleteOuting(db, id);
  expect(await getOutingIntervals(db, id)).toBeNull();
});
