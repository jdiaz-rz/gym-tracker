import type { Muscle } from '../anatomy';
import { type PastDay, comparableDays, tiredBefore, withOrder } from '../exercise-order';
import type { Work } from '../short-day';

const w = (primary: Muscle, ...secondary: Muscle[]): Work => ({ kind: 'compuesto', primary, secondary });
const works = new Map([
  ['banca', w('pecho', 'triceps')],
  ['aperturas', w('pecho')],
  ['triceps', w('triceps')],
  ['remo', w('espalda_media', 'biceps')],
]);
const day = (date: string, tired: number, weightKg: number): PastDay => ({ date, tired, weightKg });
const today = '2026-12-28';

it('cuenta solo los de antes que cansan lo mismo', () => {
  expect(tiredBefore(['aperturas', 'remo', 'triceps', 'banca'], 'banca', works)).toBe(2);
  expect(tiredBefore(['banca', 'aperturas'], 'banca', works)).toBe(0);
  // Todavía no se ha empezado: cuentan todos los que ya se hicieron, una vez cada uno.
  expect(tiredBefore(['aperturas', 'aperturas'], 'banca', works)).toBe(1);
  expect(tiredBefore(['remo'], 'banca', works)).toBe(0);
});

it('en el orden de siempre se compara con la vez anterior', () => {
  const past = [day('2026-12-21', 0, 80), day('2026-12-14', 0, 77.5)];
  expect(comparableDays(past, 0, today)).toEqual({ days: past, order: 'igual', skipped: null });
  // Con otros encima, uno más no cambia.
  expect(comparableDays([day('2026-12-21', 2, 70)], 3, today).order).toBe('igual');
  expect(comparableDays([], 2, today)).toEqual({ days: [], order: 'igual', skipped: null });
});

it('si cambió el orden busca un día parecido, y no uno viejo ni sin sentido', () => {
  const last = day('2026-12-21', 0, 80);
  const tired = day('2026-12-14', 2, 70);
  expect(comparableDays([last, tired], 2, today)).toEqual({ days: [tired], order: 'igual', skipped: last });
  expect(comparableDays([last], 2, today)).toEqual({ days: [last], order: 'mas_cansado', skipped: null });
  expect(comparableDays([tired], 0, today).order).toBe('mas_fresco');
  expect(comparableDays([last, day('2026-10-01', 2, 70)], 2, today).order).toBe('mas_cansado');
  // Cansado no toca más peso que descansado; con ayuda es al revés.
  expect(comparableDays([last, day('2026-12-14', 2, 85)], 2, today).order).toBe('mas_cansado');
  expect(comparableDays([last, day('2026-12-14', 2, 85)], 2, today, true).order).toBe('igual');
});

it('más cansado no sube y más descansado no baja', () => {
  const up = { kind: 'subir', weightKg: 82.5, fromKg: 80, expectedReps: 8 } as const;
  const down = { kind: 'bajar', weightKg: 77.5, fromKg: 80 } as const;
  expect(withOrder(up, 'mas_cansado', 80)).toEqual({ kind: 'mantener', weightKg: 80, why: 'mas_cansado' });
  expect(withOrder(down, 'mas_fresco', 80)).toEqual({ kind: 'mantener', weightKg: 80, why: 'mas_fresco' });
  expect(withOrder(up, 'mas_fresco', 80)).toBe(up);
  expect(withOrder(up, 'igual', 80)).toBe(up);
  expect(withOrder(null, 'mas_cansado', null)).toBeNull();
});
