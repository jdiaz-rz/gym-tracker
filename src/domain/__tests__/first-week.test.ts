import { firstDay, firstWeek, nextMonday, waitsForMonday } from '../first-week';
import type { Routine, ScheduledExercise, Weekday } from '../routine';

const day = (id: string, weekday: Weekday | null, n = 1) => ({
  id,
  name: id,
  weekday,
  exercises: Array.from({ length: n }, () => ({}) as ScheduledExercise),
});
const routine = (days: Routine['days'], mode: Routine['mode'] = 'semanal'): Routine => ({
  id: 'r',
  name: 'r',
  mode,
  normalRestSec: 120,
  days,
});
const FOUR = routine([day('a', 1), day('b', 2), day('c', 4), day('d', 5)]);
const plan = (r: Routine, start: 'hoy' | 'lunes', today: string) =>
  firstWeek(r, start, today).map((p) => `${p.dayId} ${p.date ?? '-'} ${p.mark}`);

describe('primera semana', () => {
  test('solo espera al lunes quien lo eligió y no ha anotado nada antes', () => {
    const of = (start: 'hoy' | 'lunes', first = true) =>
      waitsForMonday({ first, plan: firstWeek(FOUR, start, '2026-12-22') });
    expect([of('lunes'), of('hoy'), of('lunes', false)]).toEqual([true, false, false]);
  });

  test('un lunes de entreno queda como dice la rutina', () => {
    expect(plan(FOUR, 'hoy', '2026-12-21')).toEqual([
      'a 2026-12-21 normal',
      'b 2026-12-22 normal',
      'c 2026-12-24 normal',
      'd 2026-12-25 normal',
    ]);
  });

  test('a mitad de semana, el primero cae hoy y sigue en los días que quedan', () => {
    expect(plan(FOUR, 'hoy', '2026-12-23')).toEqual([
      'a 2026-12-23 normal',
      'b 2026-12-24 normal',
      'c 2026-12-25 normal',
      'd - saltado',
    ]);
  });

  test('un domingo solo cabe el primero', () => {
    expect(plan(FOUR, 'hoy', '2026-12-27')).toEqual([
      'a 2026-12-27 normal',
      'b - saltado',
      'c - saltado',
      'd - saltado',
    ]);
  });

  test('esperando al lunes, los de esta semana quedan saltados en su fecha', () => {
    expect(plan(FOUR, 'lunes', '2026-12-24')[2]).toBe('c 2026-12-24 saltado');
    expect(nextMonday('2026-12-24')).toBe('2026-12-28');
    expect(nextMonday('2026-12-28')).toBe('2027-01-04');
  });

  test('empieza por el primer día que tiene ejercicios', () => {
    const r = routine([day('vacio', 1, 0), day('b', 3)]);
    expect(firstDay(r)?.id).toBe('b');
    expect(plan(r, 'hoy', '2026-12-22')).toEqual(['vacio - saltado', 'b 2026-12-22 normal']);
    expect(firstDay(routine([]))).toBeNull();
  });

  test('en orden no hay fechas que mover', () => {
    const r = routine([day('a', null), day('b', null)], 'ciclo');
    expect(firstDay(r)?.id).toBe('a');
    expect(plan(r, 'hoy', '2026-12-22')).toEqual([]);
  });
});
