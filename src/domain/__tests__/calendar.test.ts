import {
  halfYearWeeks,
  markLabel,
  markOf,
  monthGrid,
  monthRange,
  outingMarks,
  readMonth,
  shiftMonth,
  shownMarks,
} from '../calendar';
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

describe('halfYearWeeks', () => {
  it('arma las columnas de semanas de medio año y dónde empieza cada mes', () => {
    const first = halfYearWeeks(2026, 0);
    // 2026 empieza un jueves; el 30 de junio es martes.
    expect(first.weeks[0]).toEqual([null, null, null, '2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04']);
    expect(first.weeks.at(-1)).toEqual(['2026-06-29', '2026-06-30', null, null, null, null, null]);
    expect(first.monthStarts).toHaveLength(6);
    expect(first.monthStarts[0]).toBe(0);

    const second = halfYearWeeks(2026, 1);
    expect(second.weeks[0].filter(Boolean)[0]).toBe('2026-07-01');
    expect(second.weeks.at(-1)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(second.monthStarts).toHaveLength(6);
    expect([...first.weeks, ...second.weeks].flat().filter(Boolean)).toHaveLength(365);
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

describe('calendario de las salidas', () => {
  it('cada día del periodo tiene salida o no la tiene', () => {
    const marks = outingMarks(['2026-02-27', '2026-02-27', '2026-03-01'], '2026-02-26', '2026-03-02');
    expect(marks).toEqual({
      '2026-02-26': 'descanso',
      '2026-02-27': 'completo',
      '2026-02-28': 'descanso',
      '2026-03-01': 'completo',
      '2026-03-02': 'descanso',
    });
  });

  it('lee el mes de la dirección y descarta lo que no lo es', () => {
    expect(readMonth('2026-11')).toEqual({ year: 2026, month: 11 });
    for (const bad of [undefined, '', '2026', '2026-13', '2026-00', '2026-1', '2026-11-02'])
      expect(readMonth(bad)).toBeNull();
  });
});
