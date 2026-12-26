import { adviseLoad } from '../advice';
import type { Variant } from '../catalog';
import type { ExerciseFlag } from '../discomfort';

const variant: Variant = {
  archived: false,
  id: 'press-banca.barra',
  exerciseId: 'press-banca',
  name: 'Barra',
  equipment: 'barra',
  unit: 'kg',
  increment: 2.5,
  isDefault: true,
  photoUri: null,
  drawing: null,
  isCustom: false,
  dumbbellPair: false,
  brand: null,
  maxLoad: null,
  like: 'press-banca.barra',
};
const sets = (weightKg: number, ...reps: number[]) => reps.map((r) => ({ weightKg, reps: r }));
const flag = (level: number): ExerciseFlag => ({ discomforts: [], level, stop: null, partial: null, cap: null });
const base = {
  variant,
  scheduled: { repsMin: 6, repsMax: 8, sets: 3 },
  previous: sets(70, 8, 8, 8),
  beforeLast: [],
  bodyKg: null,
  deload: null,
  flag: undefined,
};

describe('qué peso toca', () => {
  it('sube al llegar al tope en todas las series', () => {
    const r = adviseLoad(base);
    expect(r?.advice).toMatchObject({ suggestion: { kind: 'subir', weightKg: 72.5 }, plannedSets: 3, assisted: false });
    expect(r?.avoid).toBe(false);
  });

  it('en descarga no sube', () => {
    const r = adviseLoad({ ...base, deload: { mode: 'series' } });
    expect(r?.advice.suggestion).toMatchObject({ kind: 'descarga', weightKg: 70 });
  });

  it('en una máquina asistida progresar es quitar ayuda', () => {
    const r = adviseLoad({ ...base, variant: { ...variant, name: 'Asistida', equipment: 'maquina' } });
    expect(r?.advice).toMatchObject({ suggestion: { kind: 'subir', weightKg: 67.5 }, assisted: true });
  });

  it('con una molestia fuerte dice que mejor no', () => {
    expect(adviseLoad({ ...base, flag: flag(9) })?.avoid).toBe(true);
  });

  it('sin series anteriores no hay nada que sugerir', () => {
    expect(adviseLoad({ ...base, previous: [] })).toBeNull();
  });
});
