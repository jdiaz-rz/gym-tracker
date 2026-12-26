/// <reference types="node" />
import { MODELED_VARIANTS, drawingOf, machine3D } from '@/domain/machine-3d';

import { exportData, importData } from '../backup';
import {
  addExercise,
  addVariant,
  getExercise,
  getVariant,
  setVariantIncrement,
  setVariantMax,
  setVariantUnit,
} from '../catalog';
import { findDrawings, listDrawings, setVariantDrawing } from '../machine-3d';
import { linkVariants, loadEases, setVariantBrand, setVariantEase } from '../machine-ease';
import { migrate } from '../migrations';
import { logBodyWeight, setSex } from '../profile';
import { loadRanks, withRankUp } from '../ranks';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const open = async () => {
  const db = openTestDatabase();
  await migrate(db);
  const log = (exerciseId: string, variantId: string, date: string, weightKg: number, reps: number) =>
    addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId,
      variantId,
      weightKg,
      reps,
      rir: null,
      deload: false,
    });
  return { db, log };
};

it('el peso máximo de la máquina se guarda, viaja en la copia y se convierte al cambiar de unidad', async () => {
  const { db } = await open();
  expect((await getVariant(db, 'remo-t.maquina'))?.maxLoad).toBeNull();
  await setVariantMax(db, 'remo-t.maquina', 80);
  const other = await open();
  const now = '2026-12-26T10:00:00.000Z';
  await importData(other.db, await exportData(db, now), now);
  const variant = (await getVariant(other.db, 'remo-t.maquina'))!;
  expect(variant.maxLoad).toBe(80);
  await setVariantUnit(other.db, variant, 'lb');
  expect(await getVariant(other.db, 'remo-t.maquina')).toMatchObject({ unit: 'lb', maxLoad: 176 });
  // Otra máquina es otra: su máximo no se copia.
  const id = await addVariant(db, 'remo-t', {
    name: 'Máquina 2',
    equipment: 'maquina',
    unit: 'kg',
    copyOf: variant.id,
  });
  expect((await getVariant(db, id))?.maxLoad).toBeNull();
});

it('copiar una variante trae su equipo, su aumento, su dibujo y su rango', async () => {
  const { db } = await open();
  await setVariantIncrement(db, 'remo-t.maquina', 1.25);
  const id = await addVariant(db, 'remo-t', {
    name: 'Máquina 2',
    equipment: 'maquina',
    unit: 'kg',
    brand: ' Hammer ',
    copyOf: 'remo-t.maquina',
  });
  const v = (await getVariant(db, id))!;
  expect(v).toMatchObject({ like: 'remo-t.maquina', brand: 'Hammer', increment: 1.25, isCustom: true });
  expect(machine3D(v.like)).not.toBeNull();
  // La copia de una copia sigue siendo como la de fábrica.
  const again = await addVariant(db, 'remo-t', { name: 'Máquina 3', equipment: 'maquina', unit: 'lb', copyOf: id });
  expect(await getVariant(db, again)).toMatchObject({ like: 'remo-t.maquina', brand: null, increment: 10 });
});

it('sin copiar, se parece a la de fábrica del mismo equipo; las asistidas y lo demás, a ninguna', async () => {
  const { db } = await open();
  const like = async (exercise: string, name: string, equipment: 'maquina' | 'barra') =>
    (await getVariant(db, await addVariant(db, exercise, { name, equipment, unit: 'kg' })))!.like;
  expect(await like('press-banca', 'La azul', 'maquina')).toBe('press-banca.maquina');
  expect(await like('fondos', 'Asistida nueva', 'maquina')).not.toMatch(/^fondos/);
  expect(await like('press-banca', 'Otra barra', 'barra')).not.toMatch(/^press-banca/);
  const mine = await addExercise(db, {
    name: 'Mío',
    primaryMuscle: 'pecho',
    kind: 'aislamiento',
    firstVariant: { name: 'Máquina', equipment: 'maquina', unit: 'kg' },
  });
  const { variants } = (await getExercise(db, mine))!;
  expect(variants[0].like).toBe(variants[0].id);
});

