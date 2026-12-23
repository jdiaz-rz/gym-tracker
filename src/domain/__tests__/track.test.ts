import { type TrackPoint, longestGapSec, medianAccuracy, metersBetween, trackMeters } from '../track';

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
    expect(trackMeters(points)).toBeCloseTo(28, 0);
  });

  it('un corte de señal cuenta en línea recta', () => {
    expect(trackMeters([at(0, 0), at(300, 420)])).toBeCloseTo(420, 0);
  });

  it('sin puntos no falla', () => {
    expect(trackMeters([])).toBe(0);
    expect(medianAccuracy([])).toBeNull();
    expect(longestGapSec([], START, START + 60_000)).toBe(60);
  });

  it('el rato más largo sin puntos incluye el principio y el final', () => {
    const points = [at(5, 0), at(6, 1), at(20, 2)];
    expect(longestGapSec(points, START, START + 21_000)).toBe(14);
    expect(longestGapSec(points, START, START + 60_000)).toBe(40);
  });

  it('el error típico no se deja llevar por un punto malo', () => {
    expect(medianAccuracy([at(0, 0, 4), at(1, 0, 5), at(2, 0, 300), at(3, 0, null)])).toBe(5);
  });
});
