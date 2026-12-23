import { type DatedLift, levelOf, strengthChange, trendOf, workByMuscle } from '../muscle-work';

const lift = (variantId: string, date: string, weightKg: number, reps = 1): DatedLift => ({
  variantId,
  date,
  weightKg,
  reps,
  rule: { kind: 'carga' },
});

describe('trabajo por músculo', () => {
  it('separa las series directas de las de apoyo', () => {
    const work = workByMuscle([
      { primary: 'pecho', secondary: ['triceps', 'deltoide_anterior'] },
      { primary: 'pecho', secondary: ['triceps', 'pecho'] },
      { primary: 'triceps', secondary: [] },
    ]);
    expect(work.pecho).toEqual({ direct: 2, support: 0 });
    expect(work.triceps).toEqual({ direct: 1, support: 2 });
    expect(work.biceps).toEqual({ direct: 0, support: 0 });
  });

  it('el color sube con las series; dos de apoyo cuentan como una', () => {
    expect(levelOf({ direct: 0, support: 0 })).toBe(0);
    expect(levelOf({ direct: 0, support: 1 })).toBe(1);
    expect(levelOf({ direct: 4, support: 0 })).toBe(1);
    expect(levelOf({ direct: 4, support: 2 })).toBe(2);
    expect(levelOf({ direct: 9, support: 0 })).toBe(2);
    expect(levelOf({ direct: 6, support: 8 })).toBe(3);
  });

  it('compara la mejor fuerza reciente con la de antes, variante por variante', () => {
    const since = '2026-12-01';
    expect(
      strengthChange([lift('a', '2026-11-01', 100), lift('a', '2026-12-05', 110), lift('a', '2026-12-08', 90)], since),
    ).toBeCloseTo(0.1);
    // `b` no se hizo antes: no cuenta.
    expect(
      strengthChange([lift('a', '2026-11-01', 100), lift('a', '2026-12-05', 100), lift('b', '2026-12-05', 40)], since),
    ).toBeCloseTo(0);
    expect(strengthChange([lift('a', '2026-12-05', 100)], since)).toBeNull();
    expect(strengthChange([], since)).toBeNull();
  });

  it('un cambio pequeño es lo mismo', () => {
    expect([0.03, 0.01, -0.01, -0.03].map(trendOf)).toEqual(['sube', 'igual', 'igual', 'baja']);
  });
});
