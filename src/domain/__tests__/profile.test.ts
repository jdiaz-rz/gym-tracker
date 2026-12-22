import { bodyOn, parseBodyWeight, totalMovedKg } from '../profile';

describe('perfil', () => {
  it('lee el peso corporal con coma o punto, en su unidad, y rechaza lo imposible', () => {
    expect(parseBodyWeight('72,5', 'kg')).toBe(72.5);
    expect(parseBodyWeight('160', 'lb')).toBeCloseTo(72.57, 1);
    for (const bad of ['', 'abc', '7', '725', '-70']) expect(parseBodyWeight(bad, 'kg')).toBeNull();
  });

  it('el peso de una fecha es el último anotado hasta ese día, o el primero que haya', () => {
    const weights = [
      { date: '2026-12-05', kg: 70 },
      { date: '2026-12-15', kg: 72 },
    ];
    expect(['2026-12-01', '2026-12-05', '2026-12-14', '2026-12-20'].map((d) => bodyOn(weights, d))).toEqual([
      70, 70, 70, 72,
    ]);
    expect(bodyOn([], '2026-12-20')).toBeNull();
  });

  it('suma el cuerpo solo donde se mueve entero', () => {
    expect(totalMovedKg('dominadas', 'peso_corporal', 10, 72)).toBe(82);
    expect(totalMovedKg('fondos', 'peso_corporal', 0, 72)).toBe(72);
    expect(totalMovedKg('dominadas', 'maquina', 10, 72)).toBeNull();
    expect(totalMovedKg('crunch', 'peso_corporal', 0, 72)).toBeNull();
    expect(totalMovedKg('dominadas', 'peso_corporal', 10, null)).toBeNull();
  });
});
