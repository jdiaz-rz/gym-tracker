import { exportData, importData } from '../backup';
import { loadDayHistory } from '../calendar';
import { addDrop, deleteDrop, updateDrop } from '../drops';
import { migrate } from '../migrations';
import { getVariantSets, listRecords } from '../progress';
import { getActiveRoutine } from '../routine';
import { writeScheduled } from '../routine-edit';
import { addSet, deleteSet, getDayProgress, getPreviousSets, getSetsForDate } from '../session';
import { loadSummary } from '../summary';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadItems, saveItems } from '../today';
import { baseItems } from '@/domain/today';
import { volumeKg } from '@/domain/summary';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const DATE = '2026-12-14';
const NOW = '2026-12-14T20:00:00.000Z';
const bench = 'press-banca.barra';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const day = (await getActiveRoutine(db))!.days[0];
  const slot = day.exercises.find((e) => e.options[0].exerciseId === 'press-banca')!;
  const setId = await addSet(db, {
    date: DATE,
    routineDayId: day.id,
    scheduledExerciseId: slot.id,
    exerciseId: 'press-banca',
    variantId: bench,
    weightKg: 80,
    reps: 8,
    rir: null,
  });
  await addDrop(db, setId, { weightKg: 65, reps: 6 });
  await addDrop(db, setId, { weightKg: 52.5, reps: 5 });
  return { db, day, slot, setId };
}

it('van con su serie, en orden, y todo cuenta como una', async () => {
  const { db, day, slot, setId } = await setup();
  const [set, ...others] = await getSetsForDate(db, DATE);
  expect(others).toEqual([]);
  expect(set.drops).toMatchObject([
    { weightKg: 65, reps: 6 },
    { weightKg: 52.5, reps: 5 },
  ]);
  expect((await getDayProgress(db, day, DATE))[slot.id].done).toBe(1);
  expect((await getPreviousSets(db, bench, '2026-12-20'))[0].drops).toHaveLength(2);
  expect((await getVariantSets(db, bench))[0]).toMatchObject({ id: setId, drops: [{ reps: 6 }, { reps: 5 }] });
  expect((await loadDayHistory(db, DATE)).exercises[0].sets).toMatchObject([{ drops: [{ reps: 6 }, { reps: 5 }] }]);
});

it('suman en los kilos del entreno y no tocan los récords', async () => {
  const { db } = await setup();
  const { lifts } = await loadSummary(db, DATE);
  expect(volumeKg(lifts)).toBe(80 * 8 + 65 * 6 + 52.5 * 5);
  expect((await listRecords(db))[0]).toMatchObject({ heaviestKg: 80, heaviestReps: 8, maxReps: 8 });
});

it('se corrigen, se borran y se van con su serie', async () => {
  const { db, setId } = await setup();
  const [first, second] = (await getSetsForDate(db, DATE))[0].drops!;
  await updateDrop(db, first.id, { weightKg: 60, reps: 7 });
  await deleteDrop(db, second.id);
  expect((await getSetsForDate(db, DATE))[0].drops).toEqual([{ id: first.id, weightKg: 60, reps: 7 }]);
  await deleteSet(db, setId);
  expect(await db.getAllAsync(`SELECT * FROM drop_set`)).toEqual([]);
});

it('viajan en la copia, con su marca en la rutina', async () => {
  const { db, day, slot } = await setup();
  await writeScheduled(db, day.id, 0, { ...slot, dropLast: true }, false);
  const other = openTestDatabase();
  await migrate(other);
  await importData(other, await exportData(db, NOW), NOW);
  expect((await getSetsForDate(other, DATE))[0].drops).toHaveLength(2);
  const again = (await getActiveRoutine(other))!.days[0].exercises.find((e) => e.id === slot.id);
  expect(again?.dropLast).toBe(true);
});

it('la marca de solo hoy se guarda como prendida, apagada o como la rutina', async () => {
  const { db, day } = await setup();
  const items = baseItems(day.exercises.slice(0, 3).map((e) => e.id));
  const marks = [true, false, null];
  await saveItems(
    db,
    DATE,
    day.id,
    items.map((it, i) => ({ ...it, dropLast: marks[i] })),
  );
  expect((await loadItems(db, DATE, day.id))?.map((it) => it.dropLast)).toEqual(marks);
});
