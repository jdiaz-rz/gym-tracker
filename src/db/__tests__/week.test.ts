/// <reference types="node" />
import { moveTo, setMark } from '@/domain/week';

import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addSet, deleteSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { borrowExercises, loadWeek, saveWeek } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const MON = '2026-12-14';
const WED = '2026-12-16';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  return { db, routine, day: (n: number) => routine.days[n - 1] };
}

describe('semana guardada', () => {
  it('sin cambios, hoy toca el día de la rutina', async () => {
    const { db, routine, day } = await setup();
    const week = await loadWeek(db, routine, WED);
    expect(week.weekStart).toBe(MON);
    expect(week.todayDay?.id).toBe(day(3).id);
    expect(week.done.size).toBe(0);
    expect(week.hasSetsToday).toBe(false);
  });

  it('sabe si es la primera semana con algo anotado', async () => {
    const { db, routine } = await setup();
    expect((await loadWeek(db, routine, WED)).first).toBe(true);
    await db.runAsync(`INSERT INTO session (id, date, created_at) VALUES ('antes', '2026-12-09', '')`);
    expect((await loadWeek(db, routine, WED)).first).toBe(false);
  });

  it('guarda un día corrido y lo lee de vuelta', async () => {
    const { db, routine, day } = await setup();
    const week = await loadWeek(db, routine, WED);
    await saveWeek(db, MON, moveTo(week.plan, day(3).id, '2026-12-17', MON).plan);
    const after = await loadWeek(db, routine, WED);
    expect(after.todayDay).toBeNull();
    expect((await loadWeek(db, routine, '2026-12-17')).todayDay?.id).toBe(day(3).id);
    // La semana siguiente vuelve a la rutina.
    expect((await loadWeek(db, routine, '2026-12-23')).todayDay?.id).toBe(day(3).id);
  });

  it('un día saltado hoy se puede ver para deshacerlo', async () => {
    const { db, routine, day } = await setup();
    const week = await loadWeek(db, routine, WED);
    await saveWeek(db, MON, setMark(week.plan, day(3).id, 'saltado'));
    const after = await loadWeek(db, routine, WED);
    expect(after.todayDay).toBeNull();
    expect(after.skippedToday?.id).toBe(day(3).id);
  });

  it('marca hecho el día que tocaba hoy, aunque la serie sea de un ejercicio sumado', async () => {
    const { db, routine, day } = await setup();
    const week = await loadWeek(db, routine, WED);
    const borrowed = day(2).exercises[0];
    await borrowExercises(db, week, day(2).id, [borrowed.id]);
    const after = await loadWeek(db, routine, WED);
    expect(after.todayDay?.exercises.at(-1)?.id).toBe(borrowed.id);
    expect(after.plan.find((p) => p.dayId === day(2).id)?.mark).toBe('en_parte');

    const variant = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM variant WHERE exercise_id = ? LIMIT 1`,
      borrowed.options[0].exerciseId,
    );
    const setId = await addSet(db, {
      date: WED,
      routineDayId: after.todayDay!.id,
      scheduledExerciseId: borrowed.id,
      exerciseId: borrowed.options[0].exerciseId,
      variantId: variant!.id,
      weightKg: 50,
      reps: 8,
      rir: null,
    });
    const logged = await loadWeek(db, routine, WED);
    expect([...logged.done]).toEqual([day(3).id]);
    // Una sola serie no es el día completo: la semana dice «Hecho en parte», como el calendario.
    expect([...logged.partial]).toEqual([day(3).id]);
    expect(logged.hasSetsToday).toBe(true);

    // Sin series ya no cuenta como hecho.
    await deleteSet(db, setId);
    expect((await loadWeek(db, routine, WED)).done.size).toBe(0);
  });
});
