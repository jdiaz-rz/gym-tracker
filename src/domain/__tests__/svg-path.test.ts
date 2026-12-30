import { CLOSE, CURVE, LINE, MOVE, pathNumbers } from '../svg-path';

it('pasa a puntos de verdad las órdenes seguidas y las que van desde donde quedó', () => {
  expect(pathNumbers('M10 20L30 20V40H10z')).toEqual([MOVE, 10, 20, LINE, 30, 20, LINE, 30, 40, LINE, 10, 40, CLOSE]);
  expect(pathNumbers('m10 20 5 5-3-.5l1 1')).toEqual([MOVE, 10, 20, LINE, 15, 25, LINE, 12, 24.5, LINE, 13, 25.5]);
  // Después de cerrar, sigue desde donde empezó.
  expect(pathNumbers('M1 1h4zl2 3').slice(-3)).toEqual([LINE, 3, 4]);
});

it('escala y corre', () => {
  expect(pathNumbers('M10 20h5', { sx: -2, sy: 2, dx: 100, dy: 1 })).toEqual([MOVE, 80, 41, LINE, 70, 41]);
});

it('las curvas quedan todas de un tipo', () => {
  expect(pathNumbers('M0 0c0 5 5 10 10 10s10-5 10-10')).toEqual([
    ...[MOVE, 0, 0],
    ...[CURVE, 0, 5, 5, 10, 10, 10],
    ...[CURVE, 15, 10, 20, 5, 20, 0],
  ]);
  expect(pathNumbers('M0 0Q3 3 6 0')).toEqual([MOVE, 0, 0, CURVE, 2, 2, 4, 2, 6, 0]);
});

it('un arco pasa por el borde del círculo, también con las banderas pegadas', () => {
  const half = pathNumbers('M0 10a10 10 0 0 1 20 0');
  expect(half.filter((_, i) => i === 3 || i === 10)).toEqual([CURVE, CURVE]);
  expect(half.slice(8, 10)).toEqual([10, 0]);
  expect(half.slice(-2)).toEqual([20, 10]);
  expect(pathNumbers('M0 10a10 10 0 0120 0')).toEqual(half);
  // Al otro lado.
  expect(pathNumbers('M0 10a10 10 0 0 0 20 0').slice(8, 10)).toEqual([10, 20]);
});

it('no adivina', () => {
  expect(() => pathNumbers('M0 0B1')).toThrow();
  expect(() => pathNumbers('M0 #')).toThrow();
});
