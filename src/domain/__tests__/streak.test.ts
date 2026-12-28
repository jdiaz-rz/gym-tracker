import type { Routine } from '../routine';
import { bestStreak, goalOf, streakWeeks, suggestedGoal, withGoal } from '../streak';
import { addDays } from '../week';

const MONDAY = '2026-11-02';
/** `n` días entrenados desde el lunes de la semana `w`. */
const week = (w: number, n: number) => Array.from({ length: n }, (_, i) => addDays(MONDAY, w * 7 + i));
const run = (days: number[], extra: Partial<Parameters<typeof streakWeeks>[0]> = {}) =>
  streakWeeks({
    trained: days.flatMap((n, w) => week(w, n)),
    goals: [{ from: '0000-01-01', days: 3 }],
    deloads: new Set(),
    paused: new Set(),
    today: addDays(MONDAY, days.length * 7 - 1),
    ...extra,
  });

describe('racha de semanas', () => {
  it('suma las que llegan a la meta y se rompe con la que no', () => {
    const weeks = run([3, 4, 1, 5, 3, 3]);
    expect(weeks.map((w) => w.streak)).toEqual([1, 2, 0, 1, 2, 3]);
    expect(weeks[3].metOn).toBe(addDays(MONDAY, 3 * 7 + 2));
    expect(bestStreak(weeks)).toBe(3);
  });

  it('la semana en curso no la rompe', () => {
    const weeks = run([3, 3, 1], { today: addDays(MONDAY, 14) });
    expect(weeks.at(-1)).toMatchObject({ state: 'en_curso', streak: 2, days: 1 });
  });

  it('ni la descarga ni la pausa suman o la rompen', () => {
    const weeks = run([3, 1, 3, 0, 3], {
      deloads: new Set([addDays(MONDAY, 7)]),
      paused: new Set([addDays(MONDAY, 21)]),
    });
    expect(weeks.map((w) => w.state)).toEqual(['cumplida', 'descarga', 'cumplida', 'pausa', 'cumplida']);
    expect(weeks.at(-1)!.streak).toBe(3);
  });

  it('una meta nueva no cambia las semanas de antes', () => {
    const goals = withGoal([{ from: '0000-01-01', days: 3 }], addDays(MONDAY, 14), 5);
    expect(goalOf(goals, addDays(MONDAY, 7))).toBe(3);
    expect(run([3, 3, 4, 5], { goals }).map((w) => w.streak)).toEqual([1, 2, 0, 1]);
  });

  it('sin entrenar nunca no hay semanas', () => {
    expect(run([])).toEqual([]);
    expect(bestStreak([])).toBe(0);
  });

  it('la meta es un día menos que la rutina, también en ciclo', () => {
    const routine = (n: number, rest?: number) =>
      ({
        mode: rest === undefined ? 'semanal' : 'ciclo',
        days: Array.from({ length: n }, () => ({ restAfter: rest })),
      }) as unknown as Routine;
    expect(suggestedGoal(routine(6))).toBe(5);
    expect(suggestedGoal(routine(1))).toBe(1);
    expect(suggestedGoal(routine(3, 1))).toBe(3);
    expect(suggestedGoal(null)).toBe(3);
  });
});
