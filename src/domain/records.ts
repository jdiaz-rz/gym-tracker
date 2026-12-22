// Historial de una variante: puntos de la gráfica, récords personales y metas. Funciones puras.
import { epley, workingSets } from './progression';

export type HistSet = { id: string; date: string; weightKg: number; reps: number };

/** Una sesión de una variante: mejor fuerza estimada, peso de trabajo y sus series. */
export type SessionPoint = { date: string; estimateKg: number | null; workingKg: number; sets: HistSet[] };

type Lift = Pick<HistSet, 'weightKg' | 'reps'>;

const estimateOf = (s: Lift) => (s.weightKg > 0 ? epley(s.weightKg, s.reps) : null);

/** ¿Cuenta para los récords? Con carga; en máquina asistida, con al menos 1 repetición (0 es sin ayuda). */
const counts = (s: Lift, assisted: boolean) => (assisted ? s.reps >= 1 : s.weightKg > 0);

/** ¿`a` supera a `b`? Por fuerza estimada; en máquina asistida, con menos ayuda o con la misma y más repeticiones. */
function beats(a: Lift, b: Lift, assisted: boolean): boolean {
  if (!assisted) return epley(a.weightKg, a.reps) > epley(b.weightKg, b.reps) + 1e-9;
  const diff = a.weightKg - b.weightKg;
  return diff < -1e-9 || (Math.abs(diff) <= 1e-9 && a.reps > b.reps);
}

/** La mejor serie (la primera que lo logró), o null si ninguna cuenta. */
export function bestSet<T extends Lift>(sets: T[], assisted = false): T | null {
  return sets
    .filter((s) => counts(s, assisted))
    .reduce<T | null>((a, b) => (!a || beats(b, a, assisted) ? b : a), null);
}

/** La serie con más carga (a igual carga, más repeticiones); en máquina asistida, la de menos ayuda. */
export function topSet<T extends Lift>(sets: T[], assisted = false): T | null {
  if (assisted) return bestSet(sets, true);
  return sets.reduce<T | null>(
    (a, b) => (!a || b.weightKg > a.weightKg || (b.weightKg === a.weightKg && b.reps > a.reps) ? b : a),
    null,
  );
}

/** Agrupa por fecha (de la más vieja a la más nueva), conservando el orden de las series. */
export function sessionsOf(sets: HistSet[], assisted = false): SessionPoint[] {
  const byDate = new Map<string, HistSet[]>();
  for (const s of sets) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  return [...byDate.keys()].sort().map((date) => {
    const day = byDate.get(date)!;
    // En máquina asistida la carga es ayuda: no hay fuerza estimada.
    const estimates = (assisted ? [] : day.map(estimateOf)).filter((e): e is number => e !== null);
    return {
      date,
      estimateKg: estimates.length ? Math.max(...estimates) : null,
      workingKg: workingSets(day, assisted)!.weightKg,
      sets: day,
    };
  });
}

/** Mejor fuerza estimada de una lista de series, o null si ninguna tiene carga. */
export function bestOf(sets: Lift[]): number | null {
  const values = sets.map(estimateOf).filter((e): e is number => e !== null);
  return values.length ? Math.max(...values) : null;
}

/**
 * ¿Esta serie es un nuevo récord? Supera la mejor serie (ver `beats`) de todo lo anterior (incluidas las series
 * de hoy ya anotadas). La primera sesión con una variante no cuenta: no hay nada que superar.
 */
export function isNewRecord(candidate: Lift, before: Lift[], hadEarlierSession: boolean, assisted = false): boolean {
  if (!hadEarlierSession || !counts(candidate, assisted)) return false;
  const best = bestSet(before, assisted);
  return best !== null && beats(candidate, best, assisted);
}

/** Ids de las series que fueron récord en su momento (en orden cronológico; `sets` ya viene ordenado). */
export function recordIds(sets: HistSet[], assisted = false): Set<string> {
  const ids = new Set<string>();
  const firstDate = sets[0]?.date;
  let best: HistSet | null = null;
  for (const s of sets) {
    if (!counts(s, assisted)) continue;
    const better = best === null || beats(s, best, assisted);
    if (best !== null && better && s.date !== firstDate) ids.add(s.id);
    if (better) best = s;
  }
  return ids;
}

/** Meta: levantar de verdad `targetKg` (al menos 1 repetición) en una variante, con o sin fecha límite. */
export type Goal = {
  id: string;
  variantId: string;
  targetKg: number;
  /** AAAA-MM-DD, o null si no tiene fecha límite. */
  deadline: string | null;
  /** Día en que se creó y la carga más alta que había entonces: el punto de partida de la línea recta. */
  createdOn: string;
  startKg: number;
};

export type GoalState = 'lograda' | 'a_tiempo' | 'atrasado' | 'vencida' | 'sin_fecha';

export type GoalStatus = {
  currentKg: number;
  /** De 0 a 1: cuánto del camino entre el punto de partida y la meta ya se recorrió. */
  progress: number;
  /** null si no tiene fecha límite. */
  daysLeft: number | null;
  /** Lo que debería llevar hoy según la línea recta (null sin fecha límite). */
  expectedKg: number | null;
  /** Cuánto falta para ir a tiempo (0 si va a tiempo). */
  behindKg: number;
  state: GoalState;
};

/** Días entre dos fechas AAAA-MM-DD (b − a). */
export function daysBetween(a: string, b: string): number {
  const utc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(b) - utc(a)) / 86_400_000);
}

/** Avance de una meta. En máquina asistida la meta es llegar a esa ayuda o menos. */
export function goalStatus(goal: Goal, currentKg: number, today: string, assisted = false): GoalStatus {
  const sign = assisted ? -1 : 1;
  const span = sign * (goal.targetKg - goal.startKg);
  const progress = span <= 0 ? 1 : Math.min(1, Math.max(0, (sign * (currentKg - goal.startKg)) / span));
  const done = sign * (currentKg - goal.targetKg) >= -1e-9;
  if (goal.deadline === null) {
    return {
      currentKg,
      progress,
      daysLeft: null,
      expectedKg: null,
      behindKg: 0,
      state: done ? 'lograda' : 'sin_fecha',
    };
  }
  const total = Math.max(1, daysBetween(goal.createdOn, goal.deadline));
  const elapsed = Math.min(total, Math.max(0, daysBetween(goal.createdOn, today)));
  const expectedKg = goal.startKg + (sign * span * elapsed) / total;
  const behindKg = Math.max(0, sign * (expectedKg - currentKg));
  const daysLeft = daysBetween(today, goal.deadline);
  const state: GoalState = done ? 'lograda' : daysLeft < 0 ? 'vencida' : behindKg > 1e-9 ? 'atrasado' : 'a_tiempo';
  return { currentKg, progress, daysLeft, expectedKg, behindKg, state };
}

/** Suma meses a una fecha AAAA-MM-DD; si el día no existe en ese mes, queda el último del mes. */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  const last = new Date(ny, nm, 0).getDate();
  return `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}