it('una copia de seguridad vieja también queda unida, y la nueva conserva la marca y la medida', async () => {
  const { db } = await open();
  const id = await addVariant(db, 'press-banca', { name: 'La azul', equipment: 'maquina', unit: 'kg' });
  await setVariantBrand(db, id, 'Technogym');
  await setVariantEase(db, id, 1.2);
  const backup = await exportData(db, '2026-12-24T10:00:00.000Z');
  await importData(db, backup, '2026-12-24T10:01:00.000Z');
  expect(await getVariant(db, id)).toMatchObject({ brand: 'Technogym', like: 'press-banca.maquina' });
  expect((await loadEases(db)).eases[id]).toMatchObject({ factor: 1.2, how: 'mano' });
  for (const row of backup.tables.variant!) for (const key of ['brand', 'like_id', 'ease']) delete row[key];
  await importData(db, backup, '2026-12-24T10:02:00.000Z');
  expect(await getVariant(db, id)).toMatchObject({ brand: null, like: 'press-banca.maquina' });
  await linkVariants(db);
});

it('una máquina copiada da rango, y quedar medida no se anuncia como subir', async () => {
  const { db, log } = await open();
  await setSex(db, 'hombre');
  await logBodyWeight(db, '2026-12-01', 74);
  const id = await addVariant(db, 'press-banca', {
    name: 'Máquina 2',
    equipment: 'maquina',
    unit: 'kg',
    copyOf: 'press-banca.maquina',
  });
  await log('press-banca', id, '2026-12-14', 80, 8);
  expect((await loadRanks(db)).muscles?.pecho).toMatchObject({ source: 'maquina', best: { variantId: id } });
  const up = await withRankUp(db, 'press-banca.barra', 'pecho', () =>
    log('press-banca', 'press-banca.barra', '2026-12-16', 80, 8),
  );
  expect(up).toBeNull();
  const { muscles, person, ...rest } = await loadRanks(db);
  expect(person && muscles.pecho?.top).toBe('rubi');
  expect('lifts' in rest && rest.lifts[id].variantName).toBe('Máquina 2');
});

it('sin peso corporal no se compara con lo que mueve el cuerpo', async () => {
  const { db, log } = await open();
  await log('dominadas', 'dominadas.corporal', '2026-12-14', 0, 8);
  await log('jalon-pecho', 'jalon-pecho.ancho', '2026-12-16', 60, 10);
  expect((await loadEases(db)).eases['jalon-pecho.ancho'].how).toBe('tipica');
  await logBodyWeight(db, '2026-12-01', 74);
  expect((await loadEases(db)).eases['jalon-pecho.ancho'].how).toBe('libre');
});

it('se puede poner el dibujo de otra máquina sin cambiar con qué se compara', async () => {
  const { db } = await open();
  const mine = await addExercise(db, {
    name: 'Mío',
    primaryMuscle: 'cuadriceps',
    kind: 'compuesto',
    firstVariant: { name: 'Máquina', equipment: 'maquina', unit: 'kg' },
  });
  const [own] = (await getExercise(db, mine))!.variants;
  expect(machine3D(drawingOf(own))).toBeNull();
  await setVariantDrawing(db, own.id, 'prensa.horizontal');
  const chosen = (await getVariant(db, own.id))!;
  expect(drawingOf(chosen)).toBe('prensa.horizontal');
  expect(chosen.like).toBe(own.id);
  // Copiarla lo trae, y una copia de seguridad también.
  const copy = await addVariant(db, mine, { name: 'Máquina 2', equipment: 'maquina', unit: 'kg', copyOf: own.id });
  expect(drawingOf((await getVariant(db, copy))!)).toBe('prensa.horizontal');
  await importData(db, await exportData(db, '2026-12-24T10:00:00.000Z'), '2026-12-24T10:01:00.000Z');
  expect(drawingOf((await getVariant(db, own.id))!)).toBe('prensa.horizontal');
  // Uno que ya no existe no deja a la máquina sin dibujo.
  expect(drawingOf({ like: 'remo-t.maquina', drawing: 'no-existe' })).toBe('remo-t.maquina');

  const all = await listDrawings(db, { exerciseId: mine, muscle: 'cuadriceps', equipment: 'maquina' });
  expect(all).toHaveLength(MODELED_VARIANTS.length);
  expect(all[0]).toMatchObject({ muscle: 'cuadriceps' });
  expect(findDrawings(all, 'prensa horizontal').map((d) => d.id)).toEqual(['prensa.horizontal']);
});
