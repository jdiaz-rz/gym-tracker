/// <reference types="node" />
import { addDays, weekStartOf } from '@/domain/week';

import { startDeload } from '../deload';
import { migrate } from '../migrations';
import { addOuting } from '../outings';
import { getActiveRoutine } from '../routine';
import { addSet } from '../session';
import { gymAchievementsOn, loadStreak, outingAchievementsOf, pauseWeek, saveStreakGoal } from '../streak';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const MONDAY = weekStartOf('2026-11-02');

/** Entrena los `n` primeros días de cada semana, desde MONDAY. */
async function setup(weeks: number[]) {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  const ex = routine.days[0].exercises[0];
  const { exerciseId } = ex.options[0];
  const variant = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM variant WHERE exercise_id = ? AND is_default = 1`,
    exerciseId,
  );
  for (const [w, n] of weeks.entries()) {
    for (let d = 0; d < n; d++) {
      await addSet(db, {
        date: addDays(MONDAY, w * 7 + d),
        routineDayId: routine.days[0].id,
        scheduledExerciseId: ex.id,
        exerciseId,
        variantId: variant!.id,
        weightKg: 60,
        reps: 8,
        rir: null,
        deload: false,
      });
    }
  }
  return { db, routine, today: addDays(MONDAY, weeks.length * 7 - 1) };
}

describe('racha guardada', () => {
  it('la meta sale de la rutina y se puede cambiar desde esta semana', async () => {
    const { db, routine, today } = await setup([5, 5, 3]);
    const before = await loadStreak(db, today);
    expect(before.goal).toBe(routine.days.length - 1);
    expect(before.goal).toBe(before.suggested);
    await saveStreakGoal(db, 3, today);
    const after = await loadStreak(db, today);
    expect(after.goal).toBe(3);
    expect(after.weeks.at(-1)!.state).toBe('cumplida');
    expect(after.weeks.slice(0, 2)).toEqual(before.weeks.slice(0, 2));
    // Volver a la sugerida la deja otra vez siguiendo a la rutina.
    await saveStreakGoal(db, before.suggested, today);
    expect((await loadStreak(db, today)).goal).toBe(before.suggested);
  });

  it('una pausa o una descarga no la rompen', async () => {
    const { db, routine, today } = await setup([5, 1, 5, 1, 5]);
    expect((await loadStreak(db, today)).weeks.at(-1)!.streak).toBe(1);
    await pauseWeek(db, addDays(MONDAY, 7), true);
    expect((await loadStreak(db, today)).weeks.at(-1)!.streak).toBe(1);
    await startDeload(db, routine, addDays(MONDAY, 21));
    expect((await loadStreak(db, today)).weeks.at(-1)!.streak).toBe(3);
    await pauseWeek(db, addDays(MONDAY, 7), false);
    expect((await loadStreak(db, today)).weeks.at(-1)!.streak).toBe(2);
  });

  it('los logros salen el día en que se consiguen', async () => {
    const { db } = await setup([5, 5]);
    const last = addDays(MONDAY, 11);
    expect((await gymAchievementsOn(db, last)).map((a) => [a.kind, a.step])).toEqual([['entrenos', 10]]);
    expect(await gymAchievementsOn(db, addDays(last, -1))).toEqual([]);
    const add = (date: string, distanceM: number) =>
      addOuting(db, 'running', { date, durationSec: 1800, distanceM, climbM: null }, `${date}T15:00:00.000Z`);
    const first = await add(MONDAY, 6000);
    const second = await add(last, 5000);
    expect(await outingAchievementsOf(db, first)).toEqual([]);
    expect(await outingAchievementsOf(db, second)).toMatchObject([{ kind: 'running', step: 10 }]);
  });
});
