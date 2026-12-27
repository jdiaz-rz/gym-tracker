import { type Fix, autoPauses } from '../auto-pause';
import { type Pause, type Recording, finishRecording, movingMs } from '../recording';

const T0 = 1_790_000_000_000;
const rec = (pauses: Pause[] = []): Recording => ({ sport: 'running', startedAt: T0, pauses });

function random(seed: number) {
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return () => Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next());
}

/** Una salida hacia el norte, un punto por segundo. `speed` según el segundo; `gps`: si el celular dice la velocidad. */
function trip(seconds: number, speed: (s: number) => number, { seed = 7, error = 5, gps = true } = {}): Fix[] {
  const bell = random(seed);
  let [m, n, e] = [0, 0, 0];
  return Array.from({ length: seconds + 1 }, (_, s) => {
    if (s) m += speed(s);
    [n, e] = [n, e].map((x) => x * 0.95 + bell() * error * 0.31);
    return {
      at: T0 + s * 1000,
      lat: 4.65 + (m + n) / 111_194.93,
      lon: -74.05 + e / 110_800,
      accuracy: Math.max(4, error),
      altitude: null,
      altitudeError: null,
      speed: gps ? Math.max(0, speed(s) + bell() * 0.12) : null,
    };
  });
}

/** Como llegan los puntos: de a `size`. */
function run(fixes: Fix[], size = 1, r = rec()): Pause[] {
  let recent: Fix[] = [];
  let pauses = r.pauses;
  for (let i = 0; i < fixes.length; i += size)
    ({ pauses, recent } = autoPauses({ ...r, pauses }, recent, fixes.slice(i, i + size)));
  return pauses;
}
const sec = (at: number | null) => (at === null ? null : (at - T0) / 1000);
const SEEDS = Array.from({ length: 60 }, (_, i) => 11 + i * 37);
/** Un semáforo de 60 segundos. */
const light = (v: number) => (s: number) => (s > 120 && s <= 180 ? 0 : v);

describe('pausa automática', () => {
  it.each([
    ['caminando', 1.2],
    ['corriendo', 3],
    ['en bici', 7],
  ])('se pone sola en un semáforo %s y el tiempo parado no cuenta', (_, v) => {
    const [off, offWhole]: number[][] = [[], []];
    for (const seed of SEEDS) {
      const fixes = trip(400, light(v), { seed });
      const pauses = run(fixes);
      expect(pauses).toHaveLength(1);
      expect(pauses[0].auto).toBe(true);
      expect(Math.abs(sec(pauses[0].from)! - 120)).toBeLessThanOrEqual(4);
      expect(Math.abs(sec(pauses[0].to)! - 180)).toBeLessThanOrEqual(4);
      const done = finishRecording(rec(pauses), fixes, T0 + 400_000);
      expect(Math.abs(done.durationSec - 340)).toBeLessThanOrEqual(6);
      off.push(done.distanceM - 340 * v);
      offWhole.push(finishRecording(rec(), fixes, T0 + 400_000).distanceM - 340 * v);
    }
    // La distancia queda mejor que sin pausarla: lo que tiembla el GPS en la parada ya no suma.
    const mean = (list: number[]) => Math.abs(list.reduce((n, x) => n + x, 0) / list.length);
    expect(mean(off)).toBeLessThan(20);
    expect(mean(off)).toBeLessThan(mean(offWhole));
  });

  it('de a varios puntos, como llegan con la pantalla apagada, da lo mismo', () => {
    const fixes = trip(400, light(3));
    expect(run(fixes, 5)).toEqual(run(fixes));
    expect(run(fixes, 400)).toEqual(run(fixes));
  });

  it('no se pone si no se detiene: ni despacio, ni en una parada de 5 segundos', () => {
    for (const seed of SEEDS) {
      expect(run(trip(900, () => 0.85, { seed }))).toEqual([]);
      expect(run(trip(900, (s) => (s % 100 < 5 ? 0 : 2.5), { seed }))).toEqual([]);
    }
  });

  it('no se quita con la persona quieta aunque el GPS tiemble', () => {
    for (const seed of SEEDS) {
      const pauses = run(trip(900, (s) => (s <= 60 ? 3 : 0), { seed, error: 8 }));
      expect(pauses).toHaveLength(1);
      expect(pauses[0].to).toBeNull();
    }
  });

  it('sin la velocidad del GPS, con buena señal, también sirve', () => {
    let ok = 0;
    for (const seed of SEEDS) {
      const pauses = run(trip(400, light(3), { seed, error: 2, gps: false }));
      if (pauses.length === 1 && Math.abs(movingMs(rec(pauses), T0 + 400_000) - 340_000) <= 15_000) ok++;
      // Corriendo nunca se pone de más.
      expect(run(trip(900, () => 2.5, { seed, error: 5, gps: false }))).toEqual([]);
    }
    expect(ok).toBeGreaterThanOrEqual(SEEDS.length * 0.9);
  });

  it('sin señal no decide nada', () => {
    const fixes = trip(400, light(3));
    expect(run(fixes.filter((f) => sec(f.at)! < 115 || sec(f.at)! > 185))).toEqual([]);
    expect(run(fixes.map((f) => ({ ...f, accuracy: 60 })))).toEqual([]);
  });

  it('la pausa a mano solo se quita a mano', () => {
    const hand = [{ from: T0 + 50_000, to: null }];
    expect(run(trip(400, () => 3).slice(50), 1, rec(hand))).toEqual(hand);
  });

  it('al seguir a mano sin moverse, vuelve a pausar después de otros 10 segundos', () => {
    const fixes = trip(200, (s) => (s <= 60 ? 3 : 0));
    const first = run(fixes.slice(0, 90))[0];
    const resumed = [{ ...first, to: T0 + 100_000 }];
    const pauses = run(fixes.slice(90), 1, rec(resumed));
    expect(pauses).toHaveLength(2);
    expect(sec(pauses[1].from)).toBe(100);
  });
});
