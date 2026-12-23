import { MUSCLES } from '../anatomy';
import { BODY_VIEW } from '../body-3d';
import { realBodyParts } from '../body-real';

const parts = realBodyParts();

test('trae todos los músculos de la app, cada uno una vez', () => {
  const muscles = parts.map((p) => p.muscle).filter((m) => m !== null);
  expect([...muscles].sort()).toEqual([...MUSCLES].sort());
});

test('cabe en el cuadro y es igual a los dos lados', () => {
  for (const { triangles } of parts) {
    const xs = triangles.filter((_, i) => i % 3 === 0);
    const ys = triangles.filter((_, i) => i % 3 === 1);
    const right = xs.reduce((a, b) => Math.max(a, b), -9);
    expect(right).toBeCloseTo(-xs.reduce((a, b) => Math.min(a, b), 9));
    expect(right).toBeLessThan(BODY_VIEW.halfWidth);
    expect(ys.every((y) => y > -0.02 && y < BODY_VIEW.center[1] + BODY_VIEW.halfHeight)).toBe(true);
  }
});

test('las caras apuntan a puntos que existen y cada punto trae su tono', () => {
  for (const { triangles, shades, corners = [] } of parts) {
    expect(triangles).toHaveLength(shades.length * 3);
    expect(corners.length % 3).toBe(0);
    expect(corners.length).toBeGreaterThan(0);
    expect(corners.every((i) => i < shades.length)).toBe(true);
    expect(shades.every((s) => s >= 0 && s <= 1)).toBe(true);
  }
});
