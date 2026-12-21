/// <reference types="node" />
import { getSetting } from '../settings';
import { migrate } from '../migrations';
import { getActiveRoutine } from '../routine';
import { getRotation, saveRotation, toggleRepeat } from '../rotation';
import { ARNOLD_SPLIT } from '../routine-seed';
import { applyPendingRoutine, createRoutine, deleteRoutine, sourceOfRoutine, switchRoutine } from '../routines';
import { openTestDatabase } from '../testing/node-sqlite';
import { loadWeekState } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const WED = '2026-12-16';
const NEXT_MON = '2026-12-21';
const MON_AFTER = '2026-12-28';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const b = await createRoutine(db, 'B', sourceOfRoutine((await getActiveRoutine(db))!));
  await saveRotation(
    db,
    [
      { routineId: ARNOLD_SPLIT.id, weeks: 1 },
      { routineId: b, weeks: 1 },
    ],
    WED,
  );
  const activeOn = async (date: string) => {
    await applyPendingRoutine(db, date);
    return (await getActiveRoutine(db))!.id;
  };
  return { db, b, activeOn };
}

describe('turno de rutinas guardado', () => {
  it('esta semana sigue igual y cada lunes cambia sola', async () => {
    const { b, activeOn } = await setup();
    expect(await activeOn(WED)).toBe(ARNOLD_SPLIT.id);
    expect(await activeOn(NEXT_MON)).toBe(b);
    expect(await activeOn(MON_AFTER)).toBe(ARNOLD_SPLIT.id);
  });

  it('repetir la próxima semana deja la misma rutina una semana más', async () => {
    const { db, b, activeOn } = await setup();
    await toggleRepeat(db, WED);
    expect(await activeOn(NEXT_MON)).toBe(ARNOLD_SPLIT.id);
    expect(await activeOn(MON_AFTER)).toBe(b);
  });

  it('elegir otra rutina a mano apaga el turno', async () => {
    const { db, b, activeOn } = await setup();
    await switchRoutine(db, b, 'esta_semana', { weekStart: '2026-12-14', today: WED });
    expect(await getRotation(db)).toBeNull();
    expect(await activeOn(NEXT_MON)).toBe(b);
  });

  it('borrar una rutina del turno la saca; con una sola, se apaga', async () => {
    const { db, b, activeOn } = await setup();
    await deleteRoutine(db, b, WED);
    expect(await getRotation(db)).toBeNull();
    expect(await activeOn(NEXT_MON)).toBe(ARNOLD_SPLIT.id);
  });

  it('reemplaza un cambio programado y anota qué rutina se usó cada semana', async () => {
    const { db, b, activeOn } = await setup();
    expect(await getSetting(db, 'next_routine')).toBeNull();
    await loadWeekState(db, WED);
    await activeOn(NEXT_MON);
    await loadWeekState(db, NEXT_MON);
    const rows = await db.getAllAsync<{ week_start: string; routine_id: string }>(
      `SELECT week_start, routine_id FROM week_routine ORDER BY week_start`,
    );
    expect(rows).toEqual([
      { week_start: '2026-12-14', routine_id: ARNOLD_SPLIT.id },
      { week_start: NEXT_MON, routine_id: b },
    ]);
  });
});
