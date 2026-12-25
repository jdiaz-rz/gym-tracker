import { MUSCLES } from '../anatomy';
import { FLAT_BACK, FLAT_FRONT, FLAT_VIEW, flatMuscleAt } from '../body-2d';
import { FIGURES } from '../figures-2d';
import { SEXES } from '../profile';

test.each(SEXES)('entre los dos lados están todos los músculos (%s)', (sex) => {
  const { front, back } = FIGURES[sex];
  const drawn = new Set([...front, ...back].map((p) => p.muscle).filter(Boolean));
  expect([...drawn].sort()).toEqual([...MUSCLES].sort());
});

test('cada lado tiene los mismos músculos en los dos cuerpos, y todo cabe en el cuadro', () => {
  for (const side of ['front', 'back'] as const) {
    const [man, woman] = SEXES.map((s) => new Set(FIGURES[s][side].flatMap((p) => p.muscle ?? [])));
    expect([...woman].sort()).toEqual([...man].sort());
  }
  const { x, y, width, height } = FLAT_VIEW;
  for (const p of [...FIGURES.mujer.front, ...FIGURES.mujer.back])
    for (const [, px, py] of p.d.matchAll(/([\d.]+) ([\d.]+)/g)) {
      expect(Number(px) >= x && Number(px) <= x + width).toBe(true);
      expect(Number(py) >= y && Number(py) <= y + height).toBe(true);
    }
});

test('en el cuerpo de mujer se sabe qué músculo se tocó', () => {
  const { front, back } = FIGURES.mujer;
  expect(flatMuscleAt(front, 85, 105)).toBe('pecho');
  expect(flatMuscleAt(front, 56, 100)).toBe('deltoide_lateral');
  expect(flatMuscleAt(front, 66, 95)).toBe('deltoide_anterior');
  expect(flatMuscleAt(front, 63, 215)).toBe('abductores');
  expect(flatMuscleAt(back, 79, 107)).toBe('espalda_media');
  expect(flatMuscleAt(back, 88, 135)).toBe('dorsal');
  expect(flatMuscleAt(back, 113, 215)).toBe('gluteo');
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
