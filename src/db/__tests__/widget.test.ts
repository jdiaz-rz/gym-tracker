import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { writeScheduled } from '../routine-edit';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState, saveWeek } from '../week';
import { loadGymWeek, loadWidgetDays } from '../widget';
import { loadSportOutings } from '../widget-outings';
import { addOuting, addRecordedOuting } from '../outings';
import { savePlanned } from '../outing-plan';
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

it('en un descanso dice lo último que se entrenó, y al terminar, cómo le fue', async () => {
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
  const sets = day.exercises.reduce((n, e) => n + e.sets, 0);
  expect(rest).toMatchObject({ trained: { date: MONDAY, name: day.name, sets, others: [] } });

  const planned = basePlan(routine, MONDAY).map((p) => p.date);
  const week = await loadGymWeek(db, MONDAY, days[0]);
  expect(week).toMatchObject({ fixed: true, complete: false });
  expect(new Set(week!.planned)).toEqual(new Set(planned));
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

it('junta lo planeado de esta semana y las que siguen con lo que ya se salió', async () => {
  const { db } = await setup();
  await savePlanned(db, 'caminata', 1, { kind: 'suave', distanceM: 3000, durationSec: null }, MONDAY);
  await addOuting(db, 'running', { date: '2026-12-10', durationSec: 1500, distanceM: 5000, climbM: null });
  const spot = (i: number) => ({ sec: i * 60, m: i * 200, lat: i / 500, lon: i / 500 });
  const path = [Array.from({ length: 16 }, (_, i) => spot(i))];
  await addRecordedOuting(db, 'caminata', MONDAY, { durationSec: 1800, distanceM: 3000, climbM: null, path });

  const [first, running] = await loadSportOutings(db, MONDAY, 'caminata');
  expect(first.sport.id).toBe('caminata');
  expect(first.planned.map((w) => [w.date, w.status])).toEqual([
    [MONDAY, 'hecha'],
    ['2026-12-21', 'pendiente'],
    ['2026-12-28', 'pendiente'],
  ]);
  expect(first.done).toHaveLength(1);
  expect(first.route![0].slice(0, 2)).toEqual([0, 1000]);
  expect(running).toMatchObject({ planned: [], done: [], route: null, last: { distanceM: 5000 } });
});
