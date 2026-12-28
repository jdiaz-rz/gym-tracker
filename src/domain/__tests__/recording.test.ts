import { NEW_LIVE, addPoints, breakLive, freshPath, rebuildLive, speedNow } from '../live-track';
import { decodePath, encodePath, fitPath, paintPath, splitsOf } from '../outing-path';
import { frameOf, placeIn } from '../map-frame';
import { type GpsPoint, type Recording, finishRecording, isPaused, movingMs, spansOf } from '../recording';
import { climbMeters } from '../track';

const T0 = 1_790_000_000_000;
const rec = (pauses: Recording['pauses'] = []): Recording => ({ sport: 'running', startedAt: T0, pauses });

/** Números al azar siempre iguales, con forma de campana. */
function noise(seed = 7) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
}

/** Una salida hacia el norte, un punto por segundo. `speed` y `height` según el segundo; `error` en metros. */
function trip(
  seconds: number,
  speed: (s: number) => number,
  { error = 0, height = () => 2600 }: { error?: number; height?: (s: number) => number } = {},
): GpsPoint[] {
  const wobble = noise();
  let [m, n, e, h] = [0, 0, 0, 0];
  return Array.from({ length: seconds + 1 }, (_, s) => {
    if (s) m += speed(s);
    // El error del GPS cambia despacio: no salta de un lado a otro en cada segundo.
    [n, e, h] = [n, e, h].map((x) => x * 0.95 + wobble() * error * 0.31);
    return {
      at: T0 + s * 1000,
      lat: 4.65 + (m + n) / 111_194.93,
      lon: -74.05 + e / 110_800,
      accuracy: Math.max(4, error),
      altitude: height(s) + h,
      altitudeError: Math.max(3, error),
    };
  });
}

describe('tiempo de una grabación', () => {
  it('las pausas no cuentan', () => {
    const r = rec([
      { from: T0 + 60_000, to: T0 + 90_000 },
      { from: T0 + 100_000, to: null },
    ]);
    expect(movingMs(r, T0 + 30_000)).toBe(30_000);
    expect(movingMs(r, T0 + 75_000)).toBe(60_000);
    expect(movingMs(r, T0 + 95_000)).toBe(65_000);
    expect(movingMs(r, T0 + 500_000)).toBe(70_000);
    expect(isPaused(r)).toBe(true);
    expect(isPaused(rec())).toBe(false);
    expect(spansOf(r, T0 + 500_000)).toEqual([
      { from: T0, to: T0 + 60_000 },
      { from: T0 + 90_000, to: T0 + 100_000 },
    ]);
  });
});

describe('lo que se guarda al terminar', () => {
  it('una ubicación vieja al empezar no cambia la distancia, la subida ni el mapa', () => {
    const points = trip(600, () => 1.4);
    const wrong = points.map((p, i) => (i < 2 ? { ...p, lat: 48.85, lon: 2.35, altitude: 35 } : p));
    const done = finishRecording(rec(), wrong, T0 + 600_000);
    expect(Math.abs(done.distanceM - 840)).toBeLessThan(15);
    expect(done.climbM).toBe(0);
    expect(done.path).toHaveLength(1);
    expect(done.path[0].every((p) => p.lat < 5)).toBe(true);
    // Mientras se graba, a los pocos segundos ya mide bien.
    const live = rebuildLive(rec(), wrong, T0 + 600_000, 500);
    expect(Math.abs(live.meters - 840)).toBeLessThan(15);
    expect(live.splits).toHaveLength(1);
    expect([...live.path.flat(), ...freshPath(live)].every((p) => p.lat < 5)).toBe(true);
    const soon = addPoints(NEW_LIVE, rec(), wrong.slice(0, 21), 500);
    expect(Math.abs(soon.meters - 25)).toBeLessThan(8);
  });

  it('mide distancia, tiempo y kilómetros con el error normal del GPS', () => {
    // 5 km a 5:00 por kilómetro, menos el tercero, a 4:00.
    let m = 0;
    const speed = () => {
      const v = m >= 2000 && m < 3000 ? 1000 / 240 : 1000 / 300;
      m += v;
      return v;
    };
    const done = finishRecording(rec(), trip(1440, speed, { error: 6 }), T0 + 1_440_000);
    expect(done.durationSec).toBe(1440);
    expect(Math.abs(done.distanceM - 5000)).toBeLessThan(100);
    const splits = splitsOf(done.path, 1000);
    expect(splits.length).toBeGreaterThanOrEqual(4);
    expect(Math.abs(splits[0].sec - 300)).toBeLessThan(10);
    expect(Math.abs(splits[2].sec - 240)).toBeLessThan(10);
  });

  it('lo caminado en pausa no suma ni se une al recorrido', () => {
    const points = trip(600, () => 3);
    const r = rec([{ from: T0 + 200_000, to: T0 + 400_000 }]);
    const done = finishRecording(r, points, T0 + 600_000);
    expect(done.durationSec).toBe(400);
    expect(Math.abs(done.distanceM - 1200)).toBeLessThan(20);
    expect(done.path).toHaveLength(2);
    const [a, b] = done.path;
    expect(b[0].sec - a.at(-1)!.sec).toBeLessThan(2);
    expect(b[0].m).toBeCloseTo(a.at(-1)!.m, 5);
  });

  it('si se termina en pausa, lo de después no cuenta', () => {
    const r = rec([{ from: T0 + 100_000, to: null }]);
    const done = finishRecording(
      r,
      trip(600, () => 3),
      T0 + 600_000,
    );
    expect(done.durationSec).toBe(100);
    expect(done.distanceM).toBeLessThan(310);
  });

  it('sin señal o sin moverse da cero y no falla', () => {
    expect(finishRecording(rec(), [], T0 + 60_000)).toEqual({ durationSec: 60, distanceM: 0, climbM: null, path: [] });
    expect(
      finishRecording(
        rec(),
        trip(300, () => 0),
        T0 + 300_000,
      ).distanceM,
    ).toBe(0);
  });
});

