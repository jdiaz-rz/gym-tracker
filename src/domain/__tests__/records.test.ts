import {
  type Rule,
  bestSet,
  helpTargets,
  ruleFor,
  strengthOf,
  addMonths,
  daysBetween,
  goalStatus,
  isNewRecord,
  recentChange,
  recordIds,
  sessionsOf,
  trendOf,
  topSet,
} from '../records';

const LOAD: Rule = { kind: 'carga' };
const HELP: Rule = { kind: 'ayuda' };
const TODAY = '2026-12-20';

const set = (id: string, date: string, weightKg: number, reps: number) => ({ id, date, weightKg, reps });

describe('historial de una variante', () => {
  const sets = [
    set('a', '2026-12-01', 60, 10),
    set('b', '2026-12-01', 80, 8),
    set('c', '2026-12-05', 80, 10),
    set('d', '2026-12-05', 80, 9),
    set('e', '2026-12-09', 85, 5),
    set('f', '2026-12-12', 0, 15),
  ];

  it('agrupa por fecha con fuerza estimada y peso de trabajo', () => {
    const points = sessionsOf(sets);
    expect(points.map((p) => p.date)).toEqual(['2026-12-01', '2026-12-05', '2026-12-09', '2026-12-12']);
    expect(points[0].workingKg).toBe(80);
    expect(points[0].estimateKg).toBeCloseTo(101.33, 1);
    expect(points[1].estimateKg).toBeCloseTo(106.67, 1);
    expect(points[3].estimateKg).toBeNull();
  });

  it('marca como récord solo lo que supera lo anterior, sin contar la primera sesión', () => {
    expect([...recordIds(sets)]).toEqual(['c']);
  });

  it('nuevo récord al anotar', () => {
    expect(isNewRecord({ weightKg: 90, reps: 5 }, [{ weightKg: 80, reps: 10 }], true, LOAD, TODAY)).toBe(false); // 105 < 106,7
    expect(isNewRecord({ weightKg: 90, reps: 5 }, [{ weightKg: 80, reps: 8 }], true, LOAD, TODAY)).toBe(true);
    expect(isNewRecord({ weightKg: 90, reps: 5 }, [{ weightKg: 80, reps: 8 }], false, LOAD, TODAY)).toBe(false);
    expect(isNewRecord({ weightKg: 80, reps: 10 }, [{ weightKg: 80, reps: 10 }], true, LOAD, TODAY)).toBe(false);
    expect(isNewRecord({ weightKg: 0, reps: 20 }, [{ weightKg: 0, reps: 10 }], true, LOAD, TODAY)).toBe(false);
  });
});

describe('metas', () => {
  const goal = { id: 'g', variantId: 'v', targetKg: 100, deadline: '2027-12-20', createdOn: '2026-12-20', startKg: 80 };

  it('cuenta días y suma meses', () => {
    expect(daysBetween('2026-12-20', '2027-12-20')).toBe(365);
    expect(daysBetween('2026-12-21', '2026-12-20')).toBe(-1);
    expect(addMonths('2026-12-20', 12)).toBe('2027-12-20');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2026-12-20', -1)).toBe('2026-11-20');
  });

  it('a tiempo, atrasado, lograda y vencida', () => {
    const mid = '2027-06-20'; // la mitad del camino (182 de 365 días) → debería llevar ~90 kg
    expect(goalStatus(goal, 92.5, mid)).toMatchObject({ state: 'a_tiempo', behind: 0 });
    const late = goalStatus(goal, 85, mid);
    expect(late.state).toBe('atrasado');
    expect(late.behind).toBeCloseTo(4.97, 1);
    expect(late.progress).toBeCloseTo(0.25, 2);
    expect(goalStatus(goal, 100, mid)).toMatchObject({ state: 'lograda', progress: 1 });
    expect(goalStatus(goal, 95, '2027-12-21')).toMatchObject({ state: 'vencida', daysLeft: -1 });
    expect(goalStatus(goal, 80, '2026-12-20')).toMatchObject({ state: 'a_tiempo', progress: 0, daysLeft: 365 });
    // Sin fecha límite no hay ritmo: solo pendiente o lograda.
    const open = { ...goal, deadline: null };
    expect(goalStatus(open, 90, '2030-01-01')).toMatchObject({ state: 'sin_fecha', daysLeft: null, expected: null });
    expect(goalStatus(open, 100, '2030-01-01')).toMatchObject({ state: 'lograda' });
  });
});

