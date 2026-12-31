/// <reference types="node" />
// La copia automática en iPhone: la carpeta que se eligió, qué archivos son de esta app y cuáles se borran.
import { getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { getAutoFiles, getAutoFolder } from '@/db/auto-folder';
import { exportData, getBackupStatus, importData } from '@/db/backup';
import { migrate } from '@/db/migrations';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { es } from '@/i18n/es';

import { runAutoBackup } from '../auto-backup';
import { CAN_AUTO_BACKUP, autoEraser, chooseAutoFolder, folderPath, saveAuto } from '../auto-place';

/** Lo que hay en cada carpeta, por su permiso. */
const mockDisk: Record<string, Record<string, string>> = {};
let mockPick: object | null = null;
let mockStuck = false;
jest.mock('../../../modules/downloads', () => ({ Downloads: null }));
jest.mock('../../../modules/copy-folder', () => {
  const at = (bookmark: string) => {
    if (!mockDisk[bookmark]) throw new Error('gone');
    return mockDisk[bookmark];
  };
  return {
    CopyFolder: {
      pick: async () => mockPick,
      list: async (b: string) => ({ names: Object.keys(at(b)), bookmark: b }),
      write: async (b: string, name: string, text: string) => void (at(b)[name] = text),
      remove: async (b: string, names: string[]) => {
        if (mockStuck) throw new Error('no se dejó');
        for (const n of names) delete at(b)[n];
      },
      rest: () => undefined,
    },
  };
});
jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  return {
    CryptoDigestAlgorithm: { SHA256: 'sha256' },
    randomUUID: () => crypto.randomUUID(),
    digestStringAsync: async (_: string, text: string) => crypto.createHash('sha256').update(text).digest('hex'),
  };
});

const NOW = '2026-12-20T15:00:00.000Z';
const day = (n: number, more = '') => `fortka-auto-2026-12-${n}${more}.json`;
const folder = (id: string, more: object = {}) => ({
  bookmark: id,
  name: 'Copias',
  path: `/${id}`,
  cloud: false,
  root: false,
  ...more,
});

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  mockPick = folder('a');
  await chooseAutoFolder(db);
  return db;
}

beforeEach(() => {
  for (const id of Object.keys(mockDisk)) delete mockDisk[id];
  mockDisk.a = {};
  mockDisk.b = {};
  mockStuck = false;
});

test('se ofrece en iPhone, y cancelar la lista de carpetas no cambia nada', async () => {
  expect(CAN_AUTO_BACKUP).toBe(true);
  const db = await fresh();
  mockPick = null;
  expect(await chooseAutoFolder(db)).toBe(false);
  expect((await getAutoFolder(db))?.bookmark).toBe('a');
});

test('quedan las de los últimos 5 días, y lo que no guardó esta app no se toca', async () => {
  mockDisk.a = { [day(1)]: 'de otro iPhone', 'notas.txt': 'x' };
  const db = await fresh();
  for (let n = 10; n <= 16; n++) await saveAuto(db, day(n), `${n}`, 5);
  const kept = [12, 13, 14, 15, 16].map((n) => day(n));
  expect(Object.keys(mockDisk.a).sort()).toEqual([day(1), ...kept, 'notas.txt'].sort());
  expect((await getAutoFiles(db)).sort()).toEqual(kept);
});

test('la del mismo día se reemplaza, salvo si es de otro iPhone', async () => {
  mockDisk.a = { [day(20)]: 'de otro iPhone' };
  const db = await fresh();
  await saveAuto(db, day(20), 'mía', 5);
  await saveAuto(db, day(20), 'mía otra vez', 5);
  expect(mockDisk.a).toEqual({ [day(20)]: 'de otro iPhone', [day(20, '-2')]: 'mía otra vez' });
});

test('recién puesta la contraseña solo queda la nueva; si no se pueden borrar las abiertas, falla', async () => {
  const db = await fresh();
  await saveAuto(db, day(18), 'abierta', 5);
  mockStuck = true;
  await expect(saveAuto(db, day(19), 'cerrada', 0)).rejects.toThrow('no se dejó');
  mockStuck = false;
  await saveAuto(db, day(19), 'cerrada', 0);
  expect(mockDisk.a).toEqual({ [day(19)]: 'cerrada' });
});

