import { autoDeloadStart, deloadActive, deloadExercise, deloadLoad, deloadSuggestion } from '../deload';
import type { ScheduledExercise } from '../routine';

const ex: ScheduledExercise = {
  id: 'x',
  options: [],
  optionMode: 'elegir',
  sets: 3,
  repsMin: 8,
  repsMax: 12,
  effort: { kind: 'fallo' },
  restMinSec: 60,
  restMaxSec: 90,
  restSec: null,
  supersetGroup: null,
  note: '',
};

describe('descarga', () => {
  it('mitad de las series (hacia arriba) y 2–3 en reserva', () => {
    expect(deloadExercise(ex)).toMatchObject({ sets: 2, effort: { kind: 'reserva', min: 2, max: 3 } });
    expect(deloadExercise({ ...ex, sets: 4 }).sets).toBe(2);
    expect(deloadExercise({ ...ex, sets: 1 }).sets).toBe(1);
  });

  it('el 10 % menos se redondea al aumento de la máquina', () => {
    expect(deloadLoad(100, 2.5, 'kg')).toBe(90);
    expect(deloadLoad(45, 5, 'kg')).toBe(40);
    expect(deloadLoad(42, 0, 'kg')).toBeCloseTo(37.8);
  });

  it('la automática toca cada tantas semanas desde la última', () => {
    expect(autoDeloadStart(0, '2026-11-02', '2026-12-21')).toBeNull();
    expect(autoDeloadStart(6, null, '2026-12-21')).toBeNull();
    // Última descarga la semana del 9 de noviembre: 6 semanas después es el lunes 21 de diciembre.
    expect(autoDeloadStart(6, '2026-11-11', '2026-12-20')).toBeNull();
    expect(autoDeloadStart(6, '2026-11-11', '2026-12-23')).toBe('2026-12-21');
  });

  it('sigue activa hasta su fin o hasta completar la vuelta del ciclo', () => {
    const week = { start: '2026-12-21', end: '2026-12-27', cycleDays: null };
    expect(deloadActive(week, '2026-12-27', 9)).toBe(true);
    expect(deloadActive(week, '2026-12-28', 0)).toBe(false);
    const cycle = { start: '2026-12-21', end: null, cycleDays: 3 };
    expect(deloadActive(cycle, '2026-12-30', 2)).toBe(true);
    expect(deloadActive(cycle, '2026-12-30', 3)).toBe(false);
  });
});

it('la descarga en máquina asistida pone un aumento más de ayuda', () => {
  const previous = [{ weightKg: 40, reps: 10 }];
  expect(deloadSuggestion(previous, 'series_peso', 5, 'kg', true)).toMatchObject({ weightKg: 45, lighter: true });
  expect(deloadSuggestion(previous, 'series', 5, 'kg', true)).toMatchObject({ weightKg: 40, lighter: false });
});
