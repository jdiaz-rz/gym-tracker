import { type MonthLift, monthSpan, monthSummary, monthToOffer, muscleEdges, spanBefore } from '../month';
import { workByMuscle } from '../muscle-work';

let n = 0;
/** Series de un ejercicio: [fecha, kg, reps]. */
const lift = (id: string, sets: [string, number, number][], more: Partial<MonthLift> = {}): MonthLift => ({
  exerciseId: id,
  exerciseName: id,
  variantId: `${id}.barra`,
  unit: 'kg',
  pair: false,
  rule: { kind: 'carga' },
  bodyKg: () => 0,
  primary: 'pecho',
  secondary: ['triceps'],
  sets: sets.map(([date, weightKg, reps]) => ({ id: `s${n++}`, date, weightKg, reps })),
  ...more,
});
const dec = { year: 2026, month: 12 };

describe('días que se cuentan', () => {
  it('el mes en curso va hasta hoy y el anterior hasta el mismo día', () => {
    expect(monthSpan(2026, 12, '2026-12-27')).toEqual({ from: '2026-12-01', to: '2026-12-27', current: true });
    expect(spanBefore(2026, 12, '2026-12-27')).toEqual({ from: '2026-11-01', to: '2026-11-27' });
    expect(monthSpan(2027, 1, '2026-12-27')).toBeNull();
  });
  it('un mes cerrado, o su último día, se compara con el otro completo', () => {
    expect(spanBefore(2026, 11, '2026-12-27')).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    expect(spanBefore(2026, 11, '2026-11-30')).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    expect(spanBefore(2027, 3, '2027-03-30')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
    expect(spanBefore(2027, 1, '2027-01-05')).toEqual({ from: '2026-12-01', to: '2026-12-05' });
  });
});

describe('resumen del mes', () => {
  const press = lift('press', [
    ['2026-11-02', 60, 8],
    ['2026-11-20', 62.5, 8],
    ['2026-12-04', 65, 8],
    ['2026-12-04', 65, 9],
    ['2026-12-18', 60, 8],
  ]);

  it('suma días, series, kilos y récords, y compara hasta el mismo día', () => {
    const r = monthSummary([press], [], '2026-11-02', dec, '2026-12-10')!;
    // Dos series por encima de la marca el mismo día son un récord.
    expect(r.now).toEqual({ days: 1, sets: 2, minutes: 0, kg: 65 * 17, records: 1 });
    expect(r.before).toEqual({
      span: { from: '2026-11-01', to: '2026-11-10' },
      totals: { days: 1, sets: 1, minutes: 0, kg: 480, records: 0 },
    });
  });

  it('el tiempo se suma por día y con las pausas largas aparte', () => {
    const at = (date: string, time: string) => ({ date, at: `${date}T${time}:00.000Z` });
    const times = [
      at('2026-12-04', '10:00'),
      at('2026-12-04', '10:40'),
      at('2026-12-18', '10:00'),
      at('2026-12-18', '10:30'),
      at('2026-12-18', '15:00'),
      at('2026-11-20', '10:00'),
      at('2026-11-20', '10:20'),
    ];
    const r = monthSummary([press], times, '2026-11-02', dec, '2026-12-31')!;
    expect(r.now.minutes).toBe(70);
    expect(r.before!.totals.minutes).toBe(20);
  });

  it('sin un mes anterior completo no compara', () => {
    expect(monthSummary([press], [], '2026-11-20', dec, '2026-12-27')!.before).toBeNull();
    expect(monthSummary([press], [], null, dec, '2026-12-27')!.before).toBeNull();
  });

  it('lo que más subió: contra el mes anterior o, si no se hizo, contra la primera vez de este', () => {
    const squat = lift('sentadilla', [
      ['2026-10-05', 200, 5],
      ['2026-12-02', 100, 5],
      ['2026-12-20', 120, 5],
    ]);
    const down = lift('remo', [
      ['2026-11-05', 80, 8],
      ['2026-12-05', 75, 8],
    ]);
    const once = lift('curl', [['2026-12-05', 30, 8]]);
    const help = lift(
      'dominada',
      [
        ['2026-11-05', 40, 8],
        ['2026-12-05', 30, 8],
      ],
      { rule: { kind: 'ayuda' } },
    );
    const { risen } = monthSummary([press, squat, down, once, help], [], '2026-10-05', dec, '2026-12-27')!;
    expect(risen.map((r) => [r.lift.exerciseId, r.before.weightKg, r.now.weightKg])).toEqual([
      ['dominada', 40, 30],
      ['sentadilla', 100, 120],
      ['press', 62.5, 65],
    ]);
  });

  it('las dos mancuernas y el cuerpo cuentan en los kilos', () => {
    const pair = lift('curl', [['2026-12-05', 10, 10]], { pair: true });
    const body = lift('fondos', [['2026-12-05', 5, 10]], { bodyKg: () => 70 });
    expect(monthSummary([pair, body], [], null, dec, '2026-12-27')!.now.kg).toBe(200 + 750);
  });
});

describe('músculos con más y menos series', () => {
  it('con pocos van juntos; con varios, tres y tres, y aparte los que no tuvieron', () => {
    const few = muscleEdges(workByMuscle([{ primary: 'pecho', secondary: ['triceps'], sets: 9 }]));
    expect(few.most.map((m) => [m.muscle, m.total])).toEqual([
      ['pecho', 9],
      ['triceps', 4.5],
    ]);
    expect(few.least).toEqual([]);
    const names = ['pecho', 'triceps', 'biceps', 'cuadriceps', 'gluteo', 'pantorrilla', 'antebrazo'] as const;
    const many = muscleEdges(workByMuscle(names.map((primary, i) => ({ primary, secondary: [], sets: 20 - i }))));
    expect(many.most.map((m) => m.total)).toEqual([20, 19, 18]);
    expect(many.least.map((m) => m.total)).toEqual([16, 15, 14]);
    expect(many.none).not.toContain('pecho');
  });
});

it('ofrece el mes que acabó solo la primera semana del siguiente', () => {
  expect(monthToOffer('2027-01-01')).toBe('2026-12');
  expect(monthToOffer('2027-01-07')).toBe('2026-12');
  expect(monthToOffer('2027-01-08')).toBeNull();
  expect(monthToOffer('2026-12-27')).toBeNull();
});
