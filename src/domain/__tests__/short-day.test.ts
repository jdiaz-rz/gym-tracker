import type { Muscle } from '../anatomy';
import { type ScheduledExercise, optionOf } from '../routine';
import { type ShortExercise, fitDay, minutesLeft, paceOf, timeRange, trimItems, untrimItems } from '../short-day';
import { baseItems } from '../today';

const ex = (
  id: string,
  sets: number,
  kind: 'C' | 'A',
  primary: Muscle,
  secondary: Muscle[] = [],
  more: Partial<ShortExercise> = {},
): ShortExercise => ({
  id,
  sets,
  done: 0,
  setSec: 40,
  restSec: 120,
  group: null,
  work: { kind: kind === 'C' ? 'compuesto' : 'aislamiento', primary, secondary },
  ...more,
});
const chest = [
  ex('banca', 4, 'C', 'pecho', ['triceps']),
  ex('press', 3, 'C', 'pecho', ['triceps']),
  ex('inclinado', 3, 'C', 'pecho', ['triceps']),
  ex('aperturas', 3, 'A', 'pecho'),
  ex('remo-t', 4, 'C', 'espalda_media', ['dorsal']),
  ex('jalon', 3, 'C', 'dorsal', ['biceps']),
  ex('remo', 3, 'C', 'espalda_media', ['dorsal']),
  ex('lumbar', 3, 'A', 'lumbar'),
];
const show = (list: ShortExercise[]) => list.map((e) => `${e.id} ${e.sets}`).join(', ');

it('cuenta las series, los descansos y el cambio de máquina, sin el último descanso', () => {
  expect(minutesLeft([ex('a', 2, 'C', 'pecho')])).toBeCloseTo((40 + 120 + 40) / 60);
  expect(Math.round(minutesLeft(chest))).toBe(74);
  expect(minutesLeft(chest, 1.2)).toBeCloseTo(minutesLeft(chest) * 1.2);
  // Lo hecho no cuenta.
  expect(minutesLeft([ex('a', 3, 'C', 'pecho', [], { done: 3 }), ex('b', 1, 'C', 'pecho')])).toBeCloseTo(40 / 60);
  // En biserie se descansa una vez por vuelta.
  const pair = [ex('a', 2, 'A', 'biceps', [], { group: 1 }), ex('b', 2, 'A', 'triceps', [], { group: 1 })];
  expect(minutesLeft(pair)).toBeCloseTo((4 * 40 + 120 + 2 * 15 + 60) / 60);
});

it('recorta primero los de un solo músculo y deja los grandes para el final', () => {
  expect(show(fitDay(chest, 60))).toBe('banca 4, press 3, inclinado 3, remo-t 3, jalon 3, remo 3, lumbar 2');
  expect(show(fitDay(chest, 45))).toBe('banca 3, press 2, inclinado 2, remo-t 2, jalon 2, remo 2, lumbar 2');
  expect(show(fitDay(chest, 30))).toBe('banca 2, press 2, remo-t 2, jalon 2, lumbar 2');
  for (const min of [60, 45, 30]) expect(minutesLeft(fitDay(chest, min))).toBeLessThanOrEqual(min);
  expect(fitDay(chest, 90)).toEqual(chest);
});

it('no toca lo hecho ni lo fijado, y siempre queda uno', () => {
  const begun = chest.map((e) => (e.id === 'aperturas' ? { ...e, done: 1 } : e.id === 'banca' ? { ...e, done: 4 } : e));
  const short = fitDay(begun, 10, { fixed: ['remo'] });
  expect(show(short)).toBe('banca 4, aperturas 2, remo 3');
  expect(fitDay([ex('a', 3, 'C', 'pecho')], 1)).toHaveLength(1);
});

it('una biserie baja junta', () => {
  const day = [
    ex('fondos', 3, 'C', 'triceps'),
    ex('a', 3, 'A', 'biceps', [], { group: 1 }),
    ex('b', 3, 'A', 'antebrazo', [], { group: 1 }),
  ];
  expect(show(fitDay(day, minutesLeft(day) - 1))).toBe('fondos 3, a 2, b 2');
});

it('los tiempos van de 5 en 5 y el último ya recorta', () => {
  expect(timeRange(74)).toEqual({ min: 10, max: 70, start: 45 });
  expect(timeRange(75)).toMatchObject({ max: 70 });
  expect(timeRange(14)).toEqual({ min: 10, max: 10, start: 10 });
  expect(timeRange(9)).toBeNull();
});

it('devuelve lo recortado en su sitio y respeta lo que se cambió después', () => {
  const exercises = chest.map(
    (e) => ({ id: e.id, sets: e.sets, options: [optionOf(e.id, e.id)] }) as ScheduledExercise,
  );
  const items = baseItems(chest.map((e) => e.id));
  const cut = trimItems(items, exercises, fitDay(chest, 30));
  expect(cut.items.map((it) => it.sets)).toEqual([2, 2, 2, 2, 2]);
  expect(untrimItems(cut.items, cut.trims)).toEqual(items);
  const changed = cut.items.map((it) => (it.scheduledId === 'banca' ? { ...it, sets: 5 } : it));
  expect(untrimItems(changed, cut.trims).map((it) => it.sets)).toEqual([5, ...items.slice(1).map(() => null)]);
});

it('el ritmo sale de 3 entrenos o más, sin los anotados de una vez', () => {
  const w = (minutes: number) => ({ minutes, expected: 60 });
  expect(paceOf([w(80), w(70)])).toBe(1);
  expect(paceOf([w(80), w(70), w(2)])).toBe(1);
  expect(paceOf([w(80), w(70), w(75), w(2)])).toBeCloseTo(75 / 60);
});
