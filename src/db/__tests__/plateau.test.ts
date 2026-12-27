/// <reference types="node" />
import { addDays } from '@/domain/week';

import { exportData, importData } from '../backup';
import { migrate } from '../migrations';
import { answerMany, answerPlateau, loadPlateaus, plateauFor, undoPlateau } from '../plateau';
import { getActiveRoutine } from '../routine';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TODAY = '2026-12-21';

/** `n` ejercicios de la rutina hechos dos veces por semana, siempre igual, durante 4 semanas hasta ayer. */
async function setup(n: number) {
  const db = openTestDatabase();
  await migrate(db);
  const routine = (await getActiveRoutine(db))!;
  const variants = await db.getAllAsync<{ id: string; exercise_id: string }>(
    `SELECT id, exercise_id FROM variant WHERE is_default = 1`,
  );
  const picked = [...new Map(routine.days.flatMap((d) => d.exercises).map((e) => [e.options[0].exerciseId, e]))]
    .slice(0, n)
    .map(([exerciseId, ex]) => ({
      ex,
      exerciseId,
      variantId: variants.find((v) => v.exercise_id === exerciseId)!.id,
      day: routine.days.find((d) => d.exercises.includes(ex))!,
    }));
  const log = async (date: string) => {
    for (const p of picked) {
      for (let i = 0; i < p.ex.sets; i++) {
        await addSet(db, {
          date,
          routineDayId: p.day.id,
          scheduledExerciseId: p.ex.id,
          exerciseId: p.exerciseId,
          variantId: p.variantId,
          weightKg: 60,
          reps: p.ex.repsMin,
          rir: null,
          deload: false,
        });
      }
    }
  };
  for (let d = 28; d > 0; d -= 3) await log(addDays(TODAY, -d));
  const load = (today = TODAY, beforeToday = false) =>
    loadPlateaus(db, { routine, deloading: false, flags: {}, today, beforeToday });
  return { db, routine, picked, log, load };
}

describe('ejercicios estancados', () => {
  it('uno solo se avisa en él, y la respuesta se puede deshacer', async () => {
    const { db, picked, log, load } = await setup(1);
    const { variantId } = picked[0];
    const all = await load();
    expect(all.many).toBe(false);
    expect(all.stuck).toEqual([{ exerciseId: picked[0].exerciseId, variantId, weeks: 4 }]);
    const state = plateauFor(all, variantId);
    if (state?.kind !== 'estancado') throw new Error('debería estar estancado');

    await answerPlateau(db, variantId, { kind: 'bajar', on: TODAY, after: state.last });
    expect((await load()).states[variantId]).toEqual({ kind: 'reinicio', fix: 'bajar' });
    expect((await load()).stuck).toEqual([]);
    await undoPlateau(db, variantId, TODAY);
    expect((await load()).stuck).toHaveLength(1);

    // Mientras se anota hoy, sigue lo que se aceptó; con lo de hoy ya hecho, quedó atrás.
    await answerPlateau(db, variantId, { kind: 'bajar', on: TODAY, after: state.last });
    await log(TODAY);
    expect((await load(TODAY, true)).states[variantId]).toEqual({ kind: 'reinicio', fix: 'bajar' });
    expect((await load()).states[variantId]).toBeUndefined();
  });

  it('con tres o más se propone una descarga, y con «Ahora no» se avisa en cada uno', async () => {
    const { db, routine, picked, load } = await setup(3);
    const all = await load();
    expect(all.many).toBe(true);
    expect(all.stuck).toHaveLength(3);
    expect(plateauFor(all, picked[0].variantId)).toBeNull();
    await answerMany(db, routine, TODAY, 'no');
    const after = await load();
    expect(after.many).toBe(false);
    expect(plateauFor(after, picked[0].variantId)).toMatchObject({ kind: 'estancado' });
    await answerMany(db, routine, TODAY, 'descarga');
    expect((await loadWeekState(db, TODAY))!.week.deload).not.toBeNull();
  });

  it('las respuestas van en la copia de seguridad', async () => {
    const { db, picked, load } = await setup(1);
    await answerPlateau(db, picked[0].variantId, { kind: 'no', on: TODAY, after: addDays(TODAY, -1) });
    const backup = await exportData(db, `${TODAY}T12:00:00.000Z`);
    const other = openTestDatabase();
    await migrate(other);
    await importData(other, backup, `${TODAY}T12:00:00.000Z`);
    expect(await other.getAllAsync(`SELECT variant_id, kind FROM plateau_answer`)).toEqual([
      { variant_id: picked[0].variantId, kind: 'no' },
    ]);
    expect((await load()).stuck).toEqual([]);
  });
});
