/// <reference types="node" />
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

import { migrate } from '@/db/migrations';
import { getSetting } from '@/db/settings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import { parseBackup } from '@/domain/backup';
import { texts } from '@/i18n';
import { SHARING_MS, exportBackup, forgetSharedCopies, savedFolder } from '@/ui/backup-files';

import { Downloads } from '../../../modules/downloads';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-file-system', () => ({
  Directory: { pickDirectoryAsync: jest.fn() },
  File: class {
    data: [string, number, string[]];
    constructor(...data: [string, number, string[]]) {
      this.data = data;
    }
    get name() {
      return this.data[0];
    }
    info = () => ({ modificationTime: this.data[1] });
    delete = () => this.data[2].push(this.data[0]);
  },
  Paths: { cache: { list: jest.fn() } },
}));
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

it('al abrir borra lo que quedó de compartir hace rato, y nada más', () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const gone: string[] = [];
  const TempFile = File as unknown as new (name: string, at: number, gone: string[]) => File;
  const old = Date.now() - SHARING_MS - 1;
  const files = [
    new TempFile('fortka-copia-2026-12-20.json', old, gone),
    new TempFile('fortka-copia-2026-12-21.json', Date.now(), gone),
    new TempFile('fortka.png', old, gone),
    new TempFile('otra-cosa.json', old, gone),
  ];
  jest.mocked(Paths.cache.list).mockReturnValue(files);
  forgetSharedCopies(SHARING_MS);
  expect(gone).toEqual(['fortka-copia-2026-12-20.json', 'fortka.png']);
});
