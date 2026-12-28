import {
  type Part,
  type RawWorkout,
  amountIn,
  gymOnWatch,
  gymSearch,
  searchFrom,
  unusedWorkouts,
  usefulWorkouts,
} from '../watch';

const MIN = 60_000;
const T0 = 1_790_000_000_000;
const SAMSUNG = 'com.sec.android.app.shealth';
/** Un entreno de `from` a `to`, en minutos. */
const workout = (from: number, to: number, more: Partial<RawWorkout> = {}): RawWorkout => ({
  id: `${from}-${to}`,
  origin: SAMSUNG,
  type: 45,
  startedAt: T0 + from * MIN,
  endedAt: T0 + to * MIN,
  hasRoute: false,
  avgBpm: null,
  maxBpm: null,
  kcal: [],
  distance: [],
  steps: [],
  ...more,
});
const part = (from: number, to: number, value: number): Part => [T0 + from * MIN, T0 + to * MIN, value];

describe('cuánto hubo en el rato de un entreno', () => {
  const hour = workout(0, 60);
  it('con un registro completo no suma también los pequeños', () => {
    expect(amountIn(hour, [part(0, 60, 480)])).toBe(480);
    expect(amountIn(hour, [part(0, 60, 480), ...Array.from({ length: 60 }, (_, i) => part(i, i + 1, 8))])).toBe(480);
  });
  it('suma los pequeños, y del que se sale solo cuenta su parte', () => {
    expect(amountIn(hour, [part(0, 20, 100), part(20, 60, 200)])).toBe(300);
    expect(amountIn(hour, [part(-10, 10, 100), part(10, 60, 200)])).toBe(250);
  });
  it('uno de todo el día no dice nada de ese rato', () => {
    expect(amountIn(hour, [part(-600, 600, 9000)])).toBeNull();
    expect(amountIn(hour, [])).toBeNull();
    expect(amountIn(hour, [part(0, 60, 0)])).toBeNull();
  });
});

describe('los entrenos que sirven', () => {
  it('reconoce los deportes de la app y resume lo suyo', () => {
    const [walk, gym, bike] = usefulWorkouts(
      [
        workout(200, 260, { type: 4, distance: [part(200, 260, 20_000)], steps: [part(200, 260, 90)] }),
        workout(0, 30, {
          type: 53,
          avgBpm: 104.6,
          maxBpm: 131,
          hasRoute: true,
          distance: [part(0, 30, 2400)],
          steps: [part(0, 30, 3300)],
        }),
        workout(60, 180, { kcal: [part(60, 180, 800)], distance: [part(60, 180, 500)] }),
      ],
      [],
    );
    expect(walk).toMatchObject({ kind: 'caminata', avgBpm: 105, maxBpm: 131, distanceM: 2400, steps: 3300 });
    expect(walk.hasRoute).toBe(true);
    // En el gimnasio la distancia no dice nada, y en bici los pasos tampoco.
    expect(gym).toMatchObject({ kind: 'gym', kcal: 800, distanceM: null, steps: null });
    expect(bike).toMatchObject({ kind: 'ciclismo', distanceM: 20_000, steps: null });
  });

  it('otro ejercicio solo cuenta si en ese rato se anotaban series', () => {
    const yoga = workout(0, 60, { type: 57 });
    expect(usefulWorkouts([yoga], [])).toEqual([]);
    expect(usefulWorkouts([yoga], [T0 + 90 * MIN])).toEqual([]);
    expect(usefulWorkouts([yoga], [T0 + 30 * MIN])).toMatchObject([{ kind: 'gym' }]);
    // Sin nombre: también si se anotó todo un rato después de parar el reloj.
    const other = workout(0, 60, { type: 58 });
    expect(usefulWorkouts([other], [T0 + 90 * MIN])).toMatchObject([{ kind: 'gym' }]);
    expect(usefulWorkouts([other], [T0 + 300 * MIN])).toEqual([]);
    expect(usefulWorkouts([other], [T0 + 30 * MIN])).toMatchObject([{ kind: 'gym' }]);
  });

  it('lo que llega y no se usa se puede decir', () => {
    const list = [
      workout(0, 60),
      workout(100, 160, { type: 57 }),
      workout(200, 200.5),
      workout(300, 302, { type: 58 }),
    ];
    expect(unusedWorkouts(list, []).map((w) => [w.id, w.why])).toEqual([
      ['300-302', 'sin_nombre'],
      ['200-200.5', 'corto'],
      ['100-160', 'otro'],
    ]);
  });

  it('si dos apps anotaron lo mismo queda uno, el de Samsung', () => {
    const copy = workout(1, 62, { id: 'copia', origin: 'com.otra', avgBpm: 120 });
    expect(usefulWorkouts([copy, workout(0, 60)], []).map((w) => w.id)).toEqual(['0-60']);
    // Uno tras otro, aunque se toquen un poco, son dos.
    expect(usefulWorkouts([workout(0, 60), workout(58, 90, { type: 53 })], [])).toHaveLength(2);
  });

  it('descarta lo que empezó sin querer y un pulso imposible', () => {
    expect(usefulWorkouts([workout(0, 0.5)], [])).toEqual([]);
    expect(usefulWorkouts([workout(0, 60, { avgBpm: 0, maxBpm: 255 })], [])).toMatchObject([
      { avgBpm: null, maxBpm: null },
    ]);
  });
});

