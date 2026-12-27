/// <reference types="node" />
import { migrate } from '../migrations';
import { loadExerciseMuscles, loadMuscleWeeks } from '../muscle-work';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

describe('cuerpo de Progreso', () => {
  it('cuenta las series de cada semana, de lunes a domingo', async () => {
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
    await log('2026-12-20', 105);
    await log('2026-12-21', 110);
    await log('2026-12-22', 110);

    const weeks = await loadMuscleWeeks(db, '2026-12-22');
    const [before, now] = weeks.slice(-2);
    expect(before.work.pecho.direct).toBe(1);
    expect(now.work.pecho.direct).toBe(2);
    expect(now.work.triceps).toEqual({ direct: 0, support: 2 });
    expect(now.work.biceps).toEqual({ direct: 0, support: 0 });
    expect(now.exercises.pecho?.[0].sets).toBe(2);
    // Se empezó un domingo: esa semana no quedó completa.
    expect(before.whole).toBe(false);
    expect((await loadExerciseMuscles(db))['press-banca'].primary).toBe('pecho');
  });
});
