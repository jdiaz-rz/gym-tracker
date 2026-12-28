import type { SQLiteDatabase } from 'expo-sqlite';

import { exportData, importData } from '@/db/backup';
import { migrate } from '@/db/migrations';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import {
  CONSENT_VERSION,
  acceptWatch,
  countWatchWorkouts,
  getWatchConsent,
  isWatchOn,
  lastWatchWorkouts,
  leaveWatch,
  saveWatchWorkouts,
} from '@/db/watch';
import type { RawWorkout, WatchWorkout } from '@/domain/watch';

import { Watch } from '../../../modules/watch';
import { readWatch } from '../watch-sync';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));
jest.mock('../../../modules/watch', () => ({ Watch: { granted: jest.fn(), read: jest.fn() } }));

const watch = Watch as unknown as { granted: jest.Mock; read: jest.Mock };
const NOW = Date.now();
const HOUR = 60 * 60_000;
const START = NOW - 3 * HOUR;
const raw: RawWorkout = {
  id: 'a',
  origin: 'com.sec.android.app.shealth',
  type: 45,
  startedAt: START,
  endedAt: START + HOUR,
  hasRoute: false,
  avgBpm: 118,
  maxBpm: 156,
  kcal: [[START, START + HOUR, 420]],
  distance: [],
  steps: [],
};

let db: SQLiteDatabase;
beforeEach(async () => {
  db = openTestDatabase();
  await migrate(db);
  watch.granted.mockReset().mockReturnValue(['entrenos', 'pulso']);
  watch.read.mockReset().mockResolvedValue([raw]);
});

it('sin aceptar, o sin permiso, no lee nada', async () => {
  expect(await readWatch(db)).toBe('apagado');
  await acceptWatch(db, '2026-12-27T10:00:00Z');
  expect(await getWatchConsent(db)).toEqual({ version: CONSENT_VERSION, at: '2026-12-27T10:00:00Z', until: null });
  watch.granted.mockReturnValue([]);
  expect(await readWatch(db)).toBe('sin_permiso');
  expect(watch.read).not.toHaveBeenCalled();
});

it('trae los entrenos, y volver a leer no los repite ni pierde lo que esta vez no vino', async () => {
  await acceptWatch(db, '2026-12-27T10:00:00Z');
  expect(await readWatch(db)).toBe('listo');
  watch.read.mockResolvedValue([{ ...raw, avgBpm: null, maxBpm: null, kcal: [[START, START + HOUR, 450]] }]);
  await readWatch(db);
  const saved = await lastWatchWorkouts(db, 9);
  expect(saved).toMatchObject([{ id: 'a', kind: 'gym', startedAt: START, avgBpm: 118, maxBpm: 156, kcal: 450 }]);
  // Escrito otra vez con otro nombre: es el mismo.
  watch.read.mockResolvedValue([{ ...raw, id: 'b' }]);
  await readWatch(db);
  expect((await lastWatchWorkouts(db, 9)).map((w) => w.id)).toEqual(['b']);
});

it('si Android falla, lo dice y no borra nada', async () => {
  await acceptWatch(db, '2026-12-27T10:00:00Z');
  await readWatch(db);
  watch.read.mockRejectedValue(new Error('no'));
  expect(await readWatch(db)).toBe('falla');
  expect(await countWatchWorkouts(db)).toBe(1);
});

it('desconectar conserva lo traído; borrar lo quita, y no vuelve', async () => {
  await acceptWatch(db, '2026-12-27T10:00:00Z');
  await readWatch(db);
  await leaveWatch(db, '2026-12-28T10:00:00Z', false);
  expect([await isWatchOn(db), await countWatchWorkouts(db)]).toEqual([false, 1]);
  await leaveWatch(db, '2026-12-29T10:00:00Z', true);
  // Queda cuándo lo aceptó y cuándo lo retiró por primera vez.
  expect(await getWatchConsent(db)).toMatchObject({ at: '2026-12-27T10:00:00Z', until: '2026-12-28T10:00:00Z' });
  expect(await readWatch(db)).toBe('apagado');
  expect(await countWatchWorkouts(db)).toBe(0);
});

it('si se desconecta mientras lee, no guarda', async () => {
  await acceptWatch(db, '2026-12-27T10:00:00Z');
  watch.read.mockImplementation(async () => {
    await leaveWatch(db, '2026-12-27T10:01:00Z', true);
    return [raw];
  });
  expect(await readWatch(db)).toBe('apagado');
  expect(await countWatchWorkouts(db)).toBe(0);
});

it('va en la copia de seguridad', async () => {
  const walk: WatchWorkout = {
    id: 'w',
    kind: 'caminata',
    startedAt: START,
    endedAt: START + HOUR,
    avgBpm: 101,
    maxBpm: 122,
    kcal: 210,
    distanceM: 4100,
    steps: 5600,
    hasRoute: true,
  };
  await saveWatchWorkouts(db, [walk]);
  const copy = await exportData(db, '2026-12-27T12:00:00Z');
  const other = openTestDatabase();
  await migrate(other);
  await importData(other, copy, '2026-12-27T12:00:00Z');
  expect(await lastWatchWorkouts(other, 9)).toEqual([walk]);
});
