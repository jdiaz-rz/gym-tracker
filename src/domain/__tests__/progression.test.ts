import { bestEstimate, epley, repsAt, suggestLoad, workingSets } from '../progression';

const s = (weightKg: number, reps: number) => ({ weightKg, reps });
const base = { beforeLast: [], repsMin: 8, repsMax: 10, plannedSets: 3, increment: 2.5, unit: 'kg' as const };

describe('fuerza estimada (Epley)', () => {
  it('calcula y despeja', () => {
    expect(epley(100, 1)).toBe(100);
    expect(epley(80, 10)).toBeCloseTo(106.67, 1);
    expect(repsAt(epley(80, 10), 82.5)).toBe(8);
    expect(repsAt(epley(80, 10), 80)).toBe(10);
    expect(bestEstimate([s(80, 10), s(80, 8), s(0, 12)])).toBeCloseTo(106.67, 1);
    expect(bestEstimate([s(0, 12)])).toBeNull();
  });

  it('toma como peso de trabajo la carga más alta', () => {
    expect(workingSets([s(60, 12), s(80, 10), s(80, 9)])).toEqual({ weightKg: 80, sets: [s(80, 10), s(80, 9)] });
    expect(workingSets([])).toBeNull();
  });
});

describe('sugerencia de carga', () => {
  it('sin historial no sugiere', () => {
    expect(suggestLoad({ ...base, last: [] })).toBeNull();
  });

  it('sube el aumento mínimo cuando todas las series llegan al tope', () => {
    expect(suggestLoad({ ...base, last: [s(80, 10), s(80, 10), s(80, 11)] })).toEqual({
      kind: 'subir',
      weightKg: 82.5,
      fromKg: 80,
      expectedReps: 9,
    });
  });

  it('no pasa del peso máximo de la máquina', () => {
    const top = (kg: number) => [s(kg, 10), s(kg, 10), s(kg, 10)];
    expect(suggestLoad({ ...base, increment: 5, maxLoad: 80, last: top(77.5) })).toMatchObject({
      kind: 'subir',
      weightKg: 80,
    });
    const atMax = { kind: 'mantener', weightKg: 80, why: 'maximo' };
    expect(suggestLoad({ ...base, maxLoad: 80, last: top(80) })).toEqual(atMax);
    expect(suggestLoad({ ...base, maxLoad: 80, last: [s(80, 9), s(80, 8), s(80, 8)] })).toEqual(atMax);
    // Si le puso discos encima, se respeta lo que levantó.
    expect(suggestLoad({ ...base, maxLoad: 80, last: top(90) })).toMatchObject({ kind: 'mantener', weightKg: 90 });
    // En libras, el mismo peso guardado en kilos cuenta como el máximo.
    const lb = { ...base, unit: 'lb' as const, increment: 5, maxLoad: 175 };
    expect(suggestLoad({ ...lb, last: top(175 * 0.45359237) })).toMatchObject({ kind: 'mantener', why: 'maximo' });
  });

  it('en libras sube el aumento en libras', () => {
    const r = suggestLoad({
      ...base,
      unit: 'lb',
      increment: 5,
      last: [s(45.359237, 10), s(45.359237, 10), s(45.359237, 10)],
    });
    expect(r?.weightKg).toBeCloseTo(47.627, 2); // 100 lb → 105 lb
  });

  it('mantiene si falta alguna serie al tope o si no hizo todas', () => {
    expect(suggestLoad({ ...base, last: [s(80, 10), s(80, 9), s(80, 8)] })).toEqual({
      kind: 'mantener',
      weightKg: 80,
      why: 'en_rango',
    });
    expect(suggestLoad({ ...base, last: [s(80, 10), s(80, 10)] })).toMatchObject({
      kind: 'mantener',
      why: 'incompleta',
    });
  });

  it('por debajo del rango: la primera vez mantiene, la segunda seguida baja', () => {
    const low = [s(80, 8), s(80, 7), s(80, 6)];
    expect(suggestLoad({ ...base, last: low })).toMatchObject({ kind: 'mantener', why: 'bajo_una_vez' });
    expect(suggestLoad({ ...base, last: low, beforeLast: [s(80, 9), s(80, 7)] })).toEqual({
      kind: 'bajar',
      weightKg: 77.5,
      fromKg: 80,
    });
    // Si la vez anterior era otro peso, no cuenta como dos seguidas.
    expect(suggestLoad({ ...base, last: low, beforeLast: [s(77.5, 7)] })).toMatchObject({ kind: 'mantener' });
  });

  it('con peso corporal (0) no baja de 0', () => {
    const low = [s(0, 5), s(0, 5), s(0, 5)];
    expect(suggestLoad({ ...base, last: low, beforeLast: low })).toMatchObject({ kind: 'mantener', weightKg: 0 });
  });

  it('con peso corporal sube el lastre y estima las repeticiones solo si sabe cuánto pesa el cuerpo', () => {
    const body = { ...base, bodyweight: { kg: null } };
    expect(suggestLoad({ ...body, last: [s(0, 10), s(0, 10), s(0, 10)] })).toEqual({
      kind: 'subir',
      weightKg: 2.5,
      fromKg: 0,
      expectedReps: null,
    });
    // 70 kg + 10 de lastre × 10; con 2,5 más salen unas 8, no 1 como daría el lastre solo.
    const last = [s(10, 10), s(10, 10), s(10, 10)];
    expect(suggestLoad({ ...body, last })).toMatchObject({ weightKg: 12.5, expectedReps: null });
    expect(suggestLoad({ ...body, bodyweight: { kg: 70 }, last })).toMatchObject({ weightKg: 12.5, expectedReps: 8 });
  });

  it('en máquina asistida progresar es quitar ayuda, y si cuesta dos veces, ponerle más', () => {
    const help = { ...base, increment: 5, assisted: true };
    const top = (kg: number) => [s(kg, 10), s(kg, 10), s(kg, 10)];
    expect(suggestLoad({ ...help, last: top(40) })).toEqual({
      kind: 'subir',
      weightKg: 35,
      fromKg: 40,
      expectedReps: null,
    });
    // No baja de 0, y con 0 ya no hay ayuda que quitar.
    expect(suggestLoad({ ...help, last: top(3) })).toMatchObject({ kind: 'subir', weightKg: 0 });
    expect(suggestLoad({ ...help, last: top(0) })).toEqual({ kind: 'mantener', weightKg: 0, why: 'sin_ayuda' });
    const low = [s(40, 7), s(40, 7), s(40, 6)];
    expect(suggestLoad({ ...help, last: low, beforeLast: low })).toMatchObject({ kind: 'bajar', weightKg: 45 });
    // El peso de trabajo es la menor ayuda del día.
    expect(workingSets([s(50, 12), s(40, 9)], true)).toEqual({ weightKg: 40, sets: [s(40, 9)] });
  });
});
