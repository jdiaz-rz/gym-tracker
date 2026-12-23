import { levelOf, workByMuscle } from '../muscle-work';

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
});
