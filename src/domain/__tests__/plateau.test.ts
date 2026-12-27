import { adviseLoad } from '../advice';
import type { Variant } from '../catalog';
import { climbSteps, type PlateauAnswer, easierLoad, otherReps, plateauOf } from '../plateau';
import type { HistSet, Rule } from '../records';
import { addDays } from '../week';

const START = '2026-11-02';
const day = (n: number) => addDays(START, n);
type Entry = [n: number, kg: number, reps: number[]];
const setsOf = (entries: Entry[]): HistSet[] =>
  entries.flatMap(([n, weightKg, reps]) => reps.map((r, i) => ({ id: `${n}.${i}`, date: day(n), weightKg, reps: r })));

const LOAD: Rule = { kind: 'carga' };
const at = (
  entries: Entry[],
  today: number,
  more: { answers?: PlateauAnswer[]; deloads?: number[]; rule?: Rule } = {},
) =>
  plateauOf({
    sets: setsOf(entries),
    rule: more.rule ?? LOAD,
    deloads: new Set((more.deloads ?? []).map(day)),
    answers: more.answers ?? [],
    today: day(today),
  });

/** Dos veces por semana, siempre igual. */
const FLAT: Entry[] = [0, 3, 7, 10, 14, 17, 21, 24].map((n) => [n, 65, [8, 8, 7]]);

describe('estancado', () => {
  it('sale con 3 semanas y 4 entrenos sin mejorar, no antes', () => {
    expect(at(FLAT, 25)).toEqual({
      kind: 'estancado',
      weeks: 3,
      sessions: 7,
      tried: null,
      since: day(0),
      last: day(24),
    });
    expect(at(FLAT.slice(0, 6), 18)).toBeNull();
    // Una vez por semana: hacen falta cuatro entrenos.
    const weekly: Entry[] = [0, 7, 14, 21, 28].map((n) => [n, 65, [8, 8, 7]]);
    expect(at(weekly.slice(0, 4), 22)).toBeNull();
    expect(at(weekly, 29)).toMatchObject({ weeks: 4, sessions: 4 });
  });

  it('una repetición más, más peso o completar las otras series es mejorar', () => {
    const change = (kg: number, reps: number[]) => FLAT.map((e): Entry => (e[0] === 14 ? [14, kg, reps] : e));
    expect(at(change(65, [9, 8, 6]), 25)).toBeNull();
    expect(at(change(65, [8, 8, 8]), 25)).toBeNull();
    expect(at(change(67.5, [6]), 25)).toBeNull();
    // Un día flojo no cuenta como mejora.
    expect(at(change(60, [8, 8, 8]), 25)).not.toBeNull();
  });

  it('en máquina asistida mejorar es quitar ayuda', () => {
    const rule: Rule = { kind: 'ayuda' };
    expect(at(FLAT, 25, { rule })).not.toBeNull();
    expect(at([...FLAT.slice(0, 5), [17, 60, [6, 6]], ...FLAT.slice(6)], 25, { rule })).toBeNull();
    expect(at([...FLAT.slice(0, 5), [17, 70, [8, 8]], ...FLAT.slice(6)], 25, { rule })).not.toBeNull();
  });

  it('sin peso cuentan las repeticiones', () => {
    const bare = FLAT.map(([n]): Entry => [n, 0, [10, 9]]);
    const rule: Rule = { kind: 'lastre', weights: [] };
    expect(at(bare, 25, { rule })).not.toBeNull();
    expect(at([...bare.slice(0, 6), [21, 0, [11, 9]], bare[7]], 25, { rule })).toBeNull();
  });

  it('al volver de una pausa larga no se compara con lo de antes', () => {
    const back: Entry[] = [[0, 90, [8]], [3, 90, [8]], ...[40, 43, 47, 50].map((n): Entry => [n, 65, [8]])];
    expect(at(back, 51)).toBeNull();
    // Y si hace semanas que no lo hace, no se dice nada.
    expect(at(FLAT, 60)).toBeNull();
  });

  it('una descarga no cuenta y da otras 4 semanas', () => {
    const later = [28, 31, 35, 38, 42, 45, 49, 52].map((n): Entry => [n, 65, [8, 8, 7]]);
    const all: Entry[] = [...FLAT, ...later];
    expect(at(all.slice(0, 13), 43, { deloads: [28, 31] })).toBeNull();
    expect(at(all, 59, { deloads: [28, 31] })).toMatchObject({ kind: 'estancado' });
  });
});

describe('lo que se responde', () => {
  it('«Ahora no» calla 3 semanas', () => {
    const answers: PlateauAnswer[] = [{ kind: 'no', on: day(25), after: day(24) }];
    const more: Entry[] = [...FLAT, ...[28, 31, 35, 38, 42, 45].map((n): Entry => [n, 65, [8, 8, 7]])];
    expect(at(more, 45, { answers })).toBeNull();
    expect(at(more, 46, { answers })).toMatchObject({ kind: 'estancado', tried: null });
  });

  it('al bajar, la próxima vez empieza ahí; si no sirve, propone otra cosa', () => {
    const answers: PlateauAnswer[] = [{ kind: 'bajar', on: day(25), after: day(24) }];
    expect(at(FLAT, 25, { answers })).toEqual({ kind: 'reinicio', fix: 'bajar' });
    const climb: Entry[] = [
      ...FLAT,
      ...[28, 31, 35, 38].map((n): Entry => [n, 57.5, [10]]),
      ...[42, 45, 49, 52].map((n): Entry => [n, 65, [8, 8, 7]]),
    ];
    // Mientras vuelve a subir no se le insiste.
    expect(at(climb.slice(0, 12), 39, { answers })).toBeNull();
    expect(at(climb, 53, { answers })).toMatchObject({ kind: 'estancado', tried: 'bajar' });
    // Si sí mejoró y se estanca otra vez, se empieza de nuevo por bajar.
    const better = climb.map((e): Entry => (e[0] >= 42 ? [e[0], 67.5, [8, 8]] : e));
    const again: Entry[] = [...better, ...[56, 59, 63].map((n): Entry => [n, 67.5, [8, 8]])];
    expect(at(again, 64, { answers })).toMatchObject({ kind: 'estancado', tried: null });
  });
});

