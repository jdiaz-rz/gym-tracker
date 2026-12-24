import { bestMarks, weeklyTotals } from '../outing-progress';
import type { Outing } from '../outings';
import { outingSport } from '../sports';

const running = outingSport('running')!;
const ciclismo = outingSport('ciclismo')!;
let n = 0;
const outing = (date: string, km: number | null, min: number, climbM: number | null = null): Outing => ({
  id: String(++n),
  sport: 'running',
  date,
  distanceM: km === null ? null : km * 1000,
  durationSec: min * 60,
  climbM,
  hasPath: false,
});

describe('distancia por semana', () => {
  it('suma de lunes a domingo, con las semanas vacías en cero y la de hoy al final', () => {
    const weeks = weeklyTotals(
      [
        outing('2026-12-22', 5, 30),
        outing('2026-12-20', 3, 20),
        outing('2026-12-14', 4, 25),
        outing('2026-01-05', 9, 60),
      ],
      '2026-12-22',
      3,
    );
    expect(weeks).toEqual([
      { monday: '2026-12-07', count: 0, durationSec: 0, distanceM: 0 },
      { monday: '2026-12-14', count: 2, durationSec: 2700, distanceM: 7000 },
      { monday: '2026-12-21', count: 1, durationSec: 1800, distanceM: 5000 },
    ]);
  });

  it('cruza bien el cambio de año', () => {
    const weeks = weeklyTotals([outing('2026-12-31', 5, 30), outing('2027-01-02', 5, 30)], '2027-01-04', 2);
    expect(weeks.map((w) => [w.monday, w.distanceM])).toEqual([
      ['2026-12-28', 10000],
      ['2027-01-04', 0],
    ]);
  });
});

describe('mejores marcas', () => {
  const summary = (list: ReturnType<typeof bestMarks>) =>
    list.map((m) => [m.kind === 'rapida' ? `rapida ${m.minM}` : m.kind, m.outing.date]);

  it('lo rápido se compara solo entre salidas de esa distancia o más', () => {
    const list = [
      outing('2026-12-01', 2, 8), // 4:00, la más rápida pero corta
      outing('2026-12-05', 5, 25), // 5:00
      outing('2026-12-10', 10, 55), // 5:30
    ];
    expect(summary(bestMarks(list, running))).toEqual([
      ['distancia', '2026-12-10'],
      ['tiempo', '2026-12-10'],
      ['rapida 1000', '2026-12-01'],
      ['rapida 5000', '2026-12-05'],
      ['rapida 10000', '2026-12-10'],
    ]);
  });

  it('en un empate vale la primera vez, sin importar el orden de la lista', () => {
    const a = outing('2026-12-01', 5, 25);
    const b = outing('2026-12-08', 5, 25);
    for (const list of [
      [a, b],
      [b, a],
    ])
      for (const m of bestMarks(list, running)) expect(m.outing.date).toBe('2026-12-01');
  });

  it('la subida solo en deportes que la miden y si se anotó', () => {
    const list = [outing('2026-12-01', 20, 60), outing('2026-12-02', 15, 60, 320)];
    expect(summary(bestMarks(list, ciclismo))).toContainEqual(['subida', '2026-12-02']);
    expect(summary(bestMarks(list, running)).map(([k]) => k)).not.toContain('subida');
    expect(summary(bestMarks([list[0]], ciclismo)).map(([k]) => k)).not.toContain('subida');
  });

  it('un deporte de solo tiempo tiene su marca de tiempo, y sin salidas no hay ninguna', () => {
    const soloTiempo = { ...running, id: 'yoga', distance: false, speed: null };
    expect(summary(bestMarks([outing('2026-12-01', null, 60)], soloTiempo))).toEqual([['tiempo', '2026-12-01']]);
    expect(bestMarks([], running)).toEqual([]);
  });
});
