/// <reference types="node" />
import { levelOf, pointsOf } from '@/domain/level';

import { getTint, isLevelShown, loadGains, saveTint } from '../level';
import { migrate } from '../migrations';
import { addOuting } from '../outings';
import { saveStreakGoal } from '../streak';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TODAY = '2026-11-08';
const walk = (date: string, km: number) => ({ date, durationSec: 1800, distanceM: km * 1000, climbM: null });

it('sale de lo que ya estaba anotado, sin haber ido nunca al gimnasio', async () => {
  const db = openTestDatabase();
  await migrate(db);
  expect(await loadGains(db, TODAY)).toEqual([]);
  await saveStreakGoal(db, 3, TODAY);
  await addOuting(db, 'caminata', walk('2026-11-02', 4));
  await addOuting(db, 'caminata', walk('2026-11-02', 2));
  await addOuting(db, 'running', walk('2026-11-03', 5));
  await addOuting(db, 'caminata', walk('2026-11-05', 5));
  const gains = await loadGains(db, TODAY);
  // Tres días, la meta de la semana y los 10 km caminando.
  expect(gains.map((g) => g.kind).sort()).toEqual(['logro', 'salida', 'salida', 'salida', 'semana']);
  expect(levelOf(pointsOf(gains)).level).toBe(2);
});

it('se muestra mientras no se oculte, y un color que no existe es el rojo', async () => {
  const db = openTestDatabase();
  await migrate(db);
  expect(await isLevelShown(db)).toBe(true);
  expect(await getTint(db)).toBeNull();
  await saveTint(db, 'azul');
  expect(await getTint(db)).toBe('azul');
  await db.runAsync(`UPDATE setting SET value = 'fucsia' WHERE key = 'body_tint'`);
  expect(await getTint(db)).toBeNull();
});
