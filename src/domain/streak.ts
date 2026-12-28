// La racha de semanas de gimnasio: cuántas seguidas se llegó a la meta de días. Una semana de descarga o en pausa no
// suma ni la rompe, y la que va en curso tampoco hasta que termine. Funciones puras.
import type { Routine } from './routine';
import { addDays, weekStartOf } from './week';

/** Días por semana desde un lunes. Al cambiarla, las semanas de antes se siguen midiendo con la que tenían. */
export type GoalChange = { from: string; days: number };

export type StreakWeek = {
  monday: string;
  days: number;
  goal: number;
  state: 'cumplida' | 'descarga' | 'pausa' | 'no' | 'en_curso';
  /** Racha al terminar esta semana. */
  streak: number;
  /** El día en que se llegó a la meta. */
  metOn: string | null;
};

export const NO_ROUTINE_GOAL = 3;
const WEEK = 7;

/** Días por semana de una rutina. En ciclo, los que salen en promedio con sus descansos. */
export function routineDays(routine: Routine | null): number | null {
  const days = routine?.days ?? [];
  if (!days.length) return null;
  if (routine!.mode !== 'ciclo') return days.length;
  const all = days.reduce((n, d) => n + 1 + (d.restAfter ?? 0), 0);
  return Math.round((days.length / all) * WEEK);
}

/** Uno menos que la rutina, para que faltar un día no la rompa. */
export const suggestedGoal = (routine: Routine | null): number => {
  const days = routineDays(routine);
  return days === null ? NO_ROUTINE_GOAL : Math.max(1, Math.min(WEEK, days) - 1);
};

export function goalOf(goals: GoalChange[], monday: string): number {
  const mine = goals.filter((g) => g.from <= monday).sort((a, b) => (a.from < b.from ? -1 : 1));
  return (mine.at(-1) ?? goals[0])?.days ?? NO_ROUTINE_GOAL;
}

/** Con la meta nueva desde ese lunes. */
export const withGoal = (goals: GoalChange[], from: string, days: number): GoalChange[] => [
  ...goals.filter((g) => g.from < from),
  { from, days },
];

/** Todas las semanas desde la primera en que se entrenó, de la más vieja a la de hoy. */
export function streakWeeks(input: {
  /** Fechas con alguna serie. */
  trained: Iterable<string>;
  goals: GoalChange[];
  /** Lunes de las semanas con descarga y de las que se pusieron en pausa. */
  deloads: ReadonlySet<string>;
  paused: ReadonlySet<string>;
  today: string;
}): StreakWeek[] {
  const { goals, deloads, paused, today } = input;
  const byWeek = new Map<string, string[]>();
  for (const date of [...new Set(input.trained)].sort()) {
    if (date > today) continue;
    const monday = weekStartOf(date);
    byWeek.set(monday, [...(byWeek.get(monday) ?? []), date]);
  }
  const first = [...byWeek.keys()][0];
  const current = weekStartOf(today);
  const weeks: StreakWeek[] = [];
  let streak = 0;
  for (let monday = first; monday && monday <= current; monday = addDays(monday, WEEK)) {
    const dates = byWeek.get(monday) ?? [];
    const goal = goalOf(goals, monday);
    const met = dates.length >= goal;
    const state = paused.has(monday)
      ? 'pausa'
      : met
        ? 'cumplida'
        : deloads.has(monday)
          ? 'descarga'
          : monday === current
            ? 'en_curso'
            : 'no';
    if (state === 'cumplida') streak += 1;
    if (state === 'no') streak = 0;
    weeks.push({
      monday,
      days: dates.length,
      goal,
      state,
      streak,
      metOn: state === 'cumplida' ? dates[goal - 1] : null,
    });
  }
  return weeks;
}

export const bestStreak = (weeks: StreakWeek[]): number => Math.max(0, ...weeks.map((w) => w.streak));