describe('máquina asistida: menos ayuda es mejor', () => {
  const sets = [
    set('a', '2026-12-01', 40, 10),
    set('b', '2026-12-05', 50, 12), // más ayuda: no es récord
    set('c', '2026-12-05', 35, 6),
    set('d', '2026-12-09', 35, 8), // misma ayuda, más repeticiones
    set('e', '2026-12-12', 0, 1), // sin ayuda
  ];

  it('récords, mejor serie y gráfica', () => {
    expect([...recordIds(sets, HELP)]).toEqual(['c', 'd', 'e']);
    expect(topSet(sets, true)?.id).toBe('e');
    expect(topSet(sets.slice(0, 4), true)?.id).toBe('d');
    expect(topSet(sets)?.id).toBe('b');
    expect(sessionsOf(sets, HELP).map((p) => [p.workingKg, p.estimateKg])).toEqual([
      [40, null],
      [35, null],
      [35, null],
      [0, null],
    ]);
    expect(isNewRecord({ weightKg: 50, reps: 15 }, sets.slice(0, 1), true, HELP, TODAY)).toBe(false);
    expect(isNewRecord({ weightKg: 35, reps: 5 }, sets.slice(0, 1), true, HELP, TODAY)).toBe(true);
    expect(isNewRecord({ weightKg: 35, reps: 5 }, sets.slice(0, 1), false, HELP, TODAY)).toBe(false);
  });

  it('la meta avanza al bajar la ayuda', () => {
    const goal = {
      id: 'm',
      variantId: 'dominadas.asistida',
      targetKg: 0,
      deadline: '2027-12-20',
      createdOn: '2026-12-20',
      startKg: 40,
    };
    const mid = '2027-06-20';
    expect(goalStatus(goal, 10, mid, true)).toMatchObject({ state: 'a_tiempo', progress: 0.75, behind: 0 });
    const late = goalStatus(goal, 30, mid, true);
    expect(late.state).toBe('atrasado');
    expect(late.behind).toBeCloseTo(9.95, 1);
    expect(goalStatus(goal, 0, mid, true)).toMatchObject({ state: 'lograda', progress: 1 });
  });
});

describe('dominadas y fondos con el propio peso', () => {
  const body = { kind: 'lastre', weights: [{ date: '2026-12-01', kg: 70 }] } satisfies Rule;
  const unknown: Rule = { kind: 'lastre', weights: [] };

  it('la fuerza estimada cuenta el cuerpo, y sin saberlo no se inventa', () => {
    expect(strengthOf({ weightKg: 10, reps: 6 }, body, TODAY)).toBeCloseTo(96, 5);
    expect(strengthOf({ weightKg: 0, reps: 1 }, body, TODAY)).toBe(70);
    expect(strengthOf({ weightKg: 10, reps: 6 }, unknown, TODAY)).toBeNull();
    const [point] = sessionsOf([set('a', '2026-12-05', 10, 6)], body);
    expect(point).toMatchObject({ workingKg: 10, bodyKg: 70 });
  });

  it('un poco más de lastre con muchas menos repeticiones no es récord', () => {
    const before = [{ weightKg: 10, reps: 10 }];
    const candidate = { weightKg: 12.5, reps: 3 };
    // Con el lastre solo daba 13,8 contra 13,3: un récord falso.
    expect(isNewRecord(candidate, before, true, body, TODAY)).toBe(false);
    expect(isNewRecord({ weightKg: 12.5, reps: 9 }, before, true, body, TODAY)).toBe(true);
    // Sin lastre también hay récords: más repeticiones.
    expect(isNewRecord({ weightKg: 0, reps: 12 }, [{ weightKg: 0, reps: 10 }], true, body, TODAY)).toBe(true);
  });

  it('sin el peso corporal, es récord más lastre o más repeticiones con el mismo', () => {
    const before = [{ weightKg: 10, reps: 8 }];
    expect(isNewRecord({ weightKg: 10, reps: 9 }, before, true, unknown, TODAY)).toBe(true);
    expect(isNewRecord({ weightKg: 12.5, reps: 4 }, before, true, unknown, TODAY)).toBe(true);
    expect(isNewRecord({ weightKg: 5, reps: 20 }, before, true, unknown, TODAY)).toBe(false);
  });

  it('subir de peso corporal no da un récord, ni bajar lo impide', () => {
    const sets = [set('a', '2026-12-01', 10, 8), set('b', '2026-12-10', 10, 8), set('c', '2026-12-15', 10, 9)];
    const gained: Rule = { kind: 'lastre', weights: [...body.weights, { date: '2026-12-09', kg: 80 }] };
    const lost: Rule = { kind: 'lastre', weights: [...body.weights, { date: '2026-12-09', kg: 60 }] };
    expect([...recordIds(sets, gained)]).toEqual(['c']);
    expect([...recordIds(sets, lost)]).toEqual(['c']);
  });

  it('la mejor serie de antes se vuelve a elegir con el peso corporal de hoy', () => {
    const sets = [
      { weightKg: 40, reps: 2 },
      { weightKg: 0, reps: 14 },
    ];
    // Con 60 kg pesa más el lastre; con 120 kg, las repeticiones.
    const at = (kg: number): Rule => ({ kind: 'lastre', weights: [{ date: '2026-12-01', kg }] });
    expect(bestSet(sets, at(60), TODAY)).toBe(sets[0]);
    expect(bestSet(sets, at(120), TODAY)).toBe(sets[1]);
  });

  it('elige la regla según la variante y el ejercicio', () => {
    const own = { id: 'x', name: 'Peso corporal', equipment: 'peso_corporal' as const };
    expect(ruleFor(own, 'dominadas', body.weights)).toEqual(body);
    // En el crunch solo se mueve una parte del cuerpo: no se suma.
    expect(ruleFor(own, 'crunch', body.weights)).toEqual(unknown);
    expect(ruleFor({ ...own, id: 'dominadas.asistida', equipment: 'maquina' }, 'dominadas', [])).toEqual(HELP);
    expect(ruleFor({ ...own, equipment: 'barra' }, 'press-banca', body.weights)).toEqual(LOAD);
  });
});

