import { AppState } from 'react-native';

import { createPhotoLock } from '../use-photo-lock';

let mockLevel = 3;
let mockSuccess = true;
const mockHidden: boolean[] = [];
jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0 },
  getEnrolledLevelAsync: async () => mockLevel,
  authenticateAsync: async () => ({ success: mockSuccess }),
}));
jest.mock('expo-router', () => ({}));
let mockIphone = false;
jest.mock('@/i18n/device', () => ({
  get IPHONE() {
    return mockIphone;
  },
}));
jest.mock('../../../modules/private-screen', () => ({
  PrivateScreen: { hide: async (on: boolean) => void mockHidden.push(on) },
}));

async function start() {
  let app: (s: string) => void = () => undefined;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, fn: typeof app) => {
    app = fn;
    return { remove: () => undefined };
  }) as never);
  const lock = createPhotoLock();
  const stop = lock.subscribe(() => undefined);
  await new Promise((r) => setImmediate(r));
  return { lock, stop, app: (s: string) => app(s) };
}

beforeEach(() => {
  mockLevel = 3;
  mockSuccess = true;
  mockHidden.length = 0;
});

it('empieza cerrado, se abre con la huella o el PIN y se cierra al salir de la app', async () => {
  const { lock, app, stop } = await start();
  expect(lock.get()).toEqual({ lockable: true, open: false, covered: false });
  mockSuccess = false;
  await lock.unlock();
  expect(lock.get().open).toBe(false);
  mockSuccess = true;
  await lock.unlock();
  expect(lock.get().open).toBe(true);
  app('background');
  expect(lock.get().open).toBe(false);
  await lock.unlock();
  stop();
  expect(lock.get().open).toBe(false);
});

it('no sale en capturas mientras se ve, y al abrir otra pantalla encima se cierra y las demás sí salen', async () => {
  const { lock } = await start();
  const covered = lock.shown();
  expect(mockHidden).toEqual([true]);
  await lock.unlock();
  covered();
  expect(lock.get().open).toBe(false);
  expect(mockHidden).toEqual([true, false]);
});

it('con la cámara abierta sigue abierto, salvo que tarde mucho', async () => {
  const { lock, app } = await start();
  await lock.unlock();
  const clock = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
  let done!: () => void;
  const picking = lock.whilePicking(() => new Promise<void>((r) => (done = r)));
  app('background');
  clock.mockReturnValue(1_060_000);
  app('active');
  expect(lock.get().open).toBe(true);
  app('background');
  clock.mockReturnValue(1_300_000);
  app('active');
  expect(lock.get().open).toBe(false);
  done();
  await picking;
  clock.mockRestore();
});

it('sin huella ni PIN en el celular lo dice, para advertirlo', async () => {
  mockLevel = 0;
  const { lock } = await start();
  expect(lock.get().lockable).toBe(false);
});

it('en iPhone se tapa apenas se empieza a cambiar de app, aunque siga abierto, y se destapa al volver', async () => {
  mockIphone = true;
  const { lock, app } = await start();
  await lock.unlock();
  app('inactive');
  expect(lock.get()).toMatchObject({ open: true, covered: true });
  app('active');
  expect(lock.get()).toMatchObject({ open: true, covered: false });
  mockIphone = false;
});
