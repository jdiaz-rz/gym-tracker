import type { MuscleRank } from '../ranks';
import type { Rule } from '../records';
import { type DayLift, closestToRecord, rankNews, recordOf, volumeKg, workTime } from '../summary';

const LOAD: Rule = { kind: 'carga' };
const HELP: Rule = { kind: 'ayuda' };
const TODAY = '2026-12-20';

const lift = (sets: [number, number][], before: [number, number][], more: Partial<DayLift> = {}): DayLift => ({
  exerciseId: 'x',
  exerciseName: 'X',
  variantId: 'x.barra',
  unit: 'kg',
  bodyKg: 0,
  pair: false,
  rule: LOAD,
  sets: sets.map(([weightKg, reps]) => ({ weightKg, reps })),
  before: before.map(([weightKg, reps], i) => ({ id: String(i), date: '2026-12-10', weightKg, reps })),
  ...more,
});

describe('cuánto duró', () => {
  const at = (time: string) => `2026-12-20T${time}:00.000Z`;

  it('va de la primera a la última serie, en cualquier orden', () => {
    expect(workTime([at('11:22'), at('10:10'), at('10:50')])).toEqual({
      from: at('10:10'),
      to: at('11:22'),
      minutes: 72,
      paused: false,
    });
  });

  it('una pausa de más de una hora no se cuenta', () => {
    expect(workTime([at('10:00'), at('10:30'), at('15:00'), at('15:10')])).toMatchObject({ minutes: 40, paused: true });
  });

  it('sin series no hay tiempo y con una sola es 0', () => {
    expect(workTime([])).toBeNull();
    expect(workTime([at('10:00')])?.minutes).toBe(0);
  });
});

it('el total cuenta las dos mancuernas, el cuerpo y descuenta la ayuda', () => {
  expect(
    volumeKg([
      lift(
        [
          [60, 10],
          [60, 8],
        ],
        [],
      ),
    ]),
  ).toBe(1080);
  expect(volumeKg([lift([[20, 10]], [], { pair: true })])).toBe(400);
  expect(volumeKg([lift([[10, 5]], [], { bodyKg: 70, rule: { kind: 'lastre', weights: [] } })])).toBe(400);
  expect(volumeKg([lift([[30, 10]], [], { bodyKg: 70, rule: HELP })])).toBe(400);
  // Sin saber el peso del cuerpo, la ayuda no suma ni resta.
  expect(volumeKg([lift([[30, 10]], [], { rule: HELP })])).toBe(0);
});

describe('récords de hoy', () => {
  it('compara la mejor serie de hoy con la mejor de antes', () => {
    const l = lift(
      [
        [20, 9],
        [25, 8],
      ],
      [[20, 9]],
    );
    expect(recordOf(l, TODAY)).toMatchObject({ now: { weightKg: 25, reps: 8 }, before: { weightKg: 20, reps: 9 } });
  });

  it('la primera vez no es récord, ni igualar la marca', () => {
    expect(recordOf(lift([[20, 9]], []), TODAY)).toBeNull();
    expect(recordOf(lift([[20, 9]], [[20, 9]]), TODAY)).toBeNull();
  });

  it('con ayuda, menos es mejor', () => {
    expect(recordOf(lift([[25, 8]], [[30, 8]], { rule: HELP }), TODAY)).not.toBeNull();
    expect(recordOf(lift([[35, 8]], [[30, 8]], { rule: HELP }), TODAY)).toBeNull();
  });

  it('dice qué estuvo más cerca, solo si faltó poco', () => {
    const near = lift([[20, 9]], [[20, 9]]);
    const far = lift([[20, 7]], [[20, 9]], { variantId: 'y' });
    expect(closestToRecord([far, near], TODAY)).toEqual({ lift: near, reps: 1 });
    expect(closestToRecord([lift([[10, 5]], [[40, 9]])], TODAY)).toBeNull();
    expect(closestToRecord([lift([[10, 5]], [])], TODAY)).toBeNull();
  });
});

describe('rangos de hoy', () => {
  const rank = (name: MuscleRank['rank'], score: number, top: MuscleRank['rank'] = 'rubi') =>
    ({ rank: name, score, top }) as MuscleRank;

  it('primero los que subieron, el más alto arriba', () => {
    const news = rankNews(
      ['pecho', 'biceps', 'pecho', 'dorsal'],
      { pecho: rank('bronce', 1.9), biceps: rank('plata', 2.9), dorsal: rank('oro', 3.5) },
      { pecho: rank('plata', 2.2), biceps: rank('oro', 3.1), dorsal: rank('oro', 3.5) },
    );
    expect(news.map((n) => [n.muscle, n.kind, n.rank, n.before])).toEqual([
      ['biceps', 'subio', 'oro', 'plata'],
      ['pecho', 'subio', 'plata', 'bronce'],
    ]);
  });

  it('si ninguno subió, el que está más cerca del siguiente', () => {
    const ranks = { pecho: rank('plata', 2.2), dorsal: rank('oro', 3.8) };
    const [only, ...none] = rankNews(['pecho', 'dorsal', 'gluteo'], ranks, ranks);
    expect(none).toEqual([]);
    expect(only).toMatchObject({ muscle: 'dorsal', kind: 'igual', next: { rank: 'esmeralda' } });
    expect(only.next?.progress).toBeCloseTo(0.8);
  });

  it('el primer rango se cuenta, pero no como subida; en lo más alto no falta nada', () => {
    const [first] = rankNews(['pecho'], { pecho: null }, { pecho: rank('oro', 3.4, 'oro') });
    expect(first).toMatchObject({ kind: 'primero', before: null, next: null });
    expect(rankNews(['pecho'], {}, {})).toEqual([]);
  });
});
