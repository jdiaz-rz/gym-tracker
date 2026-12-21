/// <reference types="node" />
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addDay, listRoutines, removeDay } from '../routines';
import {
  deleteSavedDay,
  listSavedDays,
  newSavedDay,
  placeSavedDay,
  removeSavedFromWeek,
  saveAsDay,
} from '../saved-days';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const WED = '2026-12-16';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const arnold = (await getActiveRoutine(db))!;
  return { db, arnold };
}

describe('días guardados', () => {
  it('"guardar como día" copia el día y no aparece como rutina', async () => {
    const { db, arnold } = await setup();
    const id = await saveAsDay(db, arnold.days[2].id);
    const saved = await listSavedDays(db);
    expect(saved.map((d) => [d.id, d.name, d.weekday])).toEqual([[id, 'Pierna', null]]);
    expect(saved[0].exercises.map((e) => e.options)).toEqual(arnold.days[2].exercises.map((e) => e.options));
    expect((await listRoutines(db)).map((r) => r.id)).toEqual([arnold.id]);
    expect(await newSavedDay(db)).not.toBe(id);
    expect(await listSavedDays(db)).toHaveLength(2);
  });

  it('se usa una semana en lugar del día que toca, y se puede quitar', async () => {
    const { db, arnold } = await setup();
    const saved = await saveAsDay(db, arnold.days[0].id);
    let state = (await loadWeekState(db, WED))!;
    await placeSavedDay(db, state.week, saved, WED);

    state = (await loadWeekState(db, WED))!;
    expect(state.week.todayDay!.id).toBe(saved);
    expect(state.week.todayDay!.exercises).toHaveLength(arnold.days[0].exercises.length);
    expect(state.week.plan.find((p) => p.dayId === arnold.days[2].id)).toMatchObject({ date: WED, mark: 'saltado' });
    expect(state.routine.days.some((d) => d.id === saved)).toBe(true);
    // La semana siguiente no está.
    const next = (await loadWeekState(db, '2026-12-23'))!;
    expect(next.routine.days.some((d) => d.id === saved)).toBe(false);
    expect(next.week.todayDay!.id).toBe(arnold.days[2].id);

    await removeSavedFromWeek(db, state.week, saved);
    state = (await loadWeekState(db, WED))!;
    expect(state.week.todayDay!.id).toBe(arnold.days[2].id);
    expect(state.week.plan.some((p) => p.dayId === saved)).toBe(false);
  });

  it('se copia a una rutina y al borrarlo sale de la semana', async () => {
    const { db, arnold } = await setup();
    const saved = await saveAsDay(db, arnold.days[1].id);
    await removeDay(db, arnold.days[5].id);
    const added = await addDay(db, arnold.id, 6, saved, { week: null, from: null });
    const day = (await getActiveRoutine(db))!.days.find((d) => d.id === added)!;
    expect(day).toMatchObject({ name: 'Brazo/Hombro', weekday: 6 });
    expect(day.exercises).toHaveLength(arnold.days[1].exercises.length);

    let state = (await loadWeekState(db, WED))!;
    await placeSavedDay(db, state.week, saved, '2026-12-20');
    await deleteSavedDay(db, saved);
    state = (await loadWeekState(db, WED))!;
    expect(state.week.plan.some((p) => p.dayId === saved)).toBe(false);
    expect(await listSavedDays(db)).toHaveLength(0);
  });
});
