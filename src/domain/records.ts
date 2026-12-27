// Historial de una variante: puntos de la gráfica, récords personales y metas. Funciones puras.
import type { Drop } from './drops';
import { type Variant, isAssisted } from './catalog';
import { type BodyWeight, bodyOn, movesWholeBody } from './profile';
import { epley, workingSets } from './progression';

/** `drops`: las bajadas, si fue descendente. No se comparan: solo se muestran y suman kilos. */
export type HistSet = { id: string; date: string; weightKg: number; reps: number; drops?: Drop[] };

/**
 * Cómo se comparan las series de una variante:
 * - carga: por fuerza estimada.
 * - ayuda (máquina asistida): menos es mejor.
 * - lastre (peso corporal): por fuerza estimada contando el cuerpo; sin saber el peso (`weights` vacío),
 *   más lastre o el mismo con más repeticiones.
 * - tiempo: más carga o, con la misma, más segundos (van donde las repeticiones).
 */
export type Rule =
  { kind: 'carga' } | { kind: 'ayuda' } | { kind: 'lastre'; weights: BodyWeight[] } | { kind: 'tiempo' };

const LOAD: Rule = { kind: 'carga' };

/** Ver las cifras contando el cuerpo o solo el lastre. */
export type BodyScope = 'total' | 'lastre';

export function ruleFor(
  variant: Pick<Variant, 'id' | 'name' | 'equipment' | 'timed'>,
  exerciseId: string,
  weights: BodyWeight[],
): Rule {
  if (variant.timed) return { kind: 'tiempo' };
  if (isAssisted(variant)) return { kind: 'ayuda' };
  if (variant.equipment !== 'peso_corporal') return LOAD;
  return { kind: 'lastre', weights: movesWholeBody(exerciseId, variant.equipment) ? weights : [] };
}

/** Peso del cuerpo que se suma a la carga en una fecha: null si no se suma. */
export function bodyFor(rule: Rule, date: string): number | null {
  return rule.kind === 'lastre' ? bodyOn(rule.weights, date) : null;
}

type Lift = Pick<HistSet, 'weightKg' | 'reps'>;

/** Fuerza estimada de una serie (con el cuerpo, si se mueve), o null si no se puede saber. */
export function strengthOf(s: Lift, rule: Rule, date: string): number | null {
  if (rule.kind === 'ayuda' || rule.kind === 'tiempo') return null;
  if (rule.kind === 'carga') return s.weightKg > 0 ? epley(s.weightKg, s.reps) : null;
  const body = bodyFor(rule, date);
  return body === null ? null : epley(body + s.weightKg, s.reps);
}

/** ¿Cuenta para los récords? Con carga; sin barra (lastre o ayuda), basta 1 repetición aunque la carga sea 0. */
const counts = (s: Lift, rule: Rule) => (rule.kind === 'carga' ? s.weightKg > 0 : s.reps >= 1);

/** ¿`a` es más exigente que `b`? Más carga (o menos ayuda) o, con la misma, más repeticiones. */
function harder(a: Lift, b: Lift, assisted: boolean): boolean {
  const diff = assisted ? b.weightKg - a.weightKg : a.weightKg - b.weightKg;
  return diff > 1e-9 || (Math.abs(diff) <= 1e-9 && a.reps > b.reps);
}

/**
 * ¿`a` supera a `b`? Las dos se miden con el mismo peso del cuerpo (el de `date`): engordar no es un récord
 * ni adelgazar lo impide.
 */
function beats(a: Lift, b: Lift, rule: Rule, date: string): boolean {
  const [x, y] = [strengthOf(a, rule, date), strengthOf(b, rule, date)];
  return x !== null && y !== null ? x > y + 1e-9 : harder(a, b, rule.kind === 'ayuda');
}

/** La mejor serie (la primera que lo logró), o null si ninguna cuenta. `date`: día del peso corporal que se usa. */
export function bestSet<T extends Lift>(sets: T[], rule: Rule, date: string): T | null {
  return sets.filter((s) => counts(s, rule)).reduce<T | null>((a, b) => (!a || beats(b, a, rule, date) ? b : a), null);
}

/** La serie con más carga (a igual carga, más repeticiones); en máquina asistida, la de menos ayuda. */
export function topSet<T extends Lift>(sets: T[], assisted = false): T | null {
  return sets.reduce<T | null>((a, b) => (!a || harder(b, a, assisted) ? b : a), null);
}

/** Una sesión de una variante: mejor fuerza estimada, peso de trabajo y sus series. */
export type SessionPoint = {
  date: string;
  /** Con el cuerpo incluido, si se mueve. */
  estimateKg: number | null;
  /** Solo la carga anotada. */
  workingKg: number;
  /** Peso corporal de ese día, si se suma. */
  bodyKg: number | null;
  sets: HistSet[];
};

/** Agrupa por fecha (de la más vieja a la más nueva), conservando el orden de las series. */
export function sessionsOf(sets: HistSet[], rule: Rule = LOAD): SessionPoint[] {
  const byDate = new Map<string, HistSet[]>();
  for (const s of sets) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  return [...byDate.keys()].sort().map((date) => {
    const day = byDate.get(date)!;
    const estimates = day.map((s) => strengthOf(s, rule, date)).filter((e): e is number => e !== null);
    return {
      date,
      estimateKg: estimates.length ? Math.max(...estimates) : null,
      workingKg: workingSets(day, rule.kind === 'ayuda')!.weightKg,
      bodyKg: bodyFor(rule, date),
      sets: day,
    };
  });
}

/** Días que mira «Subiste…»: unas 6 semanas. */
const CHANGE_DAYS = 45;

