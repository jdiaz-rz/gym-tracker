/// <reference types="node" />
import { Directory } from 'expo-file-system';
import { Platform } from 'react-native';

import { migrate } from '@/db/migrations';
import { getSetting } from '@/db/settings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { parseBackup } from '@/domain/backup';
import { texts } from '@/i18n';
import { exportBackup, savedFolder } from '@/ui/backup-files';

import { Downloads } from '../../../modules/downloads';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-file-system', () => ({ Directory: { pickDirectoryAsync: jest.fn() }, File: {}, Paths: {} }));
jest.mock('../../../modules/downloads', () => ({ Downloads: { available: true, save: jest.fn() } }));

const save = jest.mocked(Downloads!.save);

describe('guardar la copia en Descargas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.replaceProperty(Platform, 'OS', 'android');
  });

  it('guarda sin pedir carpeta, dice el nombre con el que quedó y anota la copia', async () => {
    const db = openTestDatabase();
    const version = await migrate(db).then(() => db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'));
    save.mockImplementation(async (name) => name.replace('.json', ' (1).json'));

    const done = await exportBackup(db, 'device');

    expect(done?.folder).toBe('Descargas');
    expect(done?.name).toMatch(/ \(1\)\.json$/);
    expect(Directory.pickDirectoryAsync).not.toHaveBeenCalled();
    expect(await savedFolder(db)).toBeNull();
    expect(await getSetting(db, 'backup_last')).not.toBeNull();
    // Lo guardado se puede importar de vuelta.
    const [, mime, text] = save.mock.calls[0];
    expect(mime).toBe('application/json');
    expect(parseBackup(text, version!.user_version, texts()).ok).toBe(true);
  });

  it('si falla, no la anota como hecha', async () => {
    const db = openTestDatabase();
    await migrate(db);
    save.mockRejectedValue(new Error('sin espacio'));

    await expect(exportBackup(db, 'device')).rejects.toThrow('sin espacio');
    expect(await getSetting(db, 'backup_last')).toBeNull();
  });
});
