// El nivel: puntos por ser constante en cualquier deporte, no por levantar más ni por hacer más series. Sale de lo
// anotado y no se guarda: descansar no quita nada, y lo de antes de que existiera también cuenta. Funciones puras.
import type { Earned } from './achievements';
import { type GoalChange, streakWeeks } from './streak';
import { addDays, weekStartOf } from './week';

export const POINTS = { gym: 10, salida: 10, semana: 20, logro: 30 } as const;
export type GainKind = keyof typeof POINTS;
export type Gain = { date: string; kind: GainKind };
/** Más días que estos en una semana no dan más: no se premia dejar de descansar. */
export const MAX_DAYS = 6;

/** Lo que se ganó, de lo más viejo a lo más nuevo. */
export function gainsOf(input: {
  /** Fechas con alguna serie y fechas con alguna salida. */
  gym: Iterable<string>;
  outings: Iterable<string>;
  goals: GoalChange[];
  earned: Pick<Earned, 'date'>[];
  today: string;
}): Gain[] {
  const past = (dates: Iterable<string>) => new Set([...dates].filter((d) => d <= input.today));
  const [gym, outings] = [past(input.gym), past(input.outings)];
  const active = [...new Set([...gym, ...outings])].sort();
  const inWeek = new Map<string, number>();
  const counted = active.filter((date) => {
    const monday = weekStartOf(date);
    const n = (inWeek.get(monday) ?? 0) + 1;
    inWeek.set(monday, n);
    return n <= MAX_DAYS;
  });
  // La meta es de días activos: aquí un día de correr vale lo mismo que uno de gimnasio.
  const none = new Set<string>();
  const weeks = streakWeeks({ trained: active, goals: input.goals, deloads: none, paused: none, today: input.today });
  const gains: Gain[] = [
    ...counted.filter((d) => gym.has(d)).map((date) => ({ date, kind: 'gym' as const })),
    ...counted.filter((d) => outings.has(d)).map((date) => ({ date, kind: 'salida' as const })),
    ...weeks.flatMap((w) => (w.metOn ? [{ date: w.metOn, kind: 'semana' as const }] : [])),
    ...input.earned.filter((e) => e.date <= input.today).map((e) => ({ date: e.date, kind: 'logro' as const })),
  ];
  return gains.sort((a, b) => a.date.localeCompare(b.date));
}

export const pointsOf = (gains: Gain[]): number => gains.reduce((n, g) => n + POINTS[g.kind], 0);

/** Cuánto cuesta pasar de un nivel al siguiente: cada uno un poco más que el anterior. */
const FIRST_COST = 50;
const MORE_EACH = 10;
const costOf = (level: number) => FIRST_COST + (level - 1) * MORE_EACH;

export type Level = {
  level: number;
  /** Puntos que se llevan de este nivel, y los que pide para pasar al siguiente. */
  into: number;
  cost: number;
};

export function levelOf(points: number): Level {
  let level = 1;
  let into = points;
  while (into >= costOf(level)) into -= costOf(level++);
  return { level, into, cost: costOf(level) };
}

/** El nivel al que se llegó en esa fecha, o null si ese día no se subió. */
export function levelUpOn(gains: Gain[], date: string): { from: number; to: number } | null {
  const from = levelOf(pointsOf(gains.filter((g) => g.date < date))).level;
  const to = levelOf(pointsOf(gains.filter((g) => g.date <= date))).level;
  return to > from ? { from, to } : null;
}

/** Los puntos de los siete días que empiezan ese lunes, por lo que los dio. */
export function weekPoints(gains: Gain[], monday: string): Record<GainKind, number> {
  const end = addDays(monday, 7);
  const sum: Record<GainKind, number> = { gym: 0, salida: 0, semana: 0, logro: 0 };
  for (const g of gains) if (g.date >= monday && g.date < end) sum[g.kind] += POINTS[g.kind];
  return sum;
}
