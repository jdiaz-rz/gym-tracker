import { MUSCLES } from '../anatomy';
import type { MonthLift } from '../month';
import type { Rank } from '../ranks';
import { workByMuscle } from '../muscle-work';
import type { StreakWeek } from '../streak';
import {
  type BodyRanks,
  bestMonth,
  bodyStart,
  rankChanges,
  readYear,
  workLevels,
  yearSpan,
  yearSummary,
  yearToOffer,
} from '../year';

const lift = (id: string, sets: [string, number, number][]): MonthLift => ({
  exerciseId: id,
  exerciseName: id,
  variantId: `${id}.x`,
  unit: 'kg',
  pair: false,
  rule: { kind: 'carga' },
  bodyKg: () => 0,
  primary: 'pecho',
  secondary: [],
  sets: sets.map(([date, weightKg, reps], i) => ({ id: `${id}${i}`, date, weightKg, reps })),
});
const week = (metOn: string | null, streak: number): StreakWeek => ({
  monday: metOn ?? '2026-01-05',
  days: 4,
  goal: 4,
  state: 'cumplida',
  streak,
  metOn,
});

describe('resumen del año', () => {
  const press = lift('press', [
    ['2025-01-03', 50, 5],
    ['2025-12-20', 70, 5],
    ['2026-02-03', 60, 5],
    ['2026-10-05', 75, 5],
    ['2026-10-07', 80, 5],
  ]);
  const squat = lift('sentadilla', [
    ['2026-03-01', 80, 5],
    ['2026-10-05', 100, 5],
  ]);

  it('cuenta los días de cada mes y compara con el año anterior completo', () => {
    const r = yearSummary([press, squat], [], [], '2025-01-03', 2026, '2027-01-05')!;
    expect(r.now).toMatchObject({ days: 4, sets: 5 });
    expect(r.months).toEqual([0, 1, 1, 0, 0, 0, 0, 0, 0, 2, 0, 0]);
    expect(bestMonth(r.months)).toBe(10);
    expect(r.before).toMatchObject({ days: 2, sets: 2 });
  });

  it('lo que subió va contra la mejor del año anterior o, sin ella, contra la primera de este', () => {
    const r = yearSummary([press, squat], [], [], '2025-01-03', 2026, '2027-01-05')!;
    expect(r.risen.map((x) => [x.lift.exerciseId, x.before.weightKg, x.now.weightKg])).toEqual([
      ['sentadilla', 80, 100],
      ['press', 70, 80],
    ]);
  });

  it('en curso se compara hasta la misma fecha; sin el año anterior completo, no se compara', () => {
    const until = (first: string) => yearSummary([press], [], [], first, 2026, '2026-06-30')!;
    expect(until('2025-01-03').before).toMatchObject({ days: 1 });
    expect(until('2025-01-03').now.days).toBe(1);
    expect(until('2025-01-20').before).toBeNull();
    expect(yearSummary([], [], [], null, 2028, '2026-06-30')).toBeNull();
  });

  it('la mejor racha es la de las semanas de ese año', () => {
    const weeks = [week('2025-12-20', 9), week('2026-03-05', 4), week(null, 0), week('2026-05-05', 6)];
    expect(yearSummary([press], [], weeks, '2025-01-03', 2026, '2027-01-05')!.streak).toBe(6);
  });

  it('con un solo mes no hay cuál destacar', () => {
    expect(bestMonth([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5])).toBeNull();
  });
});

describe('el cuerpo del año', () => {
  it('se compara con el de antes de empezar o con el del primer mes, si pasó tiempo', () => {
    const y = yearSpan(2026, '2027-01-05')!;
    expect(bodyStart('2025-06-01', y)).toEqual({ date: '2025-12-31', kind: 'anio' });
    expect(bodyStart('2026-03-01', y)).toEqual({ date: '2026-03-28', kind: 'mes' });
    expect(bodyStart('2026-11-20', y)).toBeNull();
    expect(bodyStart(null, y)).toBeNull();
  });

  it('dice qué músculos cambiaron de rango, primero los que más subieron', () => {
    const body = (ranks: Partial<Record<string, Rank>>) =>
      Object.fromEntries(MUSCLES.map((m) => [m, ranks[m] ? { rank: ranks[m] } : null])) as unknown as BodyRanks;
    expect(
      rankChanges(
        body({ pecho: 'hierro', biceps: 'plata', cuadriceps: 'bronce', triceps: 'oro' }),
        body({ pecho: 'plata', biceps: 'bronce', cuadriceps: 'bronce', triceps: 'oro', gluteo: 'hierro' }),
      ),
    ).toEqual([
      { muscle: 'pecho', from: 'hierro', to: 'plata' },
      { muscle: 'gluteo', from: null, to: 'hierro' },
      { muscle: 'biceps', from: 'plata', to: 'bronce' },
    ]);
  });

  it('sin rangos se pinta por las series', () => {
    const levels = workLevels(
      workByMuscle([
        { primary: 'pecho', secondary: [], sets: 90 },
        { primary: 'biceps', secondary: [], sets: 40 },
        { primary: 'triceps', secondary: [], sets: 10 },
      ]),
    );
    expect([levels.pecho, levels.biceps, levels.triceps, levels.gluteo]).toEqual([3, 2, 1, 0]);
  });
});

it('lee el año y lo ofrece solo en enero', () => {
  expect([readYear('2026'), readYear('2026-12'), readYear(undefined)]).toEqual([2026, null, null]);
  expect([yearToOffer('2027-01-31'), yearToOffer('2027-02-01')]).toEqual([2026, null]);
});
