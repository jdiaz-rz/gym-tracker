/// <reference types="node" />
import { loadCalendar } from '../calendar';
import {
  addCycleDay,
  chooseCycleDay,
  moveCycleDay,
  placeCycleDay,
  setRestAfter,
  setRoutineMode,
  skipCycleDay,
  undoCycleSkip,
} from '../cycle';
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

// 2026-12-21 es lunes.
const MON = '2026-12-21';
const TUE = '2026-12-22';
const WED = '2026-12-23';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  await setRoutineMode(db, routine.id, 'ciclo');
  const cyc = (await getActiveRoutine(db))!;
  const train = async (date: string) => {
    const state = (await loadWeekState(db, date))!;
    const day = state.week.todayDay!;
    const ex = day.exercises[0];
    await addSet(db, {
      date,
      routineDayId: day.id,
      scheduledExerciseId: ex.id,
      exerciseId: ex.options[0].exerciseId,
      variantId: `${ex.options[0].exerciseId}.maquina`,
      weightKg: 40,
      reps: 10,
      rir: null,
    });
    return day.id;
  };
  const todayOf = async (date: string) => (await loadWeekState(db, date))!.week;
  return { db, routine: cyc, train, todayOf };
}

describe('rutina en modo ciclo', () => {
  it('pasar a ciclo conserva el orden de la semana y el domingo como descanso', async () => {
    const { routine } = await setup();
    expect(routine.mode).toBe('ciclo');
    expect(routine.days.map((d) => d.weekday)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(routine.days.map((d) => d.restAfter)).toEqual([0, 0, 0, 0, 0, 1]);
  });

  it('un día que no se hizo sigue tocando; saltarlo pasa al siguiente y se puede deshacer', async () => {
    const { db, routine, train, todayOf } = await setup();
    const [d1, d2, d3] = routine.days;
    expect((await todayOf(MON)).cycle?.now).toEqual({ kind: 'dia', dayId: d1.id, dueSince: null });
    await train(MON);
    // El martes no fue: el miércoles sigue tocando el segundo, avisando desde cuándo.
    const wed = await todayOf(WED);
    expect(wed.todayDay?.id).toBe(d2.id);
    expect(wed.cycle?.now).toEqual({ kind: 'dia', dayId: d2.id, dueSince: TUE });
    await skipCycleDay(db, WED, d2.id);
    const skipped = await todayOf(WED);
    expect(skipped.todayDay?.id).toBe(d3.id);
    expect(skipped.cycle?.skippedToday).toBe(d2.id);
    await undoCycleSkip(db, WED);
    expect((await todayOf(WED)).todayDay?.id).toBe(d2.id);
  });

  it('lo hecho avanza el ciclo; elegir otro día lo cambia y sigue desde ese', async () => {
    const { db, routine, train, todayOf } = await setup();
    const [d1, d2, d3] = routine.days;
    expect(await train(MON)).toBe(d1.id);
    expect((await todayOf(TUE)).todayDay?.id).toBe(d2.id);
    await chooseCycleDay(db, TUE, d3.id);
    expect(await train(TUE)).toBe(d3.id);
    expect((await todayOf(WED)).todayDay?.id).toBe(routine.days[3].id);
    // Lo entrenado esta semana se ve en orden.
    expect((await todayOf(WED)).cycle?.week).toEqual([
      { date: MON, dayId: d1.id },
      { date: TUE, dayId: d3.id },
    ]);
  });

  it('descansos: después del día con descanso toca descanso y se puede entrenar igual', async () => {
    const { db, routine, train, todayOf } = await setup();
    const [d1, d2] = routine.days;
    await setRestAfter(db, d1.id, 1);
    await train(MON);
    const rest = await todayOf(TUE);
    expect(rest.todayDay).toBeNull();
    expect(rest.cycle?.now).toEqual({ kind: 'descanso', n: 1, of: 1, nextDayId: d2.id });
    await chooseCycleDay(db, TUE, d2.id);
    expect((await todayOf(TUE)).todayDay?.id).toBe(d2.id);
    // El calendario no da por perdidos los días de ciclo.
    const cal = await loadCalendar(db, '2026-12-01', '2026-12-31', WED);
    expect(cal.marks[TUE]).not.toBe('saltado');
  });

  it('ordenar, agregar y volver a semanal', async () => {
    const { db, routine } = await setup();
    const [d1, d2] = routine.days;
    await moveCycleDay(db, routine.id, d2.id, -1);
    const copy = await addCycleDay(db, routine.id, d1.id, d1.id);
    let r = (await getActiveRoutine(db))!;
    expect(r.days.slice(0, 3).map((d) => d.id)).toEqual([d2.id, d1.id, copy]);
    // Arrastrar: la copia al primer puesto y de vuelta.
    await placeCycleDay(db, routine.id, copy, 0);
    r = (await getActiveRoutine(db))!;
    expect(r.days.slice(0, 3).map((d) => d.id)).toEqual([copy, d2.id, d1.id]);
    await placeCycleDay(db, routine.id, copy, 2);
    await setRoutineMode(db, routine.id, 'semanal');
    r = (await getActiveRoutine(db))!;
    expect(r.mode).toBe('semanal');
    expect(r.days.find((d) => d.id === copy)?.weekday).toBe(7);
    await addCycleDay(db, routine.id, null);
    await expect(setRoutineMode(db, routine.id, 'semanal')).rejects.toThrow();
  });
});
