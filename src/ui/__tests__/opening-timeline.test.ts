import { SHARDS } from '../opening-shards';
import { BREAK, END, LOGO_TRACKS, STILL, boxOf, flightAt, valueAt } from '../opening-timeline';

// El dibujo real corre en el celular; aquí basta con que cada curva vaya de 0 a 1.
jest.mock('react-native-reanimated', () => ({ Easing: { bezierFn: () => (x: number) => x } }));

describe('animación al abrir', () => {
  test('el logo termina quieto en su sitio y del tamaño normal', () => {
    expect(valueAt(LOGO_TRACKS.y, STILL)).toBe(0);
    expect(valueAt(LOGO_TRACKS.scaleX, STILL)).toBe(1);
    expect(valueAt(LOGO_TRACKS.opacity, 0)).toBe(0);
    expect(valueAt(LOGO_TRACKS.opacity, END)).toBe(1);
  });

  test('entre dos momentos el valor va de uno al otro', () => {
    const mid = valueAt(LOGO_TRACKS.y, 15);
    expect(mid).toBeGreaterThan(362);
    expect(mid).toBeLessThan(388);
  });

  test('los pedazos salen al partirse el vidrio y desaparecen antes de entrar a la app', () => {
    for (const [, , , flight] of SHARDS) {
      expect(flight).toHaveLength(9);
      expect(flightAt(flight, BREAK - 0.1).opacity).toBe(0);
      expect(flightAt(flight, BREAK)).toEqual({ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 });
      expect(flightAt(flight, STILL).opacity).toBeLessThan(0.2);
      expect(flightAt(flight, END).opacity).toBe(0);
    }
  });

  test('cada pedazo ocupa solo su rectángulo', () => {
    expect(boxOf('M10 20L30 25.5L-4 60Z')).toEqual({ x: -5, y: 19, width: 36, height: 42 });
  });
});
