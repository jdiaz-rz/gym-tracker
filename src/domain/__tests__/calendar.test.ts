import { markLabel, markOf, monthGrid, monthRange, shiftMonth, shownMarks, yearWeeks } from '../calendar';
import { es } from '@/i18n/es';

describe('markOf', () => {
  const today = '2026-12-20';
  const first = '2026-12-01';

  it('marca completo o en parte según las series que tocaban', () => {
    expect(markOf('2026-12-14', today, first, { sets: 26, planned: 26 }, true)).toBe('completo');
    expect(markOf('2026-12-14', today, first, { sets: 28, planned: 26 }, true)).toBe('completo');
    expect(markOf('2026-12-14', today, first, { sets: 10, planned: 26 }, true)).toBe('en_parte');
    expect(markOf('2026-12-14', today, first, { sets: 4, planned: null }, false)).toBe('completo');
    // Hoy también cuenta si ya hay series.
    expect(markOf(today, today, first, { sets: 3, planned: 25 }, true)).toBe('en_parte');
  });

  it('distingue saltado, descanso y días sin datos', () => {
    expect(markOf('2026-12-15', today, first, undefined, true)).toBe('saltado');
    expect(markOf('2026-12-13', today, first, undefined, false)).toBe('descanso');
    expect(markOf('2026-12-15', today, first, { sets: 0, planned: 25 }, true)).toBe('saltado');
    expect(markOf(today, today, first, undefined, true)).toBe('vacio');
    expect(markOf('2026-12-21', today, first, undefined, true)).toBe('vacio');
    expect(markOf('2026-11-30', today, first, undefined, true)).toBe('vacio');
    expect(markOf('2026-12-15', today, null, undefined, true)).toBe('vacio');
  });
});

describe('cuadrícula del mes', () => {
  it('empieza el lunes y rellena los huecos', () => {
    // Diciembre de 2026 empieza un martes y termina un jueves.
    const grid = monthGrid(2026, 12);
    expect(grid).toHaveLength(5);
    expect(grid[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(grid[4]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });

  it('calcula el rango y cambia de mes cruzando el año', () => {
    expect(monthRange(2026, 2)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(monthRange(2026, 12)).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
});

describe('yearWeeks', () => {
  it('arma las columnas de semanas del año y dónde empieza cada mes', () => {
    const { weeks, monthStarts } = yearWeeks(2026);
    // 2026 empieza un jueves y termina un jueves: 53 columnas.
    expect(weeks).toHaveLength(53);
    expect(weeks[0]).toEqual([null, null, null, '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04']);
    expect(weeks[52]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(monthStarts).toHaveLength(12);
    expect(monthStarts[0]).toBe(0);
    expect(monthStarts[11]).toBe(48); // 1 de diciembre, martes de la semana 49
  });
});

describe('colores simples', () => {
  it('en parte cuenta como entrenado y saltado como descanso', () => {
    const marks = { a: 'completo', b: 'en_parte', c: 'saltado', d: 'descanso', e: 'vacio' } as const;
    expect(shownMarks(marks, false)).toBe(marks);
    expect(shownMarks(marks, true)).toEqual({ a: 'completo', b: 'completo', c: 'descanso', d: 'descanso', e: 'vacio' });
    expect(markLabel('completo', true, es)).toBe('Entrenado');
    expect(markLabel('completo', false, es)).toBe('Completo');
  });
});
