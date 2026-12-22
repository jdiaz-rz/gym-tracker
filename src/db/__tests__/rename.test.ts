/// <reference types="node" />
import { matchesSearch } from '@/domain/catalog';
import { setLang } from '@/i18n';

import { addExercise, addVariant, getExercise, getVariant, listExercises } from '../catalog';
import { fixCatalog } from '../catalog-fixes';
import { migrate } from '../migrations';
import { renameExercise, renameVariant } from '../rename';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

afterEach(() => setLang('es'));

const ID = 'press-banca';
async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const name = async () => (await getExercise(db, ID))!.exercise.name;
  return { db, name, original: await name() };
}

describe('cambiar nombres', () => {
  it('un ejercicio de la app se renombra, se sigue encontrando por el original y puede volver a él', async () => {
    const { db, name, original } = await setup();
    expect(await renameExercise(db, ID, '  Banca del gym  ')).toBe('listo');
    expect(await name()).toBe('Banca del gym');
    const { exercise } = (await getExercise(db, ID))!;
    expect(matchesSearch(exercise, original)).toBe(true);
    expect(matchesSearch(exercise, 'del gym')).toBe(true);

    await renameExercise(db, ID, original);
    setLang('en');
    expect(await name()).not.toBe(original); // volvió a seguir al idioma
  });

  it('volver al nombre original en inglés también sigue al idioma', async () => {
    const { db, name, original } = await setup();
    setLang('en');
    const english = await name();
    await renameExercise(db, ID, 'My bench');
    await renameExercise(db, ID, english);
    setLang('es');
    expect(await name()).toBe(original);
  });

  it('las actualizaciones del catálogo no pisan el nombre de la persona', async () => {
    const { db, name } = await setup();
    await renameExercise(db, ID, 'Mi banca');
    await fixCatalog(db);
    expect(await name()).toBe('Mi banca');
  });

  it('no deja repetir el nombre de otro ejercicio, ni con otras mayúsculas o tildes', async () => {
    const { db, name, original } = await setup();
    const other = (await listExercises(db)).find((e) => e.id !== ID)!;
    expect(await renameExercise(db, ID, other.name.toUpperCase())).toBe('repetido');
    expect(await name()).toBe(original);
    expect(await renameExercise(db, ID, original.toUpperCase())).toBe('listo'); // el suyo sí
    await expect(renameExercise(db, ID, '  ')).rejects.toThrow();
  });

  it('una variante solo no puede repetirse dentro de su ejercicio', async () => {
    const { db } = await setup();
    const id = await addExercise(db, {
      name: 'Máquina rara',
      primaryMuscle: 'gluteo',
      kind: 'aislamiento',
      firstVariant: { name: 'Azul', equipment: 'maquina', unit: 'kg' },
    });
    const v = await addVariant(db, id, { name: 'Roja', equipment: 'maquina', unit: 'kg' });
    expect(await renameVariant(db, v, 'azul')).toBe('repetido');
    expect(await renameVariant(db, v, 'Barra')).toBe('listo'); // otros ejercicios la tienen
    expect((await getVariant(db, v))!.name).toBe('Barra');
  });
});
