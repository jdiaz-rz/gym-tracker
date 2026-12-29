/// <reference types="node" />
import type { SQLiteDatabase } from 'expo-sqlite';

import { parseBackup } from '@/domain/backup';
import { es } from '@/i18n/es';

import { exportData, importData, schemaVersion, undoImport } from '../backup';
import {
  acceptBodyLog,
  deleteMeasure,
  eraseBodyLog,
  getBodyConsent,
  getBodyLog,
  leaveBodyLog,
  listMeasures,
  logMeasures,
  setMeasureKinds,
} from '../body-log';
import { addPhoto, countPhotos, deletePhoto, exportPhotos, importPhotos, listPhotos, readPhoto } from '../body-photos';
import { migrate } from '../migrations';
import { setBirthDate } from '../profile';
import { openTestDatabase } from '../testing/node-sqlite';

let mockPhotos: SQLiteDatabase;
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: async () => mockPhotos }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
mockPhotos = openTestDatabase();

const TODAY = '2026-12-28';
const NOW = '2026-12-28T12:00:00.000Z';

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  await setBirthDate(db, '2000-01-01');
  return db;
}

it('viene apagado; al aceptar queda la fecha y la versión, y solo sirve a mayores de edad', async () => {
  const db = await fresh();
  expect((await getBodyLog(db, TODAY)).on).toBe(false);
  await acceptBodyLog(db, NOW);
  expect(await getBodyConsent(db)).toEqual({ version: 1, at: NOW, until: null });
  expect((await getBodyLog(db, TODAY)).on).toBe(true);
  await setBirthDate(db, null);
  expect((await getBodyLog(db, TODAY)).on).toBe(false);
  await leaveBodyLog(db, '2026-12-29T12:00:00.000Z');
  expect((await getBodyConsent(db))!.until).toBe('2026-12-29T12:00:00.000Z');
});

it('las medidas se anotan, se corrigen el mismo día y se borran de a una', async () => {
  const db = await fresh();
  await setMeasureKinds(db, ['brazo', 'cintura']);
  expect((await getBodyLog(db, TODAY)).kinds).toEqual(['cintura', 'brazo']);
  await logMeasures(db, '2026-11-01', [{ kind: 'cintura', cm: 84 }]);
  await logMeasures(db, TODAY, [
    { kind: 'cintura', cm: 83 },
    { kind: 'brazo', cm: 35 },
  ]);
  await logMeasures(db, TODAY, [{ kind: 'cintura', cm: 82.5 }]);
  expect((await listMeasures(db)).cintura).toEqual([
    { date: '2026-11-01', cm: 84 },
    { date: TODAY, cm: 82.5 },
  ]);
  await deleteMeasure(db, 'cintura', TODAY);
  expect((await listMeasures(db)).cintura).toHaveLength(1);
  expect((await listMeasures(db)).brazo).toHaveLength(1);
});

it('la copia lleva las medidas pero no las fotos, y las que se marcan se suman a las que hay', async () => {
  const db = await fresh();
  await logMeasures(db, TODAY, [{ kind: 'cintura', cm: 83 }]);
  await addPhoto(TODAY, 'frente', 'FOTO1');
  await addPhoto(TODAY, 'frente', 'FOTO2');
  expect(await countPhotos()).toBe(1);
  const plain = await exportData(db, NOW);
  expect(plain.tables.body_measure).toHaveLength(1);
  expect(JSON.stringify(plain)).not.toContain('FOTO');

  const full = { ...plain, tables: { ...plain.tables, body_photo: await exportPhotos() } };
  const read = parseBackup(JSON.stringify(full), await schemaVersion(db), es);
  if (!read.ok) throw new Error(read.error);
  const [photo] = await listPhotos();
  await deletePhoto(photo.id);
  await addPhoto('2026-12-01', 'lado', 'OTRA');
  const other = await fresh();
  await importData(other, read.backup, NOW);
  expect((await listMeasures(other)).cintura).toHaveLength(1);
  expect(await importPhotos(read.backup.tables.body_photo!)).toBe(1);
  expect(await importPhotos([{ id: 'x', date: TODAY, pose: 'otra', jpeg: 'MALA', created_at: NOW }])).toBe(0);
  expect(await countPhotos()).toBe(2);
  expect(await readPhoto(photo.id)).toBe('FOTO2');
});

it('borrar todo se lleva medidas y fotos, y deshacer una importación no las devuelve', async () => {
  const db = await fresh();
  await acceptBodyLog(db, NOW);
  await setMeasureKinds(db, ['cintura']);
  await logMeasures(db, TODAY, [{ kind: 'cintura', cm: 83 }]);
  await addPhoto(TODAY, 'lado', 'FOTO');
  await importData(db, await exportData(db, NOW), NOW);
  await eraseBodyLog(db, NOW);
  expect(await countPhotos()).toBe(0);
  await undoImport(db);
  expect((await listMeasures(db)).cintura).toEqual([]);
  expect(await getBodyLog(db, TODAY)).toMatchObject({ on: false, kinds: [] });
});
