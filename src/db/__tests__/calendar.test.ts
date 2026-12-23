/// <reference types="node" />
import { loadCalendar, loadDayHistory } from '../calendar';
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { recordWeekRoutine } from '../rotation';
import { createRoutine } from '../routines';
import { addSet, deleteSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TODAY = '2026-12-20'; // domingo

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const arnold = (await getActiveRoutine(db))!;
  return { db, arnold };
}

/** Anota `n` series del primer ejercicio de un día de rutina, con el peso dado. */
async function logSets(
  db: Awaited<ReturnType<typeof setup>>['db'],
  date: string,
  day: { id: string; exercises: { id: string; options: { exerciseId: string }[] }[] },
  n: number,
  kg = 60,
  deload = false,
) {
  const ex = day.exercises[0];
  const variant = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM variant WHERE exercise_id = ? ORDER BY is_default DESC LIMIT 1`,
    ex.options[0].exerciseId,
  );
  const ids: string[] = [];
  for (let i = 0; i < n; i++) {
    ids.push(
      await addSet(db, {
        date,
        routineDayId: day.id,
        scheduledExerciseId: ex.id,
        exerciseId: ex.options[0].exerciseId,
        variantId: variant!.id,
        weightKg: kg,
        reps: 8,
        rir: null,
        deload,
      }),
    );
  }
  return ids;
}

const total = (day: { exercises: { sets: number }[] }) => day.exercises.reduce((a, e) => a + e.sets, 0);

describe('calendario', () => {
  it('colorea completo, en parte, saltado y descanso, y cambia al borrar series', async () => {
    const { db, arnold } = await setup();
    const [mon, tue] = arnold.days; // lunes y martes
    await logSets(db, '2026-12-14', mon, total(mon));
    const partial = await logSets(db, '2026-12-15', tue, 3);

    let cal = await loadCalendar(db, '2026-12-01', '2026-12-31', TODAY);
    expect(cal.trained).toBe(2);
    expect(cal.marks['2026-12-14']).toBe('completo');
    expect(cal.marks['2026-12-15']).toBe('en_parte');
    expect(cal.marks['2026-12-16']).toBe('saltado'); // miércoles: tocaba Pierna
    expect(cal.marks['2026-12-20']).toBe('vacio'); // hoy, sin series
    expect(cal.marks['2026-12-13']).toBe('vacio'); // antes de la primera serie
    expect(cal.marks['2026-12-27']).toBe('vacio'); // aún no llega

    // Domingo pasado con series antes: la semana siguiente el domingo sale como descanso.
    await logSets(db, '2026-12-07', mon, 1);
    cal = await loadCalendar(db, '2026-12-01', '2026-12-31', TODAY);
    expect(cal.marks['2026-12-13']).toBe('descanso');

    for (const id of partial) await deleteSet(db, id);
    cal = await loadCalendar(db, '2026-12-01', '2026-12-31', TODAY);
    expect(cal.marks['2026-12-15']).toBe('saltado');
    expect(cal.trained).toBe(2);
  });

  it('en descarga basta con la mitad de las series para que quede completo', async () => {
    const { db, arnold } = await setup();
    const [mon, tue] = arnold.days;
    const half = (day: typeof mon) => day.exercises.reduce((a, e) => a + Math.ceil(e.sets / 2), 0);
    await logSets(db, '2026-12-14', mon, half(mon), 60, true);
    await logSets(db, '2026-12-15', tue, half(tue) - 1, 60, true);
    const { marks } = await loadCalendar(db, '2026-12-01', '2026-12-31', TODAY);
    expect(marks['2026-12-14']).toBe('completo');
    expect(marks['2026-12-15']).toBe('en_parte');
  });

  it('en semanas pasadas usa la rutina que tocó esa semana', async () => {
    const { db, arnold } = await setup();
    // Rutina de solo lunes, usada la semana del 7 (el turno o un cambio la anotaron).
    const id = await createRoutine(db, 'Solo lunes', {
      name: 'Solo lunes',
      days: [{ name: 'Lunes', weekday: 1, exercises: arnold.days[0].exercises }],
    });
    await recordWeekRoutine(db, '2026-12-07', id);
    await logSets(db, '2026-12-01', arnold.days[1], 1); // primera serie, la semana anterior
    const cal = await loadCalendar(db, '2026-12-01', '2026-12-31', TODAY);
    expect(cal.marks['2026-12-07']).toBe('saltado'); // lunes: tocaba
    expect(cal.marks['2026-12-08']).toBe('descanso'); // martes: con esa rutina no tocaba
    expect(cal.marks['2026-12-15']).toBe('saltado'); // semana sin anotar: la activa (Arnold)
  });

  it('muestra lo que se hizo un día, con el récord', async () => {
    const { db, arnold } = await setup();
    const mon = arnold.days[0];
    await logSets(db, '2026-12-07', mon, 2, 60);
    await logSets(db, '2026-12-14', mon, 2, 70);
    const day = await loadDayHistory(db, '2026-12-14');
    expect(day.dayName).toBe('Pecho/Espalda');
    expect(day.totalSets).toBe(2);
    expect(day.exercises).toHaveLength(1);
    expect(day.exercises[0].sets.map((s) => s.weightKg)).toEqual([70, 70]);
    expect(day.exercises[0].record).toBe(true);
    expect((await loadDayHistory(db, '2026-12-07')).exercises[0].record).toBe(false);
  });
});
