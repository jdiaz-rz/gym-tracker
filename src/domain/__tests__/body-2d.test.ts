import { MUSCLES } from '../anatomy';
import { FLAT_BACK, FLAT_FRONT, flatMuscleAt } from '../body-2d';

test('entre los dos lados están todos los músculos', () => {
  const drawn = new Set([...FLAT_FRONT.pieces, ...FLAT_BACK.pieces].map((p) => p.muscle).filter(Boolean));
  expect([...drawn].sort()).toEqual([...MUSCLES].sort());
});

test('se sabe qué músculo se tocó, a la izquierda y a la derecha', () => {
  expect(flatMuscleAt(FLAT_FRONT, 85, 105)).toBe('pecho');
  expect(flatMuscleAt(FLAT_FRONT, 115, 105)).toBe('pecho');
  expect(flatMuscleAt(FLAT_BACK, 125, 230)).toBe('gluteo');
});

test('un toque en la raya entre dos músculos encuentra el más cercano', () => {
  expect(flatMuscleAt(FLAT_FRONT, 100, 157)).toBe('abdomen');
});

test('fuera del cuerpo y en la cabeza no hay músculo', () => {
  expect(flatMuscleAt(FLAT_FRONT, 30, 20)).toBeNull();
  expect(flatMuscleAt(FLAT_FRONT, 95, 25)).toBeNull();
});
