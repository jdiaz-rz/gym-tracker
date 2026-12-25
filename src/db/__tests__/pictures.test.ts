/// <reference types="node" />
import { addExercise, addVariant, setDefaultVariant } from '../catalog';
import { setVariantDrawing } from '../machine-3d';
import { migrate } from '../migrations';
import { listPictures } from '../pictures';
import { addSet, getLastVariantId } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';
import { deleteCustomVariant } from '../variant-delete';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const BENCH = 'press-banca';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const log = (date: string, variantId: string) =>
    addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: BENCH,
      variantId,
      weightKg: 40,
      reps: 8,
      rir: null,
    });
  const bench = async () => (await listPictures(db)).get(BENCH);
  return { db, log, bench };
}

describe('figura de cada ejercicio en Hoy y en las rutinas', () => {
  it('sin historial es la de la variante por defecto', async () => {
    const { db, bench } = await setup();
    expect(await bench()).toEqual({ like: 'press-banca.barra', drawing: null, equipment: 'barra' });
    await setDefaultVariant(db, BENCH, 'press-banca.maquina');
    expect((await bench())?.like).toBe('press-banca.maquina');
  });

  it('con historial es la última que se hizo por fecha, la misma con la que se abre al anotar', async () => {
    const { db, log, bench } = await setup();
    await log('2026-12-20', 'press-banca.maquina');
    await log('2026-12-10', 'press-banca.barra');
    expect((await bench())?.like).toBe('press-banca.maquina');
    expect(await getLastVariantId(db, BENCH)).toBe('press-banca.maquina');
    await setVariantDrawing(db, 'press-banca.maquina', 'press-declinado.maquina');
    expect((await bench())?.drawing).toBe('press-declinado.maquina');
  });

  it('una variante borrada ya no cuenta, aunque sea la última', async () => {
    const { db, log, bench } = await setup();
    const id = await addVariant(db, BENCH, { name: 'Otra', equipment: 'maquina', unit: 'kg' });
    await log('2026-12-20', id);
    expect((await bench())?.equipment).toBe('maquina');
    expect(await deleteCustomVariant(db, id)).toBe('archivada');
    expect((await bench())?.like).toBe('press-banca.barra');
  });

  it('uno propio sin dibujo dice con qué se hace', async () => {
    const { db } = await setup();
    const firstVariant = { name: 'Polea', equipment: 'polea', unit: 'kg' } as const;
    const id = await addExercise(db, { name: 'Raro', primaryMuscle: 'gluteo', kind: 'aislamiento', firstVariant });
    expect((await listPictures(db)).get(id)).toMatchObject({ drawing: null, equipment: 'polea' });
  });
});
