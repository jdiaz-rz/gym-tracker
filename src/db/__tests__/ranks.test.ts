/// <reference types="node" />
import { migrate } from '../migrations';
import { logBodyWeight, setSex } from '../profile';
import { loadRanks, withRankUp } from '../ranks';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

it('sin sexo o sin peso no hay rangos; con los dos, avisa al subir', async () => {
  const db = openTestDatabase();
  await migrate(db);
  const log = (weightKg: number, deload = false) =>
    withRankUp(db, 'press-banca.barra', 'pecho', () =>
      addSet(db, {
        date: '2026-12-22',
        routineDayId: null,
        scheduledExerciseId: null,
        exerciseId: 'press-banca',
        variantId: 'press-banca.barra',
        weightKg,
        reps: 1,
        rir: null,
        deload,
      }),
    );
  expect(await log(65)).toBeNull();
  await setSex(db, 'hombre');
  expect((await loadRanks(db)).person).toBeNull();
  await logBodyWeight(db, '2026-12-22', 74);

  const ranks = await loadRanks(db);
  expect(ranks.muscles?.pecho).toMatchObject({ rank: 'bronce', best: { weightKg: 65 } });
  expect(ranks.muscles?.biceps).toBeNull();
  expect(ranks.person && ranks.lifts['press-banca.barra']).toMatchObject({
    exerciseName: 'Press de banca',
    variantName: 'Barra',
  });
  expect(await log(66)).toBeNull();
  expect(await log(85)).toBe('oro');

  // Una sesión de descarga no cuenta.
  await log(85, true);
  expect((await loadRanks(db)).muscles?.pecho).toBeNull();
});
