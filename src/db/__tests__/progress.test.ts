/// <reference types="node" />
import { migrate } from '../migrations';
import { deleteGoal, getVariantSets, listGoals, listRecords, saveGoal } from '../progress';
import { addSet, loadLogState } from '../session';
import { getActiveRoutine } from '../routine';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const variants = await db.getAllAsync<{ id: string }>(
    `SELECT id FROM variant WHERE exercise_id = 'press-banca' ORDER BY sort_order, created_at`,
  );
  const log = (date: string, variantId: string, weightKg: number, reps: number) =>
    addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: 'press-banca',
      variantId,
      weightKg,
      reps,
      rir: null,
    });
  return { db, barra: variants[0].id, otra: variants[1].id, log };
}

describe('progreso', () => {
  it('historial ordenado y récord en la variante más usada', async () => {
    const { db, barra, otra, log } = await setup();
    await log('2026-12-10', barra, 80, 8);
    await log('2026-12-03', barra, 75, 10);
    await log('2026-12-14', otra, 60, 12);
    const sets = await getVariantSets(db, barra);
    expect(sets.map((s) => s.date)).toEqual(['2026-12-03', '2026-12-10']);

    const records = await listRecords(db);
    expect(records).toHaveLength(1);
    expect(records[0].variant.id).toBe(barra);
    expect(records[0].heaviestKg).toBe(80);
    expect(records[0].otherVariants).toBe(1);
    expect(records[0].sessions).toBe(2);
    expect(records[0].days).toEqual([
      { date: '2026-12-03', value: 75 },
      { date: '2026-12-10', value: 80 },
    ]);
  });

  it('metas: punto de partida, avance y borrar', async () => {
    const { db, barra, otra, log } = await setup();
    await log('2026-12-03', barra, 80, 5);
    const id = await saveGoal(db, { variantId: barra, targetKg: 100, deadline: '2027-12-20' }, '2026-12-20');
    let [view] = await listGoals(db);
    expect(view.goal).toMatchObject({ startKg: 80, createdOn: '2026-12-20', targetKg: 100 });
    expect(view.exercise.id).toBe('press-banca');
    expect(view.reachedOn).toBeNull();

    await log('2027-03-01', barra, 100, 1);
    [view] = await listGoals(db);
    expect(view).toMatchObject({ currentKg: 100, reachedOn: '2027-03-01' });

    // Cambiar la meta conserva el punto de partida; cambiar de variante lo vuelve a tomar.
    await saveGoal(db, { id, variantId: barra, targetKg: 110, deadline: '2028-01-01' }, '2027-03-02');
    expect((await listGoals(db))[0].goal).toMatchObject({ startKg: 80, targetKg: 110, createdOn: '2026-12-20' });
    await saveGoal(db, { id, variantId: otra, targetKg: 90, deadline: '2028-01-01' }, '2027-03-02');
    expect((await listGoals(db))[0].goal).toMatchObject({ startKg: 0, createdOn: '2027-03-02' });

    // Sin fecha límite: queda al final de la lista.
    const other = await saveGoal(db, { variantId: barra, targetKg: 120, deadline: null }, '2027-03-02');
    expect((await listGoals(db)).map((g) => g.goal.id)).toEqual([id, other]);
    await deleteGoal(db, other);

    await deleteGoal(db, id);
    expect(await listGoals(db)).toEqual([]);
  });

  it('la hoja sabe las series de antes de hoy, para avisar un récord', async () => {
    const { db, barra, log } = await setup();
    const routine = (await getActiveRoutine(db))!;
    const ex = routine.days
      .flatMap((d) => d.exercises)
      .find((e) => e.options.some((o) => o.exerciseId === 'press-banca'))!;
    await log('2026-12-03', barra, 80, 10);
    await log('2026-12-20', barra, 90, 5);
    const state = (await loadLogState(db, ex, '2026-12-20', { exerciseId: 'press-banca', variantId: barra }))!;
    expect(state.earlier.map((s) => s.date)).toEqual(['2026-12-03']);
    expect(state.rule).toEqual({ kind: 'carga' });
  });

  it('en máquina asistida el récord y la meta son la menor ayuda', async () => {
    const { db } = await setup();
    const variantId = 'dominadas.asistida';
    const log = (date: string, weightKg: number, reps: number) =>
      addSet(db, {
        date,
        routineDayId: null,
        scheduledExerciseId: null,
        exerciseId: 'dominadas',
        variantId,
        weightKg,
        reps,
        rir: null,
      });
    await log('2026-12-03', 40, 10);
    await log('2026-12-10', 30, 8);
    await log('2026-12-10', 45, 12);
    const [record] = await listRecords(db);
    expect(record).toMatchObject({ assisted: true, added: false, heaviestKg: 30 });
    // De cada día, la menor ayuda.
    expect(record.days.map((d) => d.value)).toEqual([40, 30]);

    await saveGoal(db, { variantId, targetKg: 10, deadline: null }, '2026-12-20');
    let [view] = await listGoals(db);
    expect(view.goal.startKg).toBe(30);
    expect([view.currentKg, view.reachedOn]).toEqual([30, null]);
    await log('2027-01-10', 5, 6);
    [view] = await listGoals(db);
    expect([view.currentKg, view.reachedOn]).toEqual([5, '2027-01-10']);

    // La meta puede ser hacerlo sin ayuda.
    await saveGoal(db, { id: view.goal.id, variantId, targetKg: 0, deadline: null }, '2027-01-11');
    [view] = await listGoals(db);
    expect([view.goal.targetKg, view.reachedOn]).toEqual([0, null]);
  });
});
