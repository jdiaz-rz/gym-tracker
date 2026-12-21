/// <reference types="node" />
import { matchesSearch } from '@/domain/catalog';
import { setLang } from '@/i18n';
import { factory } from '@/i18n/en/factory';

import { addExercise, getExercise, listExercises } from '../catalog';
import { CATALOG_SEED } from '../catalog-seed';
import { seedIn, translateNewRoutine } from '../factory-names';
import { migrate } from '../migrations';
import { getRoutine } from '../routine';
import { ARNOLD_SPLIT } from '../routine-seed';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

afterEach(() => setLang('es'));

const freshDb = async () => {
  const db = openTestDatabase();
  expect(await migrate(db)).toBe(true);
  return db;
};

describe('nombres de fábrica en inglés', () => {
  it('están completos, sin repetir y sin sobrantes', () => {
    expect(Object.keys(factory.exercises).sort()).toEqual(CATALOG_SEED.map((e) => e.id).sort());
    const names = Object.values(factory.exercises).map(([name]) => name);
    expect(new Set(names).size).toBe(names.length);
    const variants = new Set(CATALOG_SEED.flatMap((e) => e.variants.map((v) => v.name)));
    expect(Object.keys(factory.variants).sort()).toEqual([...variants].sort());
    const texts = [
      ARNOLD_SPLIT.name,
      ...ARNOLD_SPLIT.days.flatMap((d) => [d.name, ...d.exercises.map((e) => e.note)]),
    ].filter(Boolean);
    expect(Object.keys(factory.routine).sort()).toEqual([...new Set(texts)].sort());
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

  it('la rutina de una instalación nueva pasa al inglés y la de ejemplo se copia en inglés', async () => {
    const db = await freshDb();
    await translateNewRoutine(db, ARNOLD_SPLIT.id, 'en');
    setLang('en');
    const r = (await getRoutine(db, ARNOLD_SPLIT.id))!;
    expect(r.name).toBe('Arnold Split – Chest and triceps priority');
    expect(r.days.map((d) => d.name)).toEqual([
      'Chest/Back',
      'Arms/Shoulders',
      'Legs',
      'Chest/Back',
      'Arms/Shoulders',
      'Legs',
    ]);
    expect(r.days[0].exercises[0].options[0].exerciseName).toBe('Bench press');
    expect(r.days[1].exercises[0].note).toBe('With added weight');
    expect(seedIn(ARNOLD_SPLIT, 'en').days[2].name).toBe('Legs');
    expect(seedIn(ARNOLD_SPLIT, 'es')).toEqual(ARNOLD_SPLIT);
    // Abrirla otra vez ya no es "nueva".
    expect(await migrate(db)).toBe(false);
  });
});
