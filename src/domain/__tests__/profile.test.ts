import { parseBodyWeight, totalMovedKg } from '../profile';

describe('perfil', () => {
  it('lee el peso corporal con coma o punto, en su unidad, y rechaza lo imposible', () => {
    expect(parseBodyWeight('72,5', 'kg')).toBe(72.5);
    expect(parseBodyWeight('160', 'lb')).toBeCloseTo(72.57, 1);
    for (const bad of ['', 'abc', '7', '725', '-70']) expect(parseBodyWeight(bad, 'kg')).toBeNull();
  });

  it('suma el cuerpo solo donde se mueve entero', () => {
    expect(totalMovedKg('dominadas', 'peso_corporal', 10, 72)).toBe(82);
    expect(totalMovedKg('fondos', 'peso_corporal', 0, 72)).toBe(72);
    expect(totalMovedKg('dominadas', 'maquina', 10, 72)).toBeNull();
    expect(totalMovedKg('crunch', 'peso_corporal', 0, 72)).toBeNull();
    expect(totalMovedKg('dominadas', 'peso_corporal', 10, null)).toBeNull();
  });
});
