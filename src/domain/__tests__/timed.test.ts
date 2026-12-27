import { es as t } from '@/i18n/es';

import { adviseLoad } from '../advice';
import type { Variant } from '../catalog';
import { addDraftExercise, replaceDraftExercise } from '../day-draft';
import { gymImageText, readGymLook } from '../gym-image';
import { type GymImageData, type GymItem, pickItems } from '../gym-image-pick';
import { setText, summarizeSets } from '../logging';
import { type HistSet, bestSet, isNewRecord, recordIds, ruleFor } from '../records';
import { type Routine, type ScheduledExercise, effortLine, formatSetsReps, withRepsMax, withRepsMin } from '../routine';
import { amountOf, parseRoutineText } from '../routine-text';
import { draftValues } from '../set-draft';
import { closestToRecord, volumeKg } from '../summary';
import { bareHold, formatTimeRange, holdAt, holdText, parseHold, stepHold } from '../timed';
import { addItem, baseItems, buildList, swapPatch, updateItem } from '../today';

const plank: Variant = {
  archived: false,
  id: 'plancha.suelo',
  exerciseId: 'plancha',
  name: 'En el suelo',
  equipment: 'peso_corporal',
  unit: 'kg',
  increment: 2.5,
  isDefault: true,
  photoUri: null,
  drawing: null,
  isCustom: false,
  dumbbellPair: false,
  brand: null,
  maxLoad: null,
  like: 'plancha.suelo',
  timed: true,
};
const rule = ruleFor(plank, 'plancha', [{ date: '2026-01-01', kg: 70 }]);
const sets = (weightKg: number, ...sec: number[]) => sec.map((reps) => ({ weightKg, reps }));
const PLANK = { id: 'plancha', name: 'Plancha', timed: true };
const press: ScheduledExercise = {
  id: 'a',
  options: [{ exerciseId: 'press', exerciseName: 'Press' }],
  optionMode: 'elegir',
  sets: 4,
  repsMin: 6,
  repsMax: 10,
  effort: { kind: 'reserva', min: 1, max: 2 },
  normalRestSec: 120,
  restSec: null,
  supersetGroup: null,
  note: '',
};
const routine: Routine = {
  id: 'r',
  name: 'R',
  mode: 'semanal',
  normalRestSec: 120,
  days: [{ id: 'd1', name: 'Día', weekday: 1, exercises: [press], restAfter: 0 }],
};

describe('leer y escribir un tiempo', () => {
  it.each([
    ['45', 45],
    ['1:15', 75],
    ['1.15', 75],
    ['1,05', 65],
    ['90', 90],
    ['0', null],
    ['1:75', null],
    ['', null],
    ['99999', null],
  ])('"%s"', (text, sec) => expect(parseHold(text)).toBe(sec));

  it('se muestra siempre como reloj y se mueve de a 5 segundos', () => {
    expect(holdText('75')).toBe('1:15');
    expect(holdText('x')).toBe('x');
    expect(stepHold('0:45', 30, 1)).toBe('0:50');
    expect(stepHold('0:05', 30, -1)).toBe('0:05');
    expect(stepHold('', 30, 1)).toBe('0:30');
    expect(stepHold('0:42', 30, -1, 1)).toBe('0:41');
    expect(stepHold('0:03', 30, -1)).toBe('0:03');
    expect(['0:42', '0:05', '1:15', '42', ''].map(bareHold)).toEqual(['42', '5', '1:15', '42', '']);
  });

  it('el rango, corto en segundos y largo en minutos', () => {
    expect(formatTimeRange(30, 60)).toBe('30–60\u00a0s');
    expect(formatTimeRange(60, 120)).toBe('1:00–2:00');
    expect(formatTimeRange(45, 45)).toBe('45\u00a0s');
  });

  it('cuenta después de 5 segundos para ponerse en posición', () => {
    expect(holdAt(1000, 1000)).toEqual({ phase: 'listo', left: 5 });
    expect(holdAt(1000, 5900)).toEqual({ phase: 'listo', left: 1 });
    expect(holdAt(1000, 6000)).toEqual({ phase: 'cuenta', sec: 0 });
    expect(holdAt(1000, 81_500)).toEqual({ phase: 'cuenta', sec: 75 });
  });
});

