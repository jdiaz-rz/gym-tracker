/// <reference types="node" />
import {
  addDraftExercise,
  draftOf,
  moveDraftBlock,
  removeDraftExercise,
  updateDraftExercise,
} from '@/domain/day-draft';
import { updateItem } from '@/domain/today';

import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { saveDay } from '../routine-edit';
import { addSet, getSetsForDate } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadItems, saveItems } from '../today';
import { loadWeek } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const WED = '2026-12-16'; // toca Pierna (d3)

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  const week = await loadWeek(db, routine, WED);
  const ctx = { weekStart: week.weekStart, today: WED, plan: week.plan };
  return { db, routine, week, ctx };
}

describe('editar un día para siempre', () => {
  it('guarda nombre, series, orden, quitados y agregados; el historial se conserva', async () => {
    const { db, routine, ctx } = await setup();
    const day = routine.days[0];
    const [first, second] = day.exercises;
    await addSet(db, {
      date: '2026-12-14',
      routineDayId: day.id,
      scheduledExerciseId: second.id,
      exerciseId: second.options[0].exerciseId,
      variantId: (await db.getFirstAsync<{ id: string }>(
        `SELECT id FROM variant WHERE exercise_id = ? LIMIT 1`,
        second.options[0].exerciseId,
      ))!.id,
      weightKg: 40,
      reps: 10,
      rir: null,
    });

    let ex = updateDraftExercise(day.exercises, first.id, { sets: 5, effort: { kind: 'fallo' }, restSec: 150 });
    ex = removeDraftExercise(ex, second.id);
    ex = addDraftExercise(ex, 'a', { id: 'curl-polea', name: 'Curl en polea' }, 120);
    ex = moveDraftBlock(ex, 0, 1);
    await saveDay(db, day.id, { ...draftOf(day), name: ' Pecho A ', exercises: ex }, { week: ctx, from: null });

    const saved = (await getActiveRoutine(db))!.days[0];
    expect(saved.name).toBe('Pecho A');
    expect(saved.exercises).toHaveLength(day.exercises.length);
    expect(saved.exercises[1]).toMatchObject({ id: first.id, sets: 5, effort: { kind: 'fallo' }, restSec: 150 });
    expect(saved.exercises.some((e) => e.id === second.id)).toBe(false);
    expect(saved.exercises.at(-1)!.options[0]).toEqual({ exerciseId: 'curl-polea', exerciseName: expect.any(String) });
    expect(saved.exercises.at(-1)!.id.startsWith(`${day.id}.`)).toBe(true);
    const sets = await getSetsForDate(db, '2026-12-14');
    expect(sets).toHaveLength(1);
    expect(sets[0].scheduledExerciseId).toBeNull();
  });

  it('cambiar el día de la semana desde el próximo lunes deja esta semana igual', async () => {
    const { db, routine, ctx } = await setup();
    const pierna = routine.days[2];
    const sabado = routine.days[5];
    await saveDay(db, pierna.id, { ...draftOf(pierna), weekday: 6 }, { week: ctx, from: 'proximo_lunes' });

    const r = (await getActiveRoutine(db))!;
    expect(r.days[2].weekday).toBe(6);
    expect(r.days[5].weekday).toBe(3); // se intercambian
    const now = await loadWeek(db, r, WED);
    expect(now.plan.find((p) => p.dayId === pierna.id)!.date).toBe('2026-12-16');
    expect(now.plan.find((p) => p.dayId === sabado.id)!.date).toBe('2026-12-19');
    const next = await loadWeek(db, r, '2026-12-23');
    expect(next.plan.find((p) => p.dayId === pierna.id)!.date).toBe('2026-12-26');
    expect(next.plan.find((p) => p.dayId === sabado.id)!.date).toBe('2026-12-23');
  });

  it('desde esta semana los días cambian ya', async () => {
    const { db, routine, ctx } = await setup();
    const pierna = routine.days[2];
    await saveDay(db, pierna.id, { ...draftOf(pierna), weekday: 6 }, { week: ctx, from: 'esta_semana' });
    const now = await loadWeek(db, (await getActiveRoutine(db))!, WED);
    expect(now.plan.find((p) => p.dayId === pierna.id)!.date).toBe('2026-12-19');
    expect(now.todayDay!.id).toBe(routine.days[5].id);
  });

  it('si hoy tenía cambios, la lista de hoy deja los quitados y suma los nuevos', async () => {
    const { db, routine, week, ctx } = await setup();
    const day = routine.days[2];
    await saveItems(db, WED, day.id, updateItem(week.todayItems, week.todayItems[0].id, { sets: 6 }));
    const gone = day.exercises[1].id;
    let ex = removeDraftExercise(day.exercises, gone);
    ex = addDraftExercise(ex, 'b', { id: 'curl-polea', name: 'Curl en polea' }, 120);
    await saveDay(db, day.id, { ...draftOf(day), exercises: ex }, { week: ctx, from: null });

    const items = (await loadItems(db, WED, day.id))!;
    expect(items[0].sets).toBe(6);
    expect(items.some((it) => it.scheduledId === gone)).toBe(false);
    expect(items.at(-1)!.scheduledId!.startsWith(`${day.id}.`)).toBe(true);
    const after = await loadWeek(db, (await getActiveRoutine(db))!, WED);
    expect(after.todayDay!.exercises).toHaveLength(day.exercises.length);
  });
});
