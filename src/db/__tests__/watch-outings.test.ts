import type { SQLiteDatabase } from 'expo-sqlite';

import type { WatchWorkout } from '@/domain/watch';

import { exportData, importData } from '../backup';
import { migrate } from '../migrations';
import { addOuting, allOutings, deleteOuting, getOuting } from '../outings';
import { openTestDatabase } from '../testing/node-sqlite';
import { leaveWatch, saveWatchWorkouts } from '../watch';
import {
  addWatchOuting,
  lastArrived,
  loadOutingWatch,
  settleWatchOutings,
  skipWatchOuting,
  undoWatchOuting,
} from '../watch-outings';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const START = new Date(2026, 11, 26, 17, 10).getTime();
const walk: WatchWorkout = {
  id: 'w',
  kind: 'caminata',
  startedAt: START,
  endedAt: START + 36 * 60_000,
  avgBpm: 104,
  maxBpm: 121,
  kcal: 160,
  distanceM: 3100,
  steps: 4212,
  hasRoute: true,
};

let db: SQLiteDatabase;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
  await saveWatchWorkouts(db, [walk]);
});

it('la que solo midió el reloj se agrega con un toque y no se vuelve a ofrecer', async () => {
  const [offer] = await settleWatchOutings(db);
  expect(offer).toMatchObject({ id: 'w', date: '2026-12-26' });
  const id = await addWatchOuting(db, offer);
  expect(await getOuting(db, id)).toMatchObject({
    sport: 'caminata',
    date: '2026-12-26',
    durationSec: 36 * 60,
    distanceM: 3100,
    hasPath: false,
    watch: 'agregada',
  });
  expect(await loadOutingWatch(db, id)).toMatchObject({ avgBpm: 104, kcal: 160, steps: 4212, cadence: 117 });
  expect((await lastArrived(db, 5))[0].outing).toEqual({ id, hasPath: false });
  // El reloj la escribió otra vez, con otro nombre y unos segundos más.
  await saveWatchWorkouts(db, [{ ...walk, id: 'otro', endedAt: walk.endedAt + 5000 }]);
  expect(await settleWatchOutings(db)).toEqual([]);
  expect(await loadOutingWatch(db, id)).toMatchObject({ avgBpm: 104 });
});

it('se puede deshacer, y si se borra la salida tampoco vuelve', async () => {
  const [offer] = await settleWatchOutings(db);
  await addWatchOuting(db, offer);
  await undoWatchOuting(db, offer);
  expect(await allOutings(db, 'caminata')).toEqual([]);
  expect(await settleWatchOutings(db)).toHaveLength(1);
  await skipWatchOuting(db, offer);
  expect(await settleWatchOutings(db)).toEqual([]);
  await undoWatchOuting(db, offer);
  const id = await addWatchOuting(db, offer);
  await deleteOuting(db, id);
  expect(await settleWatchOutings(db)).toEqual([]);
});

it('la que ya estaba anotada recibe lo del reloj sin preguntar, y deshacer no la borra', async () => {
  const id = await addOuting(db, 'caminata', {
    date: '2026-12-26',
    durationSec: 35 * 60,
    distanceM: 3000,
    climbM: null,
  });
  expect(await settleWatchOutings(db)).toEqual([]);
  expect(await loadOutingWatch(db, id)).toMatchObject({ steps: 4212 });
  expect((await getOuting(db, id))?.watch).toBe('unida');
  await undoWatchOuting(db, walk);
  expect(await allOutings(db, 'caminata')).toHaveLength(1);
});

it('dos casi iguales el mismo día no se quedan con la misma anotada', async () => {
  await saveWatchWorkouts(db, [
    { ...walk, id: 'tarde', startedAt: START + 3 * 60 * 60_000, endedAt: START + 3 * 60 * 60_000 + 36 * 60_000 },
  ]);
  await addOuting(db, 'caminata', { date: '2026-12-26', durationSec: 36 * 60, distanceM: 3100, climbM: null });
  expect(await settleWatchOutings(db)).toHaveLength(1);
});

it('borrar lo del reloj deja la salida; la copia lleva las decisiones', async () => {
  const [offer] = await settleWatchOutings(db);
  const id = await addWatchOuting(db, offer);
  const backup = await exportData(db, '2026-12-27T09:00:00Z');
  await leaveWatch(db, '2026-12-27T10:00:00Z', true);
  expect(await loadOutingWatch(db, id)).toBeNull();
  expect(await allOutings(db, 'caminata')).toHaveLength(1);
  await importData(db, backup, '2026-12-27T11:00:00Z');
  expect(await loadOutingWatch(db, id)).toMatchObject({ avgBpm: 104 });
  expect(await settleWatchOutings(db)).toEqual([]);
});
