/// <reference types="node" />
import { addExercise, addVariant, getExercise, setDefaultVariant } from '../catalog';
import { setMachinePhoto } from '../machine';
import { migrate } from '../migrations';
import { listGoals, saveGoal } from '../progress';
import { addScheduled, getActiveRoutine } from '../routine';
import { addSet, getLastVariantId, loadLogState } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { deleteCustomVariant, variantUsage } from '../variant-delete';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TODAY = '2026-12-22';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const id = await addExercise(db, {
    name: 'Máquina rara',
    primaryMuscle: 'gluteo',
    kind: 'aislamiento',
    firstVariant: { name: 'Azul', equipment: 'maquina', unit: 'kg' },
  });
  const blue = (await getExercise(db, id))!.variants[0].id;
  const red = await addVariant(db, id, { name: 'Roja', equipment: 'maquina', unit: 'lb' });
  const log = (date: string, variantId: string, scheduledExerciseId: string | null = null) =>
    addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId,
      exerciseId: id,
      variantId,
      weightKg: 40,
      reps: 10,
      rir: null,
    });
  const visible = async () => (await getExercise(db, id))!.variants.map((v) => v.id);
  const all = async () => (await getExercise(db, id, true))!.variants.map((v) => v.id);
  return { db, id, blue, red, log, visible, all };
}

describe('borrar una variante propia', () => {
  it('sin series se borra del todo, con su foto y su meta', async () => {
    const { db, red, all, blue } = await setup();
    await setMachinePhoto(db, red, 'abc', '2026-12-22T10:00:00.000Z');
    await saveGoal(db, { variantId: red, targetKg: 60, deadline: null }, TODAY);
    expect(await variantUsage(db, red)).toEqual({ sets: 0, goals: 1 });
    expect(await deleteCustomVariant(db, red)).toBe('borrada');
    expect(await all()).toEqual([blue]);
    expect(await listGoals(db)).toEqual([]);
  });

  it('con series se archiva: no se puede elegir, pero el historial y la meta siguen', async () => {
    const { db, id, blue, red, log, visible, all } = await setup();
    await log('2026-12-10', blue);
    await log('2026-12-15', red);
    await saveGoal(db, { variantId: red, targetKg: 60, deadline: null }, TODAY);
    expect(await deleteCustomVariant(db, red)).toBe('archivada');
    expect(await visible()).toEqual([blue]);
    expect(await all()).toEqual([blue, red]);
    expect((await listGoals(db)).map((g) => g.variant.name)).toEqual(['Roja']);
    expect(await getLastVariantId(db, id)).toBe(blue);
  });

  it('si era la de por defecto, pasa a serlo otra', async () => {
    const { db, id, blue, red } = await setup();
    await setDefaultVariant(db, id, red);
    await deleteCustomVariant(db, red);
    expect((await getExercise(db, id))!.variants).toMatchObject([{ id: blue, isDefault: true }]);
  });

  it('las series de hoy siguen a la vista en la hoja aunque se borre su variante', async () => {
    const { db, id, blue, red, log } = await setup();
    const day = (await getActiveRoutine(db))!.days[0];
    const slot = await addScheduled(db, day.id, id, { sets: 3, repsMin: 10, repsMax: 12 });
    const ex = (await getActiveRoutine(db))!.days[0].exercises.find((e) => e.id === slot)!;
    await log(TODAY, red, slot);
    await deleteCustomVariant(db, red);
    const state = await loadLogState(db, ex, TODAY, {});
    expect(state!.today).toHaveLength(1);
    expect(state!.variants.map((v) => v.id)).toEqual([blue, red]);
    expect(state!.variant.id).toBe(red);
    const tomorrow = await loadLogState(db, ex, '2026-12-23', {});
    expect(tomorrow!.variants.map((v) => v.id)).toEqual([blue]);
  });

  it('no deja borrar la última ni las que trae la app', async () => {
    const { db, blue, red } = await setup();
    await deleteCustomVariant(db, red);
    await expect(deleteCustomVariant(db, blue)).rejects.toThrow('at least one');
    await expect(deleteCustomVariant(db, 'press-banca.barra')).rejects.toThrow('only custom');
  });
});
