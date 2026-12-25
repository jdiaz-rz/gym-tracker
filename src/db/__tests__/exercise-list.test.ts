/// <reference types="node" />
import { addExercise, listExercises, setDefaultVariant } from '../catalog';
import { setVariantDrawing } from '../machine-3d';
import { migrate } from '../migrations';
import { getMapChoices, saveMapLight, saveMapOn } from '../outings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const find = async (id: string) => (await listExercises(db)).find((e) => e.id === id)!;
  return { db, find };
}

describe('la figura de cada ejercicio en la lista', () => {
  it('es la de su variante por defecto, y sigue el dibujo que se le ponga', async () => {
    const { db, find } = await setup();
    const before = await find('press-banca');
    expect(before.variantCount).toBe(4);
    expect(before.picture).toEqual({ like: 'press-banca.barra', drawing: null, equipment: 'barra' });
    await setDefaultVariant(db, 'press-banca', 'press-banca.maquina');
    await setVariantDrawing(db, 'press-banca.maquina', 'press-declinado.maquina');
    expect((await find('press-banca')).picture).toEqual({
      like: 'press-banca.maquina',
      drawing: 'press-declinado.maquina',
      equipment: 'maquina',
    });
  });

  it('uno propio sin dibujo dice con qué se hace', async () => {
    const { db, find } = await setup();
    const firstVariant = { name: 'Polea', equipment: 'polea', unit: 'kg' } as const;
    const id = await addExercise(db, { name: 'Raro', primaryMuscle: 'gluteo', kind: 'aislamiento', firstVariant });
    expect((await find(id)).picture).toMatchObject({ drawing: null, equipment: 'polea' });
  });
});

it('el mapa va como la app hasta que se elija claro u oscuro', async () => {
  const { db } = await setup();
  expect(await getMapChoices(db)).toEqual({ on: false, light: null });
  await saveMapOn(db, true);
  await saveMapLight(db, false);
  expect(await getMapChoices(db)).toEqual({ on: true, light: false });
  await saveMapLight(db, true);
  expect(await getMapChoices(db)).toEqual({ on: true, light: true });
});
