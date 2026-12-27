import {
  type DaySets,
  fewSets,
  levelOf,
  muscleWeeks,
  openingWeek,
  plannedWork,
  readingOf,
  usualOf,
  workByMuscle,
} from '../muscle-work';
import type { Routine } from '../routine';
import { type Mark, addDays } from '../week';

/** Sábado. Su lunes es el 21. */
const TODAY = '2026-12-26';
const MONDAY = '2026-12-21';

const chest = (date: string, sets: number, deload = false): DaySets => ({
  date,
  deload,
  exerciseId: 'press-banca',
  name: 'Press de banca',
  primary: 'pecho',
  secondary: ['triceps'],
  sets,
});
/** Pecho de cada semana terminada, de la más vieja a la última. */
const history = (...sets: number[]) => sets.map((n, i) => chest(addDays(MONDAY, -7 * (sets.length - i)), n));
const weeksOf = (rows: DaySets[], since = '2026-01-05') =>
  muscleWeeks(
    rows.filter((r) => r.sets > 0),
    since,
    TODAY,
  );
const LAST = 11;

describe('trabajo por músculo', () => {
  it('separa las series directas de las de apoyo', () => {
    const work = workByMuscle([
      { primary: 'pecho', secondary: ['triceps', 'deltoide_anterior'], sets: 1 },
      { primary: 'pecho', secondary: ['triceps', 'pecho'], sets: 1 },
      { primary: 'triceps', secondary: [], sets: 1 },
    ]);
    expect(work.pecho).toEqual({ direct: 2, support: 0 });
    expect(work.triceps).toEqual({ direct: 1, support: 2 });
    expect(work.biceps).toEqual({ direct: 0, support: 0 });
  });

  it('el color sube con las series; dos de apoyo cuentan como una', () => {
    expect(levelOf({ direct: 0, support: 0 })).toBe(0);
    expect(levelOf({ direct: 0, support: 1 })).toBe(1);
    expect(levelOf({ direct: 4, support: 0 })).toBe(1);
    expect(levelOf({ direct: 4, support: 2 })).toBe(2);
    expect(levelOf({ direct: 9, support: 0 })).toBe(2);
    expect(levelOf({ direct: 6, support: 8 })).toBe(3);
  });
});

describe('semanas de lunes a domingo', () => {
  it('el domingo cierra una semana y el lunes abre la otra', () => {
    const weeks = weeksOf([chest('2026-12-20', 3), chest('2026-12-21', 4), chest('2026-12-24', 5)]);
    expect(weeks).toHaveLength(12);
    expect(weeks[LAST].monday).toBe(MONDAY);
    expect(weeks[LAST - 1].work.pecho.direct).toBe(3);
    expect(weeks[LAST].work.pecho.direct).toBe(9);
    expect(weeks[LAST].exercises.pecho).toEqual([{ name: 'Press de banca', sets: 9 }]);
  });

  it('abre en la de hoy, o en la anterior mientras la de hoy no tenga series', () => {
    expect(openingWeek(weeksOf([chest('2026-12-15', 3), chest('2026-12-22', 3)]))).toBe(LAST);
    expect(openingWeek(weeksOf([chest('2026-12-15', 3)]))).toBe(LAST - 1);
    expect(openingWeek(weeksOf([]))).toBe(LAST);
  });
});

describe('lo normal', () => {
  it('es el promedio de las últimas 4 completas, y pide al menos 2', () => {
    expect(usualOf(weeksOf(history(40, 10, 12, 14, 16)), LAST, 'pecho')).toBe(13);
    expect(usualOf(weeksOf(history(10, 12)), LAST, 'pecho')).toBe(11);
    expect(usualOf(weeksOf(history(12)), LAST, 'pecho')).toBeNull();
  });

  it('no cuenta descargas ni semanas sin entrenar, pero sí las de un día saltado', () => {
    const rows = [...history(18, 9, 0), chest('2026-12-14', 4, true)];
    expect(usualOf(weeksOf(rows), LAST, 'pecho')).toBe(13.5);
  });

  it('no cuenta la primera de todas si empezó a la mitad', () => {
    const rows = [chest('2026-12-03', 4), chest('2026-12-07', 12), chest('2026-12-14', 14)];
    expect(usualOf(weeksOf(rows, '2026-12-03'), LAST, 'pecho')).toBe(13);
  });
});

