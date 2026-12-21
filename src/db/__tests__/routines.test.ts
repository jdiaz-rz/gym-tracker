/// <reference types="node" />
import { migrate } from '../migrations';
import { getActiveRoutine, getRoutine } from '../routine';
import {
  addDay,
  applyPendingRoutine,
  createRoutine,
  deleteRoutine,
  getPendingRoutine,
  listRoutines,
  removeDay,
  sourceOfRoutine,
  sourceOfSeed,
  switchRoutine,
} from '../routines';
import { ARNOLD_SPLIT } from '../routine-seed';
import { addSet, getSetsForDate } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeek } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const WED = '2026-12-16';
const week = { weekStart: '2026-12-14', today: WED };

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const arnold = (await getActiveRoutine(db))!;
  return { db, arnold };
}

describe('mis rutinas', () => {
  it('copia una rutina con sus días y ejercicios, y la de ejemplo', async () => {
    const { db, arnold } = await setup();
    const copy = await createRoutine(db, 'Copia de Arnold', sourceOfRoutine(arnold));
    const r = (await getRoutine(db, copy))!;
    expect(r.name).toBe('Copia de Arnold');
    expect(r.days.map((d) => [d.name, d.weekday])).toEqual(arnold.days.map((d) => [d.name, d.weekday]));
    expect(r.days[0].exercises.map((e) => e.options)).toEqual(arnold.days[0].exercises.map((e) => e.options));
    expect(r.days[0].id).not.toBe(arnold.days[0].id);

    const ex = await createRoutine(db, ARNOLD_SPLIT.name, sourceOfSeed(ARNOLD_SPLIT));
    expect((await getRoutine(db, ex))!.days[1].exercises).toHaveLength(arnold.days[1].exercises.length);
    const list = await listRoutines(db);
    expect(list.map((x) => x.active)).toEqual([true, false, false]);
  });

  it('cambiar desde esta semana deja saltados los días que ya pasaron', async () => {
    const { db, arnold } = await setup();
    const id = await createRoutine(db, 'Otra', sourceOfRoutine(arnold));
    await switchRoutine(db, id, 'esta_semana', week);
    const r = (await getActiveRoutine(db))!;
    expect(r.id).toBe(id);
    const w = await loadWeek(db, r, WED);
    expect(w.plan.find((p) => p.date === '2026-12-14')!.mark).toBe('saltado');
    expect(w.todayDay!.id).toBe(r.days[2].id);
  });

  it('cambiar desde el próximo lunes espera a ese día', async () => {
    const { db, arnold } = await setup();
    const id = await createRoutine(db, 'Otra', null);
    await switchRoutine(db, id, 'proximo_lunes', week);
    expect(await getPendingRoutine(db)).toEqual({ routineId: id, from: '2026-12-21' });
    await applyPendingRoutine(db, '2026-12-20');
    expect((await getActiveRoutine(db))!.id).toBe(arnold.id);
    await expect(deleteRoutine(db, id, '2026-12-21')).rejects.toThrow();
    await applyPendingRoutine(db, '2026-12-21');
    expect((await getActiveRoutine(db))!.id).toBe(id);
    expect(await getPendingRoutine(db)).toBeNull();
  });

  it('borrar una rutina conserva el historial', async () => {
    const { db, arnold } = await setup();
    const id = await createRoutine(db, 'Otra', sourceOfRoutine(arnold));
    const r = (await getRoutine(db, id))!;
    await switchRoutine(db, id, 'esta_semana', week);
    const ex = r.days[2].exercises[0];
    const variant = (await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM variant WHERE exercise_id = ? LIMIT 1`,
      ex.options[0].exerciseId,
    ))!.id;
    await addSet(db, {
      date: WED,
      routineDayId: r.days[2].id,
      scheduledExerciseId: ex.id,
      exerciseId: ex.options[0].exerciseId,
      variantId: variant,
      weightKg: 50,
      reps: 8,
      rir: null,
    });
    await switchRoutine(db, arnold.id, 'esta_semana', week);
    await deleteRoutine(db, id, '2026-12-21');
    expect(await getRoutine(db, id)).toBeNull();
    const sets = await getSetsForDate(db, WED);
    expect(sets).toHaveLength(1);
    expect(sets[0].scheduledExerciseId).toBeNull();
  });

  it('agrega, duplica y quita días', async () => {
    const { db, arnold } = await setup();
    const pierna = arnold.days[2];
    await expect(addDay(db, arnold.id, 3, null, { week: null, from: null })).rejects.toThrow();
    const dup = await addDay(db, arnold.id, 7, pierna.id, { week, from: 'proximo_lunes' });
    let r = (await getActiveRoutine(db))!;
    const copy = r.days.find((d) => d.id === dup)!;
    expect(copy).toMatchObject({ name: 'Pierna', weekday: 7 });
    expect(copy.exercises.map((e) => e.options)).toEqual(pierna.exercises.map((e) => e.options));
    expect((await loadWeek(db, r, WED)).plan.find((p) => p.dayId === dup)!.mark).toBe('saltado');

    await removeDay(db, dup);
    const empty = await addDay(db, arnold.id, 7, null, { week, from: 'esta_semana' });
    r = (await getActiveRoutine(db))!;
    expect(r.days.find((d) => d.id === empty)).toMatchObject({ name: 'Día nuevo', exercises: [] });
    expect((await loadWeek(db, r, WED)).plan.find((p) => p.dayId === empty)!.mark).toBe('normal');
    await removeDay(db, arnold.days[0].id);
    expect((await getActiveRoutine(db))!.days).toHaveLength(6);
  });
});
