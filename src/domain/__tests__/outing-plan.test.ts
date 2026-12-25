import { es } from '@/i18n/es';

import {
  type PlanChange,
  type PlannedOuting,
  amountText,
  collides,
  freeDates,
  looseOuting,
  partText,
  planDistance,
  planGoal,
  readAmount,
  weekOutings,
} from '../outing-plan';
import type { Outing } from '../outings';
import type { Weekday } from '../routine';

// 2026-12-21 es lunes; hoy es jueves 24.
const TODAY = '2026-12-24';
const day = (weekday: Weekday, km: number, since = '2026-12-01'): PlannedOuting => ({
  weekday,
  kind: 'suave',
  distanceM: km * 1000,
  durationSec: null,
  since,
});
const outing = (date: string, km: number, id = date): Outing => ({
  id,
  sport: 'running',
  date,
  durationSec: 1800,
  distanceM: km * 1000,
  climbM: null,
  hasPath: false,
});
const change = (weekday: Weekday, x: Partial<PlanChange>): PlanChange => ({
  weekday,
  date: null,
  skipped: false,
  values: null,
  ...x,
});
const PLAN = [day(2, 5), day(4, 5), day(7, 10)];

describe('la semana del plan', () => {
  it('dice qué está hecho, qué faltó y qué viene', () => {
    const week = weekOutings(PLAN, [], [outing('2026-12-22', 5.2)], TODAY);
    expect(week.map((w) => [w.date, w.status])).toEqual([
      ['2026-12-22', 'hecha'],
      ['2026-12-24', 'pendiente'],
      ['2026-12-27', 'pendiente'],
    ]);
    expect(weekOutings(PLAN, [], [], TODAY)[0].status).toBe('sin_hacer');
  });

  it('cuenta desde el 80 % y suma las salidas del mismo día', () => {
    const at = (...km: number[]) =>
      weekOutings(
        [day(2, 5)],
        [],
        km.map((k, i) => outing('2026-12-22', k, `${i}`)),
        TODAY,
      )[0];
    expect(at(4).status).toBe('hecha');
    expect(at(3.9)).toMatchObject({ status: 'corta', done: 3900 });
    expect(at(2, 3).status).toBe('hecha');
  });

  it('por tiempo mira la duración', () => {
    const plan: PlannedOuting[] = [
      { weekday: 2, kind: 'rapida', distanceM: null, durationSec: 2400, since: '2026-12-01' },
    ];
    expect(weekOutings(plan, [], [outing('2026-12-22', 9)], TODAY)[0]).toMatchObject({ status: 'corta', done: 1800 });
  });

  it('mover, saltar y cambiar valen solo donde se dijo', () => {
    const values = { kind: 'larga', distanceM: 8000, durationSec: null } as const;
    const week = weekOutings(
      PLAN,
      [change(2, { date: '2026-12-25' }), change(4, { skipped: true }), change(7, { values })],
      [],
      TODAY,
    );
    expect(week).toMatchObject([
      { weekday: 4, status: 'saltada', moved: false },
      { weekday: 2, date: '2026-12-25', status: 'pendiente', moved: true },
      { weekday: 7, values, edited: true },
    ]);
  });

  it('una saltada que al final se hizo cuenta como hecha', () => {
    expect(weekOutings([day(2, 5)], [change(2, { skipped: true })], [outing('2026-12-22', 5)], TODAY)[0].status).toBe(
      'hecha',
    );
  });

  it('lo que caía antes de armar el plan no queda debiendo', () => {
    const plan = [day(2, 5, TODAY), day(5, 5, TODAY)];
    expect(weekOutings(plan, [], [], TODAY).map((w) => w.weekday)).toEqual([5]);
    expect(weekOutings(plan, [], [outing('2026-12-22', 5)], TODAY).map((w) => w.weekday)).toEqual([2, 5]);
  });
});

describe('mover una salida', () => {
  it('ofrece los días que quedan sin plan ni salida', () => {
    const outings = [outing('2026-12-26', 3)];
    expect(freeDates(weekOutings(PLAN, [], outings, TODAY), outings, TODAY)).toEqual(['2026-12-25']);
  });

  it('nota dos en la misma fecha', () => {
    expect(collides(weekOutings(PLAN, [change(2, { date: '2026-12-27' })], [], TODAY))).toBe(true);
    expect(collides(weekOutings(PLAN, [], [], TODAY))).toBe(false);
  });
});

describe('una salida en un día sin plan', () => {
  const wednesday = outing('2026-12-23', 5);
  const loose = (plan: PlannedOuting[], outings: Outing[], apart: string[] = []) =>
    looseOuting(plan, weekOutings(plan, [], outings, TODAY), outings, apart);

  it('se pregunta mientras quede alguna por hacer', () => {
    expect(loose(PLAN, [wednesday])).toBe(wednesday);
    expect(loose(PLAN, [outing('2026-12-22', 5)])).toBeNull();
    expect(loose([day(2, 5)], [wednesday, outing('2026-12-22', 5)])).toBeNull();
    expect(loose([], [wednesday])).toBeNull();
  });

  it('las de antes de armar el plan no se preguntan', () => {
    expect(loose([day(5, 5, TODAY)], [wednesday])).toBeNull();
  });

  it('no se vuelve a preguntar si fue aparte', () => {
    expect(loose(PLAN, [wednesday], [wednesday.id])).toBeNull();
  });
});

describe('la meta que sale del plan', () => {
  const goal = (plan: PlannedOuting[], changes: PlanChange[], outings: Outing[]) =>
    planGoal(weekOutings(plan, changes, outings, TODAY), outings);

  it('suma los kilómetros, y saltar una no acerca a la meta', () => {
    expect(goal(PLAN, [change(4, { skipped: true })], [outing('2026-12-22', 5)])).toEqual({
      by: 'distancia',
      done: 5000,
      goal: 20000,
    });
  });

  it('con alguna por tiempo cuenta salidas', () => {
    const plan = [day(2, 5), { ...day(4, 5), distanceM: null, durationSec: 1800 } as PlannedOuting];
    expect(goal(plan, [], [outing('2026-12-22', 5)])).toEqual({ by: 'salidas', done: 1, goal: 2 });
    expect(planDistance(plan)).toBeNull();
    expect(planDistance(PLAN)).toBe(20000);
  });

  it('no hay si se saltó la semana o el plan está vacío', () => {
    expect(goal([day(5, 5)], [change(5, { skipped: true })], [])).toBeNull();
    expect(goal([], [], [])).toBeNull();
    expect(planDistance([])).toBeNull();
  });
});

describe('cuánto', () => {
  it('lee km con decimales y minutos cerrados', () => {
    expect(readAmount('7,5', 'km')).toEqual({ distanceM: 7500, durationSec: null });
    expect(readAmount('40', 'min')).toEqual({ distanceM: null, durationSec: 2400 });
    for (const [text, by] of [
      ['', 'km'],
      ['0', 'km'],
      ['2000', 'km'],
      ['0', 'min'],
      ['7,5', 'min'],
      ['9999', 'min'],
    ] as const)
      expect(readAmount(text, by)).toBeNull();
  });

  it('se escribe corto', () => {
    expect(amountText({ distanceM: 7500, durationSec: null }, es)).toBe('7,5 km');
    expect(partText(4200, { distanceM: 5000, durationSec: null }, es)).toBe('4,2 de 5 km');
    expect(partText(1800, { distanceM: null, durationSec: 2400 }, es)).toBe('30 de 40 min');
  });
});