test('una vieja que no se pudo borrar no daña la copia, y se borra la próxima vez', async () => {
  const db = await fresh();
  for (let n = 10; n <= 14; n++) await saveAuto(db, day(n), 'x', 5);
  mockStuck = true;
  await saveAuto(db, day(15), 'x', 5);
  expect(Object.keys(mockDisk.a)).toHaveLength(6);
  mockStuck = false;
  await saveAuto(db, day(16), 'x', 5);
  expect(Object.keys(mockDisk.a).sort()).toEqual([12, 13, 14, 15, 16].map((n) => day(n)));
});

test('en otra carpeta empieza de nuevo; si es la misma, sigue conociendo las suyas', async () => {
  const db = await fresh();
  await saveAuto(db, day(10), 'x', 5);
  mockPick = folder('a');
  await chooseAutoFolder(db);
  expect(await getAutoFiles(db)).toEqual([day(10)]);
  mockPick = folder('b');
  await chooseAutoFolder(db);
  expect(await getAutoFiles(db)).toEqual([]);
  await saveAuto(db, day(11), 'x', 0);
  expect([mockDisk.a, mockDisk.b]).toEqual([{ [day(10)]: 'x' }, { [day(11)]: 'x' }]);
});

test('si la carpeta ya no está lo dice, y se arregla eligiendo otra', async () => {
  const db = await fresh();
  await setAutoBackup(db, true, NOW);
  delete mockDisk.a;
  await runAutoBackup(db);
  expect((await getAutoBackup(db)).failed).toBe(true);
  mockPick = folder('b');
  await chooseAutoFolder(db);
  await setAutoBackup(db, true, NOW);
  await runAutoBackup(db);
  expect((await getAutoBackup(db)).failed).toBe(false);
  expect(Object.keys(mockDisk.b)).toHaveLength(1);
});

test('la carpeta no va en una copia ni la cambia importar una', async () => {
  const other = await fresh();
  await saveAuto(other, day(10), 'x', 5);
  const copy = await exportData(other, NOW);
  expect(JSON.stringify(copy)).not.toContain('backup_auto_fo');
  expect(JSON.stringify(copy)).not.toContain('backup_auto_files');
  mockPick = folder('b');
  const db = openTestDatabase();
  await migrate(db);
  await chooseAutoFolder(db);
  await importData(db, copy, NOW);
  expect((await getAutoFolder(db))?.bookmark).toBe('b');
});

test('en iCloud Drive ya está fuera del celular: no recuerda guardar otra', async () => {
  for (const cloud of [false, true]) {
    const db = await fresh();
    mockPick = folder('b', { cloud });
    await chooseAutoFolder(db);
    await setAutoBackup(db, true, NOW);
    await runAutoBackup(db);
    await db.runAsync(
      `INSERT INTO outing (id, sport, date, duration_sec, distance_m, created_at) VALUES ('s', 'running', '2026-12-20', 60, 100, ?)`,
      new Date().toISOString(),
    );
    expect((await getBackupStatus(db, '2027-01-25')).remind).toBe(!cloud);
  }
});

test('borrar todo se lleva solo las suyas, o dice dónde quedaron', async () => {
  mockDisk.a = { 'notas.txt': 'x' };
  const db = await fresh();
  await saveAuto(db, day(10), 'x', 5);
  const erase = await autoEraser(db, es);
  // La lista está en la base, que se vacía antes.
  await db.runAsync('DELETE FROM setting');
  mockStuck = true;
  expect(await erase()).toBe('Copias > Fortka');
  mockStuck = false;
  expect(await erase()).toBeNull();
  expect(mockDisk.a).toEqual({ 'notas.txt': 'x' });
});

test('el nombre de la carpeta se entiende', () => {
  const at = (more: object) => folderPath(folder('a', more), es);
  expect(at({})).toBe('Copias > Fortka');
  expect(at({ name: 'Fortka' })).toBe('Fortka');
  expect(at({ name: 'com~apple~CloudDocs', root: true, cloud: true })).toBe('iCloud Drive > Fortka');
  expect(at({ name: 'File Provider Storage', root: true })).toBe('En mi iPhone > Fortka');
});
