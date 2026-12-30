import {
  dayMonth,
  loadText,
  localDate,
  longDate,
  parseCount,
  parseLoad,
  proposedLoadKg,
  proposedReps,
  shortDate,
  stepText,
  summarizeSets,
  withoutDot,
} from '../logging';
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
    expect(summarizeSets(sets, 'kg', es)).toBe('60 kg × 6, 6\n62,5 kg × 5');
    // Fondos: con lastre y después sin él.
    expect(
      summarizeSets(
        [
          { weightKg: 5, reps: 8 },
          { weightKg: 0, reps: 9 },
        ],
        'kg',
        es,
      ),
    ).toBe('5 kg × 8\n9 reps');
  });

  it('propone la carga de la misma serie de la vez anterior, o la de su última serie', () => {
    const prev = [{ weightKg: 60 }, { weightKg: 62.5 }];
    expect(proposedLoadKg(prev, [], 0, 'a')).toBe(60);
    expect(proposedLoadKg(prev, [], 1, 'a')).toBe(62.5);
    expect(proposedLoadKg(prev, [], 3, 'a')).toBe(62.5);
    expect(proposedLoadKg([], [], 0, 'a')).toBeNull();
  });

  it('si hoy ya anotaste series, propone la carga de la última de hoy', () => {
    const today = [{ weightKg: 65, variantId: 'a' }];
    expect(proposedLoadKg([{ weightKg: 60 }, { weightKg: 60 }], today, 1, 'a')).toBe(65);
    // El peso de otra máquina no se pasa a esta.
    expect(proposedLoadKg([{ weightKg: 40 }], today, 1, 'b')).toBe(40);
    expect(proposedLoadKg([], today, 1, 'b')).toBeNull();
  });

  it('las flechas suben o bajan el aumento mínimo de la carga', () => {
    expect(stepText('60', null, 2.5, 0, es)).toBe('62,5');
    expect(stepText('62,5', null, -2.5, 0, es)).toBe('60');
    expect(stepText('1', null, -2.5, 0, es)).toBe('0');
    expect(stepText('', null, 2.5, 0, es)).toBe('2,5');
    expect(stepText('20,3', null, 0.1, 0, es)).toBe('20,4');
  });

  it('con el peso máximo de la máquina el + para ahí, y lo escrito de más se respeta', () => {
    expect(stepText('78', null, 5, 0, es, 80)).toBe('80');
    expect(stepText('80', null, 5, 0, es, 80)).toBe('80');
    expect(stepText('80', null, -5, 0, es, 80)).toBe('75');
    expect(stepText('90', null, 5, 0, es, 80)).toBe('95');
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

it('las repeticiones que siguen son las de hoy, no las de la vez anterior con otro peso', () => {
  const previous = [{ reps: 12 }, { reps: 11 }, { reps: 10 }];
  const did = (reps: number, variantId = 'barra') => ({ reps, variantId });
  expect(proposedReps(previous, [], 0, 'barra')).toBe(12);
  expect(proposedReps(previous, [], 1, 'barra')).toBe(11);
  // Hoy subió de peso y le salieron 8: la siguiente no vuelve a 11.
  expect(proposedReps(previous, [did(8)], 1, 'barra')).toBe(8);
  expect(proposedReps(previous, [did(8), did(7)], 2, 'barra')).toBe(7);
  // Con otra máquina hoy, manda la vez anterior de esta.
  expect(proposedReps(previous, [did(15, 'maquina')], 1, 'barra')).toBe(11);
  expect(proposedReps([], [did(15, 'maquina')], 1, 'barra')).toBe(15);
  expect(proposedReps([], [], 0, 'barra')).toBeNull();
});

it('una fecha lleva el año solo si es de otro y está lejos', () => {
  // En las pruebas siempre es 21 de diciembre de 2026.
  expect(shortDate('2026-01-05', es)).toBe('lun, 5 de ene');
  expect(shortDate('2027-01-04', es)).toBe('lun, 4 de ene');
  expect(shortDate('2025-01-06', es)).toBe('lun, 6 ene 2025');
  expect(dayMonth('2025-12-21', es)).toBe('21 de dic de 2025');
  expect(longDate('2025-12-21', es)).toBe('domingo, 21 de diciembre de 2025');
});

test('el mes corto del iPhone va sin punto', () => {
  expect(withoutDot('lun, 16 de nov.')).toBe('lun, 16 de nov');
  expect(withoutDot('16 de nov. de 2025')).toBe('16 de nov de 2025');
  expect(withoutDot('Mon, Nov 16')).toBe('Mon, Nov 16');
});
