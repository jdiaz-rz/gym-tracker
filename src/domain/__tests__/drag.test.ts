import { landingOf, moveTo, shiftOf, targetOf, topOf } from '../drag';

// Tres renglones: 60, 100 y 60 de alto, con 10 entre ellos (empiezan en 0, 70 y 180).
const heights = [60, 100, 60];
const GAP = 10;

describe('arrastrar en una lista', () => {
  it('sabe dónde empieza cada renglón', () => {
    expect([0, 1, 2].map((i) => topOf(i, heights, GAP))).toEqual([0, 70, 180]);
  });

  it('cambia de puesto al pasar la mitad del vecino, hacia abajo y hacia arriba', () => {
    expect(targetOf(0, 0, heights, GAP)).toBe(0);
    expect(targetOf(0, 60, heights, GAP)).toBe(0); // su borde de abajo va justo en la mitad del segundo
    expect(targetOf(0, 61, heights, GAP)).toBe(1);
    expect(targetOf(0, 160, heights, GAP)).toBe(2);
    expect(targetOf(2, 121, heights, GAP)).toBe(2);
    expect(targetOf(2, 119, heights, GAP)).toBe(1);
    expect(targetOf(2, 0, heights, GAP)).toBe(0);
  });

  it('los demás se corren lo que mide el que se lleva', () => {
    expect([0, 1, 2].map((i) => shiftOf(i, 0, 1, heights, GAP))).toEqual([0, -70, 0]);
    expect([0, 1, 2].map((i) => shiftOf(i, 2, 0, heights, GAP))).toEqual([70, 70, 0]);
  });

  it('cae donde queda en la lista ya cambiada', () => {
    for (const [from, to] of [
      [0, 1],
      [0, 2],
      [1, 0],
      [1, 2],
      [2, 0],
      [1, 1],
    ]) {
      expect(landingOf(from, to, heights, GAP)).toBe(topOf(to, moveTo(heights, from, to), GAP));
    }
  });
});
