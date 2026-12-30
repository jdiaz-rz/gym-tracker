import { Platform } from 'react-native';

import { takeSharedRoute } from '@/ui/route-file';

const mockShared = jest.fn();
const mockClear = jest.fn();
const mockOpened = jest.fn();
jest.mock('expo-sharing', () => ({
  getResolvedSharedPayloadsAsync: () => mockShared(),
  clearSharedPayloads: () => mockClear(),
}));
jest.mock('expo-document-picker', () => ({}));
jest.mock('@/ui/backup-files', () => ({ DOWNLOADS_URI: '' }));
jest.mock('expo-file-system', () => ({
  File: class {
    size = 10;
    constructor(uri: string) {
      mockOpened(uri);
    }
    text = async () => 'no es un recorrido';
  },
}));

const TEXT = { value: 'Mi caminata', shareType: 'text', contentUri: null };
const FILE = { value: 'content://x', shareType: 'file', contentUri: 'file:///cache/a.gpx' };

beforeEach(() => {
  jest.clearAllMocks();
  jest.replaceProperty(Platform, 'OS', 'android');
});
afterEach(() => jest.restoreAllMocks());

test('si la otra app manda un texto junto con el archivo, se lee el archivo', async () => {
  mockShared.mockResolvedValue([TEXT, FILE]);
  await takeSharedRoute();
  expect(mockOpened.mock.calls).toEqual([['file:///cache/a.gpx']]);
  expect(mockClear).toHaveBeenCalledTimes(1);
});

test('si solo manda un texto, no hay recorrido', async () => {
  mockShared.mockResolvedValue([TEXT]);
  expect(await takeSharedRoute()).toBeNull();
  expect(mockOpened).not.toHaveBeenCalled();
  expect(mockClear).toHaveBeenCalledTimes(1);
});
