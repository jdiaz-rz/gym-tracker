import { loadText, localDate, parseCount, parseLoad, proposedLoadKg, stepText, summarizeSets } from '../logging';
import { toKg } from '../units';
import { es } from '@/i18n/es';

describe('anotar series', () => {
  it('usa la fecha local, no la de UTC', () => {
    // 19 de diciembre a las 23:30 hora local sigue siendo el 19.
    expect(localDate(new Date(2026, 11, 19, 23, 30))).toBe('2026-12-19');
    expect(localDate(new Date(2026, 0, 5, 0, 10))).toBe('2026-01-05');
  });

  it('lee cargas con coma o punto', () => {
    expect(parseLoad('62,5')).toBe(62.5);
    expect(parseLoad('62.5')).toBe(62.5);
    expect(parseLoad(' 100 ')).toBe(100);
    expect(parseLoad('0')).toBe(0);
    expect(parseLoad('')).toBeNull();
    expect(parseLoad('abc')).toBeNull();
    expect(parseLoad('-5')).toBeNull();
  });

  it('lee repeticiones y repeticiones en reserva', () => {
    expect(parseCount('6', 1)).toBe(6);
    expect(parseCount('0', 1)).toBeNull();
    expect(parseCount('0', 0)).toBe(0);
    expect(parseCount('2.5', 0)).toBeNull();
    expect(parseCount('', 0)).toBeNull();
  });

  it('muestra la carga en la unidad de la variante, con coma decimal', () => {
    expect(loadText(62.5, 'kg', es)).toBe('62,5');
    expect(loadText(toKg(50, 'lb'), 'lb', es)).toBe('50');
  });

  it('resume la vez anterior agrupando cargas iguales', () => {
    const sets = [
      { weightKg: 60, reps: 6 },
      { weightKg: 60, reps: 6 },
      { weightKg: 62.5, reps: 5 },
    ];
    expect(summarizeSets(sets, 'kg', es)).toBe('60 kg × 6, 6 · 62,5 kg × 5');
  });

  it('propone la carga de la misma serie de la vez anterior, o la de su última serie', () => {
    const prev = [{ weightKg: 60 }, { weightKg: 62.5 }];
    expect(proposedLoadKg(prev, [], 0)).toBe(60);
    expect(proposedLoadKg(prev, [], 1)).toBe(62.5);
    expect(proposedLoadKg(prev, [], 3)).toBe(62.5);
    expect(proposedLoadKg([], [], 0)).toBeNull();
  });

  it('si hoy ya anotaste series, propone la carga de la última de hoy', () => {
    expect(proposedLoadKg([{ weightKg: 60 }, { weightKg: 60 }], [{ weightKg: 65 }], 1)).toBe(65);
  });

  it('las flechas suben o bajan el aumento mínimo de la carga', () => {
    expect(stepText('60', null, 2.5, 0, es)).toBe('62,5');
    expect(stepText('62,5', null, -2.5, 0, es)).toBe('60');
    expect(stepText('1', null, -2.5, 0, es)).toBe('0');
    expect(stepText('', null, 2.5, 0, es)).toBe('2,5');
    expect(stepText('20,3', null, 0.1, 0, es)).toBe('20,4');
  });

  it('las flechas de repeticiones parten del número en gris si el campo está vacío', () => {
    expect(stepText('', 6, 1, 1, es)).toBe('7');
    expect(stepText('', 6, -1, 1, es)).toBe('5');
    expect(stepText('8', 6, 1, 1, es)).toBe('9');
    expect(stepText('1', null, -1, 1, es)).toBe('1');
  });

  it('convierte el resumen a la otra unidad con el factor real (1 lb = 0,45359237 kg)', () => {
    expect(summarizeSets([{ weightKg: 100, reps: 6 }], 'lb', es)).toBe('220,5 lb × 6');
    expect(summarizeSets([{ weightKg: toKg(50, 'lb'), reps: 10 }], 'kg', es)).toBe('22,7 kg × 10');
  });
});
