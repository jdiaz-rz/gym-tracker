/// <reference types="node" />
import { addExercise, listExercises } from '../catalog';
import { deleteCustomExercise, exerciseUsage } from '../exercise-delete';
import { loadDayHistory } from '../calendar';
import { migrate } from '../migrations';
import { addScheduled, getActiveRoutine } from '../routine';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TODAY = '2026-12-21';
const V = { sets: 3, repsMin: 10, repsMax: 12, restMinSec: 60, restMaxSec: 90 };

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const id = await addExercise(db, {
    name: 'Máquina rara',
    primaryMuscle: 'gluteo',
    kind: 'aislamiento',
    firstVariant: { name: 'Máquina', equipment: 'maquina', unit: 'kg' },
  });
  const variant = (await db.getFirstAsync<{ id: string }>(`SELECT id FROM variant WHERE exercise_id = ?`, id))!.id;
  const day = (await getActiveRoutine(db))!.days[2];
  const slot = await addScheduled(db, day.id, id, V);
  const slots = async () =>
    (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM scheduled_exercise WHERE id = ?`, slot))!.n;
  const listed = async () => (await listExercises(db)).some((e) => e.id === id);
  return { db, id, variant, day, slots, listed };
}

describe('borrar un ejercicio propio', () => {
  it('sin series se borra del todo y sale de la rutina', async () => {
    const { db, id, slots, listed } = await setup();
    expect(await exerciseUsage(db, id)).toEqual({ sets: 0, days: 1 });
    expect(await deleteCustomExercise(db, id, TODAY)).toBe('borrado');
    expect(await slots()).toBe(0);
    expect(await listed()).toBe(false);
    expect(await db.getFirstAsync(`SELECT 1 FROM exercise WHERE id = ?`, id)).toBeNull();
  });

  it('con series se archiva: sale de la lista pero el historial se conserva', async () => {
    const { db, id, variant, day, slots, listed } = await setup();
    await addSet(db, {
      date: '2026-12-16',
      routineDayId: day.id,
      scheduledExerciseId: null,
      exerciseId: id,
      variantId: variant,
      weightKg: 40,
      reps: 12,
      rir: null,
    });
    expect((await exerciseUsage(db, id)).sets).toBe(1);
    expect(await deleteCustomExercise(db, id, TODAY)).toBe('archivado');
    expect(await slots()).toBe(0);
    expect(await listed()).toBe(false);
    const history = await loadDayHistory(db, '2026-12-16');
    expect(history.exercises.map((e) => e.exerciseName)).toEqual(['Máquina rara']);
  });

  it('los ejercicios de la app no se pueden borrar', async () => {
    const { db } = await setup();
    await expect(deleteCustomExercise(db, 'press-banca', TODAY)).rejects.toThrow();
  });
});