describe('lo que midió el reloj de un entreno', () => {
  const at = (...minutes: number[]) => minutes.map((m) => T0 + m * MIN);
  const seen = (...list: RawWorkout[]) => usefulWorkouts(list, []);
  const gym = (from: number, to: number, avgBpm: number | null, kcal: number) =>
    workout(from, to, { avgBpm, maxBpm: avgBpm && avgBpm + 40, kcal: [part(from, to, kcal)] });

  it('es el que andaba mientras se anotaban las series', () => {
    const all = seen(gym(-300, -240, 90, 200), gym(0, 110, 118, 812));
    expect(gymOnWatch(all, at(5, 60, 108))).toEqual({
      startedAt: T0,
      endedAt: T0 + 110 * MIN,
      minutes: 110,
      avgBpm: 118,
      maxBpm: 158,
      kcal: 812,
    });
  });
  it('si se anotó todo al terminar, es el que acababa de pasar', () => {
    const all = seen(gym(-150, -90, 90, 200), gym(0, 60, 118, 400));
    expect(gymOnWatch(all, at(65, 66, 67))).toMatchObject({ kcal: 400 });
    // Cinco horas después ya no se sabe si era ese.
    expect(gymOnWatch(all, at(360))).toBeNull();
  });
  it('dos seguidos se suman, y el promedio pesa según lo que duró cada uno', () => {
    const all = seen(gym(0, 60, 100, 300), gym(70, 90, 140, 120));
    expect(gymOnWatch(all, at(10, 80))).toMatchObject({ minutes: 80, avgBpm: 110, maxBpm: 180, kcal: 420 });
    // El pulso de uno todavía no llega: cuenta el del otro.
    const half = seen(gym(0, 60, null, 300), gym(70, 90, 140, 120));
    expect(gymOnWatch(half, at(10, 80))).toMatchObject({ avgBpm: 140, kcal: 420 });
  });
  it('una caminata a esa hora no es el entreno, y sin series no hay nada', () => {
    expect(gymOnWatch(seen(workout(0, 60, { type: 53 })), at(10))).toBeNull();
    expect(gymOnWatch(seen(gym(0, 60, 100, 300)), [])).toBeNull();
    expect(gymSearch([])).toBeNull();
  });
});

it('la primera vez busca 30 días; después, desde el último o la última semana', () => {
  const day = 24 * 60 * MIN;
  expect(searchFrom(T0, null)).toBe(T0 - 30 * day);
  expect(searchFrom(T0, T0 - day)).toBe(T0 - 7 * day);
  expect(searchFrom(T0, T0 - 12 * day)).toBe(T0 - 12 * day);
  expect(searchFrom(T0, T0 - 90 * day)).toBe(T0 - 30 * day);
});
