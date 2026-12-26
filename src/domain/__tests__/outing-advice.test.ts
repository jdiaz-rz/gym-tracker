import {
  type AdviceState,
  NO_ADVICE,
  basisFrom,
  basisOf,
  legDaysOf,
  planAdvice,
  proposePlan,
  suggestDays,
} from '../outing-advice';
import { type PlanValues, type PlannedOuting, amountOf, weekOutings } from '../outing-plan';
import type { Outing } from '../outings';
import type { Muscle } from '../anatomy';
import type { Routine, RoutineDay, Weekday } from '../routine';
import { outingSport } from '../sports';
import { addDays } from '../week';

const running = outingSport('running')!;
const cycling = outingSport('ciclismo')!;
const walking = outingSport('caminata')!;
// Lunes.
const MONDAY = '2026-12-21';
const outing = (date: string, km: number, min = km * 6): Outing => ({
  id: `${date}-${km}`,
  sport: 'running',
  date,
  durationSec: min * 60,
  distanceM: km * 1000,
  climbM: null,
  hasPath: false,
});
const total = (plan: PlanValues[]) => plan.reduce((n, p) => n + amountOf(p), 0);

describe('proponer un plan', () => {
  it('sin salidas parte de lo que aguanta, sin pasarlo', () => {
    expect(proposePlan([2, 4, 7], basisFrom(5000), running)).toEqual([
      { weekday: 2, kind: 'suave', distanceM: 2500, durationSec: null },
      { weekday: 4, kind: 'suave', distanceM: 2500, durationSec: null },
      { weekday: 7, kind: 'larga', distanceM: 3500, durationSec: null },
    ]);
  });

  it('con salidas suma parecido a la semana de siempre', () => {
    // Cuatro semanas de 5, 5 y 10 km.
    const outings = [0, 1, 2, 3].flatMap((w) =>
      [
        [1, 10],
        [4, 5],
        [6, 5],
      ].map(([d, km]) => outing(addDays(MONDAY, -d - 7 * w), km)),
    );
    const basis = basisOf(outings, MONDAY)!;
    expect(basis).toMatchObject({ longestM: 10000, weeklyM: 20000, steady: true, back: false });
    const plan = proposePlan([2, 4, 7], basis, running);
    expect(plan.filter((p) => p.kind === 'rapida')).toHaveLength(1);
    expect(total(plan)).toBeLessThanOrEqual(20000);
    expect(total(plan)).toBeGreaterThanOrEqual(18000);
  });

  it('nunca propone una salida más larga que la más larga', () => {
    for (const km of [0.8, 1, 2.3, 5, 12, 30])
      for (const n of [1, 2, 3, 4, 5, 6, 7])
        for (const weekly of [0, 5, 20, 90])
          for (const p of proposePlan(suggestDays(n), { ...basisFrom(km * 1000), weeklyM: weekly * 1000 }, running)) {
            expect(amountOf(p)).toBeLessThanOrEqual(km * 1000);
            expect(amountOf(p)).toBeGreaterThan(0);
          }
  });

  it('lleva pocas semanas: no divide entre cuatro; tras una pausa baja', () => {
    expect(basisOf([outing(addDays(MONDAY, -2), 5), outing(addDays(MONDAY, -5), 5)], MONDAY)).toMatchObject({
      weeklyM: 10000,
      steady: false,
    });
    expect(basisOf([outing(addDays(MONDAY, -20), 10)], MONDAY)).toMatchObject({ longestM: 7000, back: true });
    expect(basisOf([outing(addDays(MONDAY, -28), 10)], MONDAY)).toBeNull();
    expect(basisOf([], MONDAY)).toBeNull();
  });
});

