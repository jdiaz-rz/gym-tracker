/// <reference types="node" />
import type { Routine } from '@/domain/routine';
import { laterFor, putLater } from '@/domain/later';
import {
  type TodayItem,
  addItem,
  buildList,
  moveBlock,
  pairItems,
  removeItem,
  unpairItems,
  updateItem,
} from '@/domain/today';

import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addSet, getSetsForDate } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { type CommitContext, commitToRoutine, saveItems } from '../today';
import { loadWeek, setTodayRest } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const WED = '2026-12-16'; // toca el día 3

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  const week = await loadWeek(db, routine, WED);
  const day = week.todayDay!;
  const ids = routine.days[2].exercises.map((e) => e.id);
  const ctx = (r: Routine, items: TodayItem[]): CommitContext => {
    const list = buildList(items, r, day.id);
    return {
      date: WED,
      dayId: day.id,
      dayExerciseIds: r.days[2].exercises.map((e) => e.id),
      effective: (it) => {
        const ex = list[items.findIndex((x) => x.id === it.id)];
        return { sets: ex.sets, repsMin: ex.repsMin, repsMax: ex.repsMax };
      },
    };
  };
  return { db, routine, week, day, ids, ctx };
}

const variantOf = async (db: Awaited<ReturnType<typeof setup>>['db'], exerciseId: string) =>
  (await db.getFirstAsync<{ id: string }>(`SELECT id FROM variant WHERE exercise_id = ? LIMIT 1`, exerciseId))!.id;

