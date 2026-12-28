import type { BodyState } from '@/domain/discomfort';

import { loadReplacements } from '../busy';
import { setVariantMax } from '../catalog';
import { migrate } from '../migrations';
import { addSet } from '../session';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const calm: BodyState = { discomforts: [], overrides: [], indications: [] };
const open = async () => {
  const db = openTestDatabase();
  await migrate(db);
  const log = (variantId: string, date: string, weightKg: number, reps: number, deload = false) =>
    addSet(db, {
      date,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: variantId.split('.')[0],
      variantId,
      weightKg,
      reps,
      rir: null,
      deload,
    });
  const ask = (variantId: string, more: Partial<Parameters<typeof loadReplacements>[1]> = {}) =>
    loadReplacements(db, {
      variantId,
      options: [],
      skip: [],
      wanted: { min: 8, max: 12 },
      body: calm,
      today: '2026-12-28',
      ...more,
    });
  return { db, log, ask };
};

it('lo ya hecho trae la mejor serie de la última vez, sin contar la descarga', async () => {
  const { log, ask } = await open();
  await log('press-banca.barra', '2026-12-10', 60, 8);
  await log('press-banca.barra', '2026-12-17', 62.5, 8);
  await log('press-banca.barra', '2026-12-17', 55, 10);
  await log('press-banca.barra', '2026-12-24', 40, 8, true);
  const [first] = await ask('press-pecho-sentado.maquina');
  expect(first).toMatchObject({ id: 'press-banca.barra', load: { kind: 'hecho', kg: 62.5, reps: 8 } });
});

it('lo nunca hecho se calcula con lo parecido, en una carga que se pueda poner y sin pasar del máximo', async () => {
  const { db, log, ask } = await open();
  await log('press-pecho-sentado.maquina', '2026-12-17', 60, 10);
  const found = await ask('press-pecho-sentado.maquina');
  expect(found).toHaveLength(3);
  for (const r of found) {
    expect(r.load).toMatchObject({ kind: 'aprox', reps: 10 });
    expect(r.load!.kg % 0.5).toBe(0);
    expect(r.load!.kg).toBeGreaterThan(5);
    expect(r.load!.kg).toBeLessThan(90);
  }
  await setVariantMax(db, found[0].id, 10);
  expect((await ask('press-pecho-sentado.maquina'))[0].load).toMatchObject({ kg: 10 });
});

it('sin historial no inventa un peso', async () => {
  const { ask } = await open();
  expect((await ask('press-pecho-sentado.maquina')).map((r) => r.load)).toEqual([null, null, null]);
});

it('no propone lo que un profesional dijo no hacer', async () => {
  const { ask } = await open();
  const [first] = await ask('press-pecho-sentado.maquina');
  const body: BodyState = {
    ...calm,
    indications: [{ id: 'x', until: null, kind: 'no_ejercicio', exerciseId: first.exerciseId } as never],
  };
  const found = await ask('press-pecho-sentado.maquina', { body });
  expect(found).toHaveLength(3);
  expect(found.map((r) => r.exerciseId)).not.toContain(first.exerciseId);
});

it('la otra opción de la rutina va primero y, si es por tiempo, con lo que se aguantó', async () => {
  const { log, ask } = await open();
  await log('plancha-lateral.suelo', '2026-12-17', 0, 40);
  const [first] = await ask('plancha.suelo', { options: ['plancha-lateral'] });
  expect(first).toMatchObject({ exerciseId: 'plancha-lateral', timed: true, load: { kg: 0, reps: 40 } });
});
