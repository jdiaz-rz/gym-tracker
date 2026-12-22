/// <reference types="node" />
import { exportData, getBackupStatus, importData } from '../backup';
import { loadCalendar, loadDayHistory } from '../calendar';
import { migrate } from '../migrations';
import { heaviest, listRecords } from '../progress';
import { getActiveRoutine } from '../routine';
import { addSet, getDayProgress, getSetsForDate, loadLogState, toWarmup, toWorkingSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { addWarmup, deleteWarmup, listWarmups } from '../warmup';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const LUNES = '2026-12-14';
const HOY = '2026-12-21';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const day = (await getActiveRoutine(db))!.days[0];
  const ex = day.exercises[0];
  const what = { exerciseId: 'press-banca', variantId: 'press-banca.barra' };
  const place = { date: HOY, routineDayId: day.id, scheduledExerciseId: ex.id };
  const log = (weightKg: number, date = HOY) => addSet(db, { ...place, date, ...what, weightKg, reps: 8, rir: 2 });
  const warm = (weightKg: number, date = HOY) => addWarmup(db, { date, ...what, weightKg, reps: 10, rir: null });
  const state = async () => (await loadLogState(db, ex, HOY, {}))!;
  return { db, day, ex, place, log, warm, state };
}

it('solo calentar no cuenta: ni progreso, ni récords, ni calendario', async () => {
  const { db, day, ex, warm } = await setup();
  await warm(100);
  expect((await getDayProgress(db, day, HOY))[ex.id].done).toBe(0);
  expect(await listRecords(db)).toEqual([]);
  expect((await heaviest(db, 'press-banca.barra')).kg).toBeNull();
  const calendar = await loadCalendar(db, HOY, HOY, HOY);
  expect([calendar.trained, calendar.first]).toEqual([0, null]);
  expect((await getBackupStatus(db, HOY)).remind).toBe(false);
});

it('la próxima vez se proponen las de la última, y solo si ese día se calentó', async () => {
  const { log, warm, state } = await setup();
  await warm(20, LUNES);
  await warm(30, LUNES);
  await log(40, LUNES);
  expect((await state()).lastWarmups.map((w) => w.weightKg)).toEqual([20, 30]);
  expect((await state()).previous.map((s) => s.weightKg)).toEqual([40]);
  await log(40, '2026-12-17');
  expect((await state()).lastWarmups).toEqual([]);
});

it('una serie pasa a calentamiento y vuelve sin perder nada', async () => {
  const { db, day, ex, place, log } = await setup();
  const id = await log(20);
  // Dos series no se guardan en el mismo instante: así el orden es el de verdad.
  await new Promise((done) => setTimeout(done, 5));
  await log(40);
  const before = await getSetsForDate(db, HOY);
  await toWarmup(db, id);
  expect((await getDayProgress(db, day, HOY))[ex.id].done).toBe(1);
  const [w] = await listWarmups(db, HOY);
  expect(w).toMatchObject({ id, weightKg: 20, reps: 8, rir: 2 });
  await toWorkingSet(db, w, place);
  expect(await listWarmups(db, HOY)).toEqual([]);
  expect(await getSetsForDate(db, HOY)).toEqual(before);
});

it('el historial del día las muestra aparte y no las suma', async () => {
  const { db, log, warm } = await setup();
  await warm(20);
  await log(40);
  const h = await loadDayHistory(db, HOY);
  expect(h.totalSets).toBe(1);
  expect(h.exercises).toHaveLength(1);
  expect(h.exercises[0].warmups.map((w) => w.weightKg)).toEqual([20]);
  expect(h.exercises[0].sets.map((s) => s.weightKg)).toEqual([40]);
});

it('van en la copia, y una copia vieja sin ellas se puede restaurar', async () => {
  const { db, warm } = await setup();
  await warm(20);
  const copy = await exportData(db, `${HOY}T10:00:00Z`);
  const [w] = await listWarmups(db, HOY);
  await deleteWarmup(db, w.id);
  await importData(db, copy, `${HOY}T11:00:00Z`);
  expect(await listWarmups(db, HOY)).toEqual([w]);
  const { warmup_set: _, ...tables } = copy.tables;
  await importData(db, { ...copy, schemaVersion: 23, tables }, `${HOY}T12:00:00Z`);
  expect(await listWarmups(db, HOY)).toEqual([]);
});
