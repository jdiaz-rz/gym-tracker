import { type TrackPoint, metersBetween, trackMeters } from '../track';

const START = 1_000_000;
/** Metros al norte del punto de partida → latitud. */
const north = (m: number) => 4.65 + m / 111_194.93;
const at = (sec: number, m: number, accuracy: number | null = 5): TrackPoint => ({
  at: START + sec * 1000,
  lat: north(m),
  lon: -74.05,
  accuracy,
});

describe('recorrido', () => {
  it('mide en línea recta', () => {
    expect(metersBetween(at(0, 0), at(0, 1000))).toBeCloseTo(1000, 0);
    // Un grado de longitud en el ecuador mide unos 111,2 km.
    expect(metersBetween({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }) / 1000).toBeCloseTo(111.2, 1);
  });

  it('suma una caminata de 20 minutos punto a punto', () => {
    const walk = Array.from({ length: 1201 }, (_, s) => at(s, s * 1.4));
    expect(Math.abs(trackMeters(walk) - 1680)).toBeLessThan(10);
  });

  it('quieto no suma aunque el GPS tiemble', () => {
    const still = Array.from({ length: 600 }, (_, s) => at(s, s % 2 ? 1.5 : -1.5));
    expect(trackMeters(still)).toBe(0);
  });

  it('ignora puntos imprecisos y saltos, y sigue bien después', () => {
    const points = [at(0, 0), at(10, 14), at(11, 900), at(12, 60, 80), at(13, 40, null), at(20, 28)];
    expect(Math.abs(trackMeters(points) - 28)).toBeLessThan(2);
  });

  it.each([600_000, 1000])('si el primer punto sale a %i m, vale lo que dicen los demás', (away) => {
    const walk = Array.from({ length: 121 }, (_, s) => at(s, s * 1.4));
    // Una o varias ubicaciones viejas antes de las buenas.
    for (const wrong of [1, 4]) {
      const points = walk.map((p, i) => (i < wrong ? { ...p, lat: north(away) } : p));
      expect(Math.abs(trackMeters(points) - 168)).toBeLessThan(10);
    }
  });

  it('en plena salida, varios puntos lejos no borran lo recorrido', () => {
    const walk = Array.from({ length: 121 }, (_, s) => at(s, s * 1.4 + (s >= 60 && s < 70 ? 2000 : 0)));
    expect(Math.abs(trackMeters(walk) - 168)).toBeLessThan(10);
  });

  it('un corte de señal cuenta en línea recta', () => {
    expect(Math.abs(trackMeters([at(0, 0), at(300, 420)]) - 420)).toBeLessThan(3);
  });

  it('con mala señal no suma el zigzag del error', () => {
    // Caminata de 1 km en línea recta, un punto cada 3 s con 18 m de error que cambia despacio, como en la calle.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const wobble = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
    let [n, e] = [0, 0];
    const walk = Array.from({ length: 257 }, (_, i) => {
      [n, e] = [n * 0.86 + wobble() * 5, e * 0.86 + wobble() * 5];
      return { ...at(i * 3, i * 3.9 + n, 18), lon: -74.05 + e / 110_800 };
    });
    expect(Math.abs(trackMeters(walk) - 998)).toBeLessThan(50);
  });

  it('sin puntos no falla', () => {
    expect(trackMeters([])).toBe(0);
  });
});
