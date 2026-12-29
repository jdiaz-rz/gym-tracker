import { exportData, importData } from '../backup';
import { loadDayHistory } from '../calendar';
import { migrate } from '../migrations';
import { getDayNote, hideNote, loadSheetNotes, saveDayNote, saveExerciseNote } from '../notes';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const bar = 'press-banca.barra';
const open = async () => {
  const db = openTestDatabase();
  await migrate(db);
  const log = (date: string, variantId = bar) =>
    addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: variantId.split('.')[0],
      variantId,
      weightKg: 60,
      reps: 8,
      rir: null,
      deload: false,
    });
  const past = async (date: string, variantId = bar) => (await loadSheetNotes(db, variantId, date)).past;
  return { db, log, past };
};

it('la nota sale cada vez que se hace esa variante, hasta escribir otra', async () => {
  const { db, log, past } = await open();
  await log('2026-12-07');
  await saveExerciseNote(db, bar, '2026-12-07', '  asiento en 4 ');
  expect(await loadSheetNotes(db, bar, '2026-12-07')).toEqual({ today: 'asiento en 4', past: null });
  await log('2026-12-14');
  expect(await past('2026-12-14')).toEqual({ date: '2026-12-07', text: 'asiento en 4', hidden: false });
  expect(await past('2026-12-21')).toMatchObject({ date: '2026-12-07' });
  expect(await past('2026-12-14', 'press-banca.mancuernas')).toBeNull();
  await saveExerciseNote(db, bar, '2026-12-21', 'asiento en 5');
  expect(await past('2026-12-21')).toMatchObject({ date: '2026-12-07' });
  expect(await past('2026-12-28')).toMatchObject({ date: '2026-12-21' });
});

it('quitarla la esconde sin que vuelva una más vieja, y se puede deshacer', async () => {
  const { db, past } = await open();
  await saveExerciseNote(db, bar, '2026-12-07', 'vieja');
  await saveExerciseNote(db, bar, '2026-12-14', 'nueva');
  await hideNote(db, bar, '2026-12-14', true);
  expect(await past('2026-12-21')).toMatchObject({ text: 'nueva', hidden: true });
  await hideNote(db, bar, '2026-12-14', false);
  expect(await past('2026-12-21')).toMatchObject({ text: 'nueva', hidden: false });
});

it('vacía se borra', async () => {
  const { db } = await open();
  await saveExerciseNote(db, bar, '2026-12-07', 'nota');
  await saveExerciseNote(db, bar, '2026-12-07', '  ');
  expect(await loadSheetNotes(db, bar, '2026-12-07')).toEqual({ today: '', past: null });
});

it('el historial del día la trae con su ejercicio, también sin series', async () => {
  const { db, log } = await open();
  await log('2026-12-07');
  await saveExerciseNote(db, bar, '2026-12-07', 'con series');
  await saveExerciseNote(db, 'remo-t.maquina', '2026-12-07', 'sin series');
  const day = await loadDayHistory(db, '2026-12-07');
  expect(day.exercises.map((e) => [e.variantId, e.sets.length, e.note])).toEqual([
    [bar, 1, 'con series'],
    ['remo-t.maquina', 0, 'sin series'],
  ]);
});

it('van en la copia de seguridad', async () => {
  const { db } = await open();
  await saveExerciseNote(db, bar, '2026-12-07', 'nota');
  await saveDayNote(db, '2026-12-07', 'poco sueño');
  const backup = await exportData(db, '2026-12-08T00:00:00.000Z');
  const other = await open();
  await importData(other.db, backup, '2026-12-08T00:00:00.000Z');
  expect(await other.past('2026-12-14')).toMatchObject({ text: 'nota' });
  expect(await getDayNote(other.db, '2026-12-07')).toBe('poco sueño');
});
