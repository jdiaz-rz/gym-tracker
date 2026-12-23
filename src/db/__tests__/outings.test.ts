/// <reference types="node" />
import { exportData, getBackupStatus, importData } from '../backup';
import { loadCalendar } from '../calendar';
import { migrate } from '../migrations';
import {
  addOuting,
  allOutings,
  deleteOuting,
  getOuting,
  getSport,
  lastOutings,
  listOutings,
  saveSport,
  updateOuting,
} from '../outings';
import { setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const run = (date: string, distanceM = 5000) => ({ date, durationSec: 1660, distanceM, climbM: null });

describe('salidas', () => {
  it('cada deporte ve solo las suyas y el calendario del gimnasio ninguna', async () => {
    const db = await fresh();
    await addOuting(db, 'running', run('2026-12-20'));
    await addOuting(db, 'ciclismo', { date: '2026-12-21', durationSec: 3600, distanceM: 24000, climbM: 320 });
    expect(await listOutings(db, 'running', '2026-12-01', '2026-12-31')).toMatchObject([
      { sport: 'running', date: '2026-12-20', durationSec: 1660, distanceM: 5000, climbM: null },
    ]);
    expect(await listOutings(db, 'ciclismo', '2026-12-01', '2026-12-31')).toMatchObject([{ climbM: 320 }]);
    expect((await loadCalendar(db, '2026-12-01', '2026-12-31', '2026-12-22')).trained).toBe(0);
  });

  it('lista solo las fechas pedidas, la más nueva primero, y admite varias en un día', async () => {
    const db = await fresh();
    await addOuting(db, 'running', run('2026-11-30', 1000));
    await addOuting(db, 'running', run('2026-12-01', 2000));
    await addOuting(db, 'running', run('2026-12-31', 3000));
    await addOuting(db, 'running', run('2026-12-31', 4000));
    const meters = (list: { distanceM: number | null }[]) => list.map((o) => o.distanceM);
    const month = meters(await listOutings(db, 'running', '2026-12-01', '2026-12-31'));
    expect(month).toHaveLength(3);
    expect(month[2]).toBe(2000);
    expect(await lastOutings(db, 'running', 2)).toHaveLength(2);
    expect(meters(await allOutings(db, 'running'))[0]).toBe(1000);
    expect(await allOutings(db, 'ciclismo')).toEqual([]);
  });

  it('se corrige y se borra', async () => {
    const db = await fresh();
    const id = await addOuting(db, 'running', run('2026-12-20'));
    await updateOuting(db, id, run('2026-12-19', 5200));
    expect(await getOuting(db, id)).toMatchObject({ date: '2026-12-19', distanceM: 5200, sport: 'running' });
    await deleteOuting(db, id);
    expect(await getOuting(db, id)).toBeNull();
  });

  it('van en la copia, y una copia de antes de las salidas se importa sin ellas', async () => {
    const a = await fresh();
    const old = JSON.parse(JSON.stringify(await exportData(a, '2026-12-20T00:00:00.000Z')));
    delete old.tables.outing;
    await addOuting(a, 'running', run('2026-12-20'));
    const copy = JSON.parse(JSON.stringify(await exportData(a, '2026-12-22T00:00:00.000Z')));
    const b = await fresh();
    await importData(b, copy, '2026-12-22T00:00:00.000Z');
    expect(await lastOutings(b, 'running', 5)).toHaveLength(1);
    await importData(b, old, '2026-12-22T00:00:00.000Z');
    expect(await lastOutings(b, 'running', 5)).toHaveLength(0);
  });

  it('quien solo sale a correr también recibe el aviso de hacer una copia', async () => {
    const db = await fresh();
    expect((await getBackupStatus(db, '2026-12-22')).remind).toBe(false);
    await addOuting(db, 'running', run('2026-12-01'));
    expect((await getBackupStatus(db, '2026-12-22')).remind).toBe(true);
  });

  it('recuerda el último deporte', async () => {
    const db = await fresh();
    expect(await getSport(db)).toBe('gym');
    await saveSport(db, 'ciclismo');
    expect(await getSport(db)).toBe('ciclismo');
    await setSetting(db, 'sport', 'ajedrez');
    expect(await getSport(db)).toBe('gym');
  });
});
