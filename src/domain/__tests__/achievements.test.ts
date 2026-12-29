import { achievements, nearestOf, outingAchievements, stepsShown } from '../achievements';
import type { MonthLift } from '../month';
import type { Outing } from '../outings';
import { addDays } from '../week';

const START = '2026-01-05';
/** Un ejercicio hecho `n` días seguidos, subiendo 1 kg cada día. */
const lift = (n: number): MonthLift => ({
  exerciseId: 'press',
  exerciseName: 'Press',
  variantId: 'v',
  unit: 'kg',
  pair: false,
  rule: { kind: 'carga' } as MonthLift['rule'],
  bodyKg: () => 0,
  primary: 'pecho',
  secondary: [],
  sets: Array.from({ length: n }, (_, i) => ({
    id: String(i),
    date: addDays(START, i),
    weightKg: 100 + i,
    reps: 10,
  })),
});
const outing = (id: string, date: string, km: number | null) =>
  ({ id, date, sport: 'running', durationSec: 1800, distanceM: km === null ? null : km * 1000 }) as Outing;

describe('logros', () => {
  it('se consiguen el día en que se llega, y dicen cuánto falta para el que sigue', () => {
    const { earned, next } = achievements([lift(12)], [], {});
    expect(earned.find((a) => a.kind === 'entrenos')).toEqual({
      kind: 'entrenos',
      step: 10,
      date: addDays(START, 9),
    });
    // La primera vez no es récord: el décimo llega un día después.
    expect(earned.find((a) => a.kind === 'records')).toMatchObject({ step: 10, date: addDays(START, 10) });
    expect(earned.find((a) => a.kind === 'kilos')).toMatchObject({ step: 10_000, date: addDays(START, 9) });
    expect(next.find((a) => a.kind === 'entrenos')).toEqual({ kind: 'entrenos', step: 25, now: 12 });
    expect(earned[0].date >= earned.at(-1)!.date).toBe(true);
  });

  it('las semanas salen de la racha, aunque después se rompa', () => {
    const weeks = [1, 2, 3, 4, 0].map((streak, i) => ({
      monday: addDays(START, i * 7),
      days: streak ? 3 : 0,
      goal: 3,
      state: streak ? ('cumplida' as const) : ('no' as const),
      streak,
      metOn: streak ? addDays(START, i * 7 + 2) : null,
    }));
    const { earned } = achievements([], weeks, {});
    expect(earned).toEqual([{ kind: 'semanas', step: 4, date: addDays(START, 23) }]);
  });

  it('en los otros deportes cuentan los kilómetros, con la salida en que se llegó', () => {
    const { earned, next } = outingAchievements('running', [
      outing('a', '2026-02-01', 6),
      outing('b', '2026-02-03', null),
      outing('c', '2026-02-05', 20),
    ]);
    expect(earned.map((a) => [a.step, a.id])).toEqual([
      [10, 'c'],
      [25, 'c'],
    ]);
    expect(next).toEqual({ kind: 'running', step: 50, now: 26 });
  });

  it('sin nada anotado no hay ninguno', () => {
    expect(achievements([], [], {})).toEqual({ earned: [], next: [], rows: [] });
  });

  it('cada uno tiene su renglón con lo que se lleva y las fechas de los ganados', () => {
    const { rows } = achievements([lift(12)], [], {});
    const row = rows.find((r) => r.kind === 'entrenos')!;
    expect(row.now).toBe(12);
    expect(row.steps.slice(0, 2)).toEqual([
      { step: 10, date: addDays(START, 9) },
      { step: 25, date: null },
    ]);
    expect(rows.some((r) => r.kind === 'semanas')).toBe(false);
  });

  it('en el renglón caben cinco, con el que sigue a la vista', () => {
    const steps = (won: number) =>
      Array.from({ length: 9 }, (_, i) => ({ step: i, date: i < won ? '2026-01-01' : null }));
    const shown = (won: number) => stepsShown(steps(won)).map((s) => s.step);
    expect(shown(0)).toEqual([0, 1, 2, 3, 4]);
    expect(shown(3)).toEqual([1, 2, 3, 4, 5]);
    expect(shown(8)).toEqual([4, 5, 6, 7, 8]);
    expect(shown(9)).toEqual([4, 5, 6, 7, 8]);
  });

  it('el más cercano es al que le falta menos en proporción', () => {
    expect(
      nearestOf([
        { kind: 'entrenos', step: 50, now: 38 },
        { kind: 'ciclismo', step: 100, now: 94 },
      ])?.kind,
    ).toBe('ciclismo');
    expect(nearestOf([])).toBeNull();
  });
});