describe('series por tiempo', () => {
  it('en palabras, con y sin peso', () => {
    expect(summarizeSets(sets(0, 75, 60), 'kg', t, true)).toBe('1:15, 1:00');
    expect(summarizeSets(sets(20, 40), 'kg', t, true)).toBe('20 kg × 0:40');
    expect(setText('0', 'kg', '1:15', t, true)).toBe('1:15');
  });

  it('lo escrito se guarda en segundos', () => {
    expect(draftValues({ load: '0', reps: '1:15', rir: '', unit: 'kg' }, true)?.reps).toBe(75);
    expect(draftValues({ load: '0', reps: '1:15', rir: '', unit: 'kg' })).toBeNull();
  });

  it('récord: más peso, o más tiempo con el mismo', () => {
    const past: HistSet[] = [
      { id: '1', date: '2026-12-01', weightKg: 0, reps: 60 },
      { id: '2', date: '2026-12-03', weightKg: 0, reps: 75 },
      { id: '3', date: '2026-12-05', weightKg: 10, reps: 30 },
    ];
    expect(bestSet(past, rule, '2026-12-06')?.id).toBe('3');
    expect([...recordIds(past, rule)]).toEqual(['2', '3']);
    expect(isNewRecord({ weightKg: 0, reps: 76 }, past.slice(0, 2), true, rule, '2026-12-06')).toBe(true);
    expect(isNewRecord({ weightKg: 0, reps: 75 }, past.slice(0, 2), true, rule, '2026-12-06')).toBe(false);
  });

  it('no suma kilos movidos, y lo que faltó para el récord va de a 5 segundos', () => {
    const lift = {
      exerciseId: 'plancha',
      exerciseName: 'Plancha',
      variantId: plank.id,
      unit: 'kg' as const,
      bodyKg: 0,
      pair: false,
      rule,
      sets: sets(0, 52),
      before: [{ id: '1', date: '2026-12-01', weightKg: 0, reps: 60 }],
    };
    expect(volumeKg([{ ...lift, sets: sets(20, 40) }])).toBe(0);
    expect(closestToRecord([lift], '2026-12-06')).toEqual({ lift, reps: 10 });
  });
});

describe('cómo se sube', () => {
  const base = {
    variant: plank,
    scheduled: { repsMin: 30, repsMax: 60, sets: 3 },
    beforeLast: [],
    bodyKg: null,
    deload: null,
    flag: undefined,
  };
  it('sin peso, 10 segundos más', () => {
    expect(adviseLoad({ ...base, previous: sets(0, 60, 60, 65) })?.advice.suggestion).toEqual({
      kind: 'mas_tiempo',
      weightKg: 0,
      reps: { min: 40, max: 70 },
    });
    expect(adviseLoad({ ...base, previous: sets(0, 60, 60, 50) })?.advice.suggestion.kind).toBe('mantener');
  });
  it('con peso, más peso, sin adivinar cuánto se aguantará', () => {
    expect(adviseLoad({ ...base, previous: sets(10, 60, 60, 60) })?.advice.suggestion).toEqual({
      kind: 'subir',
      weightKg: 12.5,
      fromKg: 10,
      expectedReps: null,
    });
  });
  it('con molestia leve no sube', () => {
    const flag = { discomforts: [], level: 2, stop: null, partial: null, cap: null };
    expect(adviseLoad({ ...base, flag, previous: sets(0, 60, 60, 60) })?.advice.suggestion.kind).toBe('mantener');
  });
});

