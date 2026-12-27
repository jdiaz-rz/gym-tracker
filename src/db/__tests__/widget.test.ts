import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { writeScheduled } from '../routine-edit';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState, saveWeek } from '../week';
import { loadWidgetDays } from '../widget';
import { basePlan, setMark, weekStartOf } from '@/domain/week';
import { WIDGET_LOOK } from '@/domain/widget';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const MONDAY = '2026-12-14';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return { db, routine: (await getActiveRoutine(db))! };
}

it('cada día muestra lo mismo que Hoy en esa fecha', async () => {
  const { db } = await setup();
  const days = await loadWidgetDays(db, MONDAY);
  expect(days).toHaveLength(WIDGET_LOOK);
  for (const d of days) {
    const { todayDay } = (await loadWeekState(db, d.date))!.week;
    expect([d.date, d.kind === 'entreno' ? d.name : null]).toEqual([d.date, todayDay?.name ?? null]);
  }
  expect(days.some((d) => d.kind === 'descanso')).toBe(true);
});

it('cuenta las series de hoy y dice con qué se sigue', async () => {
  const { db, routine } = await setup();
  const day = routine.days.find((d) => d.weekday === 1)!;
  const [first] = day.exercises;
  const { exerciseId, exerciseName } = first.options[0];
  const variant = await db.getFirstAsync<{ id: string }>(`SELECT id FROM variant WHERE exercise_id = ?`, exerciseId);
  await addSet(db, {
    date: MONDAY,
    routineDayId: day.id,
    scheduledExerciseId: first.id,
    exerciseId,
    variantId: variant!.id,
    weightKg: 60,
    reps: 8,
    rir: null,
  });
  const [today, ...others] = await loadWidgetDays(db, MONDAY);
  expect(today).toMatchObject({
    kind: 'entreno',
    name: day.name,
    next: { id: first.id, name: exerciseName, set: 2, of: first.sets },
  });
  expect(today.kind === 'entreno' && today.parts[0]).toEqual([1, first.sets]);
  expect(today.kind === 'entreno' && today.muscles.length).toBeGreaterThan(0);
  expect(others.every((d) => d.kind !== 'entreno' || d.parts.every(([done]) => done === 0))).toBe(true);
});

it('en un descanso dice qué días de la semana se entrenó, y al terminar, cómo le fue', async () => {
  const { db, routine } = await setup();
  const day = routine.days.find((d) => d.weekday === 1)!;
  for (const e of day.exercises) {
    const { exerciseId } = e.options[0];
    const variant = await db.getFirstAsync<{ id: string }>(`SELECT id FROM variant WHERE exercise_id = ?`, exerciseId);
    for (let i = 0; i < e.sets; i++)
      await addSet(db, {
        date: MONDAY,
        routineDayId: day.id,
        scheduledExerciseId: e.id,
        exerciseId,
        variantId: variant!.id,
        weightKg: 60,
        reps: 8,
        rir: null,
      });
  }
  const days = await loadWidgetDays(db, MONDAY);
  expect(days[0]).toMatchObject({ kind: 'entreno', next: null, end: { minutes: 0 } });
  const rest = days.find((d) => d.kind === 'descanso')!;
  expect(rest).toMatchObject({ trained: [true, false, false, false, false, false, false] });
});

it('un día saltado lo dice; sin rutina no hay nada', async () => {
  const { db, routine } = await setup();
  const week = weekStartOf(MONDAY);
  const day = routine.days.find((d) => d.weekday === 1)!;
  await saveWeek(db, week, setMark(basePlan(routine, week), day.id, 'saltado'));
  expect((await loadWidgetDays(db, MONDAY))[0]).toMatchObject({ date: MONDAY, kind: 'saltado', name: day.name });
  await db.runAsync(`DELETE FROM setting WHERE key = 'active_routine'`);
  expect(await loadWidgetDays(db, MONDAY)).toEqual([]);
});

it('desde la semana en que cambia la rutina, muestra la que viene', async () => {
  const { db, routine } = await setup();
  await db.execAsync(`
    INSERT INTO routine (id, name, mode, created_at) SELECT 'otra', 'Otra', mode, created_at FROM routine WHERE id = '${routine.id}';
    INSERT INTO routine_day (id, routine_id, name, weekday, position) VALUES ('otra.1', 'otra', 'Todo el cuerpo', 1, 0);
    INSERT INTO setting (key, value) VALUES ('next_routine', 'otra|2026-12-21');
  `);
  const [first] = routine.days[0].exercises;
  await writeScheduled(db, 'otra.1', 0, { ...first, id: 'otra.1.1' }, true);
  const days = await loadWidgetDays(db, MONDAY);
  const nameOf = (date: string) => days.find((d) => d.date === date);
  expect(nameOf(MONDAY)).toMatchObject({ name: routine.days.find((d) => d.weekday === 1)!.name });
  expect(nameOf('2026-12-21')).toMatchObject({ kind: 'entreno', name: 'Todo el cuerpo' });
});
