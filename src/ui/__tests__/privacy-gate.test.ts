/// <reference types="node" />
import { giveConsent } from '@/db/consent';
import { migrate } from '@/db/migrations';
import { logBodyWeight } from '@/db/profile';
import { openTestDatabase } from '@/db/testing/node-sqlite';

import { askHealth, askingNow, checkConsent } from '../privacy-gate';

jest.mock('expo-sqlite', () => ({}));
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const NOW = '2026-12-21T15:00:00.000Z';
const waitAsking = async () => {
  for (let i = 0; i < 20 && !askingNow(); i++) await Promise.resolve();
  return askingNow()!;
};

it('al abrir pregunta lo que falte, en orden, y se quita al tener todo', async () => {
  const db = openTestDatabase();
  await migrate(db);
  await logBodyWeight(db, '2026-12-21', 70);
  await checkConsent(db);
  expect(askingNow()).toEqual({ id: 'datos' });
  await giveConsent(db, 'datos', NOW);
  await checkConsent(db);
  expect(askingNow()).toEqual({ id: 'salud' });
  await giveConsent(db, 'salud', NOW);
  await checkConsent(db);
  expect(askingNow()).toBeNull();
});

it('antes de guardar algo de salud espera la respuesta, y con el permiso dado no pregunta', async () => {
  const db = openTestDatabase();
  await migrate(db);
  for (const said of [false, true]) {
    const wait = askHealth(db);
    const { id, answer } = await waitAsking();
    expect(id).toBe('salud');
    answer!(said);
    expect(await wait).toBe(said);
    expect(askingNow()).toBeNull();
  }
  await giveConsent(db, 'salud', NOW);
  expect(await askHealth(db)).toBe(true);
  expect(askingNow()).toBeNull();
});