describe('el mapa mientras se graba', () => {
  const points = trip(900, () => 3, { error: 5 });
  const meters = (path: { lat: number }[]) => (path.at(-1)!.lat - path[0].lat) * 111_194.93;

  it('dibuja todo el camino, con lo reciente unido a lo ya medido', () => {
    const live = rebuildLive(rec(), points, T0 + 900_000, 1000);
    expect(live.path).toHaveLength(1);
    const [done] = live.path;
    const fresh = freshPath(live);
    expect(done.length).toBeGreaterThan(50);
    expect(fresh[0]).toEqual(done.at(-1));
    expect(Math.abs(meters([...done, ...fresh]) - 2700)).toBeLessThan(60);
    // Siempre avanza: no repite puntos ni se devuelve donde se juntan.
    const lats = [...done, ...fresh.slice(1)].map((p) => p.lat);
    expect(lats.every((lat, i) => !i || lat > lats[i - 1] - 3e-5)).toBe(true);
  });

  it('una pausa abre otro tramo, y dos seguidas no dejan uno vacío', () => {
    let live = addPoints(NEW_LIVE, rec(), points.slice(0, 60), 1000);
    live = breakLive(live);
    expect(freshPath(live)).toEqual([]);
    expect(live.path).toHaveLength(2);
    expect(breakLive(live).path).toHaveLength(2);
    live = addPoints(live, rec(), points.slice(300, 360), 1000);
    const fresh = freshPath(live);
    expect(meters([live.path[0].at(-1)!, fresh[0]])).toBeGreaterThan(600);
  });
});

describe('metros de subida', () => {
  it('en plano, 21 km no inventan una montaña', () => {
    expect(climbMeters(trip(3600, () => 6, { error: 8 }))!).toBeLessThan(80);
  });
  it('subir y bajar 120 m cuenta 120', () => {
    const hill = trip(2400, () => 5, { error: 6, height: (s) => 2600 + 60 * (1 - Math.cos((s / 2400) * 2 * Math.PI)) });
    expect(Math.abs(climbMeters(hill)! - 120)).toBeLessThan(18);
  });
  it('sin altura no inventa un número', () => {
    expect(climbMeters(trip(60, () => 5).map((p) => ({ ...p, altitude: null })))).toBeNull();
  });
});

