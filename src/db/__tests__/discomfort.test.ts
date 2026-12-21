/// <reference types="node" />
import { exportData, importData, undoImport } from '../backup';
import { addExercise } from '../catalog';
import {
  addIndication,
  checkDiscomfort,
  deleteAllDiscomforts,
  deleteDiscomfort,
  endDiscomfort,
  levelHistory,
  listDiscomforts,
  listIndications,
  loadBody,
  saveDiscomfort,
  setOverride,
} from '../discomfort';
import { deleteCustomExercise } from '../exercise-delete';
import { migrate } from '../migrations';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const TODAY = '2026-12-21';
const KNEE = { part: 'rodilla', side: 'derecha', level: 5, since: '2026-12-14', note: ' al bajar ' } as const;

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

describe('molestias en la base', () => {
  it('sin nada activo no hay avisos', async () => {
    const db = await setup();
    expect(await loadBody(db, TODAY)).toMatchObject({ discomforts: [], indications: [], flags: {} });
  });

  it('se crea, se corrige y se sigue cómo va; al pasar deja de avisar pero queda', async () => {
    const db = await setup();
    const id = await saveDiscomfort(db, KNEE, TODAY);
    expect((await listDiscomforts(db))[0]).toMatchObject({ id, note: 'al bajar', checked: TODAY, ended: null });
    expect((await loadBody(db, TODAY)).flags.sentadilla.level).toBe(5);

    await checkDiscomfort(db, id, 3, '2026-12-28');
    expect(await levelHistory(db, id)).toEqual([
      { date: TODAY, level: 5 },
      { date: '2026-12-28', level: 3 },
    ]);
    await endDiscomfort(db, id, '2027-01-02');
    expect((await loadBody(db, '2027-01-02')).flags).toEqual({});
    expect((await listDiscomforts(db))[0]).toMatchObject({ level: 3, ended: '2027-01-02' });
    await endDiscomfort(db, id, null);
    expect((await loadBody(db, '2027-01-03')).flags.sentadilla.level).toBe(3);
  });

  it('una parte del centro no guarda lado', async () => {
    const db = await setup();
    await saveDiscomfort(db, { ...KNEE, part: 'espalda_baja' }, TODAY);
    expect((await listDiscomforts(db))[0].side).toBeNull();
  });

  it('la persona corrige qué ejercicios le molestan', async () => {
    const db = await setup();
    const id = await saveDiscomfort(db, KNEE, TODAY);
    await setOverride(db, id, 'sentadilla', false);
    await setOverride(db, id, 'press-banca', true);
    let { flags } = await loadBody(db, TODAY);
    expect(flags.sentadilla).toBeUndefined();
    expect(flags['press-banca'].level).toBe(5);
    await setOverride(db, id, 'sentadilla', null);
    ({ flags } = await loadBody(db, TODAY));
    expect(flags.sentadilla.level).toBe(5);
    await deleteDiscomfort(db, id);
    expect((await loadBody(db, TODAY)).flags).toEqual({});
  });
});

describe('indicaciones en la base', () => {
  it('guarda cada tipo y deja de contar después de su fecha', async () => {
    const db = await setup();
    await addIndication(db, { kind: 'no_musculo', muscle: 'triceps', until: TODAY });
    await addIndication(db, { kind: 'no_ejercicio', exerciseId: 'sentadilla', until: null });
    await addIndication(db, { kind: 'tope', exerciseId: 'press-banca', maxKg: 40, unit: 'kg', until: null });
    await addIndication(db, { kind: 'nota', text: 'Movilidad de cadera', until: null });
    const { flags, indications } = await loadBody(db, TODAY);
    expect(indications.map((i) => i.kind)).toEqual(['no_musculo', 'no_ejercicio', 'tope', 'nota']);
    expect(flags['press-frances'].stop?.kind).toBe('no_musculo');
    expect(flags.sentadilla.stop?.kind).toBe('no_ejercicio');
    expect(flags['press-banca'].cap?.maxKg).toBe(40);
    const later = await loadBody(db, '2026-12-22');
    expect(later.flags['press-frances']).toBeUndefined();
    // La vencida sigue en la lista hasta que la quites.
    expect(await listIndications(db)).toHaveLength(4);
  });

  it('borrar un ejercicio propio se lleva sus indicaciones y correcciones', async () => {
    const db = await setup();
    const ex = await addExercise(db, {
      name: 'Mío',
      primaryMuscle: 'biceps',
      kind: 'aislamiento',
      firstVariant: { name: 'Polea', equipment: 'polea', unit: 'kg' },
    });
    const id = await saveDiscomfort(db, KNEE, TODAY);
    await setOverride(db, id, ex, true);
    await addIndication(db, { kind: 'no_ejercicio', exerciseId: ex, until: null });
    expect(await deleteCustomExercise(db, ex, TODAY)).toBe('borrado');
    expect(await listIndications(db)).toEqual([]);
    expect((await loadBody(db, TODAY)).overrides).toEqual([]);
  });
});

it('va en la copia, y borrar todo también lo saca de "Deshacer importación"', async () => {
  const db = await setup();
  const id = await saveDiscomfort(db, KNEE, TODAY);
  await setOverride(db, id, 'press-banca', true);
  await addIndication(db, { kind: 'nota', text: 'Movilidad', until: null });
  const backup = await exportData(db, '2026-12-21T12:00:00.000Z');
  await importData(db, backup, '2026-12-21T13:00:00.000Z');
  expect((await loadBody(db, TODAY)).flags['press-banca'].level).toBe(5);
  await deleteAllDiscomforts(db);
  expect(await undoImport(db)).toBe(true);
  expect(await listDiscomforts(db)).toEqual([]);
  expect(await listIndications(db)).toEqual([]);
});
