import { type Activity, allTotals, bySport, comparedSpan, gymActivities, sportsByDate, within } from '../all-sports';
import type { MonthLift } from '../month';
import type { OutingSportId } from '../sports';

const outing = (date: string, sport: OutingSportId, distanceM: number | null, durationSec: number): Activity => ({
  sport,
  date,
  sec: durationSec,
  kcal: 100,
  outing: { id: `${sport}${date}`, sport, date, durationSec, distanceM, climbM: null, hasPath: false },
});
const gym = (date: string): Activity => ({
  sport: 'gym',
  date,
  name: 'Pecho',
  sets: 10,
  kg: 2500,
  sec: 3600,
  kcal: 200,
});

const all = [
  gym('2026-12-01'),
  outing('2026-12-01', 'running', 5000, 1800),
  outing('2026-12-03', 'ciclismo', 20000, 3600),
  gym('2026-12-05'),
];

it('dos cosas el mismo día son un solo día activo, y cada una suma lo suyo', () => {
  expect(allTotals(all)).toEqual({ days: 3, minutes: 210, kcal: 600, kg: 5000, meters: 25000 });
  expect(allTotals([])).toEqual({ days: 0, minutes: 0, kcal: 0, kg: 0, meters: 0 });
  expect(sportsByDate(all)).toEqual({
    '2026-12-01': ['gym', 'running'],
    '2026-12-03': ['ciclismo'],
    '2026-12-05': ['gym'],
  });
  expect(within(all, { from: '2026-12-02', to: '2026-12-04' })).toHaveLength(1);
});

it('los deportes van en el orden del menú, solo los que se hicieron', () => {
  expect(bySport(all).map((s) => [s.sport, s.count])).toEqual([
    ['gym', 2],
    ['running', 1],
    ['ciclismo', 1],
  ]);
});

it('junta las series de un día en un entreno, con su tiempo y sus kilos', () => {
  const lift: MonthLift = {
    exerciseId: 'press-banca',
    exerciseName: 'Press de banca',
    variantId: 'v',
    unit: 'kg',
    pair: false,
    rule: { kind: 'carga' },
    primary: 'pecho',
    secondary: [],
    bodyKg: () => 0,
    sets: [
      { id: '1', date: '2026-12-01', weightKg: 60, reps: 10 },
      { id: '2', date: '2026-12-01', weightKg: 60, reps: 8, drops: [{ id: 'x', weightKg: 40, reps: 5 }] },
      { id: '3', date: '2026-12-09', weightKg: 60, reps: 8 },
    ],
  };
  const times = ['2026-12-01T15:00:00Z', '2026-12-01T15:20:00Z'].map((at) => ({ date: '2026-12-01', at }));
  const span = { from: '2026-12-01', to: '2026-12-05' };
  expect(gymActivities([lift], times, new Map([['2026-12-01', 'Pecho']]), () => 150, span)).toEqual([
    { sport: 'gym', date: '2026-12-01', name: 'Pecho', sets: 2, kg: 1280, sec: 1200, kcal: 150 },
  ]);
});

it('se compara con los mismos días del mes anterior, si entonces ya se anotaba', () => {
  expect(comparedSpan(2026, 12, '2026-12-10', '2026-11-03')).toEqual({ from: '2026-11-01', to: '2026-11-10' });
  expect(comparedSpan(2026, 11, '2026-12-10', '2026-10-01')).toEqual({ from: '2026-10-01', to: '2026-10-31' });
  expect(comparedSpan(2026, 12, '2026-12-10', '2026-11-20')).toBeNull();
  expect(comparedSpan(2026, 12, '2026-12-10', null)).toBeNull();
});