describe('en el texto de una IA', () => {
  const read = (cell: string) =>
    parseRoutineText(`DÍA: Lunes | X\nPlancha | 3 | ${cell} | - | 1 min`).days[0].exercises[0];
  it.each([
    ['30-60 s', 30, 60],
    ['30 a 60 segundos', 30, 60],
    ['1 min', 60, 60],
    ['1-2 min', 60, 120],
    ['0:45-1:15', 45, 75],
    ['45', 45, 45],
  ])('«%s» son segundos', (cell, repsMin, repsMax) => {
    expect(amountOf(read(cell), true)).toEqual({ repsMin, repsMax, filled: [] });
  });

  it('sin tiempo se pone el normal; en uno por repeticiones, un tiempo no vale', () => {
    expect(amountOf(read('8'), true)).toEqual({ repsMin: 30, repsMax: 60, filled: ['reps'] });
    expect(amountOf(read('30-60 s'), false)).toMatchObject({ repsMin: 8, repsMax: 12, filled: ['reps', 'effort'] });
    expect(amountOf(read('8-12 por lado'), false)).toMatchObject({ repsMin: 8, repsMax: 12, filled: ['effort'] });
  });
});

describe('en la imagen para compartir', () => {
  it('sale el tiempo, con el peso si lo hubo', () => {
    const item = (id: string, weightKg: number, reps: number): GymItem => ({
      id,
      name: id,
      unit: 'kg',
      assisted: false,
      timed: true,
      primary: 'abdomen',
      secondary: [],
      sets: 1,
      kg: 0,
      best: { weightKg, reps },
      top: { weightKg, reps },
    });
    const items = [item('Plancha', 0, 75), item('Paseo', 20, 40)];
    const data: GymImageData = {
      kind: 'dia',
      date: '2026-12-26',
      name: null,
      minutes: 30,
      items,
      records: [],
      ranks: [],
    };
    const text = gymImageText(data, pickItems(data, new Set()), { ...readGymLook(null), weight: 'maximo' }, t);
    expect(text.lines.map((l) => l.value)).toEqual(['20 kg × 0:40', '1:15']);
  });
});

describe('en la rutina y en la lista de hoy', () => {
  it('se agrega con 3 × 30–60 s y sin esfuerzo', () => {
    const [, ex] = addDraftExercise([press], 'k', PLANK, 120);
    expect(formatSetsReps(ex)).toBe('3 × 30–60\u00a0s');
    expect(effortLine(ex, t)).toBeNull();
    expect(effortLine(press, t)).toBe('1–2 en reserva');
    const [, today] = buildList(addItem(baseItems(['a']), 'x', PLANK), routine, 'd1');
    expect(formatSetsReps(today)).toBe('3 × 30–60\u00a0s');
  });

  it('al cambiar por uno que se mide distinto, el rango empieza de nuevo; las series se quedan', () => {
    const [ex] = replaceDraftExercise([press], 'a', PLANK);
    expect(formatSetsReps(ex)).toBe('4 × 30–60\u00a0s');
    expect(formatSetsReps(replaceDraftExercise([ex], 'a', { id: 'press', name: 'Press' })[0])).toBe('4 × 8–12');
    expect(formatSetsReps(replaceDraftExercise([press], 'a', { id: 'x', name: 'X' })[0])).toBe('4 × 6–10');
  });

  it('lo mismo solo por hoy, aunque ya tuviera otras repeticiones', () => {
    const items = updateItem(baseItems(['a']), 'r:a', { repsMin: 3, repsMax: 5 });
    const [ex] = buildList(updateItem(items, 'r:a', swapPatch(PLANK, press)), routine, 'd1');
    expect(formatSetsReps(ex)).toBe('4 × 30–60\u00a0s');
  });

  it('el rango se mueve sin cruzarse', () => {
    expect(withRepsMin({ repsMin: 55, repsMax: 60 }, 60, true)).toEqual({ repsMin: 60, repsMax: 70 });
    expect(withRepsMax({ repsMin: 30, repsMax: 30 }, 25)).toEqual({ repsMin: 30, repsMax: 30 });
  });
});
