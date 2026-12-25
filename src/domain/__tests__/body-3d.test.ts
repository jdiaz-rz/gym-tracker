import { MUSCLES } from '../anatomy';
import { BODY_VIEW, bodyParts } from '../body-3d';
import { PATCHES } from '../body-3d/figure';
import { ringAt } from '../body-3d/mesh';
import { HAIR, WOMAN } from '../body-3d/woman';
import { SEXES } from '../profile';

describe.each(SEXES)('cuerpo en 3D (%s)', (sex) => {
  const parts = bodyParts(sex);

  it('dibuja los 19 músculos de la app, una sola vez cada uno', () => {
    expect(
      parts
        .map((p) => p.muscle)
        .filter((m) => m !== null)
        .sort(),
    ).toEqual([...MUSCLES].sort());
  });

  it('cada parte tiene triángulos completos, sin números dañados y dentro del cuadro', () => {
    for (const { triangles } of parts) {
      expect(triangles.length).toBeGreaterThan(0);
      expect(triangles.length % 9).toBe(0);
      expect(triangles.every(Number.isFinite)).toBe(true);
      for (let i = 0; i < triangles.length; i += 3) {
        expect(Math.abs(triangles[i])).toBeLessThan(BODY_VIEW.halfWidth);
        expect(Math.abs(triangles[i + 1] - BODY_VIEW.center[1])).toBeLessThan(BODY_VIEW.halfHeight);
      }
    }
  });

  it('los dos lados son iguales', () => {
    for (const { triangles } of parts.filter((p) => p.muscle)) {
      const sum = triangles.reduce((a, v, i) => (i % 3 === 0 ? a + v : a), 0);
      expect(sum).toBeCloseTo(0, 6);
    }
  });

  it('pesa poco: menos de 15.000 triángulos', () => {
    expect(parts.reduce((n, p) => n + p.triangles.length / 9, 0)).toBeLessThan(15000);
  });

  it('los bordes de cada músculo van de arriba hacia abajo, dentro de su tramo y sin cruzarse', () => {
    for (const { rows, on } of sex === 'mujer' ? [...WOMAN.patches, ...HAIR.patches] : PATCHES) {
      rows.forEach(([y, from, to], i) => {
        expect(from).toBeLessThan(to);
        if (i > 0) expect(y).toBeLessThan(rows[i - 1][0]);
        expect(y).toBeLessThanOrEqual(on.rings[0].y);
        expect(y).toBeGreaterThanOrEqual(on.rings[on.rings.length - 1].y);
      });
    }
  });
});

describe('anillos', () => {
  it('un anillo entre dos alturas queda en el medio, y fuera del tramo se usa el del borde', () => {
    const segment = {
      sides: 8,
      mirrored: false,
      rings: [
        { y: 1, x: 0, wide: 0.1, front: 0.1, back: 0.2 },
        { y: 0, x: 0.2, wide: 0.3, front: 0.1, back: 0.4 },
      ],
    };
    const mid = ringAt(segment, 0.5);
    expect([mid.x, mid.wide, mid.back]).toEqual([0.1, 0.2, 0.3].map((n) => expect.closeTo(n)));
    expect(ringAt(segment, 2).wide).toBe(0.1);
    expect(ringAt(segment, -1).wide).toBeCloseTo(0.3);
  });
});
