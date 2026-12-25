/// <reference types="node" />
import { exportData, importData } from '../backup';
import { migrate } from '../migrations';
import { logBodyWeight } from '../profile';
import { getActiveRoutine } from '../routine';
import { createRoutine, listRoutines } from '../routines';
import { setSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';
import { BY_DAYS, finishWelcome, markWelcomed, needsWelcome, ownRoutines, pickedRoutine } from '../welcome';
import { EXAMPLES } from '../example-routines';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

// Miércoles.
const TODAY = '2026-12-23';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}

describe('bienvenida', () => {
  test('sale solo en una instalación nueva', async () => {
    const db = await setup();
    expect(await needsWelcome(db)).toBe(true);
    // Elegir el idioma u otro ajuste no cuenta como haberla usado.
    await setSetting(db, 'language', 'en');
    expect(await needsWelcome(db)).toBe(true);
    await markWelcomed(db);
    expect(await needsWelcome(db)).toBe(false);
  });

  test('quien ya tiene datos no la ve', async () => {
    const weighed = await setup();
    await logBodyWeight(weighed, TODAY, 70);
    expect(await needsWelcome(weighed)).toBe(false);
    const planned = await setup();
    await createRoutine(planned, 'La mía', null);
    expect(await needsWelcome(planned)).toBe(false);
  });

  test('tras importar una copia con datos tampoco sale', async () => {
    const old = await setup();
    await logBodyWeight(old, TODAY, 70);
    const copy = await exportData(old, '2026-12-23T10:00:00.000Z');
    const db = await setup();
    await importData(db, copy, '2026-12-23T11:00:00.000Z');
    expect(await needsWelcome(db)).toBe(false);
  });

  test.each(Object.entries(BY_DAYS))('con %s días propone una rutina de esos días', async (days, id) => {
    expect(EXAMPLES.find((e) => e.id === id)?.days).toHaveLength(Number(days));
  });

  test('empezar hoy: la elegida queda activa, sola, y su primer día toca hoy', async () => {
    const db = await setup();
    await finishWelcome(db, { example: BY_DAYS[4] }, 'hoy', TODAY);
    expect((await listRoutines(db)).map((r) => [r.name, r.active])).toEqual([['Torso/Pierna – 4 días', true]]);
    const state = await loadWeekState(db, TODAY);
    expect(state?.week.todayDay?.name).toBe('Torso A');
    expect(await needsWelcome(db)).toBe(false);
  });

  test('empezar el lunes: esta semana queda libre y la próxima va normal', async () => {
    const db = await setup();
    await finishWelcome(db, { example: BY_DAYS[3] }, 'lunes', TODAY);
    const now = await loadWeekState(db, TODAY);
    expect(now?.week.todayDay).toBeNull();
    expect(now?.week.plan.every((p) => p.mark === 'saltado')).toBe(true);
    const monday = await loadWeekState(db, '2026-12-28');
    expect(monday?.week.todayDay?.name).toBe('Cuerpo completo A');
  });

  test('sin elegir rutina sigue la de fábrica', async () => {
    const db = await setup();
    await finishWelcome(db, null, 'hoy', TODAY);
    expect((await getActiveRoutine(db))?.name).toMatch(/^Arnold Split/);
    expect((await loadWeekState(db, TODAY))?.week.todayDay?.weekday).toBe(1);
  });

  test('una que se dejó vacía no queda en Mis rutinas', async () => {
    const db = await setup();
    await createRoutine(db, 'Rutina nueva', null);
    await finishWelcome(db, { example: BY_DAYS[6] }, 'hoy', TODAY);
    expect(await listRoutines(db)).toHaveLength(1);
  });

  test('usa la que se armó durante la bienvenida', async () => {
    const db = await setup();
    const id = await createRoutine(db, 'La mía', null);
    expect((await ownRoutines(db)).map((r) => r.id)).toEqual([id]);
    expect((await pickedRoutine(db, { mine: id }))?.name).toBe('La mía');
    await finishWelcome(db, { mine: id }, 'hoy', TODAY);
    expect((await getActiveRoutine(db))?.id).toBe(id);
  });
});