describe('qué días', () => {
  it('los reparte', () => {
    for (const n of [2, 3]) {
      const days = suggestDays(n);
      expect(days).toHaveLength(n);
      days.forEach((d, i) => expect((days[(i + 1) % n] - d + 7) % 7).toBeGreaterThan(1));
    }
    expect(suggestDays(7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('la larga no cae en pierna ni al día siguiente', () => {
    // Pierna miércoles y sábado: ni sábado ni domingo sirven.
    const legs: Weekday[] = [3, 6];
    for (const n of [2, 3, 4]) {
      const long = proposePlan(suggestDays(n, legs), basisFrom(5000), running, legs).find((p) => p.kind === 'larga')!;
      expect([3, 4, 6, 7]).not.toContain(long.weekday);
    }
    expect(proposePlan(suggestDays(3), basisFrom(5000), running).find((p) => p.kind === 'larga')!.weekday).toBe(7);
  });
});

const planOf = (since: string, ...items: [Weekday, PlannedOuting['kind'], number][]): PlannedOuting[] =>
  items.map(([weekday, kind, km]) => ({ weekday, kind, distanceM: km * 1000, durationSec: null, since }));
const FULL: [Weekday, PlannedOuting['kind'], number][] = [
  [2, 'suave', 5],
  [4, 'suave', 5],
  [7, 'larga', 10],
];
/** Las salidas del plan, hechas tal cual, `n` semanas antes. */
const did = (plan: PlannedOuting[], n: number) =>
  plan.map((p) => outing(addDays(MONDAY, p.weekday - 1 - 7 * n), amountOf(p) / 1000));

function advise(
  plan: PlannedOuting[],
  outings: Outing[],
  over: { state?: Partial<AdviceState>; today?: string; sport?: typeof running } = {},
) {
  const today = over.today ?? MONDAY;
  const lastDate =
    outings
      .map((o) => o.date)
      .sort()
      .at(-1) ?? null;
  return planAdvice({
    plan,
    week: weekOutings(plan, [], outings, today),
    lastWeek: weekOutings(plan, [], outings, addDays(MONDAY, -1)),
    outings,
    lastDate,
    state: { ...NO_ADVICE, ...over.state },
    sport: over.sport ?? running,
    today,
  });
}

describe('subir', () => {
  const plan = planOf('2026-12-14', ...FULL);

  it('si se cumplió la semana, hasta un 10 % y empezando por la larga', () => {
    const advice = advise(plan, did(plan, 1))!;
    expect(advice.kind).toBe('subir');
    expect(advice.days.map((d) => [d.weekday, d.to.distanceM])).toEqual([
      [2, 5500],
      [4, 5500],
      [7, 10500],
    ]);
  });

  it('no si faltó alguna, si ya se respondió o si no fue una semana entera', () => {
    expect(advise(plan, did(plan, 1).slice(1))).toBeNull();
    expect(advise(plan, did(plan, 1), { state: { week: MONDAY } })).toBeNull();
    expect(advise(planOf('2026-12-15', ...FULL), did(plan, 1))).toBeNull();
    expect(advise([], [])).toBeNull();
  });

  it('corriendo, ninguna pasa en más del 10 % a la más larga del mes', () => {
    // La larga era de 10 y se hizo de 8: cuenta como cumplida, pero de ahí no se sube.
    const outings = [...did(plan, 1).slice(0, 2), outing('2026-12-20', 8)];
    expect(advise(plan, outings)!.days.map((d) => d.weekday)).toEqual([2, 4]);
    expect(advise(plan, outings, { sport: cycling })!.days.map((d) => d.weekday)).toContain(7);
  });

  it('nunca suma más del 10 %, tampoco en planes pequeños o por tiempo', () => {
    for (const km of [2, 3, 4.5, 8]) {
      const small = planOf('2026-12-14', [2, 'suave', km]);
      const { from, to } = advise(small, did(small, 1))!.days[0];
      expect(amountOf(to)).toBeGreaterThan(amountOf(from));
      expect(amountOf(to)).toBeLessThanOrEqual(amountOf(from) * 1.1 + 1e-6);
    }
    const timed: PlannedOuting[] = [
      { weekday: 2, kind: 'suave', distanceM: null, durationSec: 1800, since: '2026-12-14' },
    ];
    expect(advise(timed, [outing('2026-12-15', 5, 30)])!.days[0].to.durationSec).toBe(1860);
  });
});

describe('semana suave', () => {
  const plan = planOf('2026-11-30', ...FULL);
  const three = [1, 2, 3].flatMap((n) => did(plan, n));

  it('a la cuarta, después de tres seguidas saliendo, y le gana a subir', () => {
    const advice = advise(plan, three)!;
    expect(advice.kind).toBe('suave');
    expect(advice.days.map((d) => d.to.distanceM)).toEqual([3500, 3500, 7000]);
  });

  it('no antes, ni si una de las tres no salió, ni justo después de otra', () => {
    expect(advise(planOf('2026-12-07', ...FULL), three)!.kind).toBe('subir');
    expect(advise(plan, [...did(plan, 1), ...did(plan, 3)])!.kind).toBe('subir');
    expect(advise(plan, three, { state: { soft: '2026-11-30' } })!.kind).toBe('subir');
    expect(advise(plan, three, { state: { soft: '2026-11-23' } })!.kind).toBe('suave');
  });

  it('caminando no hace falta: se sigue subiendo', () => {
    expect(advise(plan, three, { sport: walking })!.kind).toBe('subir');
    expect(advise(plan, three, { sport: cycling })!.kind).toBe('suave');
  });

  it('solo toca lo que falta de la semana', () => {
    const advice = advise(plan, [...three, outing('2026-12-22', 5)], { today: '2026-12-23' })!;
    expect(advice.days.map((d) => d.weekday)).toEqual([4, 7]);
  });
});

describe('volver después de una pausa', () => {
  const plan = planOf('2026-11-02', ...FULL);

  it('a las dos semanas baja a 70 % y a las cuatro, a la mitad', () => {
    const at = (days: number) => advise(plan, [outing(addDays(MONDAY, -days), 5)]);
    expect(at(13)).toBeNull();
    expect(at(14)).toMatchObject({ kind: 'volver' });
    expect(at(14)!.days.map((d) => d.to.distanceM)).toEqual([3500, 3500, 7000]);
    expect(at(28)!.days.map((d) => d.to.distanceM)).toEqual([2500, 2500, 5000]);
  });

  it('se pregunta una vez por pausa, y no por la de antes de armar el plan', () => {
    const last = addDays(MONDAY, -20);
    expect(advise(plan, [outing(last, 5)], { state: { back: last } })).toBeNull();
    expect(advise(planOf('2026-12-14', ...FULL), [outing(last, 5)])).toBeNull();
  });
});

describe('días de pierna del gimnasio', () => {
  const muscles = new Map<string, Muscle>([
    ['sentadilla', 'cuadriceps'],
    ['curl-femoral', 'isquios'],
    ['curl', 'biceps'],
  ]);
  const dayWith = (weekday: Weekday | null, ...ids: string[]) =>
    ({
      weekday,
      exercises: ids.map((exerciseId) => ({ options: [{ exerciseId }], optionMode: 'eleccion' })),
    }) as unknown as RoutineDay;
  const routine = (mode: Routine['mode'], ...days: RoutineDay[]) => ({ mode, days }) as Routine;

  it('los que cargan la pierna de verdad, y ninguno si va en orden', () => {
    const days = [
      dayWith(1, 'curl', 'sentadilla'),
      dayWith(3, 'sentadilla', 'curl-femoral'),
      dayWith(null, 'sentadilla', 'curl-femoral'),
    ];
    expect(legDaysOf(routine('semanal', ...days), muscles)).toEqual([3]);
    expect(legDaysOf(routine('ciclo', ...days), muscles)).toEqual([]);
    expect(legDaysOf(null, muscles)).toEqual([]);
  });
});
