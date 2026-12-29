import { es } from '@/i18n/es';

import {
  EXAMPLES,
  type Intervals,
  type Mark,
  aboutMinutes,
  advance,
  fastLegs,
  intervalsText,
  legAmount,
  legName,
  legNow,
  legsOf,
  legsSpread,
  meters,
  minutes,
  nameOf,
  stepAmount,
} from '../intervals';

const plan: Intervals = { warm: minutes(1), fast: meters(400), easy: minutes(1.5), reps: 2, cool: null };
const legs = legsOf(plan);
/** A 4 m/s, mirando cada `step` segundos hasta `sec`. */
const run = (sec: number, step: number) => {
  let ends: Mark[] = [];
  let from: Mark = { ms: 0, m: 0 };
  for (let s = step; s <= sec; s += step) {
    const now = { ms: s * 1000, m: s * 4 };
    ends = advance(legs, ends, from, now);
    from = now;
  }
  return ends;
};

describe('intervalos', () => {
  it('arma los tramos en orden, sin los que se quitaron', () => {
    expect(legs.map((l) => [l.kind, l.rep])).toEqual([
      ['calentar', null],
      ['rapido', 1],
      ['suave', 1],
      ['rapido', 2],
      ['suave', 2],
    ]);
    expect(legsOf({ ...plan, warm: null, cool: minutes(5) }).at(-1)!.kind).toBe('final');
  });

  it.each([1, 5, 45, 500])('cambia de tramo donde toca aunque los puntos lleguen cada %d s', (step) => {
    const ends = run(500, step);
    expect(ends.map((e) => [Math.round(e.ms / 1000), Math.round(e.m)])).toEqual([
      [60, 240],
      [160, 640],
      [250, 1000],
      [350, 1400],
      [440, 1760],
    ]);
  });

  it('dice en qué tramo va, cuánto falta y cuál sigue', () => {
    const at = (sec: number) => legNow(legs, run(sec, 1), { ms: sec * 1000, m: sec * 4 });
    expect(at(30)).toMatchObject({ leg: { kind: 'calentar' }, left: { durationSec: 30 }, part: 0.5 });
    expect(at(110)).toMatchObject({
      leg: { kind: 'rapido', rep: 1 },
      left: { distanceM: 200 },
      next: { kind: 'suave' },
    });
    expect(at(430)).toMatchObject({ leg: { kind: 'suave', rep: 2 }, next: null });
    expect(at(441)).toBeNull();
  });

  it('un tramo saltado empieza el siguiente ahí mismo y no sale en los resultados', () => {
    // Saltó el calentamiento a los 20 s y el primer rápido a los 2.
    const skipped = [
      { ms: 20_000, m: 80 },
      { ms: 22_000, m: 88 },
    ];
    const ends = advance(legs, skipped, { ms: 22_000, m: 88 }, { ms: 300_000, m: 1200 });
    expect(ends[2].ms).toBe(112_000);
    expect(fastLegs(plan, ends)).toEqual([{ rep: 2, sec: 100, meters: 400 }]);
  });

  it('los resultados son solo los rápidos terminados', () => {
    expect(fastLegs(plan, run(200, 1))).toEqual([{ rep: 1, sec: 100, meters: 400 }]);
  });

  it('sube y baja fino en lo corto, sin pasarse', () => {
    const sec = (n: number, by: 1 | -1) => stepAmount({ distanceM: null, durationSec: n }, by).durationSec;
    expect([sec(60, 1), sec(180, 1), sec(180, -1), sec(600, 1), sec(600, -1), sec(15, -1)]).toEqual([
      75, 210, 165, 660, 570, 15,
    ]);
    expect([stepAmount(meters(100), -1), stepAmount(meters(2000), 1), stepAmount(meters(2000), -1)]).toEqual([
      meters(100),
      meters(2500),
      meters(1900),
    ]);
  });

  it('lo dice en palabras', () => {
    expect([minutes(0.75), minutes(1.5), minutes(10), meters(400), meters(1500)].map((v) => legAmount(v, es))).toEqual([
      '45 s',
      '1:30',
      '10 min',
      '400 m',
      '1,5 km',
    ]);
    expect(legName(legs[3], 2, es)).toBe('Rápido 2 de 2');
    expect(intervalsText(plan, es)).toBe('2 × 400 m, suave 1:30');
    expect(aboutMinutes(plan, { minPerKm: 6 })).toBe(9);
    for (const e of Object.values(EXAMPLES).flat()) expect(nameOf(e, es)).not.toBe(es.intervals.title);
    expect(nameOf({ id: 'vueltas', name: 'Pista' }, es)).toBe('Pista');
  });
});

it('dice cuál tramo fue el más rápido y cuánto hubo hasta el más lento', () => {
  const leg = (rep: number, sec: number) => ({ rep, sec, meters: 1000 });
  expect(legsSpread([leg(1, 300)])).toBeNull();
  expect(legsSpread([leg(1, 287), leg(2, 280), leg(3, 269)])).toMatchObject({ rep: 3, secPerKm: 18 });
  expect(legsSpread([leg(1, 280), leg(2, 280)])).toMatchObject({ rep: 1, secPerKm: 0, kmh: 0 });
});
