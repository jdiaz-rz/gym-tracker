/// <reference types="node" />
import { AppState, type AppStateStatus } from 'react-native';

import { recoverFrom3D } from '@/db/machine-3d';
import { migrate } from '@/db/migrations';
import { openTestDatabase } from '@/db/testing/node-sqlite';

import { settle3D, watch3D } from '../guard-3d';

const flush = () => new Promise((done) => setImmediate(done));
let change: (state: AppStateStatus) => void = () => {};

beforeAll(() => {
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    change = listener as typeof change;
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
});

async function start() {
  const db = openTestDatabase();
  await migrate(db);
  await watch3D(db);
  return db;
}

it('si la app se cierra sola mientras dibuja, el 3D se apaga', async () => {
  expect(await recoverFrom3D(await start())).toBe(true);
});

it('si la persona sale y la cierra, no', async () => {
  const db = await start();
  change('background');
  await flush();
  expect(await recoverFrom3D(db)).toBe(false);
});

it('al volver a la app se sigue vigilando', async () => {
  const db = await start();
  change('background');
  change('active');
  await flush();
  expect(await recoverFrom3D(db)).toBe(true);
});

it('cuando ya se dibujó bien, entrar y salir no vuelve a anotarlo', async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate'] });
  const db = await start();
  settle3D(db);
  jest.advanceTimersByTime(2000);
  change('active');
  await flush();
  expect(await recoverFrom3D(db)).toBe(false);
  jest.useRealTimers();
});