const recentOf = <T extends { date: string }>(points: T[], today: string) =>
  points.filter((p) => daysBetween(p.date, today) <= CHANGE_DAYS);

/** Cuánto cambió un valor entre la primera y la última sesión recientes, o null si no hay dos para comparar. */
export function recentChange(
  points: { date: string; value: number }[],
  today: string,
): { by: number; days: number } | null {
  const recent = recentOf(points, today);
  if (recent.length < 2) return null;
  const [first, last] = [recent[0], recent[recent.length - 1]];
  return { by: last.value - first.value, days: daysBetween(first.date, last.date) };
}

/** Menos que esto es el mismo peso, con el redondeo de pasar de libras a kilos. */
export const SAME = 0.05;

/** Hacia dónde va un ejercicio: 1 mejoró, 0 sigue igual, -1 bajó. En máquina asistida, menos ayuda es mejorar. */
export type Trend = { by: number; way: 1 | 0 | -1; values: number[] };

export function trendOf(points: { date: string; value: number }[], today: string, assisted: boolean): Trend | null {
  const change = recentChange(points, today);
  if (!change) return null;
  const better = assisted ? -change.by : change.by;
  const way = Math.abs(better) < SAME ? 0 : better > 0 ? 1 : -1;
  return { by: change.by, way, values: recentOf(points, today).map((p) => p.value) };
}

/**
 * ¿Esta serie es un nuevo récord? Supera la mejor serie (ver `beats`) de todo lo anterior (incluidas las series
 * de hoy ya anotadas). La primera sesión con una variante no cuenta: no hay nada que superar.
 */
export function isNewRecord(
  candidate: Lift,
  before: Lift[],
  hadEarlierSession: boolean,
  rule: Rule,
  date: string,
): boolean {
  if (!hadEarlierSession || !counts(candidate, rule)) return false;
  const best = bestSet(before, rule, date);
  return best !== null && beats(candidate, best, rule, date);
}

/** Ids de las series que fueron récord en su momento (en orden cronológico; `sets` ya viene ordenado). */
export function recordIds(sets: HistSet[], rule: Rule = LOAD): Set<string> {
  const ids = new Set<string>();
  const firstDate = sets[0]?.date;
  let best: HistSet | null = null;
  let body: number | null = null;
  sets.forEach((s, i) => {
    // Si cambió el peso corporal, la mejor de antes puede ser otra.
    const now = bodyFor(rule, s.date);
    if (now !== body) best = bestSet(sets.slice(0, i), rule, s.date);
    body = now;
    if (!counts(s, rule)) return;
    const better = best === null || beats(s, best, rule, s.date);
    if (best !== null && better && s.date !== firstDate) ids.add(s.id);
    if (better) best = s;
  });
  return ids;
}

/** Meta: levantar de verdad `targetKg` (al menos 1 repetición) en una variante, con o sin fecha límite. */
export type Goal = {
  id: string;
  variantId: string;
  /** El peso que se quiere levantar; en una meta de tiempo, con cuánto hay que aguantar (0 = con cualquiera). */
  targetKg: number;
  /** Meta de tiempo: los segundos que se quieren aguantar y los que se aguantaban al crearla. */
  time?: { target: number; start: number } | null;
  /** AAAA-MM-DD, o null si no tiene fecha límite. */
  deadline: string | null;
  /** Día en que se creó y la carga más alta que había entonces: el punto de partida de la línea recta. */
  createdOn: string;
  startKg: number;
};

export type GoalState = 'lograda' | 'a_tiempo' | 'atrasado' | 'vencida' | 'sin_fecha';

/** De dónde sale una meta y a dónde llega: en segundos si es de tiempo, en kg si no. */
export const goalEnds = (goal: Goal): { start: number; target: number } =>
  goal.time ?? { start: goal.startKg, target: goal.targetKg };

/** Avance de una meta, en la medida de `goalEnds`. */
export type GoalStatus = {
  current: number;
  /** De 0 a 1: cuánto del camino entre el punto de partida y la meta ya se recorrió. */
  progress: number;
  /** null si no tiene fecha límite. */
  daysLeft: number | null;
  /** Lo que debería llevar hoy según la línea recta (null sin fecha límite). */
  expected: number | null;
  /** Cuánto falta para ir a tiempo (0 si va a tiempo). */
  behind: number;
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
export function goalStatus(goal: Goal, current: number, today: string, assisted = false): GoalStatus {
  const sign = assisted ? -1 : 1;
  const { start, target } = goalEnds(goal);
  const span = sign * (target - start);
  const progress = span <= 0 ? 1 : Math.min(1, Math.max(0, (sign * (current - start)) / span));
  const done = sign * (current - target) >= -1e-9;
  if (goal.deadline === null) {
    return {
      current,
      progress,
      daysLeft: null,
      expected: null,
      behind: 0,
      state: done ? 'lograda' : 'sin_fecha',
    };
  }
  const total = Math.max(1, daysBetween(goal.createdOn, goal.deadline));
  const elapsed = Math.min(total, Math.max(0, daysBetween(goal.createdOn, today)));
  const expected = start + (sign * span * elapsed) / total;
  const behind = Math.max(0, sign * (expected - current));
  const daysLeft = daysBetween(today, goal.deadline);
  const state: GoalState = done ? 'lograda' : daysLeft < 0 ? 'vencida' : behind > 1e-9 ? 'atrasado' : 'a_tiempo';
  return { current, progress, daysLeft, expected, behind, state };
}

/** Ayudas para elegir como meta en una máquina asistida: ninguna, y dos y tres aumentos menos que ahora. */
export function helpTargets(best: number, increment: number): number[] {
  const near = [3, 2].map((n) => Math.round((best - n * increment) * 100) / 100).filter((x) => x > 0);
  return [0, ...near];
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