describe('recorrido guardado', () => {
  const { path } = finishRecording(
    rec(),
    trip(1200, () => 3),
    T0 + 1_200_000,
  );

  it('se escribe corto y se lee igual', () => {
    const text = encodePath(path);
    expect(text.length).toBeLessThan(6000);
    const read = decodePath(text);
    expect(read[0]).toHaveLength(path[0].length);
    path[0].forEach((p, i) => {
      expect(Math.abs(read[0][i].m - p.m)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(read[0][i].lat - p.lat)).toBeLessThan(1e-5);
    });
  });
  it('uno dañado queda sin recorrido', () => {
    for (const bad of ['', '{}', '[[1,2,3]]', '[["a",1,2,3]]', '[1]']) expect(decodePath(bad)).toEqual([]);
  });
  it('los kilómetros siguen a la distancia corregida', () => {
    const fixed = fitPath(path, { distanceM: 4000, durationSec: 1200 });
    expect(fixed[0].at(-1)!.m).toBeCloseTo(4000, 3);
    expect(splitsOf(fixed, 1000).filter((s) => s.lengthM === 1000).length).toBeGreaterThanOrEqual(3);
    expect(fitPath(path, { distanceM: Math.round(path[0].at(-1)!.m), durationSec: 1200 })).toBe(path);
    expect(fitPath([], { distanceM: 4000, durationSec: 1200 })).toEqual([]);
  });
  it('un semáforo sin pausa cae en su kilómetro', () => {
    // 990 m, 60 s quieto y sigue: la espera es del primer kilómetro.
    const stop = trip(760, (s) => (s <= 330 ? 3 : s <= 390 ? 0 : 3));
    const [first, second] = splitsOf(finishRecording(rec(), stop, T0 + 760_000).path, 1000);
    expect(Math.abs(first.sec - 393)).toBeLessThan(6);
    expect(Math.abs(second.sec - 333)).toBeLessThan(6);
  });
  it('el último pedazo sale si vale la pena', () => {
    const at = (m: number) => ({ sec: m / 3, m, lat: 0, lon: 0 });
    expect(splitsOf([[at(0), at(1500)]], 1000).map((s) => Math.round(s.lengthM))).toEqual([1000, 500]);
    expect(splitsOf([[at(0), at(2050)]], 1000)).toHaveLength(2);
    expect(splitsOf([], 1000)).toEqual([]);
  });
  it('marca los tramos rápidos y no une lo de antes y después de una pausa', () => {
    const fast = finishRecording(
      rec(),
      trip(1000, (s) => (s > 400 && s <= 600 ? 5 : 3)),
      T0 + 1_000_000,
    );
    const pieces = paintPath(fast.path);
    expect(pieces.map((p) => p.fast)).toEqual([false, true, false]);
    const paused = finishRecording(
      rec([{ from: T0 + 300_000, to: T0 + 400_000 }]),
      trip(700, () => 3),
      T0 + 700_000,
    );
    const gap = paintPath(paused.path);
    expect(gap.length).toBeGreaterThanOrEqual(2);
  });
  it('un rato sin GPS queda aparte, y no se pinta como rápido', () => {
    const all = trip(900, () => 1.4);
    // Con la pantalla apagada no llegó nada durante cinco minutos.
    const done = finishRecording(
      rec(),
      all.filter((p) => p.at < T0 + 300_000 || p.at > T0 + 600_000),
      T0 + 900_000,
    );
    const pieces = paintPath(decodePath(encodePath(done.path)));
    const gaps = pieces.filter((p) => p.gap);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].fast).toBe(false);
    expect(gaps[0].points).toHaveLength(2);
    expect(pieces.at(0)?.gap).toBeUndefined();
    expect(pieces.at(-1)?.gap).toBeUndefined();
    // Parado un rato no es un hueco, y con todos los puntos no hay ninguno.
    const stopped = finishRecording(
      rec(),
      trip(900, (s) => (s > 300 && s < 500 ? 0 : 1.4)),
      T0 + 900_000,
    );
    expect(paintPath(stopped.path).some((p) => p.gap)).toBe(false);
  });
  it('cabe en el cuadro', () => {
    const pieces = paintPath(path);
    const pad = { top: 16, right: 16, bottom: 16, left: 16 };
    const frame = frameOf(
      pieces.flatMap((p) => p.points),
      300,
      200,
      pad,
    )!;
    const drawn = placeIn(frame, pieces);
    for (const [x, y] of drawn.flatMap((p) => p.points)) {
      expect(x).toBeGreaterThanOrEqual(15.9);
      expect(x).toBeLessThanOrEqual(284.1);
      expect(y).toBeGreaterThanOrEqual(15.9);
      expect(y).toBeLessThanOrEqual(184.1);
    }
    // Hacia el norte: termina más arriba de donde empezó.
    expect(drawn.at(-1)!.points.at(-1)![1]).toBeLessThan(drawn[0].points[0][1]);
    expect(frameOf([], 300, 200, pad)).toBeNull();
  });
});

describe('mientras se graba', () => {
  const r = rec();
  const points = trip(1500, () => 1000 / 300, { error: 6 });

  it('lo de la pantalla queda cerca de lo que se guarda', () => {
    let live = NEW_LIVE;
    for (const p of points) live = addPoints(live, r, [p], 1000);
    const saved = finishRecording(r, points, T0 + 1_500_000);
    expect(Math.abs(live.meters - saved.distanceM) / saved.distanceM).toBeLessThan(0.02);
    expect(live.recent.length).toBeLessThanOrEqual(300);
    expect(live.splits.length).toBe(Math.floor(live.meters / 1000));
    expect(Math.abs(live.splits.at(-1)! - live.splits.at(-2)! - 300_000)).toBeLessThan(15_000);
    expect(Math.abs(speedNow(live, 1_500_000)! - 3.33)).toBeLessThan(0.7);
    // Si dejan de llegar puntos, no se queda pegada la última velocidad.
    expect(speedNow(live, 1_530_000)).toBeNull();
  });

  it('de a varios puntos, como llegan con la pantalla apagada, da lo mismo', () => {
    const live = rebuildLive(r, points, T0 + 1_500_000, 1000);
    const saved = finishRecording(r, points, T0 + 1_500_000);
    expect(Math.abs(live.meters - saved.distanceM) / saved.distanceM).toBeLessThan(0.02);
  });

  it('al seguir después de una pausa no suma lo que se movió', () => {
    const paused = rec([{ from: T0 + 300_000, to: T0 + 600_000 }]);
    const part = (a: number, b: number) => points.slice(a, b + 1);
    let live = addPoints(NEW_LIVE, paused, part(0, 300), 1000);
    const before = live.meters;
    live = breakLive(live);
    live = addPoints(live, paused, part(600, 605), 1000);
    expect(live.meters - before).toBeLessThan(40);
    expect(Math.abs(rebuildLive(paused, points, T0 + 900_000, 1000).meters - 2000)).toBeLessThan(60);
  });
});
