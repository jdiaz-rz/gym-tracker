import { MUSCLES } from '../anatomy';
import { FLAT_BACK, FLAT_FRONT, flatMuscleAt } from '../body-2d';

test('entre los dos lados están todos los músculos', () => {
  const drawn = new Set([...FLAT_FRONT.pieces, ...FLAT_BACK.pieces].map((p) => p.muscle).filter(Boolean));
  expect([...drawn].sort()).toEqual([...MUSCLES].sort());
});

test('se sabe qué músculo se tocó, a la izquierda y a la derecha', () => {
  expect(flatMuscleAt(FLAT_FRONT, 85, 105)).toBe('pecho');
  expect(flatMuscleAt(FLAT_FRONT, 115, 105)).toBe('pecho');
  expect(flatMuscleAt(FLAT_BACK, 112, 238)).toBe('gluteo');
});

test('los abductores son una pieza aparte del muslo y del glúteo', () => {
  expect(flatMuscleAt(FLAT_FRONT, 66, 230)).toBe('abductores');
  expect(flatMuscleAt(FLAT_FRONT, 78, 262)).toBe('cuadriceps');
  expect(flatMuscleAt(FLAT_BACK, 71, 214)).toBe('abductores');
  expect(flatMuscleAt(FLAT_BACK, 85, 235)).toBe('gluteo');
});

test('hombro y espalda se dibujan de una pieza pero cada músculo se toca aparte', () => {
  expect(flatMuscleAt(FLAT_FRONT, 44, 100)).toBe('deltoide_lateral');
  expect(flatMuscleAt(FLAT_FRONT, 59, 95)).toBe('deltoide_anterior');
  expect(flatMuscleAt(FLAT_BACK, 59, 95)).toBe('deltoide_posterior');
  expect(flatMuscleAt(FLAT_BACK, 75, 105)).toBe('espalda_media');
  expect(flatMuscleAt(FLAT_BACK, 82, 140)).toBe('dorsal');
});

test('un toque en la raya entre dos músculos encuentra el más cercano', () => {
  expect(flatMuscleAt(FLAT_FRONT, 100, 157)).toBe('abdomen');
});

test('fuera del cuerpo y en la cabeza no hay músculo', () => {
  expect(flatMuscleAt(FLAT_FRONT, 30, 20)).toBeNull();
  expect(flatMuscleAt(FLAT_FRONT, 95, 25)).toBeNull();
});