describe('cuánto cambió en las últimas semanas', () => {
  const at = (date: string, value: number) => ({ date, value });

  it('compara la primera y la última sesión recientes', () => {
    const points = [at('2026-11-09', 65), at('2026-11-23', 67.5), at('2026-12-20', 72.5)];
    expect(recentChange(points, TODAY)).toEqual({ by: 7.5, days: 41 });
  });

  it('no mira lo de hace más de 6 semanas', () => {
    const points = [at('2026-06-01', 40), at('2026-12-06', 70), at('2026-12-20', 67.5)];
    expect(recentChange(points, TODAY)).toEqual({ by: -2.5, days: 14 });
  });

  it('con una sola sesión reciente no dice nada', () => {
    expect(recentChange([at('2026-06-01', 40), at('2026-12-20', 70)], TODAY)).toBeNull();
    expect(recentChange([], TODAY)).toBeNull();
  });
});

describe('hacia dónde va un ejercicio', () => {
  const days = (...values: number[]) => values.map((value, i) => ({ date: `2026-12-0${i + 1}`, value }));

  it('sube, sigue igual o baja', () => {
    expect(trendOf(days(60, 62.5, 65), TODAY, false)).toEqual({ by: 5, way: 1, values: [60, 62.5, 65] });
    expect(trendOf(days(60, 62.5, 60.01), TODAY, false)?.way).toBe(0);
    expect(trendOf(days(60, 57.5), TODAY, false)).toMatchObject({ by: -2.5, way: -1 });
  });

  it('en una máquina asistida, menos ayuda es mejorar', () => {
    expect(trendOf(days(40, 35), TODAY, true)).toMatchObject({ by: -5, way: 1 });
  });

  it('con un solo día no se puede comparar', () => {
    expect(trendOf(days(60), TODAY, false)).toBeNull();
  });
});

describe('helpTargets', () => {
  it('ofrece quitar toda la ayuda o dos y tres aumentos', () => {
    expect(helpTargets(25, 5)).toEqual([0, 10, 15]);
  });

  it('con poca ayuda solo queda quitarla', () => {
    expect(helpTargets(5, 5)).toEqual([0]);
    expect(helpTargets(12.5, 5)).toEqual([0, 2.5]);
  });
});

it('una meta de tiempo se mide en segundos', () => {
  const goal = {
    id: 'g',
    variantId: 'v',
    targetKg: 0,
    startKg: 0,
    time: { start: 60, target: 120 },
    deadline: '2026-12-21',
    createdOn: '2026-12-01',
  };
  expect(goalStatus(goal, 90, '2026-12-11')).toMatchObject({ state: 'a_tiempo', progress: 0.5, expected: 90 });
  expect(goalStatus(goal, 75, '2026-12-11')).toMatchObject({ state: 'atrasado', behind: 15 });
  expect(goalStatus(goal, 120, '2026-12-11')).toMatchObject({ state: 'lograda' });
});
