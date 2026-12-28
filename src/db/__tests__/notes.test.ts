import { exportData, importData } from '../backup';
import { loadDayHistory } from '../calendar';
import { migrate } from '../migrations';
import { getDayNote, keepNote, loadSheetNotes, saveDayNote, saveExerciseNote } from '../notes';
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

it('la nota sale solo la próxima vez que se hace esa variante', async () => {
  const { db, log, past } = await open();
  await log('2026-12-07');
  await saveExerciseNote(db, bar, '2026-12-07', '  probar el agarre cerrado ');
  expect(await loadSheetNotes(db, bar, '2026-12-07')).toEqual({ today: 'probar el agarre cerrado', past: [] });
  expect(await past('2026-12-14')).toEqual([{ date: '2026-12-07', text: 'probar el agarre cerrado', kept: false }]);
  await log('2026-12-14');
  // Hoy no se va al guardar series; la vez siguiente ya no sale.
  expect(await past('2026-12-14')).toHaveLength(1);
  expect(await past('2026-12-21')).toEqual([]);
  expect(await past('2026-12-14', 'press-banca.mancuernas')).toEqual([]);
});

it('mantenerla la muestra una vez más, con su fecha, y se puede deshacer', async () => {
  const { db, log, past } = await open();
  await log('2026-12-07');
  await saveExerciseNote(db, bar, '2026-12-07', 'nota');
  await log('2026-12-14');
  await keepNote(db, bar, '2026-12-07', '2026-12-14', true);
  expect(await past('2026-12-14')).toEqual([{ date: '2026-12-07', text: 'nota', kept: true }]);
  await saveExerciseNote(db, bar, '2026-12-14', 'otra');
  expect((await past('2026-12-21')).map((n) => n.date)).toEqual(['2026-12-14', '2026-12-07']);
  await keepNote(db, bar, '2026-12-07', '2026-12-21', true);
  await keepNote(db, bar, '2026-12-07', '2026-12-21', false);
  await log('2026-12-21');
  expect(await past('2026-12-21')).toHaveLength(2);
  expect(await past('2026-12-28')).toEqual([]);
});

it('corregirla no la deja de mantener, y vacía se borra', async () => {
  const { db, past } = await open();
  await saveExerciseNote(db, bar, '2026-12-07', 'nota');
  await keepNote(db, bar, '2026-12-07', '2026-12-14', true);
  await saveExerciseNote(db, bar, '2026-12-07', 'corregida');
  expect(await past('2026-12-14')).toEqual([{ date: '2026-12-07', text: 'corregida', kept: true }]);
  await saveExerciseNote(db, bar, '2026-12-07', '  ');
  expect(await past('2026-12-14')).toEqual([]);
  await saveDayNote(db, '2026-12-07', 'poco sueño');
  expect(await getDayNote(db, '2026-12-07')).toBe('poco sueño');
  await saveDayNote(db, '2026-12-07', '');
  expect(await getDayNote(db, '2026-12-07')).toBe('');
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
  expect(await other.past('2026-12-14')).toHaveLength(1);
  expect(await getDayNote(other.db, '2026-12-07')).toBe('poco sueño');
});
