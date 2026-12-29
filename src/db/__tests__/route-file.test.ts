import type { SQLiteDatabase } from 'expo-sqlite';

import type { FileRoute } from '@/domain/gpx';
import type { WatchWorkout } from '@/domain/watch';

import { exportData, importData } from '../backup';
import { migrate } from '../migrations';
import { addOuting, addRecordedOuting, allOutings, getOuting, getTrack } from '../outings';
import { addFileRoute, attachRoute, findRouteHome, hasFileRoute, removeFileRoute } from '../route-file';
import { openTestDatabase } from '../testing/node-sqlite';
import { saveWatchWorkouts } from '../watch';
import { addWatchOuting, settleWatchOutings } from '../watch-outings';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const START = new Date(2026, 11, 26, 17, 10).getTime();
const date = '2026-12-26';
// Un camino inventado, en medio del mar.
const route: FileRoute = {
  startedAt: START,
  endedAt: START + 36 * 60_000,
  date,
  durationSec: 2100,
  distanceM: 3150,
  climbM: 20,
  path: [
    [
      { sec: 0, m: 0, lat: 10, lon: -30 },
      { sec: 2100, m: 3150, lat: 10.02, lon: -30.01 },
    ],
  ],
};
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
  hasRoute: false,
};
const byHand = { date, durationSec: 2000, distanceM: 3000, climbM: null };

let db: SQLiteDatabase;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
});

it('se le pone a la salida que trajo el reloj, sin cambiar sus números', async () => {
  await saveWatchWorkouts(db, [walk]);
  const id = await addWatchOuting(db, (await settleWatchOutings(db))[0]);
  const home = await findRouteHome(db, route);
  expect(home.outings.map((o) => o.id)).toEqual([id]);
  await attachRoute(db, id, route);
  expect(await getOuting(db, id)).toMatchObject({ hasPath: true, distanceM: 3100, durationSec: 2160, climbM: 20 });
  expect((await getTrack(db, id))!.path).toEqual(route.path);
  expect(await findRouteHome(db, route)).toMatchObject({ outings: [], already: { id } });
});

it('sale primero la más parecida de ese día', async () => {
  await addOuting(db, 'running', { ...byHand, distanceM: 9000 });
  const same = await addOuting(db, 'caminata', byHand);
  await addOuting(db, 'caminata', { ...byHand, date: '2026-12-25' });
  const home = await findRouteHome(db, route);
  expect(home.outings.map((o) => o.distanceM)).toEqual([3000, 9000]);
  expect(home).toMatchObject({ already: null, sport: 'caminata', outings: [{ id: same }, {}] });
});

it('como nueva, usa lo del reloj si también la midió y no la vuelve a ofrecer', async () => {
  await saveWatchWorkouts(db, [walk]);
  const id = await addFileRoute(db, 'caminata', route);
  expect(await getOuting(db, id)).toMatchObject({ distanceM: 3100, hasPath: true, watch: 'agregada' });
  expect(await settleWatchOutings(db)).toEqual([]);
});

it('como nueva y sin reloj, usa lo del archivo; si el reloj llega después, se une por la hora', async () => {
  const id = await addFileRoute(db, 'running', route);
  expect(await getOuting(db, id)).toMatchObject({ sport: 'running', distanceM: 3150, durationSec: 2100, climbM: 20 });
  await saveWatchWorkouts(db, [walk]);
  expect(await settleWatchOutings(db)).toEqual([]);
  expect(await getOuting(db, id)).toMatchObject({ watch: 'unida' });
});

it('se puede quitar, pero lo que grabó la app no', async () => {
  const id = await addOuting(db, 'caminata', byHand);
  await attachRoute(db, id, route);
  expect(await hasFileRoute(db, id)).toBe(true);
  await removeFileRoute(db, id);
  expect(await getOuting(db, id)).toMatchObject({ hasPath: false, distanceM: 3000 });
  const recorded = await addRecordedOuting(db, 'running', date, route);
  expect(await hasFileRoute(db, recorded)).toBe(false);
  await removeFileRoute(db, recorded);
  expect(await getOuting(db, recorded)).toMatchObject({ hasPath: true });
});

it('va en la copia', async () => {
  const id = await addFileRoute(db, 'caminata', route);
  const other = openTestDatabase();
  await migrate(other);
  const now = '2026-12-28T00:00:00.000Z';
  await importData(other, await exportData(db, now), now);
  expect(await allOutings(other, 'caminata')).toHaveLength(1);
  expect(await hasFileRoute(other, id)).toBe(true);
});