describe('cómo va', () => {
  const than = (last: number) => {
    const r = readingOf(weeksOf(history(12, 12, 12, last)), LAST - 1, 'pecho', null);
    return r?.kind === 'cerrada' ? r.than : r;
  };

  it('una terminada se compara con lo normal, con algo de margen', () => {
    expect([than(9), than(11), than(13), than(16)]).toEqual(['menos', 'igual', 'igual', 'mas']);
  });

  it('la de hoy se compara con la rutina y, sin rutina por semanas, con el promedio', () => {
    const weeks = weeksOf([...history(12, 14), chest('2026-12-21', 9)]);
    const planned = workByMuscle([{ primary: 'pecho', secondary: ['triceps'], sets: 18 }]);
    expect(readingOf(weeks, LAST, 'pecho', planned)).toEqual({ kind: 'rutina', done: 9, of: 18 });
    expect(readingOf(weeks, LAST, 'triceps', planned)).toEqual({ kind: 'rutina', done: 4.5, of: 9 });
    expect(readingOf(weeks, LAST, 'pecho', null)).toEqual({ kind: 'curso', usual: 13 });
  });

  it('una de descarga o sin entrenar no se compara ni saca la nota de pocas series', () => {
    const weeks = weeksOf([...history(12, 12, 0, 0), chest('2026-12-14', 4, true)]);
    expect(readingOf(weeks, LAST - 1, 'pecho', null)).toEqual({ kind: 'descarga' });
    expect(readingOf(weeks, LAST - 2, 'pecho', null)).toEqual({ kind: 'sin_entrenar' });
    expect([fewSets(weeks[LAST - 1], 'pecho'), fewSets(weeks[LAST - 2], 'pecho')]).toEqual([false, false]);
  });

  it('la nota sale con menos de 5 en una semana terminada, nunca en la que va', () => {
    const weeks = weeksOf([...history(4), chest('2026-12-21', 2)]);
    expect(fewSets(weeks[LAST - 1], 'pecho')).toBe(true);
    // El que no se trabajó nada no lleva nota: puede que no esté en la rutina.
    expect(fewSets(weeks[LAST - 1], 'biceps')).toBe(false);
    expect(fewSets(weeks[LAST], 'pecho')).toBe(false);
  });
});

describe('lo que pide la rutina', () => {
  const day = (id: string, sets: number) => ({ id, exercises: [{ sets, options: [{ exerciseId: 'press-banca' }] }] });
  const routine = (mode: Routine['mode']) =>
    ({ mode, days: [day('a', 9), day('b', 9), day('dias-guardados.x', 4)] }) as unknown as Routine;
  const muscles = { 'press-banca': { primary: 'pecho' as const, secondary: [] } };
  const at = (dayId: string, date: string, mark: Mark = 'normal') => ({ dayId, date, mark });
  const none = new Set<string>();

  it('suma la semana, también el día saltado, y la descarga pide la mitad', () => {
    const plan = [at('a', '2026-12-21'), at('b', '2026-12-24', 'saltado')];
    expect(plannedWork(routine('semanal'), { plan, lighter: none }, muscles)!.pecho.direct).toBe(18);
    expect(plannedWork(routine('semanal'), { plan, lighter: new Set(['b']) }, muscles)!.pecho.direct).toBe(14);
  });

  it('un día guardado puesto encima de otro lo reemplaza', () => {
    const plan = [at('a', '2026-12-21'), at('b', '2026-12-24', 'saltado'), at('dias-guardados.x', '2026-12-24')];
    expect(plannedWork(routine('semanal'), { plan, lighter: none }, muscles)!.pecho.direct).toBe(13);
  });

  it('en ciclo no hay cuenta por semana', () => {
    expect(plannedWork(routine('ciclo'), { plan: [], lighter: none }, muscles)).toBeNull();
  });
});
