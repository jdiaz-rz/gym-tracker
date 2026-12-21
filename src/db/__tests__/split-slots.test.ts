/// <reference types="node" />
import { splitMixedSlots } from '../catalog-fixes';
import { migrate } from '../migrations';
import { getActiveRoutine, getRoutine } from '../routine';
import { createRoutine, sourceOfRoutine } from '../routines';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

type Db = ReturnType<typeof openTestDatabase>;

/** Vuelve a poner un puesto con varias opciones, como estaba la rutina antes. */
async function mix(db: Db, slot: string, options: string[], mode: 'elegir' | 'alternar') {
  await db.runAsync(`DELETE FROM scheduled_option WHERE scheduled_exercise_id = ?`, slot);
  for (const [i, ex] of options.entries()) {
    await db.runAsync(
      `INSERT INTO scheduled_option (scheduled_exercise_id, position, exercise_id) VALUES (?, ?, ?)`,
      slot,
      i,
      ex,
    );
  }
  await db.runAsync(`UPDATE scheduled_exercise SET option_mode = ? WHERE id = ?`, mode, slot);
}

const optionsOf = async (db: Db, slot: string) =>
  (
    await db.getAllAsync<{ exercise_id: string }>(
      `SELECT exercise_id FROM scheduled_option WHERE scheduled_exercise_id = ? ORDER BY position`,
      slot,
    )
  ).map((r) => r.exercise_id);

describe('un ejercicio por puesto', () => {
  it('la rutina de fábrica ya viene con un ejercicio por puesto', async () => {
    const db = openTestDatabase();
    await migrate(db);
    const arnold = (await getActiveRoutine(db))!;
    expect(arnold.days.every((d) => d.exercises.every((e) => e.options.length === 1))).toBe(true);
    const names = (i: number) => arnold.days[i].exercises.map((e) => e.options[0].exerciseId);
    expect(names(0)).toContain('remo-sentado-polea');
    expect(names(3)).toContain('pull-over');
    expect(names(2)).toContain('hip-thrust');
    expect(names(5)).toContain('peso-muerto-rumano');
    const deadlifts = await db.getAllAsync<{ id: string }>(`SELECT id FROM exercise WHERE id LIKE 'peso-muerto%'`);
    expect(deadlifts.map((d) => d.id).sort()).toEqual([
      'peso-muerto',
      'peso-muerto-piernas-rigidas',
      'peso-muerto-rumano',
      'peso-muerto-sumo',
    ]);
  });

  it('reparte las opciones de los puestos viejos en orden de la semana, también en las copias', async () => {
    const db = openTestDatabase();
    await migrate(db);
    // Como estaba antes: lunes y jueves "remo sentado o pull-over"; miércoles y sábado se alternan.
    await mix(db, 'arnold-split.d1.6', ['remo-sentado-polea', 'pull-over'], 'elegir');
    await mix(db, 'arnold-split.d4.5', ['remo-sentado-polea', 'pull-over'], 'elegir');
    await mix(db, 'arnold-split.d3.3', ['hip-thrust', 'peso-muerto-rumano'], 'alternar');
    await mix(db, 'arnold-split.d6.3', ['peso-muerto-rumano', 'hip-thrust'], 'alternar');
    const copy = await createRoutine(db, 'Copia', sourceOfRoutine((await getRoutine(db, 'arnold-split'))!));
    const copyDays = await db.getAllAsync<{ id: string; weekday: number }>(
      `SELECT id, weekday FROM routine_day WHERE routine_id = ? ORDER BY weekday`,
      copy,
    );
    const copyPierna = await db.getAllAsync<{ id: string }>(
      `SELECT DISTINCT se.id FROM scheduled_exercise se JOIN scheduled_option o ON o.scheduled_exercise_id = se.id JOIN routine_day d ON d.id = se.routine_day_id
       WHERE se.routine_day_id IN (?, ?) AND o.exercise_id IN ('hip-thrust', 'peso-muerto-rumano')
       ORDER BY d.weekday`,
      copyDays[2].id,
      copyDays[5].id,
    );

    await splitMixedSlots(db);

    expect(await optionsOf(db, 'arnold-split.d1.6')).toEqual(['remo-sentado-polea']);
    expect(await optionsOf(db, 'arnold-split.d4.5')).toEqual(['pull-over']);
    expect(await optionsOf(db, 'arnold-split.d3.3')).toEqual(['hip-thrust']);
    expect(await optionsOf(db, 'arnold-split.d6.3')).toEqual(['peso-muerto-rumano']);
    const mode = await db.getFirstAsync<{ m: string }>(
      `SELECT option_mode AS m FROM scheduled_exercise WHERE id = 'arnold-split.d3.3'`,
    );
    expect(mode!.m).toBe('elegir');
    // La copia (hecha cuando los puestos estaban mezclados) se reparte igual.
    expect(copyPierna).toHaveLength(2);
    expect(await optionsOf(db, copyPierna[0].id)).toEqual(['hip-thrust']);
    expect(await optionsOf(db, copyPierna[1].id)).toEqual(['peso-muerto-rumano']);
  });
});
