import type { SQLiteDatabase } from 'expo-sqlite';

import { exportData, importData } from '@/db/backup';
import { CALORIES_KEY } from '@/db/calories';
import { migrate } from '@/db/migrations';
import { addSet } from '@/db/session';
import { setSetting } from '@/db/settings';
import { openTestDatabase } from '@/db/testing/node-sqlite';
import {
  CONSENT_VERSION,
  acceptWatch,
  countWatchWorkouts,
  getWatchConsent,
  isWatchOn,
  lastWatchWorkouts,
  leaveWatch,
  loadGymWatch,
  saveWatchWorkouts,
} from '@/db/watch';
import type { RawWorkout, WatchWorkout } from '@/domain/watch';

import { Watch } from '../../../modules/watch';
import { lastUnused, readWatch } from '../watch-sync';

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

it('lo que llega y no se usa queda dicho, y no se guarda', async () => {
  await acceptWatch(db, '2026-12-27T10:00:00Z');
  watch.read.mockResolvedValue([{ ...raw, type: 57 }]);
  expect(await readWatch(db)).toBe('listo');
  expect(await countWatchWorkouts(db)).toBe(0);
  expect(lastUnused()).toMatchObject([{ id: 'a', type: 57, why: 'otro' }]);
  watch.read.mockResolvedValue([raw]);
  await readWatch(db);
  expect(lastUnused()).toEqual([]);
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

it('el entreno de un día lleva lo que midió el reloj a esa hora', async () => {
  const date = '2026-12-20';
  await addSet(db, {
    date,
    routineDayId: null,
    scheduledExerciseId: null,
    exerciseId: 'press-banca',
    variantId: 'press-banca.barra',
    weightKg: 40,
    reps: 8,
    rir: null,
  });
  const at = (hour: number) => Date.parse(`2026-12-20T${hour}:00:00Z`);
  await db.runAsync('UPDATE exercise_set SET created_at = ?', new Date(at(16) + 60_000).toISOString());
  expect(await loadGymWatch(db, date)).toBeNull();
  const none = { distanceM: null, steps: null, hasRoute: false, avgBpm: 118, maxBpm: 156 };
  await saveWatchWorkouts(db, [
    { ...none, id: 'antes', kind: 'gym', startedAt: at(10), endedAt: at(11), kcal: 99 },
    { ...none, id: 'ese', kind: 'gym', startedAt: at(16), endedAt: at(17), kcal: 400 },
  ]);
  expect(await loadGymWatch(db, date)).toMatchObject({ startedAt: at(16), minutes: 60, avgBpm: 118, kcal: 400 });
  expect(await loadGymWatch(db, '2026-12-21')).toBeNull();
  await setSetting(db, CALORIES_KEY, '0');
  expect(await loadGymWatch(db, date)).toMatchObject({ avgBpm: 118, kcal: null });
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
