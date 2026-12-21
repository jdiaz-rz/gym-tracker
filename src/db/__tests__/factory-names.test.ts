/// <reference types="node" />
import { matchesSearch } from '@/domain/catalog';
import { draftOf } from '@/domain/day-draft';
import { setLang } from '@/i18n';
import { en } from '@/i18n/en';
import { factory } from '@/i18n/en/factory';
import { es } from '@/i18n/es';

import { addExercise, getExercise, listExercises } from '../catalog';
import { CATALOG_SEED } from '../catalog-seed';
import { EXAMPLES } from '../example-routines';
import { storeRoutineTextsInSpanish } from '../factory-names';
import { migrate } from '../migrations';
import { getActiveRoutine, getRoutine } from '../routine';
import { saveDay } from '../routine-edit';
import { ARNOLD_SPLIT } from '../routine-seed';
import { addDay, createRoutine, listRoutines, renameRoutine, sourceOfSeed } from '../routines';
import { listSavedDays, saveAsDay } from '../saved-days';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

afterEach(() => setLang('es'));

const freshDb = async () => {
  const db = openTestDatabase();
  await migrate(db);
  return db;
};

describe('nombres de fábrica en inglés', () => {
  it('están completos, sin repetir y sin sobrantes', () => {
    expect(Object.keys(factory.exercises).sort()).toEqual(CATALOG_SEED.map((e) => e.id).sort());
    const names = Object.values(factory.exercises).map(([name]) => name);
    expect(new Set(names).size).toBe(names.length);
    const variants = new Set(CATALOG_SEED.flatMap((e) => e.variants.map((v) => v.name)));
    expect(Object.keys(factory.variants).sort()).toEqual([...variants].sort());
    const texts = EXAMPLES.flatMap((r) => [
      r.name,
      ...r.days.flatMap((d) => [d.name, ...d.exercises.map((e) => e.note)]),
    ]).filter(Boolean);
    const starting = [
      [es.routines.list.defaultName, en.routines.list.defaultName],
      [es.names.newDay, en.names.newDay],
      [es.names.savedDay, en.names.savedDay],
    ];
    expect(Object.keys(factory.routine).sort()).toEqual([...new Set(texts), ...starting.map(([k]) => k)].sort());
    for (const [from, to] of starting) expect(factory.routine[from]).toBe(to);
    expect(en.routines.list.copyOf('X')).toBe(`${factory.copyOf}X`);
    // Ida y vuelta sin ambigüedad: no hay dos textos con la misma traducción.
    expect(new Set(Object.values(factory.routine)).size).toBe(Object.keys(factory.routine).length);
  });

  it('siguen al idioma, pero no cambian lo que escribió o renombró la persona', async () => {
    const db = await freshDb();
    await db.runAsync(`UPDATE exercise SET name = 'Mi banca' WHERE id = 'press-banca'`);
    const mine = await addExercise(db, {
      name: 'Dominadas',
      primaryMuscle: 'dorsal',
      kind: 'compuesto',
      firstVariant: { name: 'Polea', equipment: 'polea', unit: 'kg' },
    });
    const nameOf = async (id: string) => (await getExercise(db, id))!;

    expect((await nameOf('sentadilla')).exercise.name).toBe('Sentadilla');
    setLang('en');
    const squat = await nameOf('sentadilla');
    expect(squat.exercise.name).toBe('Squat');
    expect(squat.variants.map((v) => v.name)).toEqual(['Barbell', 'Smith machine']);
    expect((await nameOf('press-banca')).exercise.name).toBe('Mi banca');
    expect((await nameOf(mine)).exercise.name).toBe('Dominadas');
    expect((await nameOf(mine)).variants[0].name).toBe('Polea');
    // La base sigue guardando los de español.
    const row = await db.getFirstAsync<{ name: string }>(`SELECT name FROM exercise WHERE id = 'sentadilla'`);
    expect(row?.name).toBe('Sentadilla');
  });

  it.each(['es', 'en'] as const)('en %s se busca en los dos idiomas', async (lang) => {
    const db = await freshDb();
    setLang(lang);
    const all = await listExercises(db);
    const find = (q: string) => all.filter((e) => matchesSearch(e, q)).map((e) => e.id);
    expect(find('jalón al pecho')).toEqual(find('lat pulldown'));
    expect(find('jalon al pecho')).toHaveLength(2);
    expect(find('goblet squat')).toEqual(['sentadilla-goblet']);
    expect(find('sentadilla goblet')).toEqual(['sentadilla-goblet']);
    expect(find('pushups')).toEqual(['flexiones']);
  });

  it('la rutina, sus días y sus notas siguen al idioma aunque ya estén en uso', async () => {
    const db = await freshDb();
    const names = async () => {
      const r = (await getActiveRoutine(db))!;
      return [r.name, ...r.days.slice(0, 3).map((d) => d.name), r.days[1].exercises[0].note];
    };
    const spanish = await names();
    expect(spanish).toEqual([ARNOLD_SPLIT.name, 'Pecho/Espalda', 'Brazo/Hombro', 'Pierna', 'Con lastre']);
    setLang('en');
    expect(await names()).toEqual([
      'Arnold Split – Chest and triceps priority',
      'Chest/Back',
      'Arms/Shoulders',
      'Legs',
      'With added weight',
    ]);
    setLang('es');
    expect(await names()).toEqual(spanish);
  });

  it('una copia de la de ejemplo hecha en inglés también cambia, y se puede guardar sin perderlo', async () => {
    const db = await freshDb();
    setLang('en');
    const id = await createRoutine(db, 'Copy of Arnold Split – Chest and triceps priority', sourceOfSeed(ARNOLD_SPLIT));
    const day = (await getRoutine(db, id))!.days[0];
    expect(day.name).toBe('Chest/Back');
    await saveDay(db, day.id, draftOf(day), { week: null, from: null });
    await addDay(db, id, 7, day.id, { week: null, from: null });
    await saveAsDay(db, day.id);
    setLang('es');
    const r = (await getRoutine(db, id))!;
    expect(r.name).toBe(`Copia de ${ARNOLD_SPLIT.name}`);
    expect(r.days.map((d) => d.name)).toEqual([...ARNOLD_SPLIT.days.map((d) => d.name), 'Pecho/Espalda']);
    expect((await listSavedDays(db))[0].name).toBe('Pecho/Espalda');
    expect((await listRoutines(db)).find((x) => x.id === id)!.days[0].name).toBe('Pecho/Espalda');
  });

  it('lo que escribe la persona no se traduce', async () => {
    const db = await freshDb();
    const day = (await getActiveRoutine(db))!.days[2];
    await saveDay(db, day.id, { ...draftOf(day), name: 'Legs' }, { week: null, from: null });
    await renameRoutine(db, ARNOLD_SPLIT.id, 'Mi rutina');
    for (const lang of ['es', 'en'] as const) {
      setLang(lang);
      const r = (await getActiveRoutine(db))!;
      expect([r.name, r.days[2].name]).toEqual(['Mi rutina', 'Legs']);
    }
  });

  it('arregla las copias que una versión anterior guardó en inglés', async () => {
    const db = await freshDb();
    const id = await createRoutine(db, 'Copy of Arnold Split – Chest and triceps priority', sourceOfSeed(ARNOLD_SPLIT));
    for (const d of (await getRoutine(db, id))!.days) {
      await db.runAsync(`UPDATE routine_day SET name = ? WHERE id = ?`, factory.routine[d.name], d.id);
    }
    await db.runAsync(`UPDATE scheduled_exercise SET note = 'With added weight' WHERE note = 'Con lastre'`);
    const mine = await createRoutine(db, 'PPL', { name: '', days: [{ name: 'Legs', weekday: 1, exercises: [] }] });
    await storeRoutineTextsInSpanish(db);
    const r = (await getRoutine(db, id))!;
    expect(r.name).toBe(`Copia de ${ARNOLD_SPLIT.name}`);
    expect(r.days.map((d) => d.name)).toEqual(ARNOLD_SPLIT.days.map((d) => d.name));
    expect(r.days[1].exercises[0].note).toBe('Con lastre');
    expect((await getRoutine(db, mine))!.days[0].name).toBe('Legs');
  });
});
