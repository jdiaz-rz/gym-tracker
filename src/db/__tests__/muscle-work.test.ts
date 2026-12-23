/// <reference types="node" />
import { migrate } from '../migrations';
import { loadMuscleWork } from '../muscle-work';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

describe('cuerpo de Progreso', () => {
  it('cuenta los últimos 7 días y compara la fuerza, sin las semanas de descarga', async () => {
    const db = openTestDatabase();
    await migrate(db);
    const { id: variantId } = (await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM variant WHERE exercise_id = 'press-banca' ORDER BY sort_order LIMIT 1`,
    ))!;
    const log = (date: string, weightKg: number) =>
      addSet(db, {
        date,
        routineDayId: null,
        scheduledExerciseId: null,
        exerciseId: 'press-banca',
        variantId,
        weightKg,
        reps: 1,
        rir: null,
      });
    await log('2026-11-01', 100);
    await log('2026-11-10', 200);
    await db.runAsync(`UPDATE session SET deload = 1 WHERE date = '2026-11-10'`);
    await log('2026-12-15', 105);
    await log('2026-12-16', 110);
    await log('2026-12-22', 110);

    const work = await loadMuscleWork(db, '2026-12-22');
    // El 15 queda por fuera: son 7 días contando hoy.
    expect(work.pecho.direct).toBe(2);
    expect(work.triceps).toMatchObject({ direct: 0, support: 2, change: null });
    expect(work.pecho.change).toBeCloseTo(0.1);
    expect(work.biceps).toEqual({ direct: 0, support: 0, change: null });
  });
});
