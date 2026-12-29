import { bestMarks } from '@/domain/outing-progress';
import { type PathPoint, paintPath } from '@/domain/outing-path';
import { outingSport } from '@/domain/sports';

import { exportData, importData } from '../backup';
import { acceptKnownWay, findKnownWay, refuseKnownWay, removeKnownWay } from '../known-ways';
import { migrate } from '../migrations';
import { addRecordedOuting, allOutings, getOuting, getTrack, updateOuting } from '../outings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

// Una L inventada en medio del mar: 600 m al norte y 600 al oriente, con un punto cada 10 m.
const way: PathPoint[] = Array.from({ length: 121 }, (_, i) => ({
  sec: i * 7,
  m: i * 10,
  lat: 10 + (Math.min(i, 60) * 10) / 111_195,
  lon: -30 + (Math.max(0, i - 60) * 10) / 109_506,
}));
/** Sin señal de los 400 a los 800 m: en línea recta son 283. */
const cut = way.filter((p) => p.m <= 400 || p.m >= 800).map((p) => (p.m >= 800 ? { ...p, m: p.m - 117 } : p));
const save = (db: ReturnType<typeof openTestDatabase>, date: string, path: PathPoint[], sport = 'caminata' as const) =>
  addRecordedOuting(db, sport, date, { durationSec: 840, distanceM: path.at(-1)!.m, climbM: null, path: [path] });

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
async function withGap() {
  const db = await fresh();
  await save(db, '2026-12-23', way);
  const id = await save(db, '2026-12-28', cut);
  return { db, id, offer: (await findKnownWay(db, id))! };
}

it('ofrece el camino de una salida anterior del mismo deporte', async () => {
  const { offer } = await withGap();
  expect(offer).toMatchObject({ date: '2026-12-23', refused: false, distanceM: 1200, sec: 280 });
});

it('no usa las de después ni las de otro deporte', async () => {
  const db = await fresh();
  const id = await save(db, '2026-12-22', cut);
  await save(db, '2026-12-23', way);
  await addRecordedOuting(db, 'ciclismo', '2026-12-20', {
    durationSec: 840,
    distanceM: 1200,
    climbM: null,
    path: [way],
  });
  expect(await findKnownWay(db, id)).toBeNull();
});

it('con un sí se completa y sube la distancia, pero no las marcas', async () => {
  const { db, id, offer } = await withGap();
  await acceptKnownWay(db, id, offer);
  expect(await getOuting(db, id)).toMatchObject({ distanceM: 1200, filledM: 117 });
  const pieces = paintPath((await getTrack(db, id))!.path);
  expect(pieces.find((p) => p.gap)).toMatchObject({ from: '2026-12-23' });
  expect(await findKnownWay(db, id)).toBeNull();
  const own = (await allOutings(db, 'caminata')).filter((o) => o.id === id);
  expect(bestMarks(own, outingSport('caminata')!)[0].outing.distanceM).toBe(1083);
});

it('se puede quitar, y queda como la dejó el GPS', async () => {
  const { db, id, offer } = await withGap();
  const before = await getTrack(db, id);
  await acceptKnownWay(db, id, offer);
  await removeKnownWay(db, id);
  expect(await getTrack(db, id)).toEqual(before);
  expect((await getOuting(db, id))!.distanceM).toBe(1083);
  expect((await getOuting(db, id))!.filledM).toBeUndefined();
  expect(await findKnownWay(db, id)).toMatchObject({ refused: true, distanceM: 1200 });
});

it('con un no recuerda que ya se preguntó', async () => {
  const { db, id } = await withGap();
  await refuseKnownWay(db, id);
  expect(await findKnownWay(db, id)).toMatchObject({ refused: true });
  expect((await getOuting(db, id))!.distanceM).toBe(1083);
});

it('una distancia corregida a mano no cambia, ni al poner el camino ni al quitarlo', async () => {
  const { db, id, offer } = await withGap();
  const values = { date: '2026-12-28', durationSec: 840, climbM: null };
  await updateOuting(db, id, 'caminata', { ...values, distanceM: 1500 });
  const later = (await findKnownWay(db, id))!;
  expect(later.distanceM).toBeNull();
  await acceptKnownWay(db, id, later);
  expect((await getOuting(db, id))!.distanceM).toBe(1500);
  await removeKnownWay(db, id);
  expect((await getOuting(db, id))!.distanceM).toBe(1500);
  // Corregida después de ponerlo: tampoco se le resta.
  await updateOuting(db, id, 'caminata', { ...values, distanceM: 1083 });
  await acceptKnownWay(db, id, offer);
  await updateOuting(db, id, 'caminata', { ...values, distanceM: 1200, durationSec: 900 });
  expect((await getOuting(db, id))!.filledM).toBe(117);
  await updateOuting(db, id, 'caminata', { ...values, distanceM: 1300 });
  await removeKnownWay(db, id);
  expect((await getOuting(db, id))!.distanceM).toBe(1300);
});

it('la copia lo lleva', async () => {
  const { db, id, offer } = await withGap();
  await acceptKnownWay(db, id, offer);
  const other = await fresh();
  await importData(other, await exportData(db, '2026-12-28T10:00:00.000Z'), '2026-12-29T10:00:00.000Z');
  expect(await getTrack(other, id)).toEqual(await getTrack(db, id));
  expect(await getOuting(other, id)).toEqual(await getOuting(db, id));
});
