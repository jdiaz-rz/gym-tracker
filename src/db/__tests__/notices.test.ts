/// <reference types="node" />
import { countByGroup, newOnes } from '@/domain/notices';
import { addDays, weekStartOf } from '@/domain/week';

import { startDeload } from '../deload';
import { migrate } from '../migrations';
import { loadNotices, markNoticesSeen, seenNotices } from '../notices';
import { addOuting } from '../outings';
import { openTestDatabase } from '../testing/node-sqlite';
import { saveWatchWorkouts } from '../watch';
import { loadWeekState, saveWeek } from '../week';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const MONDAY = weekStartOf('2026-12-21');

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  return db;
}
const groups = async (db: Awaited<ReturnType<typeof setup>>, today: string, auto = false) =>
  countByGroup(await loadNotices(db, today, auto));

describe('avisos de toda la app', () => {
  it('sin nada pendiente no hay ninguno', async () => {
    const db = await setup();
    expect(await loadNotices(db, MONDAY, true)).toEqual([]);
  });

  it('vistos dejan de ser nuevos, y otro día sin hacer vuelve a serlo', async () => {
    const db = await setup();
    const { week } = (await loadWeekState(db, MONDAY))!;
    const dates = week.plan.map((p) => p.date!).sort();
    const first = await loadNotices(db, addDays(dates[0], 1), false);
    expect(first).toHaveLength(1);
    expect(newOnes(first, await seenNotices(db))).toHaveLength(1);
    await markNoticesSeen(db, first);
    expect(newOnes(first, await seenNotices(db))).toEqual([]);
    const later = await loadNotices(db, addDays(dates[1], 1), false);
    expect(later).toHaveLength(1);
    expect(newOnes(later, await seenNotices(db))).toHaveLength(1);
  });

  it('al resolverlo se va, y la descarga también cuenta', async () => {
    const db = await setup();
    const state = (await loadWeekState(db, MONDAY))!;
    const last = addDays(MONDAY, 6);
    await saveWeek(
      db,
      state.week.weekStart,
      state.week.plan.map((p) => ({ ...p, mark: 'saltado' as const })),
    );
    expect(await groups(db, last)).toEqual({});
    await startDeload(db, state.routine, last);
    expect(await groups(db, last)).toEqual({ gym: 1 });
  });

  it('lo de otro deporte y lo de los datos van en su grupo', async () => {
    const db = await setup();
    const at = Date.parse(`${MONDAY}T15:00:00.000Z`);
    await saveWatchWorkouts(db, [
      {
        id: 'w1',
        kind: 'caminata',
        startedAt: at,
        endedAt: at + 1_800_000,
        avgBpm: 110,
        maxBpm: 130,
        kcal: 90,
        distanceM: 1500,
        steps: 2000,
        hasRoute: false,
      },
    ]);
    expect(await groups(db, MONDAY)).toEqual({ caminata: 1 });
    await addOuting(
      db,
      'running',
      { date: MONDAY, durationSec: 1800, distanceM: 5000, climbM: null },
      `${MONDAY}T20:00:00.000Z`,
    );
    expect(await groups(db, MONDAY, true)).toEqual({ caminata: 1, datos: 1 });
  });
});
