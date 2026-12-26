/// <reference types="node" />
import { CALORIES_KEY, calorieWeights, loadDayCalories } from '../calories';
import { migrate } from '../migrations';
import { addOuting } from '../outings';
import { logBodyWeight } from '../profile';
import { addSet } from '../session';
import { setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const DATE = '2026-12-20';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  for (let i = 0; i < 10; i++) {
    await addSet(db, {
      date: DATE,
      routineDayId: null,
      scheduledExerciseId: null,
      exerciseId: 'press-banca',
      variantId: 'press-banca.barra',
      weightKg: 40,
      reps: 8,
      rir: null,
    });
  }
  return db;
}

describe('calorías de un día', () => {
  it('sin peso anotado lo dice, y un día sin series no muestra nada', async () => {
    const db = await setup();
    expect(await loadDayCalories(db, DATE)).toEqual({ kind: 'sin_peso' });
    expect(await loadDayCalories(db, '2026-12-19')).toBeNull();
  });

  it('suma las salidas de ese día aparte, y no las de otro', async () => {
    const db = await setup();
    await logBodyWeight(db, '2026-12-01', 70);
    const run = { distanceM: 5000, durationSec: 1800, climbM: null };
    await addOuting(db, 'running', { ...run, date: '2026-12-19' });
    expect(await loadDayCalories(db, DATE)).toMatchObject({ kind: 'listo', guessed: true, outings: 0 });
    await addOuting(db, 'running', { ...run, date: DATE });
    const day = await loadDayCalories(db, DATE);
    expect(day?.kind === 'listo' && day.outings).toBeCloseTo(295.2, 0);
    // 10 series de 40 s y 9 descansos de 2 min, porque en la prueba se guardan todas a la vez.
    expect(day?.kind === 'listo' && day.gym).toBeCloseTo((2.5 * 70 * (400 + 1080)) / 3600);
  });

  it('apagadas en Ajustes no se calculan', async () => {
    const db = await setup();
    await logBodyWeight(db, '2026-12-01', 70);
    await setSetting(db, CALORIES_KEY, '0');
    expect(await calorieWeights(db)).toBeNull();
    expect(await loadDayCalories(db, DATE)).toBeNull();
  });
});
