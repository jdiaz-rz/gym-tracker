/// <reference types="node" />
import { getExercise, setVariantDumbbellPair } from '../catalog';
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { addSet, deleteSet, getDayProgress, getPreviousSets, loadLogState, updateSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { type ScheduledExercise, optionOf } from '@/domain/routine';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const routine = await getActiveRoutine(db);
  if (!routine) throw new Error('sin rutina');
  const day = (n: number) => routine.days[n - 1];
  return { db, routine, day };
}

const base = { routineDayId: null, rir: null };

describe('migraciones', () => {
  it('crean la rutina activa completa sobre una base vacía', async () => {
    const { routine } = await setup();
    expect(routine.days).toHaveLength(6);
    expect(routine.days[0].exercises[0].options[0].exerciseName).toBe('Press de banca');
  });

  it('marcan como par de mancuernas solo las variantes de dos mancuernas', async () => {
    const { db } = await setup();
    const pair = async (exerciseId: string, variantId: string) =>
      (await getExercise(db, exerciseId))?.variants.find((v) => v.id === variantId)?.dumbbellPair;
    expect(await pair('press-banca', 'press-banca.mancuernas')).toBe(true);
    expect(await pair('remo-mancuerna', 'remo-mancuerna.mancuerna')).toBe(false);
    expect(await pair('sentadilla-goblet', 'sentadilla.goblet')).toBe(false);
    expect(await pair('press-banca', 'press-banca.barra')).toBe(false);
    await setVariantDumbbellPair(db, 'remo-mancuerna.mancuerna', true);
    expect(await pair('remo-mancuerna', 'remo-mancuerna.mancuerna')).toBe(true);
  });
});

describe('series y la vez anterior', () => {
  it('la vez anterior es la sesión más reciente antes de hoy con esa variante', async () => {
    const { db, day } = await setup();
    const banca = day(1).exercises[0];
    const set = (date: string, weightKg: number, reps: number) =>
      addSet(db, {
        ...base,
        date,
        scheduledExerciseId: banca.id,
        exerciseId: 'press-banca',
        variantId: 'press-banca.barra',
        weightKg,
        reps,
      });
    await set('2026-12-07', 55, 6);
    await set('2026-12-14', 60, 6);
    await set('2026-12-14', 60, 5);
    await set('2026-12-21', 62.5, 4); // hoy

    const prev = await getPreviousSets(db, 'press-banca.barra', '2026-12-21');
    expect(prev.map((s) => [s.date, s.weightKg, s.reps])).toEqual([
      ['2026-12-14', 60, 6],
      ['2026-12-14', 60, 5],
    ]);
    // Otra variante no cuenta.
    expect(await getPreviousSets(db, 'press-banca.mancuernas', '2026-12-21')).toEqual([]);
  });

  it('una sesión por fecha, creada con la primera serie; se puede corregir y borrar', async () => {
    const { db, day } = await setup();
    const ex = day(1).exercises[0];
    const input = {
      ...base,
      date: '2026-12-21',
      scheduledExerciseId: ex.id,
      exerciseId: 'press-banca',
      variantId: 'press-banca.barra',
    };
    const a = await addSet(db, { ...input, weightKg: 60, reps: 6 });
    await addSet(db, { ...input, weightKg: 60, reps: 5 });
    const sessions = await db.getAllAsync<{ date: string }>('SELECT date FROM session');
    expect(sessions).toEqual([{ date: '2026-12-21' }]);

    await updateSet(db, a, { weightKg: 62.5, reps: 6, rir: 1 });
    await deleteSet(db, a);
    const state = await loadLogState(db, ex, '2026-12-21', {});
    expect(state?.today.map((s) => s.reps)).toEqual([5]);
  });

  it('la hoja propone el ejercicio del puesto y la última variante usada', async () => {
    const { db, day } = await setup();
    const d3 = day(3);
    const alt = d3.exercises[2];
    await addSet(db, {
      ...base,
      date: '2026-12-16',
      scheduledExerciseId: alt.id,
      exerciseId: 'hip-thrust',
      variantId: 'hip-thrust.maquina',
      weightKg: 80,
      reps: 10,
    });
    const state = await loadLogState(db, day(6).exercises[2], '2026-12-19', {});
    expect(state?.exercise.id).toBe('peso-muerto-rumano');

    // El miércoles siguiente vuelve el hip thrust, en la máquina de la vez pasada.
    const next = await loadLogState(db, alt, '2026-12-23', {});
    expect(next?.exercise.id).toBe('hip-thrust');
    expect(next?.variant.id).toBe('hip-thrust.maquina');
  });

  it('se compara con el día en que se hizo en el mismo momento del entreno', async () => {
    const { db } = await setup();
    const ex = { id: 'x', sets: 3, options: [optionOf('press-banca', 'Press de banca')] } as ScheduledExercise;
    let n = 0;
    const set = async (date: string, exerciseId: string, variantId: string, weightKg: number, reps = 8) => {
      const id = await addSet(db, { ...base, date, scheduledExerciseId: null, exerciseId, variantId, weightKg, reps });
      await db.runAsync(`UPDATE exercise_set SET created_at = ? WHERE id = ?`, `${date}T10:00:0${n++}.000Z`, id);
    };
    const bench = (date: string, kg: number) => set(date, 'press-banca', 'press-banca.barra', kg);
    const tiring = (date: string) => set(date, 'press-inclinado', 'press-inclinado.barra', 50);
    await tiring('2026-12-07');
    await bench('2026-12-07', 70);
    await bench('2026-12-14', 80);

    const first = await loadLogState(db, ex, '2026-12-21', {});
    expect(first).toMatchObject({ order: 'igual', skipped: null });
    expect(first?.previous[0].weightKg).toBe(80);
    // Ese día ya hizo otro de pecho antes: vale el día en que también iba cansado.
    await tiring('2026-12-21');
    const later = await loadLogState(db, ex, '2026-12-21', {});
    expect(later?.previous[0].weightKg).toBe(70);
    expect(later?.skipped).toEqual({ date: '2026-12-14', fresher: false });
  });

  it('el progreso del día cuenta las series de hoy por ejercicio programado', async () => {
    const { db, day } = await setup();
    const d1 = day(1);
    const remo = d1.exercises[6]; // remo sentado, hoy cambiado por pull-over
    for (const reps of [12, 11]) {
      await addSet(db, {
        ...base,
        date: '2026-12-21',
        scheduledExerciseId: remo.id,
        exerciseId: 'pull-over',
        variantId: 'pull-over.polea',
        weightKg: 30,
        reps,
      });
    }
    const progress = await getDayProgress(db, d1, '2026-12-21');
    expect(progress[remo.id]).toEqual({ done: 2, exerciseId: 'pull-over' });
    expect(progress[d1.exercises[0].id]).toEqual({ done: 0, exerciseId: 'press-banca' });
  });
});
