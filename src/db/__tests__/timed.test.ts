import { exportData, importData } from '../backup';
import { loadDayHistory } from '../calendar';
import { addExercise, getExercise, getVariant, listExercises } from '../catalog';
import { markTimed } from '../catalog-fixes';
import { loadLifts } from '../machine-ease';
import { migrate } from '../migrations';
import { listRecords } from '../progress';
import { addScheduled, getActiveRoutine } from '../routine';
import { addSet } from '../session';
import { loadSummary } from '../summary';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TIMED = ['colgarse-barra', 'hollow-hold', 'paseo-granjero', 'plancha', 'plancha-lateral', 'sentadilla-pared'];

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const timedIds = async (db: Awaited<ReturnType<typeof setup>>) =>
  (await listExercises(db)).filter((e) => e.timed).map((e) => e.id);

it('el catálogo trae seis que se miden por tiempo, y la variante también lo sabe', async () => {
  const db = await setup();
  expect((await timedIds(db)).sort()).toEqual(TIMED);
  expect((await getExercise(db, 'plancha'))?.variants[0].timed).toBe(true);
  expect((await getVariant(db, 'press-banca.barra'))?.timed).toBe(false);
  expect((await getVariant(db, 'paseo-granjero.mancuernas'))?.dumbbellPair).toBe(true);
});

it('uno propio se crea por tiempo o por repeticiones', async () => {
  const db = await setup();
  const own = { name: 'L-sit', primaryMuscle: 'abdomen', kind: 'aislamiento' } as const;
  const firstVariant = { name: 'Suelo', equipment: 'peso_corporal', unit: 'kg' } as const;
  const id = await addExercise(db, { ...own, timed: true, firstVariant });
  const other = await addExercise(db, { ...own, name: 'Otro', firstVariant });
  expect((await getExercise(db, id))?.exercise.timed).toBe(true);
  expect((await getExercise(db, other))?.exercise.timed).toBe(false);
});

it('una copia de antes de que existieran queda con los seis', async () => {
  const db = await setup();
  const old = await exportData(db, '2026-12-01T10:00:00.000Z');
  old.schemaVersion = 33;
  old.tables.variant = old.tables.variant!.filter((v) => !TIMED.includes(String(v.exercise_id)));
  old.tables.exercise = old.tables
    .exercise!.filter((e) => !TIMED.includes(String(e.id)))
    .map(({ timed: _, ...e }) => e);
  await importData(db, old, '2026-12-27T10:00:00.000Z');
  expect((await timedIds(db)).sort()).toEqual(TIMED);
  expect((await getVariant(db, 'paseo-granjero.mancuernas'))?.dumbbellPair).toBe(true);
});

it('lo que la persona cambió después no se pisa', async () => {
  const db = await setup();
  await db.runAsync(`UPDATE variant SET dumbbell_pair = 0 WHERE id = 'paseo-granjero.mancuernas'`);
  await markTimed(db);
  expect((await getVariant(db, 'paseo-granjero.mancuernas'))?.dumbbellPair).toBe(false);
});

it('en la rutina, en el historial y en el resumen se sabe que son segundos; en los rangos no entran', async () => {
  const db = await setup();
  const day = (await getActiveRoutine(db))!.days[0];
  const range = { sets: 3, repsMin: 30, repsMax: 60 };
  const scheduledExerciseId = await addScheduled(db, day.id, 'plancha', range);
  const ex = (await getActiveRoutine(db))!.days[0].exercises.at(-1)!;
  expect(ex.options).toEqual([{ exerciseId: 'plancha', exerciseName: 'Plancha', timed: true }]);

  const date = '2026-12-21';
  const place = { date, routineDayId: day.id, scheduledExerciseId };
  await addSet(db, { ...place, exerciseId: 'plancha', variantId: 'plancha.suelo', weightKg: 10, reps: 75, rir: null });
  expect((await loadDayHistory(db, date)).exercises[0].timed).toBe(true);
  expect((await listRecords(db))[0]).toMatchObject({ timed: true, heaviestKg: 10, heaviestReps: 75 });
  expect((await loadSummary(db, date)).lifts[0].rule).toEqual({ kind: 'tiempo' });
  const lifts = await loadLifts(db);
  expect(lifts.sets).toEqual([]);
  expect(lifts.variants.some((v) => v.exerciseId === 'plancha')).toBe(false);
});
