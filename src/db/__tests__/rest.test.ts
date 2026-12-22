/// <reference types="node" />
import { restFor } from '@/domain/rest';

import { migrate } from '../migrations';
import { fixRestRanges, getNormalRest, setNormalRest } from '../rest';
import { getActiveRoutine, setScheduledRest } from '../routine';
import { getSetting } from '../settings';
import { openTestDatabase } from '../testing/node-sqlite';

async function setup() {
  const db = openTestDatabase();
  await migrate(db);
  const rests = async () => (await getActiveRoutine(db))!.days[0].exercises.map(restFor);
  return { db, rests };
}

it('de fábrica todo descansa 2 min', async () => {
  const { rests } = await setup();
  expect(new Set(await rests())).toEqual(new Set([120]));
});

it('cambiar el normal cambia todos menos los que tienen tiempo propio', async () => {
  const { db, rests } = await setup();
  const first = (await getActiveRoutine(db))!.days[0].exercises[0];
  await setScheduledRest(db, first.id, 240);
  await setNormalRest(db, 180);
  expect(await getNormalRest(db)).toBe(180);
  const [own, ...others] = await rests();
  expect(own).toBe(240);
  expect(new Set(others)).toEqual(new Set([180]));
});

it('un rango que trajo la persona queda en su menor tiempo; los de fábrica, en el normal', async () => {
  const { db, rests } = await setup();
  const [a, b, c] = (await getActiveRoutine(db))!.days[0].exercises;
  const range = (id: string, min: number, max: number) =>
    db.runAsync('UPDATE scheduled_exercise SET rest_min_sec = ?, rest_max_sec = ? WHERE id = ?', min, max, id);
  await range(a.id, 180, 240);
  await range(b.id, 120, 180);
  await range(c.id, 180, 240);
  await setScheduledRest(db, c.id, 90);
  await fixRestRanges(db);
  expect((await rests()).slice(0, 3)).toEqual([180, 120, 90]);
});

describe('descanso automático', () => {
  it('viene apagado: lo enciende la persona', async () => {
    const db = openTestDatabase();
    await migrate(db);
    expect(await getSetting(db, 'rest_autostart')).toBe('0');
  });
});