describe('cambios de hoy', () => {
  it('se guardan solo para hoy sin tocar la rutina', async () => {
    const { db, routine, week, day, ids } = await setup();
    let items = moveBlock(week.todayItems, day.exercises, 0, 1);
    items = updateItem(items, items[0].id, { sets: 5 });
    await saveItems(db, WED, day.id, items);

    const after = await loadWeek(db, routine, WED);
    expect(after.todayDay!.exercises[0].sets).toBe(5);
    expect(after.todayDay!.exercises[1].id).toBe(ids[0]);
    // La rutina sigue igual y mañana no hay cambios.
    expect((await getActiveRoutine(db))!.days[2].exercises.map((e) => e.id)).toEqual(ids);
    expect((await loadWeek(db, routine, '2026-12-23')).todayDay!.exercises.map((e) => e.id)).toEqual(ids);
  });

  it('lo que se deja para después se conserva al cambiar el descanso y al pasar otra cosa a la rutina', async () => {
    const { db, routine, week, day, ids, ctx } = await setup();
    const done = { [ids[0]]: { done: 1 } };
    const later = laterFor(day.exercises, done, ids[0])!;
    await saveItems(db, WED, day.id, putLater(week.todayItems, day.exercises, done, later));
    await setTodayRest(db, WED, ids[0], 180);

    const after = await loadWeek(db, routine, WED);
    const moved = after.todayDay!.exercises[1];
    expect(moved).toMatchObject({ id: ids[0], later: 1, restSec: 180 });
    await commitToRoutine(db, ctx(routine, after.todayItems), after.todayItems, {
      kind: 'item',
      itemId: `r:${ids[0]}`,
    });
    expect((await loadWeek(db, routine, WED)).todayDay!.exercises[1].later).toBe(1);
    expect((await getActiveRoutine(db))!.days[2].exercises.map((e) => e.id)).toEqual(ids);
  });

  it('esfuerzo y descanso cambian solo hoy y pueden pasar a la rutina', async () => {
    const { db, routine, week, day, ids, ctx } = await setup();
    const first = day.exercises[0];
    const items = updateItem(week.todayItems, week.todayItems[0].id, { effort: { kind: 'fallo' } });
    await saveItems(db, WED, day.id, items);
    await setTodayRest(db, WED, first.id, 180);

    const after = await loadWeek(db, routine, WED);
    expect(after.todayDay!.exercises[0]).toMatchObject({ effort: { kind: 'fallo' }, restSec: 180 });
    const routineEx = (await getActiveRoutine(db))!.days[2].exercises[0];
    expect(routineEx.effort).toEqual(first.effort);
    expect(routineEx.restSec).toBe(first.restSec);

    await commitToRoutine(db, ctx(routine, after.todayItems), after.todayItems, {
      kind: 'item',
      itemId: after.todayItems[0].id,
    });
    const saved = (await getActiveRoutine(db))!.days[2].exercises[0];
    expect(saved).toMatchObject({ id: ids[0], effort: { kind: 'fallo' }, restSec: 180 });
    expect((await loadWeek(db, routine, WED)).todayItems[0]).toMatchObject({ effort: null, restSec: null });
  });

  it('un ejercicio agregado hoy pasa a la rutina con sus series de hoy', async () => {
    const { db, routine, week, day, ctx } = await setup();
    const items = addItem(week.todayItems, 'x1', { id: 'curl-polea', name: 'Curl en polea' });
    await saveItems(db, WED, day.id, items);
    const adhoc = (await loadWeek(db, routine, WED)).todayDay!.exercises.at(-1)!;
    expect(adhoc.adhoc).toBe(true);
    await addSet(db, {
      date: WED,
      routineDayId: day.id,
      scheduledExerciseId: null,
      exerciseId: 'curl-polea',
      variantId: await variantOf(db, 'curl-polea'),
      weightKg: 10,
      reps: 10,
      rir: null,
    });

    await commitToRoutine(db, ctx(routine, items), items, { kind: 'item', itemId: 'x1' });
    const r2 = (await getActiveRoutine(db))!;
    const added = r2.days[2].exercises.at(-1)!;
    expect(added.options[0].exerciseId).toBe('curl-polea');
    expect([added.sets, added.repsMin, added.repsMax]).toEqual([3, 8, 12]);
    expect((await getSetsForDate(db, WED))[0].scheduledExerciseId).toBe(added.id);
    const after = await loadWeek(db, r2, WED);
    expect(after.todayDay!.exercises.at(-1)!.id).toBe(added.id);
    expect(after.todayDay!.exercises.some((e) => e.adhoc)).toBe(false);
  });

  it('pasa a la rutina un reemplazo, un quitado y el orden; las series viejas se conservan', async () => {
    const { db, routine, week, day, ids, ctx } = await setup();
    const first = day.exercises[0];
    await addSet(db, {
      date: '2026-12-09',
      routineDayId: day.id,
      scheduledExerciseId: ids[1],
      exerciseId: day.exercises[1].options[0].exerciseId,
      variantId: await variantOf(db, day.exercises[1].options[0].exerciseId),
      weightKg: 50,
      reps: 8,
      rir: null,
    });
    let items = updateItem(week.todayItems, week.todayItems[0].id, {
      exerciseId: 'prensa',
      exerciseName: 'Prensa',
      sets: 4,
    });
    items = removeItem(items, week.todayItems[1].id);
    items = moveBlock(items, buildList(items, routine, day.id), 0, 1);
    await commitToRoutine(db, ctx(routine, items), items, { kind: 'all' });

    const r2 = (await getActiveRoutine(db))!;
    const d3 = r2.days[2].exercises;
    expect(d3.map((e) => e.id)).not.toContain(ids[1]);
    const replaced = d3.find((e) => e.id === first.id)!;
    expect(replaced.options).toEqual([{ exerciseId: 'prensa', exerciseName: 'Prensa de piernas' }]);
    expect(replaced.sets).toBe(4);
    expect(d3.indexOf(replaced)).toBe(1);
    // La serie del ejercicio quitado sigue en el historial, sin ejercicio programado.
    expect((await getSetsForDate(db, '2026-12-09'))[0].scheduledExerciseId).toBeNull();
  });

  it('una biserie de hoy vale solo hoy hasta que se pasa a la rutina', async () => {
    const { db, routine, week, day, ids, ctx } = await setup();
    const group = (list: { id: string; supersetGroup: number | null }[], id: string) =>
      list.find((e) => e.id === id)!.supersetGroup;
    const free = day.exercises.filter((e) => e.supersetGroup === null).map((e) => e.id);
    let items = updateItem(week.todayItems, `r:${free[0]}`, { sets: 5 });
    items = addItem(items, 'x1', { id: 'curl-polea', name: 'Curl en polea' });
    items = pairItems(items, `r:${free[0]}`, 'x1');
    await saveItems(db, WED, day.id, items);
    const today = (await loadWeek(db, routine, WED)).todayDay!.exercises;
    expect(group(today, 'hoy:x1')).toBe(group(today, free[0]));
    expect(group(today, free[0])).not.toBeNull();
    expect((await getActiveRoutine(db))!.days[2].exercises.map((e) => e.id)).toEqual(ids);

    items = await commitToRoutine(db, ctx(routine, items), items, { kind: 'pair', itemIds: [`r:${free[0]}`, 'x1'] });
    let saved = (await getActiveRoutine(db))!.days[2].exercises;
    const at = saved.findIndex((e) => e.id === free[0]);
    expect(saved[at + 1].options[0].exerciseId).toBe('curl-polea');
    expect(saved[at + 1].supersetGroup).toBe(saved[at].supersetGroup);
    expect(saved[at].sets).not.toBe(5); // lo demás sigue siendo solo de hoy
    expect(items.every((it) => it.pair === null)).toBe(true);

    // Separarla también puede pasar a la rutina.
    const r2 = (await getActiveRoutine(db))!;
    items = unpairItems(items, [`r:${free[0]}`, 'x1'], r2);
    await commitToRoutine(db, ctx(r2, items), items, { kind: 'pair', itemIds: [`r:${free[0]}`, 'x1'] });
    saved = (await getActiveRoutine(db))!.days[2].exercises;
    expect([saved[at].supersetGroup, saved[at + 1].supersetGroup]).toEqual([null, null]);
  });
});
