/// <reference types="node" />
import { createDecipheriv, pbkdf2Sync } from 'node:crypto';

import { getAutoBackup, setAutoBackup } from '@/db/auto-backup';
import { exportData, importData, undoImport } from '@/db/backup';
import { getLock } from '@/db/backup-lock';
import { migrate } from '@/db/migrations';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { parseBackup } from '@/domain/backup';
import { readLocked } from '@/domain/locked-backup';
import { es } from '@/i18n/es';

import { runAutoBackup } from '../auto-backup';
import { backupText, lockedCopy, openLocked, setPassword, stopLocking } from '../backup-lock';

const mockSave = jest.fn(async (name: string, _text: string, _keep: number) => name);
jest.mock('../../../modules/downloads', () => ({
  Downloads: { saveAuto: (name: string, text: string, keep: number) => mockSave(name, text, keep) },
}));
// Las funciones de verdad, con las de Node en lugar de las del celular.
jest.mock('../../../modules/password-key', () => {
  const crypto = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  return {
    PasswordKey: {
      derive: async (password: string, salt: string, rounds: number) =>
        crypto.pbkdf2Sync(password, Buffer.from(salt, 'base64'), rounds, 32, 'sha256').toString('hex'),
    },
  };
});
jest.mock('expo-crypto', () => {
  const crypto = jest.requireActual<typeof import('node:crypto')>('node:crypto');
  const { subtle } = crypto.webcrypto;
  return {
    CryptoDigestAlgorithm: { SHA256: 'sha256' },
    randomUUID: () => crypto.randomUUID(),
    digestStringAsync: async (_: string, text: string) => crypto.createHash('sha256').update(text).digest('hex'),
    getRandomBytes: (n: number) => new Uint8Array(crypto.randomBytes(n)),
    AESEncryptionKey: {
      import: (hex: string) =>
        subtle.importKey('raw', Buffer.from(hex, 'hex'), 'AES-GCM', false, ['encrypt', 'decrypt']),
    },
    AESSealedData: { fromCombined: (text: string) => Buffer.from(text, 'base64') },
    aesEncryptAsync: async (bytes: Uint8Array, key: CryptoKey) => {
      const iv = crypto.randomBytes(12);
      const sealed = Buffer.from(
        await subtle.encrypt({ name: 'AES-GCM', iv: new Uint8Array(iv) }, key as never, new Uint8Array(bytes)),
      );
      return { combined: async () => Buffer.concat([iv, sealed]).toString('base64') };
    },
    aesDecryptAsync: async (all: Buffer, key: CryptoKey) =>
      new Uint8Array(
        await subtle.decrypt(
          { name: 'AES-GCM', iv: new Uint8Array(all.subarray(0, 12)) },
          key as never,
          new Uint8Array(all.subarray(12)),
        ),
      ),
  };
});

const NOW = '2026-12-30T15:00:00.000Z';
const PASSWORD = 'cañón y perro azul';

async function fresh() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const closed = (text: string) => {
  const file = readLocked(text);
  if (!file || typeof file === 'string') throw new Error('no está cerrada');
  return file;
};

beforeEach(() => mockSave.mockClear());

it('sin contraseña la copia sale como siempre', async () => {
  const db = await fresh();
  const { text, locked } = await backupText(db, await exportData(db, NOW));
  expect(locked).toBe(false);
  expect(lockedCopy(text, es)).toBeNull();
  expect(parseBackup(text, 99, es).ok).toBe(true);
});

it('con contraseña no se lee nada de adentro, y solo se abre con ella', async () => {
  const db = await fresh();
  await setPassword(db, PASSWORD, ' la mascota ');
  const data = await exportData(db, NOW);
  const { text, locked } = await backupText(db, data);
  expect(locked).toBe(true);
  expect(text).not.toMatch(/press|tables|exercise/);
  const file = closed(text);
  expect(file.hint).toBe('la mascota');
  expect(await openLocked(file, 'cañón y perro azu')).toBeNull();
  expect(await openLocked(file, `${PASSWORD} `)).toBe(JSON.stringify(data));

  // Un archivo tocado no se abre a medias.
  const bytes = Buffer.from(file.data, 'base64');
  bytes[bytes.length >> 1] ^= 1;
  expect(await openLocked({ ...file, data: bytes.toString('base64') }, PASSWORD)).toBeNull();
  // Dos copias iguales no se parecen.
  expect(closed((await backupText(db, data)).text).data).not.toBe(file.data);
});

it('se puede abrir sin la app, con lo que dice el archivo', async () => {
  const db = await fresh();
  await setPassword(db, PASSWORD, '');
  const { salt, rounds, data } = closed((await backupText(db, await exportData(db, NOW))).text);
  const key = pbkdf2Sync(encodeURIComponent(PASSWORD), Buffer.from(salt, 'base64'), rounds, 32, 'sha256');
  const all = Buffer.from(data, 'base64');
  const aes = createDecipheriv('aes-256-gcm', key, all.subarray(0, 12)).setAuthTag(all.subarray(-16));
  const text = Buffer.concat([aes.update(all.subarray(12, -16)), aes.final()]).toString();
  expect(parseBackup(text, 99, es).ok).toBe(true);
});

it('la llave nunca va en una copia, y al importar o deshacer se queda la de este celular', async () => {
  const db = await fresh();
  await setPassword(db, PASSWORD, '');
  const mine = await getLock(db);
  const copy = await exportData(db, NOW);
  expect(JSON.stringify(copy)).not.toContain(mine!.key);
  expect(JSON.stringify(copy)).not.toContain('backup_lock');

  const other = await fresh();
  await importData(other, copy, NOW);
  expect(await getLock(other)).toBeNull();
  await importData(db, await exportData(other, NOW), NOW);
  expect(await getLock(db)).toEqual(mine);
  await undoImport(db);
  expect(await getLock(db)).toEqual(mine);
  // Ni aunque alguien meta una llave suya en el archivo.
  const trap = { ...copy, tables: { ...copy.tables, setting: [{ key: 'backup_lock', value: '{"key":"suya"}' }] } };
  await importData(other, trap, NOW);
  expect(await getLock(other)).toBeNull();
});

it('al ponerla guarda una automática cerrada y borra las de antes solo si se pudo guardar', async () => {
  const db = await fresh();
  await setAutoBackup(db, true, NOW);
  await runAutoBackup(db);
  expect(mockSave.mock.calls[0][2]).toBe(5);

  await setPassword(db, PASSWORD, '');
  mockSave.mockRejectedValueOnce(new Error('sin espacio'));
  await runAutoBackup(db);
  expect((await getAutoBackup(db)).failed).toBe(true);
  await runAutoBackup(db);
  const [, text, keep] = mockSave.mock.calls[2];
  expect(readLocked(text)).not.toBeNull();
  expect(keep).toBe(0);
  // Sin cambios no guarda más, y las siguientes conservan 5 días.
  await runAutoBackup(db);
  expect(mockSave).toHaveBeenCalledTimes(3);
  await setPassword(db, 'otra contraseña', '');
  await runAutoBackup(db);
  expect(mockSave.mock.calls[3][2]).toBe(5);

  await stopLocking(db);
  await runAutoBackup(db);
  expect(readLocked(mockSave.mock.calls[4][1])).toBeNull();
});
