/// <reference types="node" />
import { exportData, importData, undoImport } from '../backup';
import { migrate } from '../migrations';
import {
  deleteBodyWeight,
  deleteProfile,
  getProfile,
  listBodyWeights,
  logBodyWeight,
  setBirthDate,
  setBodyUnit,
  setGoal,
  setLevel,
  setSex,
} from '../profile';
import { getSetting, setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const EMPTY = { goal: null, level: null, sex: null, birthDate: null, unit: 'kg', weight: null };

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

async function fill(db: Awaited<ReturnType<typeof setup>>) {
  await setGoal(db, 'musculo');
  await setLevel(db, 'intermedio');
  await setSex(db, 'hombre');
  await setBirthDate(db, '1998-03-05');
  await setBodyUnit(db, 'lb');
  await logBodyWeight(db, '2026-12-21', 72);
}

describe('perfil', () => {
  it('empieza vacío; un peso por fecha, corregible y borrable', async () => {
    const db = await setup();
    expect(await getProfile(db)).toEqual(EMPTY);
    await logBodyWeight(db, '2026-12-21', 72);
    await logBodyWeight(db, '2026-12-14', 73);
    await logBodyWeight(db, '2026-12-21', 71.5);
    expect(await listBodyWeights(db)).toEqual([
      { date: '2026-12-14', kg: 73 },
      { date: '2026-12-21', kg: 71.5 },
    ]);
    await deleteBodyWeight(db, '2026-12-21');
    expect((await getProfile(db)).weight).toEqual({ date: '2026-12-14', kg: 73 });
  });

  it('objetivo y nivel se pueden quitar', async () => {
    const db = await setup();
    await fill(db);
    expect(await getProfile(db)).toMatchObject({ goal: 'musculo', level: 'intermedio', unit: 'lb' });
    await setGoal(db, null);
    expect((await getProfile(db)).goal).toBeNull();
  });

  it('guardar o quitar la fecha borra el año que se guardaba antes', async () => {
    const db = await setup();
    for (const date of ['1998-03-05', null]) {
      await setSetting(db, 'profile_birth_year', '1998');
      await setBirthDate(db, date);
      expect(await getSetting(db, 'profile_birth_year')).toBeNull();
      expect((await getProfile(db)).birthDate).toBe(date);
    }
  });

  it('va en la copia, y borrarlo también lo saca de "Deshacer importación"', async () => {
    const db = await setup();
    await fill(db);
    const backup = await exportData(db, '2026-12-21T12:00:00.000Z');
    expect(backup.tables.body_weight).toHaveLength(1);
    await importData(db, backup, '2026-12-21T13:00:00.000Z');
    expect((await getProfile(db)).weight?.kg).toBe(72);
    await deleteProfile(db);
    expect(await getProfile(db)).toEqual(EMPTY);
    expect(await undoImport(db)).toBe(true);
    expect(await getProfile(db)).toEqual(EMPTY);
  });
});
