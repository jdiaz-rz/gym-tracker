import { addMonths, daysBetween, goalStatus, isNewRecord, recordIds, sessionsOf, topSet } from '../records';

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
    expect(isNewRecord({ weightKg: 90, reps: 5 }, [{ weightKg: 80, reps: 10 }], true)).toBe(false); // 105 < 106,7
    expect(isNewRecord({ weightKg: 90, reps: 5 }, [{ weightKg: 80, reps: 8 }], true)).toBe(true);
    expect(isNewRecord({ weightKg: 90, reps: 5 }, [{ weightKg: 80, reps: 8 }], false)).toBe(false);
    expect(isNewRecord({ weightKg: 80, reps: 10 }, [{ weightKg: 80, reps: 10 }], true)).toBe(false);
    expect(isNewRecord({ weightKg: 0, reps: 20 }, [{ weightKg: 0, reps: 10 }], true)).toBe(false);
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
    expect(goalStatus(goal, 92.5, mid)).toMatchObject({ state: 'a_tiempo', behindKg: 0 });
    const late = goalStatus(goal, 85, mid);
    expect(late.state).toBe('atrasado');
    expect(late.behindKg).toBeCloseTo(4.97, 1);
    expect(late.progress).toBeCloseTo(0.25, 2);
    expect(goalStatus(goal, 100, mid)).toMatchObject({ state: 'lograda', progress: 1 });
    expect(goalStatus(goal, 95, '2027-12-21')).toMatchObject({ state: 'vencida', daysLeft: -1 });
    expect(goalStatus(goal, 80, '2026-12-20')).toMatchObject({ state: 'a_tiempo', progress: 0, daysLeft: 365 });
    // Sin fecha límite no hay ritmo: solo pendiente o lograda.
    const open = { ...goal, deadline: null };
    expect(goalStatus(open, 90, '2030-01-01')).toMatchObject({ state: 'sin_fecha', daysLeft: null, expectedKg: null });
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
    expect([...recordIds(sets, true)]).toEqual(['c', 'd', 'e']);
    expect(topSet(sets, true)?.id).toBe('e');
    expect(topSet(sets.slice(0, 4), true)?.id).toBe('d');
    expect(topSet(sets)?.id).toBe('b');
    expect(sessionsOf(sets, true).map((p) => [p.workingKg, p.estimateKg])).toEqual([
      [40, null],
      [35, null],
      [35, null],
      [0, null],
    ]);
    expect(isNewRecord({ weightKg: 50, reps: 15 }, sets.slice(0, 1), true, true)).toBe(false);
    expect(isNewRecord({ weightKg: 35, reps: 5 }, sets.slice(0, 1), true, true)).toBe(true);
    expect(isNewRecord({ weightKg: 35, reps: 5 }, sets.slice(0, 1), false, true)).toBe(false);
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
    expect(goalStatus(goal, 10, mid, true)).toMatchObject({ state: 'a_tiempo', progress: 0.75, behindKg: 0 });
    const late = goalStatus(goal, 30, mid, true);
    expect(late.state).toBe('atrasado');
    expect(late.behindKg).toBeCloseTo(9.95, 1);
    expect(goalStatus(goal, 0, mid, true)).toMatchObject({ state: 'lograda', progress: 1 });
  });
});
