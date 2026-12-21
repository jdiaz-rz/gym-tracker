/// <reference types="node" />
import { CATALOG_SEED } from '../catalog-seed';
import { EXAMPLES } from '../example-routines';
import { migrate } from '../migrations';
import { getRoutine } from '../routine';
import { createRoutine, sourceOfSeed } from '../routines';
import { openTestDatabase } from '../testing/node-sqlite';

jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual<typeof import('node:crypto')>('node:crypto').randomUUID(),
}));

const CATALOG = new Set(CATALOG_SEED.map((e) => e.id));

describe('rutinas de ejemplo', () => {
  it.each(EXAMPLES.map((r) => [r.name, r] as const))(
    '%s: ejercicios del catálogo, un día por día de la semana',
    (_, r) => {
      const weekdays = r.days.map((d) => d.weekday);
      expect(new Set(weekdays).size).toBe(weekdays.length);
      for (const d of r.days) {
        expect(d.exercises.length).toBeGreaterThanOrEqual(6);
        for (const e of d.exercises) {
          for (const id of e.options) expect(CATALOG.has(id)).toBe(true);
          expect(e.repsMin).toBeLessThanOrEqual(e.repsMax);
          expect(e.restMinSec).toBeLessThanOrEqual(e.restMaxSec);
        }
      }
    },
  );

  it('el nombre dice los días que tiene, salvo el Arnold Split', () => {
    for (const r of EXAMPLES.filter((x) => x.id !== 'arnold-split')) {
      expect(r.name.endsWith(`${r.days.length} días`)).toBe(true);
    }
    expect(new Set(EXAMPLES.map((r) => r.id)).size).toBe(EXAMPLES.length);
  });

  it('cada una se copia completa a Mis rutinas', async () => {
    const db = openTestDatabase();
    await migrate(db);
    for (const r of EXAMPLES) {
      const copy = (await getRoutine(db, await createRoutine(db, r.name, sourceOfSeed(r))))!;
      expect(copy.days.map((d) => [d.weekday, d.exercises.length])).toEqual(
        r.days.map((d) => [d.weekday, d.exercises.length]),
      );
      const first = copy.days[0].exercises[0];
      expect(first.options[0].exerciseId).toBe(r.days[0].exercises[0].options[0]);
    }
  });
});
