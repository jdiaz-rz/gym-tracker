/// <reference types="node" />
import { setRoutineMode } from '../cycle';
import { currentDeload, endDeload, setDeloadEvery, startDeload } from '../deload';
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addSet, getPreviousSets } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const MON = '2026-12-21';
const WED = '2026-12-23';
const NEXT_MON = '2026-12-28';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  const ex = routine.days[0].exercises[0];
  const variantId = `${ex.options[0].exerciseId}.maquina`;
  const log = (date: string, weightKg: number, deload = false, dayId = routine.days[0].id) =>
    addSet(db, {
      date,
      routineDayId: dayId,
      scheduledExerciseId: ex.id,
      exerciseId: ex.options[0].exerciseId,
      variantId,
      weightKg,
      reps: 8,
      rir: null,
      deload,
    });
  return { db, routine, ex, variantId, log };
}

describe('descarga', () => {
  it('empieza sola cada tantas semanas, con la mitad de las series y sin fallo', async () => {
    const { db, ex } = await setup();
    await setDeloadEvery(db, 6, '2026-11-09');
    expect(await currentDeload(db, '2026-12-14')).toBeNull();
    const week = (await loadWeekState(db, MON))!.week;
    expect(week.deload).toMatchObject({ start: MON, end: '2026-12-27', mode: 'series' });
    const first = week.todayDay!.exercises[0];
    expect(first.sets).toBe(Math.ceil(ex.sets / 2));
    expect(first.effort).toEqual({ kind: 'reserva', min: 2, max: 3 });
    // El lunes siguiente ya terminó y la próxima queda a 6 semanas.
    expect((await loadWeekState(db, NEXT_MON))!.week.deload).toBeNull();
  });

  it('las sesiones de descarga no cuentan como la vez anterior para la sugerencia', async () => {
    const { db, variantId, log } = await setup();
    await log('2026-12-14', 100);
    await log(MON, 80, true);
    expect((await getPreviousSets(db, variantId, NEXT_MON)).map((s) => s.weightKg)).toEqual([80]);
    expect((await getPreviousSets(db, variantId, NEXT_MON, true)).map((s) => s.weightKg)).toEqual([100]);
  });

  it('a mano: empieza hoy, se puede terminar antes', async () => {
    const { db, routine } = await setup();
    await startDeload(db, routine, WED);
    expect(await currentDeload(db, WED)).toMatchObject({ start: WED, end: '2026-12-27' });
    await endDeload(db, '2026-12-24');
    expect(await currentDeload(db, '2026-12-24')).toBeNull();
    expect(await currentDeload(db, WED)).not.toBeNull();
  });

  it('en ciclo dura una vuelta: tantos días entrenados como tenga la rutina', async () => {
    const { db, routine, log } = await setup();
    await setRoutineMode(db, routine.id, 'ciclo');
    const cyc = (await getActiveRoutine(db))!;
    await startDeload(db, cyc, MON);
    const days = cyc.days.length;
    for (let i = 0; i < days - 1; i++) await log(`2026-12-${21 + i}`, 50, true, cyc.days[i].id);
    const lastDay = `2026-12-${21 + days - 1}`;
    expect(await currentDeload(db, lastDay)).not.toBeNull();
    await log(lastDay, 50, true, cyc.days[days - 1].id);
    expect(await currentDeload(db, `2026-12-${21 + days}`)).toBeNull();
  });
});