describe('qué se propone', () => {
  const kg = { increment: 2.5, unit: 'kg' as const, assisted: false, bodyKg: null };
  it('un 10 % menos con los saltos de la máquina', () => {
    expect(easierLoad(65, kg)).toBe(57.5);
    expect(easierLoad(60, { ...kg, increment: 5 })).toBe(55);
    expect(easierLoad(25, { ...kg, assisted: true })).toBe(27.5);
    // El salto sería enorme, o no hay nada que bajar.
    expect(easierLoad(10, kg)).toBeNull();
    expect(easierLoad(0, kg)).toBeNull();
    // Con el cuerpo, el 10 % es de todo.
    expect(easierLoad(20, { ...kg, bodyKg: 70 })).toBe(10);
    expect(easierLoad(5, { ...kg, bodyKg: 70 })).toBe(0);
  });

  it('más repeticiones si son pocas y menos si son muchas', () => {
    expect(otherReps(8, 10)).toEqual({ min: 10, max: 12 });
    expect(otherReps(6, 8)).toEqual({ min: 8, max: 10 });
    expect(otherReps(10, 12)).toEqual({ min: 8, max: 10 });
    expect(otherReps(12, 15)).toEqual({ min: 9, max: 12 });
    expect(otherReps(5, 5)).toEqual({ min: 5, max: 7 });
  });

  const variant = {
    id: 'x.maquina',
    equipment: 'maquina',
    increment: 2.5,
    unit: 'kg',
    maxLoad: null,
    name: 'Máquina',
  } as Variant;
  const last = [8, 8, 7].map((reps) => ({ weightKg: 65, reps }));
  const stuck = { kind: 'estancado', weeks: 4, sessions: 7, tried: null, since: day(0), last: day(24) } as const;
  const advise = (over: Partial<Parameters<typeof adviseLoad>[0]> = {}) =>
    adviseLoad({
      variant,
      scheduled: { repsMin: 6, repsMax: 10, sets: 3 },
      previous: last,
      beforeLast: last,
      bodyKg: null,
      deload: null,
      flag: undefined,
      plateau: stuck,
      ...over,
    })!.advice.suggestion;

  it('primero bajar, y no cambia el peso hasta aceptarlo', () => {
    expect(advise()).toMatchObject({ kind: 'estancado', weightKg: 65, lowerKg: 57.5, reps: null });
    expect(advise({ plateau: { ...stuck, tried: 'bajar' } })).toMatchObject({
      lowerKg: null,
      reps: { min: 10, max: 14 },
    });
    expect(advise({ plateau: { kind: 'reinicio', fix: 'bajar' } })).toEqual({
      kind: 'reinicio',
      fix: 'bajar',
      weightKg: 57.5,
      expectedReps: 10,
    });
  });

  it('con repeticiones nuevas estima el peso', () => {
    const s = advise({ plateau: { kind: 'reinicio', fix: 'reps' }, scheduled: { repsMin: 10, repsMax: 12, sets: 3 } });
    expect(s).toEqual({ kind: 'reinicio', fix: 'reps', weightKg: 60, expectedReps: 11 });
  });

  it('no sale si toca subir, en descarga, con una molestia o en el máximo de la máquina', () => {
    const top = [10, 10, 10].map((reps) => ({ weightKg: 65, reps }));
    expect(advise({ previous: top }).kind).toBe('subir');
    expect(advise({ deload: { mode: 'series' } }).kind).toBe('descarga');
    const flag = { discomforts: [], level: 2, stop: null, partial: null, cap: null };
    expect(advise({ flag }).kind).toBe('mantener');
    expect(advise({ variant: { ...variant, maxLoad: 65 } }).kind).toBe('mantener');
    expect(advise({ previous: last.slice(0, 2) }).kind).toBe('mantener');
  });
});

describe('volver a subir después de bajar', () => {
  const kg = { increment: 2.5, unit: 'kg' as const, assisted: false, maxKg: Infinity };

  test('baja, sube un paso y termina por encima de donde estaba', () => {
    expect(climbSteps(60, 55, kg)).toEqual([55, 57.5, 62.5]);
  });

  test('si un paso ya llega a lo de hoy, lo de en medio es lo de hoy', () => {
    expect(climbSteps(20, 17.5, kg)).toEqual([17.5, 20, 22.5]);
  });

  test('no pasa del tope de la máquina', () => {
    expect(climbSteps(60, 55, { ...kg, maxKg: 60 })).toEqual([55, 57.5]);
  });

  test('con ayuda va al revés, y no baja de cero', () => {
    expect(climbSteps(20, 30, { ...kg, increment: 5, assisted: true })).toEqual([30, 25, 15]);
    expect(climbSteps(2.5, 7.5, { ...kg, increment: 5, assisted: true })).toEqual([7.5, 2.5]);
  });
});
