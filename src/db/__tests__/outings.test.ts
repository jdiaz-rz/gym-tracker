/// <reference types="node" />
import { exportData, getBackupStatus, importData } from '../backup';
import { loadCalendar } from '../calendar';
import { migrate } from '../migrations';
import {
  addOuting,
  addRecordedOuting,
  allOutings,
  deleteOuting,
  getOuting,
  getAutoPause,
  getOutingVoice,
  getSplitAlerts,
  getSport,
  getTrack,
  getWeekGoal,
  lastOutings,
  listOutings,
  saveAutoPause,
  saveSplitAlerts,
  saveSport,
  saveWeekGoal,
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
    await updateOuting(db, id, 'running', run('2026-12-19', 5200));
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

describe('salidas con GPS', () => {
  const recorded = {
    durationSec: 600,
    distanceM: 1800,
    climbM: 42,
    path: [
      [
        { sec: 0, m: 0, lat: 4.65, lon: -74.05 },
        { sec: 300, m: 900, lat: 4.658, lon: -74.05 },
      ],
      [
        { sec: 300, m: 900, lat: 4.659, lon: -74.05 },
        { sec: 600, m: 1800, lat: 4.667, lon: -74.05 },
      ],
    ],
  };

  it('guarda la salida con su recorrido, y las de a mano no tienen', async () => {
    const db = await fresh();
    const byHand = await addOuting(db, 'ciclismo', run('2026-12-19'));
    const id = await addRecordedOuting(db, 'ciclismo', '2026-12-20', recorded);
    expect(await getOuting(db, id)).toMatchObject({ distanceM: 1800, durationSec: 600, climbM: 42, hasPath: true });
    const track = await getTrack(db, id);
    expect(track).toMatchObject({ climbM: 42 });
    expect(track!.path.map((s) => s.map((p) => p.m))).toEqual([
      [0, 900],
      [900, 1800],
    ]);
    expect(await getOuting(db, byHand)).toMatchObject({ hasPath: false });
    expect(await getTrack(db, byHand)).toBeNull();
    expect((await allOutings(db, 'ciclismo')).map((o) => o.hasPath)).toEqual([false, true]);
  });

  it('al corregirla conserva el recorrido y al borrarla se va con ella', async () => {
    const db = await fresh();
    const id = await addRecordedOuting(db, 'ciclismo', '2026-12-20', recorded);
    await updateOuting(db, id, 'ciclismo', { date: '2026-12-20', durationSec: 600, distanceM: 2000, climbM: 50 });
    expect((await getTrack(db, id))!.climbM).toBe(42);
    await deleteOuting(db, id);
    expect(await getTrack(db, id)).toBeNull();
    expect(await db.getAllAsync('SELECT * FROM outing_track')).toEqual([]);
  });

  it('se pasa a otro deporte con su recorrido', async () => {
    const db = await fresh();
    const id = await addRecordedOuting(db, 'running', '2026-12-20', { ...recorded, climbM: null });
    const { date, durationSec, distanceM, climbM } = (await getOuting(db, id))!;
    await updateOuting(db, id, 'caminata', { date, durationSec, distanceM, climbM });
    expect(await allOutings(db, 'running')).toEqual([]);
    expect(await allOutings(db, 'caminata')).toMatchObject([{ id, distanceM: 1800, durationSec: 600, hasPath: true }]);
    expect((await getTrack(db, id))!.path).toHaveLength(2);
  });

  it('la copia lleva el recorrido y la meta', async () => {
    const db = await fresh();
    const id = await addRecordedOuting(db, 'running', '2026-12-20', { ...recorded, climbM: null });
    await saveWeekGoal(db, 'running', 20000);
    const copy = await exportData(db, '2026-12-20T10:00:00.000Z');
    const other = await fresh();
    await importData(other, copy, '2026-12-21T10:00:00.000Z');
    expect(await getTrack(other, id)).toEqual(await getTrack(db, id));
    expect(await getWeekGoal(other, 'running')).toBe(20000);
  });

  it('cada deporte tiene su meta, y se quita', async () => {
    const db = await fresh();
    expect(await getWeekGoal(db, 'running')).toBeNull();
    await saveWeekGoal(db, 'running', 15500);
    expect(await getWeekGoal(db, 'running')).toBe(15500);
    expect(await getWeekGoal(db, 'ciclismo')).toBeNull();
    await saveWeekGoal(db, 'running', null);
    expect(await getWeekGoal(db, 'running')).toBeNull();
  });

  it('el aviso de cada kilómetro viene prendido', async () => {
    const db = await fresh();
    expect(await getSplitAlerts(db)).toBe(true);
    await saveSplitAlerts(db, false);
    expect(await getSplitAlerts(db)).toBe(false);
  });

  it('la voz y la pausa automática vienen apagadas, y la pausa es de cada deporte', async () => {
    const db = await fresh();
    expect(await getOutingVoice(db)).toBe(false);
    await saveAutoPause(db, 'ciclismo', true);
    expect(await getAutoPause(db, 'ciclismo')).toBe(true);
    expect(await getAutoPause(db, 'running')).toBe(false);
  });
});
