import { shrinkTaken } from '../photo-files';

const mockDeleted: string[] = [];
const mockSizes: unknown[] = [];
let mockFails = false;
jest.mock('expo-file-system', () => ({
  File: function (uri: string) {
    return { delete: () => mockDeleted.push(uri) };
  },
}));
jest.mock('expo-image-picker', () => ({}));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: {
    manipulate: () => ({
      resize: (size: unknown) => mockSizes.push(size),
      renderAsync: async () => {
        if (mockFails) throw new Error('sin memoria');
        return { saveAsync: async () => ({ base64: 'abc', uri: 'file:///data/cache/ImageManipulator/b.jpg' }) };
      },
    }),
  },
}));

const TAKEN = { uri: 'file:///data/cache/Camera/a.jpg', width: 3000, height: 4000 };

beforeEach(() => {
  mockDeleted.length = 0;
  mockSizes.length = 0;
  mockFails = false;
});

test('la foto tomada con la cámara de la app se achica y no deja copias en los temporales', async () => {
  expect(await shrinkTaken(TAKEN)).toBe('abc');
  expect(mockSizes).toEqual([{ height: 1600 }]);
  expect(mockDeleted).toEqual(['file:///data/cache/ImageManipulator/b.jpg', TAKEN.uri]);
});

test('si no se pudo achicar, la original tampoco se queda', async () => {
  mockFails = true;
  await expect(shrinkTaken(TAKEN)).rejects.toThrow('sin memoria');
  expect(mockDeleted).toEqual([TAKEN.uri]);
});
