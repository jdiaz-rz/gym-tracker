import { formatWeight, fromKg, toKg } from '../units';

describe('unidades de peso', () => {
  it('kg se queda igual', () => {
    expect(toKg(60, 'kg')).toBe(60);
    expect(fromKg(60, 'kg')).toBe(60);
  });

  it('45 lb ida y vuelta no pierde nada', () => {
    const kg = toKg(45, 'lb');
    expect(kg).toBeCloseTo(20.41, 2);
    expect(fromKg(kg, 'lb')).toBeCloseTo(45, 10);
    expect(formatWeight(kg, 'lb')).toBe('45 lb');
  });

  it('muestra en la unidad pedida con un decimal como máximo', () => {
    expect(formatWeight(toKg(45, 'lb'), 'kg')).toBe('20.4 kg');
    expect(formatWeight(100, 'kg')).toBe('100 kg');
    expect(formatWeight(22.5, 'kg')).toBe('22.5 kg');
  });
});
